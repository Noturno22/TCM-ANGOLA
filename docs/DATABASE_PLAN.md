# Plano de Base de Dados — TCM / Tira o Coco

**Projeto Supabase:** `wkzjdcnxxkcyxbfylrmx` (TCM-Angola)  
**Projeto anterior:** `ypkibbqnsvuuaqtshmsh` (TCM) — vazio; sem migração de dados  
**Data:** 2026-12-02  
**Âmbito:** esquema completo do zero  
**Handoff pós-Fase 2:** [`../HANDOFF-MIGRACAO-SUPABASE.md`](../HANDOFF-MIGRACAO-SUPABASE.md)

---

## 1. Visão geral

O backend é **100% Supabase**: Auth + Postgres (RLS) + Storage + Realtime + Edge Functions. O Prisma legado fica de lado em produção.

### Schemas

| Schema | Uso |
|--------|-----|
| `auth` | utilizadores, identities, sessões (gerido pela plataforma) |
| `public` | todas as tabelas de negócio + RPCs |
| `storage` | buckets `kyc-documents`, `payment-proofs` |
| `realtime` | broadcast de salas, chat, notificações |

---

## 2. Inventário de tabelas (`public`)

### 2.1 Identidade & social

| Tabela | Descrição | FK principal |
|--------|-----------|--------------|
| `profiles` | perfil público (username, avatar, elo) | → `auth.users` (PK) |
| `profile_private` | gate 18+ (birthdate) | → `auth.users` (PK) |
| `friendships` | pedidos/amizades | `requester_id`, `addressee_id` → `auth.users` |
| `notifications` | notificações in-app | `user_id` → `auth.users` |

### 2.2 Saldo & pagamentos (D6)

| Tabela | Descrição |
|--------|-----------|
| `accounts` | saldo por utilizador (1:1 com user) |
| `ledger_entries` | livro-razão **imutável** (sem UPDATE/DELETE) |
| `holds` | reservas de saldo |
| `payment_intents` | depósitos PSP (AppyPay/BitPay) |
| `payment_receipts` | depósitos manuais + comprovativo |
| `withdrawal_requests` | pedidos de levantamento |
| `wallet_movements` | histórico legível para o user |
| `admin_notifications` | fila admin (depósitos/levantamentos pendentes) |
| `processed_webhooks` | idempotência de webhooks |
| `kyc_records` | KYC/identidade |

### 2.3 Salas & chat

| Tabela | Descrição |
|--------|-----------|
| `rooms` | salas (id text PK: `global`, códigos, torneio) |
| `messages` | chat de sala |
| `match_messages` | chat durante partida |

### 2.4 Partidas online

| Tabela | Descrição |
|--------|-----------|
| `match_queue` | fila de matchmaking (com stake) |
| `matches` | partida (p1/p2, board, stake, status, winner) |
| `match_moves` | jogadas validadas no servidor |
| `match_settlements` | liquidação de stake/pot |

### 2.5 Torneios

| Tabela | Descrição |
|--------|-----------|
| `tournaments` | torneio (formato, fee, prize, pot, champion) |
| `tournament_entries` | inscrições |
| `tournament_matches` | bracket (round, slot, p1/p2, winner) |

---

## 3. Ordem de criação (FK-safe)

```
1. profiles, profile_private
2. accounts
3. rooms
4. ledger_entries, holds, payment_*, withdrawal_*, wallet_movements,
   admin_notifications, processed_webhooks, kyc_records
5. messages, match_queue, matches
6. match_moves, match_settlements, match_messages
7. friendships, notifications
8. tournaments → tournament_entries → tournament_matches
```

---

## 4. Segurança (RLS)

- **Todas** as tabelas com RLS **ligado**
- Cliente: só linhas próprias (`auth.uid()`) ou leitura pública de catálogo (salas, torneios abertos)
- Escrita de dinheiro: **só** `service_role` via RPCs `ledger_credit` / `ledger_debit` (SECURITY DEFINER)
- `ledger_entries`: revogar UPDATE/DELETE mesmo a `service_role`
- Edge Functions: `SUPABASE_SERVICE_ROLE_KEY` para admin/webhooks

---

## 5. RPCs principais

| RPC | Função |
|-----|--------|
| `handle_new_user` / `handle_new_user_account` | triggers após signup (profile + account AOA) |
| `ledger_credit` / `ledger_debit` | movimentação de saldo |
| `join_matchmaking(room, stake)` | entrar fila (bloqueia <18+, stake insuficiente) |
| `cancel_matchmaking` | sair fila + reembolso |
| `submit_move` | jogada validada no servidor |
| `finish_match` / `_settle_match` / `_verify_match_history` | fim + liquidação |
| `send_match_message` | chat de partida |
| `create/join/leave/start_tournament`, `report_tournament_result` | torneios |
| `send/respond/remove_friend_request` | amizades |
| `set_birthdate` / `my_age_gate` | gate 18+ |
| `send_message` (rooms) | chat de sala |

---

## 6. Storage

| Bucket | Público | Uso | RLS |
|--------|---------|-----|-----|
| `kyc-documents` | **não** | documentos KYC | dono (`foldername[1] = uid`) |
| `payment-proofs` | **sim** (getPublicUrl) | comprovativos depósito | insert próprio; select authenticated |

---

## 7. Realtime

Canais (postgres_changes ou broadcast):

- `rooms:{id}` — mensagens de sala
- `match:{id}` — jogadas + chat partida
- `notifications:{uid}` — notificações
- `friends:{uid}` — pedidos amizade
- `tournaments` / `tournament:{id}` — bracket

---

## 8. Edge Functions (8)

| Function | JWT | Segredos |
|----------|-----|----------|
| `submit-move` | sim | (auto SUPABASE_*) |
| `admin-manage` | sim | `ADMIN_EMAILS`, `REAL_MONEY_ENABLED` |
| `create-deposit-intent` | sim | AppyPay/BitPay, `REAL_MONEY_ENABLED` |
| `psp-webhook` | **não** | `*_WEBHOOK_SECRET` |
| `submit-kyc` | sim | — |
| `request-payout` | sim | `PAYOUTS_ENABLED` |
| `payout-webhook` | **não** | — |
| `send-sms-hook` | **não** | WhatsApp, `SEND_SMS_HOOK_SECRET` |

---

## 9. Plano de execução

### Fase 1 — Esquema (neste chat)

| Ação | Gate |
|------|------|
| Aplicar `supabase/sql/setup-complete.sql` | tabelas base criadas |
| Aplicar `0016_profile_topup.sql` | `profile_topup` / related |
| Aplicar `0017_tournament_edit_invite.sql` | RPCs torneio |
| Aplicar `0019_match_chat.sql` | `match_messages` |

**Gate 1:** ~25+ tabelas em `public`, buckets `kyc-documents` + `payment-proofs`, RPCs presentes.

### Fase 2 — Backend (outro chat)

| Ação | Gate | Estado |
|------|------|--------|
| `bun run sync:engine` + deploy 8 functions | HTTP 200/401 (não 404) | ✅ 401 (JWT) / 400 (webhooks) |
| `secrets set` | Dashboard | ✅ `REAL_MONEY_ENABLED`, `PAYOUTS_ENABLED`, `ADMIN_EMAILS`, `SEND_SMS_HOOK_SECRET` |
| Env vars: `.env.local`, `apps/mobile/.env` | tsc/lint | ✅ |
| Auth: Google + URL redirects + hook SMS | login OK | ⚠️ Google+redirects na API; **falta** redirect URI no Google Cloud Console e credenciais `WHATSAPP_*` |
| Smoke: signup → trigger cria profile/account | contagem ≥ 1 | ✅ (profiles=1, accounts=1; user removido) |

---

## 10. Checklist pós-setup

- [x] `profiles`, `accounts` existem; trigger signup cria as 2 linhas
- [x] Buckets `kyc-documents`, `payment-proofs`
- [x] RLS ativo em todas as tabelas `public`
- [x] `ledger_entries` sem UPDATE/DELETE
- [x] Functions deployadas
- [ ] Login web + mobile contra `wkzjdcnxxkcyxbfylrmx` (bloqueado: redirect URI Google)
- [x] Docs `RELEASE.md` com novo ref

### Notas pós-Fase 2

- Migração `0020_accounts_user_cascade.sql`: FK `accounts.user_id` `RESTRICT` → `CASCADE`
  (o delete de utilizador dava 500). Verificado de ponta a ponta.
- `send-sms-hook`: redeployada com `--no-verify-jwt`; secret renomeado para
  `SEND_SMS_HOOK_SECRET` (o prefixo `SUPABASE_` é reservado — CLI/Management API
  rejeitam). Assinatura Standard Webhooks validada (401 sem assinatura, 400 com
  assinatura válida). Pendente: credenciais WhatsApp + ativar o hook no dashboard.

---

## Fora de âmbito

- Migração de dados do projeto antigo (está vazio)
- Refs históricos inacessíveis (403): `ogqnbhuvoypmqefxbijr`, `wrnqglsrhbaufdoogeuq`
- Melhorias de schema além do setup completo
