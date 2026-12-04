-- =====================================================================
-- Chat da partida — mensagens privadas entre os dois jogadores online.
-- Aplicar no SQL Editor do Supabase (Dashboard → SQL Editor → New query).
--
-- PRINCÍPIOS:
--   * `match_messages` é append-only; o cliente só lê e envia via RPC.
--   * Só os participantes da partida leem/escrevem (RLS + SECURITY DEFINER).
--   * O conteúdo é validado no servidor (1–280 caracteres, partida ativa).
--   * Realtime entrega as mensagens aos dois lados sem polling.
-- =====================================================================

create table if not exists public.match_messages (
  id         bigserial primary key,
  match_id   uuid not null references public.matches (id) on delete cascade,
  user_id    uuid not null references auth.users (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now()
);

create index if not exists idx_match_messages_match_created
  on public.match_messages (match_id, created_at desc, id desc);

-- ============================= RLS ===================================

alter table public.match_messages enable row level security;

-- Só os participantes da partida veem as mensagens.
drop policy if exists "match_messages_select_participant" on public.match_messages;
create policy "match_messages_select_participant"
  on public.match_messages for select to authenticated
  using (
    exists (
      select 1 from public.matches m
      where m.id = match_messages.match_id
        and (m.p1_id = auth.uid() or m.p2_id = auth.uid())
    )
  );

-- Leitura apenas; toda a escrita é feita pela RPC SECURITY DEFINER abaixo.
grant select on public.match_messages to authenticated;
revoke insert, update, delete on public.match_messages from anon, authenticated;

-- ==================== RPC: enviar mensagem ===========================

create or replace function public.send_match_message(
  p_match_id uuid,
  p_body     text
)
returns public.match_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_body  text := btrim(coalesce(p_body, ''));
  v_match public.matches;
  v_msg   public.match_messages;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_match from public.matches where id = p_match_id;
  if v_match.id is null then
    raise exception 'unknown_match' using errcode = '22023';
  end if;
  if v_match.p1_id <> auth.uid() and v_match.p2_id <> auth.uid() then
    raise exception 'not_a_participant' using errcode = '42501';
  end if;
  if v_match.status <> 'active' then
    raise exception 'match_not_active' using errcode = '22023';
  end if;
  if char_length(v_body) < 1 or char_length(v_body) > 280 then
    raise exception 'invalid_message_length' using errcode = '22023';
  end if;

  insert into public.match_messages (match_id, user_id, body)
  values (p_match_id, auth.uid(), v_body)
  returning * into v_msg;

  return v_msg;
end;
$$;

grant execute on function public.send_match_message(uuid, text) to authenticated;

-- ======================= Realtime (chat) =============================

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'match_messages'
  ) then
    alter publication supabase_realtime add table public.match_messages;
  end if;
end
$$;
