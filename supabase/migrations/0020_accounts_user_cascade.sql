-- 0020: accounts.user_id FK RESTRICT -> CASCADE
--
-- Motivo: o DELETE de utilizador (dashboard / GoTrue admin) falhava com 500
-- porque accounts bloqueia o delete de auth.users. profiles e profile_private
-- já são CASCADE; accounts passa a acompanhar. Ordem de limpeza passa a ser
-- automática (auth.users -> accounts -> profiles).
alter table public.accounts
  drop constraint accounts_user_id_fkey;

alter table public.accounts
  add constraint accounts_user_id_fkey
  foreign key (user_id) references auth.users (id) on delete cascade;
