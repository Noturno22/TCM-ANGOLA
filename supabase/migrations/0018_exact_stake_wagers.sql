-- =====================================================================
-- Economia centralizada na carteira: aposta configurada pelo jogador,
-- mínimo 100 KZ, emparelhamento por valor exato e liquidação auditada.
-- =====================================================================
--
-- Substitui a regra antiga (aposta fixa da sala) por um modelo em que o
-- jogador configura o valor da entrada. A fila só emparelha dois jogadores
-- quando `match_queue.stake` é exatamente igual, mesmo dentro da mesma sala.
--
-- Fluxo (zero-sum, moeda virtual KZ):
--   1. Entrar na fila retira a aposta do saldo (escrow).
--   2. Cancelar/sair da fila reembolsa exatamente essa aposta.
--   3. Ao emparelhar, as duas apostas retidas formam o pote (2×stake).
--   4. A liquidação só corre depois de reconstruir e verificar o histórico
--      completo de movimentos. Cada liquidação é gravada uma única vez.
--
-- NUNCA mexer em dinheiro real: isto é apenas `profiles.coins` (KZ virtual).

-- ------------------------------ Constantes -----------------------------

create or replace function public.min_match_stake()
returns integer language sql immutable as $$
  select 100;
$$;

revoke execute on function public.min_match_stake() from public, anon, authenticated;
grant execute on function public.min_match_stake() to service_role;

-- ------------------------------- Colunas --------------------------------

-- D1: o motor considera vizinhas só as casas ligadas por uma das 8 linhas.
-- A definição antiga em 0006 permitia diagonais fora das linhas (2↔4, 2↔6,
-- 4↔8, 6↔8); aqui é alinhada com `packages/engine` e com a Edge Function.
create or replace function public._adjacent(a int, b int)
returns boolean language sql immutable as $$
  select a between 1 and 9 and b between 1 and 9 and a <> b
     and abs(((a - 1) % 3) - ((b - 1) % 3)) <= 1
     and abs(((a - 1) / 3) - ((b - 1) / 3)) <= 1
     and exists (
       select 1
       from (values
         (array[1,2,3]), (array[4,5,6]), (array[7,8,9]),
         (array[1,4,7]), (array[2,5,8]), (array[3,6,9]),
         (array[1,5,9]), (array[3,5,7])
       ) as ln(line)
       where a = any(ln.line) and b = any(ln.line)
     );
$$;

alter table public.match_queue
  add column if not exists stake integer not null default 0 check (stake >= 0);

alter table public.matches
  add column if not exists stakes_held boolean not null default false,
  add column if not exists result_reason text,
  add column if not exists verified_at timestamptz,
  add column if not exists approved_by text;

alter table public.matches drop constraint if exists matches_result_reason_check;
alter table public.matches add constraint matches_result_reason_check
  check (
    result_reason is null
    or result_reason in ('LINE', 'REPETITION', 'NO_MOVES', 'RESIGN', 'TIMEOUT', 'DISCONNECT')
  );

update public.matches m
   set result_reason = case
         when m.winner = 'draw' then 'REPETITION'
         when public._has_won(m.board, case m.winner when 'P1' then 1 else -1 end)
           then 'LINE'
         when (select mv.side from public.match_moves mv
                where mv.match_id = m.id
                order by mv.seq desc limit 1) = m.winner
           and not public._has_legal_move(
                m.board, case m.winner when 'P1' then -1 else 1 end)
           then 'NO_MOVES'
         else 'RESIGN'
       end
 where m.result_reason is null and m.winner is not null;

-- ---------------------- Tabela de liquidação/auditoria -------------------

create table if not exists public.match_settlements (
  id              bigint generated always as identity primary key,
  match_id        uuid references public.matches (id) on delete cascade,
  status          text not null check (status in ('LOCK', 'REFUND', 'PAYOUT')),
  player_id       uuid not null references auth.users (id) on delete cascade,
  amount          integer not null,
  balance_before  integer not null,
  balance_after   integer not null,
  reason          text not null,
  verification    text not null default 'PENDING' check (verification in ('PENDING', 'APPROVED')),
  history_checked boolean not null default false,
  created_at      timestamptz not null default now()
);

create unique index if not exists uq_match_settlements_match_player_status_reason
  on public.match_settlements (match_id, player_id, status, reason);

create index if not exists idx_match_settlements_player
  on public.match_settlements (player_id, created_at desc);

grant usage, select on sequence public.match_settlements_id_seq to service_role;

alter table public.match_settlements enable row level security;

drop policy if exists "match_settlements_select_own" on public.match_settlements;
create policy "match_settlements_select_own"
  on public.match_settlements for select to authenticated
  using (player_id = auth.uid());

revoke all on public.match_settlements from anon;
revoke insert, update, delete on public.match_settlements from authenticated;
grant select on public.match_settlements to authenticated;
grant select, insert on public.match_settlements to service_role;

-- ========================= Histórico / verificação ======================

-- Reconstrói o tabuleiro a partir do histórico append-only e confirma que o
-- resultado gravado é o único compatível com as regras do motor:
--   LINE       → vitória por linha de quem moveu;
--   REPETITION → 3.ª ocorrência da mesma posição + mesmo jogador;
--   NO_MOVES   → adversário sem jogada legal;
--   RESIGN/TIMEOUT/DISCONNECT → fim sem condição terminal no tabuleiro.
create or replace function public._verify_match_history(p_match_id uuid)
returns boolean language plpgsql stable security definer set search_path = public as $$
declare
  v_m       public.matches;
  v_board   smallint[] := '{1,1,1,0,0,0,-1,-1,-1}'::smallint[];
  v_move    public.match_moves;
  v_side_v  smallint;
  v_opp_v   smallint;
  v_turn    text := 'P1';
  v_key     text;
  v_counts  jsonb := '{}'::jsonb;
  v_count   int := 0;
begin
  select * into v_m from public.matches where id = p_match_id;
  if not found then return false; end if;
  if v_m.status <> 'finished' or v_m.winner is null then return false; end if;
  if v_m.stake < 0 then return false; end if;
  if v_m.stakes_held and v_m.stake > 0 and v_m.stake < public.min_match_stake() then return false; end if;

  v_key := public._position_key(v_board, v_turn);
  v_counts := jsonb_build_object(v_key, 1);

  for v_move in
    select * from public.match_moves where match_id = p_match_id order by seq asc
  loop
    if v_move.seq <> v_count then return false; end if;
    if v_move.side <> v_turn then return false; end if;
    if v_move.player_id is distinct from v_m.p1_id
       and v_move.player_id is distinct from v_m.p2_id then
      return false;
    end if;
    if (v_move.player_id = v_m.p1_id and v_move.side <> 'P1')
       or (v_move.player_id = v_m.p2_id and v_move.side <> 'P2') then
      return false;
    end if;
    if v_move.from_square < 1 or v_move.from_square > 9
       or v_move.to_square < 1 or v_move.to_square > 9
       or v_move.from_square = v_move.to_square then
      return false;
    end if;

    v_side_v := case v_turn when 'P1' then 1 else -1 end;
    v_opp_v := -v_side_v;
    if v_board[v_move.from_square] <> v_side_v then return false; end if;
    if v_board[v_move.to_square] <> 0 then return false; end if;
     if not public._adjacent(v_move.from_square, v_move.to_square) then return false; end if;

    v_board[v_move.from_square] := 0;
    v_board[v_move.to_square] := v_side_v;
    v_turn := case v_turn when 'P1' then 'P2' else 'P1' end;
    v_key := public._position_key(v_board, v_turn);
    v_counts := jsonb_set(
      v_counts,
      array[v_key],
      to_jsonb(coalesce((v_counts ->> v_key)::int, 0) + 1),
      true
    );
    v_count := v_count + 1;

    if public._has_won(v_board, v_side_v) then
      if v_m.winner <> v_move.side or v_m.result_reason is distinct from 'LINE' then
        return false;
      end if;
      if v_count <> v_m.move_count then return false; end if;
      return v_m.board = v_board and v_m.pos_counts = v_counts;
    elsif coalesce((v_counts ->> v_key)::int, 0) >= 3 then
      if v_m.winner <> 'draw' or v_m.result_reason is distinct from 'REPETITION' then
        return false;
      end if;
      if v_count <> v_m.move_count then return false; end if;
      return v_m.board = v_board and v_m.pos_counts = v_counts;
    elsif not public._has_legal_move(v_board, v_opp_v) then
      if v_m.winner <> v_move.side or v_m.result_reason is distinct from 'NO_MOVES' then
        return false;
      end if;
      if v_count <> v_m.move_count then return false; end if;
      return v_m.board = v_board and v_m.pos_counts = v_counts;
    end if;
  end loop;

  if v_count <> v_m.move_count then return false; end if;
  if v_m.result_reason is null
     or v_m.result_reason not in ('RESIGN', 'TIMEOUT', 'DISCONNECT') then
    return false;
  end if;
  if v_m.winner not in ('P1', 'P2') then return false; end if;
  return v_m.board = v_board and v_m.pos_counts = v_counts;
end $$;

revoke execute on function public._verify_match_history(uuid) from public, anon, authenticated;
grant execute on function public._verify_match_history(uuid) to service_role;

-- Grava uma linha de auditoria na carteira (append-only). Nunca atualiza
-- saldo duas vezes para a mesma chave (match_id + jogador + tipo + motivo).
create or replace function public._record_settlement(
  p_match_id uuid,
  p_status text,
  p_player_id uuid,
  p_delta integer,
  p_reason text,
  p_verified boolean default false
)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_before int;
  v_after  int;
begin
  if p_match_id is not null
     and exists (
       select 1 from public.match_settlements
        where match_id = p_match_id
          and player_id = p_player_id
          and status = p_status
          and reason = p_reason
     ) then
    return;
  end if;

  select coins into v_before from public.profiles where id = p_player_id for update;
  if not found then
    raise exception 'settlement_profile_missing' using errcode = '22023';
  end if;
  v_before := coalesce(v_before, 0);
  v_after := v_before + p_delta;
  if v_after < 0 then
    raise exception 'settlement_insufficient_funds' using errcode = '22023';
  end if;

  update public.profiles
     set coins = v_after, updated_at = now()
   where id = p_player_id;

  insert into public.match_settlements
    (match_id, status, player_id, amount, balance_before, balance_after,
     reason, verification, history_checked)
  values
    (p_match_id, p_status, p_player_id, p_delta, v_before, v_after,
     p_reason, case when p_verified then 'APPROVED' else 'PENDING' end, p_verified);
end $$;

revoke execute on function public._record_settlement(uuid, text, uuid, integer, text, boolean)
  from public, anon, authenticated;
grant execute on function public._record_settlement(uuid, text, uuid, integer, text, boolean)
  to service_role;

-- ============================ Liquidação ===============================

create or replace function public._settle_match(p_match_id uuid)
returns void language plpgsql security definer set search_path = public as $$
declare
  v_m       public.matches;
  v_elo1    int;
  v_elo2    int;
  v_delta   int;
  v_s1      numeric;
  v_xp1     int := 0;
  v_xp2     int := 0;
  k         constant int := 32;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found then return; end if;
  if v_m.status <> 'finished' or v_m.winner is null or v_m.settled then return; end if;
  if v_m.stake < 0 or (v_m.stakes_held and v_m.stake > 0 and v_m.stake < public.min_match_stake()) then
    raise exception 'invalid_stake' using errcode = '22023';
  end if;

  -- Aprovação rigorosa: sem reconstrução válida do histórico não há pagamento.
  if not public._verify_match_history(p_match_id) then
    raise exception 'match_history_verification_failed' using errcode = '22023';
  end if;

  select coalesce(elo, 1000) into v_elo1 from public.profiles where id = v_m.p1_id;
  select coalesce(elo, 1000) into v_elo2 from public.profiles where id = v_m.p2_id;

  if v_m.winner = 'draw' then
    v_s1 := 0.5;
    v_xp1 := 15; v_xp2 := 15;
  elsif v_m.winner = 'P1' then
    v_s1 := 1.0;
    v_xp1 := 40; v_xp2 := 10;
  else
    v_s1 := 0.0;
    v_xp1 := 10; v_xp2 := 40;
  end if;

  v_delta := round(k * (v_s1 - public._expected(v_elo1, v_elo2)));

  -- As apostas já foram debitadas ao entrar na fila; aqui só se devolve o
  -- pote ao vencedor (ou as apostas em caso de empate). Zero-sum: nunca são
  -- criadas moedas. Partidas com stake=0 não movimentam carteira.
  if v_m.stakes_held and v_m.stake > 0 then
    if v_m.winner = 'draw' then
      perform public._record_settlement(v_m.id, 'REFUND', v_m.p1_id, v_m.stake,
        'match_draw_refund', true);
      perform public._record_settlement(v_m.id, 'REFUND', v_m.p2_id, v_m.stake,
        'match_draw_refund', true);
    elsif v_m.winner = 'P1' then
      perform public._record_settlement(v_m.id, 'PAYOUT', v_m.p1_id, v_m.stake * 2,
        'match_pot_p1', true);
    else
      perform public._record_settlement(v_m.id, 'PAYOUT', v_m.p2_id, v_m.stake * 2,
        'match_pot_p2', true);
    end if;
  end if;

  update public.profiles set
    elo = greatest(100, elo + v_delta),
    xp = xp + v_xp1,
    level = 1 + ((xp + v_xp1) / 100),
    wins = wins + case when v_m.winner = 'P1' then 1 else 0 end,
    losses = losses + case when v_m.winner = 'P2' then 1 else 0 end,
    draws = draws + case when v_m.winner = 'draw' then 1 else 0 end,
    updated_at = now()
  where id = v_m.p1_id;

  update public.profiles set
    elo = greatest(100, elo - v_delta),
    xp = xp + v_xp2,
    level = 1 + ((xp + v_xp2) / 100),
    wins = wins + case when v_m.winner = 'P2' then 1 else 0 end,
    losses = losses + case when v_m.winner = 'P1' then 1 else 0 end,
    draws = draws + case when v_m.winner = 'draw' then 1 else 0 end,
    updated_at = now()
  where id = v_m.p2_id;

  update public.matches
     set settled = true,
         verified_at = now(),
         approved_by = 'server_verified_history'
   where id = v_m.id;
end $$;

revoke execute on function public._settle_match(uuid) from public, anon, authenticated;
grant execute on function public._settle_match(uuid) to service_role;

-- ======================= Matchmaking por stake ==========================

create or replace function public.join_matchmaking(p_room_id text, p_stake integer)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_room  public.rooms;
  v_opp   public.match_queue;
  v_match public.matches;
  v_prev  public.match_queue;
  v_board smallint[] := '{1,1,1,0,0,0,-1,-1,-1}'::smallint[];
  v_coins int;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_stake is null or p_stake < public.min_match_stake() then
    raise exception 'invalid_stake' using errcode = '22023';
  end if;

  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;

  select * into v_room from public.rooms where id = p_room_id;
  if not found then
    raise exception 'unknown_room' using errcode = '22023';
  end if;

  -- Um utilizador só pode estar numa fila de cada vez.
  perform pg_advisory_xact_lock(hashtext('mmuser:' || v_uid::text));
  -- O emparelhamento é atómico por (sala, stake exato).
  perform pg_advisory_xact_lock(hashtext('mm:' || p_room_id || ':' || p_stake::text));

  select * into v_prev from public.match_queue where user_id = v_uid for update;
  if found then
    if v_prev.stake > 0 then
      perform public._record_settlement(null, 'REFUND', v_uid, v_prev.stake,
        'match_queue_cancel', false);
    end if;
    delete from public.match_queue where id = v_prev.id;
  end if;

  if not public._is_adult(v_uid) then
    raise exception 'age_restricted' using errcode = '22023';
  end if;

  select coalesce(coins, 0) into v_coins from public.profiles where id = v_uid;
  if coalesce(v_coins, 0) < p_stake then
    raise exception 'not_enough_coins' using errcode = '22023';
  end if;

  -- Escrow: debita agora; a liquidação só credita o vencedor.
  perform public._record_settlement(null, 'LOCK', v_uid, -p_stake,
    'match_stake_lock', false);

  -- Emparelhamento por stake exato, não apenas pela sala.
  select * into v_opp from public.match_queue
   where room_id = p_room_id
     and stake = p_stake
     and user_id <> v_uid
   order by created_at asc
   limit 1
   for update skip locked;

  if found then
    insert into public.matches
      (room_id, stake, stakes_held, p1_id, p2_id, turn, board, pos_counts,
       turn_started_at, result_reason)
    values
      (p_room_id, p_stake, true, v_opp.user_id, v_uid, 'P1', v_board,
       jsonb_build_object(public._position_key(v_board, 'P1'), 1), now(), null)
    returning * into v_match;

    delete from public.match_queue where id = v_opp.id;
    delete from public.match_queue where user_id = v_uid;

    return jsonb_build_object('status', 'matched', 'match_id', v_match.id, 'side', 'P2');
  end if;

  insert into public.match_queue (user_id, room_id, stake, elo)
  values (v_uid, p_room_id, p_stake,
          coalesce((select elo from public.profiles where id = v_uid), 1000));
  return jsonb_build_object('status', 'queued');
end $$;

-- Compatibilidade: a assinatura antiga usa a aposta da sala, mas continua
-- sujeita ao mínimo de 100 KZ e ao emparelhamento por valor exato.
create or replace function public.join_matchmaking(p_room_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_stake int;
begin
  select stake into v_stake from public.rooms where id = p_room_id;
  if not found then
    raise exception 'unknown_room' using errcode = '22023';
  end if;
  return public.join_matchmaking(p_room_id, v_stake);
end $$;

create or replace function public.cancel_matchmaking()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_stake int;
begin
  if v_uid is null then return; end if;
  perform pg_advisory_xact_lock(hashtext('mmuser:' || v_uid::text));

  delete from public.match_queue where user_id = v_uid returning stake into v_stake;
  if coalesce(v_stake, 0) > 0 then
    perform public._record_settlement(null, 'REFUND', v_uid, v_stake,
      'match_queue_cancel', false);
  end if;
end $$;

-- ============================ Resultado ================================

-- Função interna: não é concedida a `authenticated`. Só `resign_match` e
-- `claim_timeout` a chamam, com o vencedor já determinado pelo servidor.
create or replace function public.finish_match(
  p_match_id uuid,
  p_winner text,
  p_reason text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.matches;
begin
  if p_winner not in ('P1', 'P2') then
    raise exception 'invalid_winner' using errcode = '22023';
  end if;
  if p_reason not in ('RESIGN', 'TIMEOUT', 'DISCONNECT') then
    raise exception 'invalid_result_reason' using errcode = '22023';
  end if;

  select * into v_m from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'unknown_match' using errcode = '22023';
  end if;
  if v_m.status = 'finished' then
    return jsonb_build_object('status', 'finished', 'winner', v_m.winner);
  end if;
  if v_m.p1_id <> v_uid and v_m.p2_id <> v_uid then
    raise exception 'not_a_participant' using errcode = '28000';
  end if;

  update public.matches
     set status = 'finished', winner = p_winner, result_reason = p_reason, updated_at = now()
   where id = v_m.id;

  perform public._settle_match(v_m.id);
  return jsonb_build_object('status', 'finished', 'winner', p_winner, 'reason', p_reason);
end $$;

revoke execute on function public.finish_match(uuid, text, text) from public, anon, authenticated;
grant execute on function public.finish_match(uuid, text, text) to service_role;

-- ======================= Movimento autoritativo =========================

-- Reedição de `submit_move` para gravar `result_reason`. O histórico passa a
-- ser verificável na liquidação; a RPC continua como fallback da Edge Function.
create or replace function public.submit_move(
  p_match_id uuid,
  p_from int,
  p_to int
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_m       public.matches;
  v_side    text;
  v_side_v  smallint;
  v_opp     text;
  v_opp_v   smallint;
  v_board   smallint[];
  v_key     text;
  v_counts  jsonb;
  v_status  text;
  v_winner  text;
  v_line    smallint[];
  v_turn    text;
  v_reason  text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_m from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'unknown_match' using errcode = '22023';
  end if;
  if v_m.status <> 'active' then
    raise exception 'match_not_active' using errcode = '22023';
  end if;

  if v_m.p1_id = v_uid then v_side := 'P1';
  elsif v_m.p2_id = v_uid then v_side := 'P2';
  else raise exception 'not_a_participant' using errcode = '28000';
  end if;
  if v_m.turn <> v_side then
    raise exception 'not_your_turn' using errcode = '22023';
  end if;
  if v_m.time_per_turn > 0
     and now() > v_m.turn_started_at + make_interval(secs => v_m.time_per_turn) then
    raise exception 'turn_expired' using errcode = '22023';
  end if;
  if p_from < 1 or p_from > 9 or p_to < 1 or p_to > 9 or p_from = p_to then
    raise exception 'invalid_square' using errcode = '22023';
  end if;

  v_side_v := case v_side when 'P1' then 1 else -1 end;
  v_opp := case v_side when 'P1' then 'P2' else 'P1' end;
  v_opp_v := -v_side_v;

  if v_m.board[p_from] <> v_side_v then
    raise exception 'not_your_piece' using errcode = '22023';
  end if;
  if v_m.board[p_to] <> 0 then
    raise exception 'destination_occupied' using errcode = '22023';
  end if;
   if not public._adjacent(p_from, p_to) then
     raise exception 'path_blocked' using errcode = '22023';
   end if;

  v_board := v_m.board;
  v_board[p_from] := 0;
  v_board[p_to] := v_side_v;

  v_key := public._position_key(v_board, v_opp);
  v_counts := v_m.pos_counts;
  v_counts := jsonb_set(
    v_counts, array[v_key],
    to_jsonb(coalesce((v_counts ->> v_key)::int, 0) + 1), true
  );

  if public._has_won(v_board, v_side_v) then
    v_status := 'finished';
    v_winner := v_side;
    v_line := public._winning_line(v_board, v_side_v);
    v_turn := v_side;
    v_reason := 'LINE';
  elsif coalesce((v_counts ->> v_key)::int, 0) >= 3 then
    v_status := 'finished';
    v_winner := 'draw';
    v_turn := v_opp;
    v_reason := 'REPETITION';
  elsif not public._has_legal_move(v_board, v_opp_v) then
    v_status := 'finished';
    v_winner := v_side;
    v_turn := v_side;
    v_reason := 'NO_MOVES';
  else
    v_status := 'active';
    v_winner := null;
    v_turn := v_opp;
  end if;

  update public.matches set
    board = v_board,
    pos_counts = v_counts,
    move_count = v_m.move_count + 1,
    turn = v_turn,
    status = v_status,
    winner = v_winner,
    win_line = v_line,
    result_reason = v_reason,
    turn_started_at = now(),
    updated_at = now()
  where id = v_m.id
  returning * into v_m;

  insert into public.match_moves (match_id, seq, player_id, side, from_square, to_square)
  values (v_m.id, v_m.move_count - 1, v_uid, v_side, p_from, p_to);

  if v_status = 'finished' then
    perform public._settle_match(v_m.id);
  end if;

  return jsonb_build_object(
    'status', v_status,
    'winner', v_winner,
    'turn', v_turn,
    'move_count', v_m.move_count,
    'board', v_board
  );
end $$;

create or replace function public.resign_match(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.matches;
  v_win text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_m from public.matches where id = p_match_id for update;
  if not found then raise exception 'unknown_match' using errcode = '22023'; end if;
  if v_m.status = 'finished' then
    return jsonb_build_object('status', 'finished', 'winner', v_m.winner);
  end if;
  if v_m.p1_id = v_uid then v_win := 'P2';
  elsif v_m.p2_id = v_uid then v_win := 'P1';
  else raise exception 'not_a_participant' using errcode = '28000';
  end if;
  return public.finish_match(p_match_id, v_win, 'RESIGN');
end $$;

create or replace function public.claim_timeout(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_m   public.matches;
  v_my  text;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select * into v_m from public.matches where id = p_match_id for update;
  if not found then raise exception 'unknown_match' using errcode = '22023'; end if;
  if v_m.p1_id = v_uid then v_my := 'P1';
  elsif v_m.p2_id = v_uid then v_my := 'P2';
  else raise exception 'not_a_participant' using errcode = '28000';
  end if;

  if v_m.status <> 'active' then
    return jsonb_build_object('claimed', false, 'status', v_m.status);
  end if;
  if v_m.turn = v_my then
    raise exception 'not_opponent_turn' using errcode = '22023';
  end if;
  if v_m.time_per_turn <= 0
     or now() <= v_m.turn_started_at + make_interval(secs => v_m.time_per_turn) then
    raise exception 'not_expired' using errcode = '22023';
  end if;

  perform public.finish_match(p_match_id, v_my, 'TIMEOUT');
  return jsonb_build_object('claimed', true, 'status', 'finished', 'winner', v_my);
end $$;

-- ========================== Privilégios =================================

revoke execute on function public.join_matchmaking(text, integer) from public;
grant execute on function public.join_matchmaking(text, integer) to authenticated;
grant execute on function public.join_matchmaking(text) to authenticated;
grant execute on function public.cancel_matchmaking() to authenticated;
grant execute on function public.submit_move(uuid, int, int) to authenticated;
grant execute on function public.resign_match(uuid) to authenticated;
grant execute on function public.claim_timeout(uuid) to authenticated;
