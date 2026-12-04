-- =====================================================================
-- Matchmaking global por stake, expiração de fila e bónus diário.
-- Aplicar no SQL Editor do Supabase (Dashboard → SQL Editor → New query).
--
-- PRINCÍPIOS:
--   * O emparelhamento deixa de filtrar por `room_id`: só o stake exato
--     conta, sob lock global `mm:<stake>`. Dois jogadores em salas ou
--     marcadores diferentes emparelham na mesma partida.
--   * Fila com mais de 15 minutos é purgada e reembolsada; a migração
--     purga uma única vez as filas existentes (devolve o escrow retido).
--   * `claim_daily_bonus()` concede 500 KZ uma vez por dia (fuso
--     Africa/Luanda) e audita o movimento em `match_settlements` via
--     `_record_settlement`.
--   * NUNCA mexer em dinheiro real: isto é apenas `profiles.coins` (KZ virtual).
-- =====================================================================

-- ------------------------------ Constantes -----------------------------

-- Tempo máximo de uma entrada na fila antes de ser purgada (reembolso).
create or replace function public.match_queue_ttl()
returns interval language sql immutable as $$
  select interval '15 minutes';
$$;

revoke execute on function public.match_queue_ttl() from public, anon, authenticated;
grant execute on function public.match_queue_ttl() to service_role;

-- O emparelhamento já não filtra por sala: o índice passa a ser por stake.
create index if not exists idx_match_queue_stake_created
  on public.match_queue (stake, created_at);

-- ------------------------ Purga de filas expiradas ----------------------

-- Devolve à carteira o escrow de filas abandonadas e apaga-as. O
-- `delete ... returning` (via FOUND) garante um único reembolso por fila:
-- linhas já purgadas por outra transação são ignoradas.
--   * p_stake: limita a purga a um stake (usado pelo `join_matchmaking`).
--   * p_force: ignora o TTL (usado só na migração, para limpar as filas
--     antigas criadas sob a regra antiga, por sala).
create or replace function public._expire_matchmaking_queues(
  p_stake integer default null,
  p_force boolean default false
)
returns integer language plpgsql security definer set search_path = public as $$
declare
  v_id    bigint;
  v_user  uuid;
  v_stk   int;
  v_count integer := 0;
begin
  loop
    select id, user_id, stake into v_id, v_user, v_stk
      from public.match_queue
     where (p_force or created_at < now() - public.match_queue_ttl())
       and (p_stake is null or stake = p_stake)
     limit 1;
    exit when not found;

    delete from public.match_queue where id = v_id;
    if not found then
      continue; -- outra transação já purgou (e reembolsou) esta linha.
    end if;

    if coalesce(v_stk, 0) > 0 then
      perform public._record_settlement(null, 'REFUND', v_user, v_stk,
        'match_queue_expire', false);
    end if;
    v_count := v_count + 1;
  end loop;
  return v_count;
end $$;

revoke execute on function public._expire_matchmaking_queues(integer, boolean)
  from public, anon, authenticated;
grant execute on function public._expire_matchmaking_queues(integer, boolean)
  to service_role;

-- RPC chamável pelo cliente: limpa filas abandonadas em qualquer stake.
create or replace function public.purge_expired_matchmaking()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid   uuid := auth.uid();
  v_count integer := 0;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  select public._expire_matchmaking_queues(null, false) into v_count;
  return jsonb_build_object('status', 'ok', 'expired', v_count);
end $$;

revoke execute on function public.purge_expired_matchmaking() from public, anon;
grant execute on function public.purge_expired_matchmaking() to authenticated;

-- ------------------- Purga única das filas existentes -------------------
-- Sob a regra antiga (fila por sala) ficaram entradas sem adversário
-- possível; devolve-se o escrow (ex.: 100 KZ do jogador A) e esvazia-se
-- a fila antes de passar a emparelhar globalmente.

do $$
declare
  v_count integer := 0;
begin
  select public._expire_matchmaking_queues(null, true) into v_count;
  raise notice 'matchmaking: % fila(s) purgada(s) e reembolsada(s)', v_count;
end $$;

-- ======================= Matchmaking por stake ==========================
-- Reedição de `join_matchmaking`: pooling global por stake exato (a sala
-- é apenas informativa e fica gravada na fila/partida de quem entra).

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
  -- O emparelhamento é atómico por stake exato, em todas as salas.
  perform pg_advisory_xact_lock(hashtext('mm:' || p_stake::text));

  -- Filas abandonadas (15 min) são purgadas e reembolsadas antes de parear.
  perform public._expire_matchmaking_queues(p_stake, false);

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

  -- Pooling global: qualquer sala/marcador com o mesmo stake exato serve.
  select * into v_opp from public.match_queue
   where stake = p_stake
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
-- sujeita ao mínimo de 100 KZ e ao emparelhamento global por valor exato.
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

-- ========================== Bónus diário ================================
-- 500 KZ uma vez por dia (fuso Africa/Luanda). O movimento é gravado em
-- `match_settlements` como qualquer outro: sem moedas criadas fora da
-- auditoria e com o saldo devolvido sempre pelo servidor.

create or replace function public.claim_daily_bonus()
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid     uuid := auth.uid();
  v_today   date;
  v_claimed boolean;
  v_balance integer;
  v_amount  constant integer := 500;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  insert into public.profiles (id) values (v_uid) on conflict (id) do nothing;

  -- Serializa pedidos concorrentes do mesmo utilizador.
  perform pg_advisory_xact_lock(hashtext('dailybonus:' || v_uid::text));

  v_today := (now() at time zone 'Africa/Luanda')::date;
  select exists (
    select 1
      from public.match_settlements
     where player_id = v_uid
       and reason = 'daily_bonus'
       and (created_at at time zone 'Africa/Luanda')::date = v_today
  ) into v_claimed;

  if v_claimed then
    select coalesce(coins, 0) into v_balance from public.profiles where id = v_uid;
    return jsonb_build_object('status', 'already_claimed', 'amount', 0,
      'balance', v_balance);
  end if;

  perform public._record_settlement(null, 'PAYOUT', v_uid, v_amount,
    'daily_bonus', false);

  select coalesce(coins, 0) into v_balance from public.profiles where id = v_uid;
  return jsonb_build_object('status', 'claimed', 'amount', v_amount,
    'balance', v_balance);
end $$;

revoke execute on function public.claim_daily_bonus() from public, anon;
grant execute on function public.claim_daily_bonus() to authenticated;

-- ========================== Privilégios =================================

revoke execute on function public.join_matchmaking(text, integer) from public;
grant execute on function public.join_matchmaking(text, integer) to authenticated;
grant execute on function public.join_matchmaking(text) to authenticated;
grant execute on function public.cancel_matchmaking() to authenticated;
