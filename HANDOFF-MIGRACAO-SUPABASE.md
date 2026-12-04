# HANDOFF — Migração Supabase TCM (Fase 1 + Fase 2)

> Estado: **Fase 2 concluída em 2026-12-02**; só dependem do utilizador 2 itens
> externos (Google Cloud Console, credenciais WhatsApp).
> Criado para retomar noutro chat sem repetir a análise.
> Plano original: [`docs/DATABASE_PLAN.md`](./docs/DATABASE_PLAN.md) (checklist já marcado).

## 1. Projeto e referências

| Item | Valor |
|------|-------|
| Projeto novo | **`wkzjdcnxxkcyxbfylrmx`** (nome TCM-Angola) |
| URL | `https://wkzjdcnxxkcyxbfylrmx.supabase.co` |
| Publishable key | `sb_publishable_1_b8OQaEZDVu005BMu3PNw_h0MqyQaF` |
| Projeto antigo | `ypkibbqnsvuuaqtshmsh` (vazio, sem dados a migrar) |
| CLI token | `~/.supabase/access-token` (já presente) |
| CLI | `bunx supabase` v3.5.0 — nota: `--project-ref` está deprecated (usar `--remote=` no v4) e qualquer comando não-interativo exige `--yes` |

**Nunca** commitar: `service_role` key, access token, segredos PSP/WhatsApp.

## 2. O que já está feito

### Fase 1 (esquema — chat anterior)
- 25 tabelas em `public`, RLS ativo, buckets `kyc-documents` + `payment-proofs`, 56 RPCs.
- Migrações aplicadas até `0019_match_chat.sql`.

### Fase 2 (este chat)
1. **`bun run sync:engine`** → `supabase/functions/_shared/engine.ts` (raiz do repo).
2. **Deploy das 8 Edge Functions** em `wkzjdcnxxkcyxbfylrmx`:
   - JWT: `submit-move`, `admin-manage`, `create-deposit-intent`, `submit-kyc`, `request-payout`
   - `--no-verify-jwt`: `psp-webhook`, `payout-webhook`, **`send-sms-hook`** (corrigido — estava com JWT)
   - Gate: 401 nas com JWT, 400 nos webhooks, **0 functions em 404**.
3. **Secrets** (via CLI, `--yes`):
   - `REAL_MONEY_ENABLED=true`
   - `PAYOUTS_ENABLED=true`
   - `ADMIN_EMAILS=josefortunafortuna54@gmail.com,jeronimo.samaina239898@gmail.com`
   - `SEND_SMS_HOOK_SECRET=v1,whsec_…` (valor em `%TEMP%\tcm_sms_secret.txt`, regenerável)
   - NOTA: `SUPABASE_AUTH_HOOK_SECRET` é **prefixo reservado** — CLI e Management API rejeitam (`SUPABASE_*`). Por isso o rename no passo 5.
   - NOTA: `secrets set` não faz merge automático de nada — só os args dados.
4. **Env vars atualizados**:
   - `.env.local`: URL nova, publishable key nova, `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_REAL_MONEY_ENABLED=true`, `NEXT_PUBLIC_PAYOUTS_ENABLED=true`, `NEXT_PUBLIC_ADMIN_EMAILS` (mesma lista), `NEXT_PUBLIC_PAYMENTS_ENABLED_PROVIDERS=mock`.
   - `apps/mobile/.env`: `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `EXPO_PUBLIC_ADMIN_EMAILS`.
5. **Auth (via Management API `PATCH /v1/projects/{ref}/config/auth`)**:
   - Google ligado (client id/secret copiados do projeto antigo via `GET …/config/auth`).
   - `site_url=http://localhost:3000`
   - `uri_allow_list=http://localhost:3000/auth/callback,mobile://auth/callback`
6. **Smoke test**: user admin criado → trigger criou `profiles` + `accounts` (AOA) → removido.
7. **Migração `supabase/migrations/0020_accounts_user_cascade.sql`**: `accounts.user_id` `RESTRICT` → `CASCADE` (antes, apagar utilizador dava **500**). Gate validado de ponta a ponta.
8. **`send-sms-hook` renomeado**: env var `SUPABASE_AUTH_HOOK_SECRET` → **`SEND_SMS_HOOK_SECRET`** em `index.ts`, `README.md`, `.env.example`, `docs/DATABASE_PLAN.md`. Assinatura Standard Webhooks validada: 401 sem assinatura / 400 com assinatura válida.
9. **Docs**: `docs/RELEASE.md` com ref novo (15 refs, 0 antigos); checklist da Fase 2 marcado em `docs/DATABASE_PLAN.md`; entrada no `worklog.md` (task `database-plan-fase2`).
10. **Verificação**: `bun run typecheck` (raiz), `bunx tsc --noEmit` (mobile), `bun run lint` — todos limpos.

## 3. Ficheiros alterados nesta ronda

```
.env.example                                  (rename SEND_SMS_HOOK_SECRET)
apps/mobile/.env                              (ref + key novos; gitignored)
.env.local                                    (ref + key novos; gitignored)
docs/RELEASE.md                               (refs -> wkzjdcnxxkcyxbfylrmx)
docs/DATABASE_PLAN.md                         (Fase 2 + checklist + notas)
supabase/migrations/0020_accounts_user_cascade.sql   (NOVO)
supabase/functions/send-sms-hook/index.ts     (env var rename)
supabase/functions/send-sms-hook/README.md    (env var rename)
scripts/smoke-cascade.ps1                     (NOVO — gate reutilizável)
worklog.md                                    (entrada nova)
```

> O worktree tem muitas outras alterações **pré-existentes** (não minhas) — rever antes de commitar.

## 4. PENDENTE (retomar aqui)

### 4.1 Bloqueia login Google  ⚠️
No **Google Cloud Console** (projeto do OAuth client `860532717030-…apps.googleusercontent.com`):
- *Authorized redirect URIs*: adicionar `https://wkzjdcnxxkcyxbfylrmx.supabase.co/auth/v1/callback`
  (o que lá está aponta ainda para o projeto antigo `ypkibbqnsvuuaqtshmsh`).
- *Authorized JavaScript origins*: `http://localhost:3000` (+ domínio de produção).
- Depois: login Google web + mobile (`mobile://auth/callback` já está na `uri_allow_list`).

### 4.2 SMS hook / WhatsApp
- Faltam credenciais: `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_TEMPLATE_NAME` (+ `WHATSAPP_TEMPLATE_LANG`, `WHATSAPP_API_VERSION`).
- Configurar no dashboard: **Authentication → Hooks → Send SMS** → HTTPS
  `https://wkzjdcnxxkcyxbfylrmx.supabase.co/functions/v1/send-sms-hook`, colar o **mesmo** valor de `SEND_SMS_HOOK_SECRET`, ativar provider **Phone**.
  (Hook está **desativado**; sem ele, OTP por telefone continua a falhar — como já falhava, nada regrediu.)
- Nota: `README.md` da função diz `--no-verify-jwt` — já está assim no deploy.

### 4.3 PSPs (depósitos automáticos)
- Sem `APPYPAY_*` / `BITPAY_SK` → `create-deposit-intent` responde `*_not_configured`; default `PAYMENTS_DEFAULT_PROVIDER=mock`.
- Quando houver chaves: `bunx supabase secrets set --project-ref wkzjdcnxxkcyxbfylrmx …` (ver `supabase/functions/PAYMENTS.md`).
- Webhook AppyPay: `https://wkzjdcnxxkcyxbfylrmx.supabase.co/functions/v1/psp-webhook?provider=appypay`.

### 4.4 Login web + mobile (gate final do plano)
- Web: correr `npx expo`/`next dev` e fazer login email + Google contra o ref novo.
- Mobile: dev build (`npx expo start --dev-client`) — Expo Go não recebe o redirect `mobile://auth/callback`.

## 5. Comandos úteis

```powershell
# Deploy de uma function
bunx supabase functions deploy <nome> --project-ref wkzjdcnxxkcyxbfylrmx --yes
bunx supabase functions deploy psp-webhook --project-ref wkzjdcnxxkcyxbfylrmx --yes --no-verify-jwt

# Secrets
bunx supabase secrets set --project-ref wkzjdcnxxkcyxbfylrmx K=V --yes
bunx supabase secrets list --project-ref wkzjdcnxxkcyxbfylrmx

# SQL sem Docker (lê token de ~/.supabase/access-token)
powershell -File scripts\apply-supabase-migration.ps1 -File supabase\migrations\<ficheiro>.sql -ProjectRef wkzjdcnxxkcyxbfylrmx

# Gate do cascade (cria apaga user de teste)
powershell -File scripts\smoke-cascade.ps1

# Chaves (publishable/service) via Management API
# GET https://api.supabase.com/v1/projects/wkzjdcnxxkcyxbfylrmx/api-keys  (Authorization: Bearer <access-token>)
```

## 6. Aprendências / armadilhas

1. **CLI não-interativo**: tudo exige `--yes`; sem ele nem altera nada.
2. **`SUPABASE_*` é reservado** em segredos (CLI e API) — usar nomes tipo `SEND_SMS_HOOK_SECRET`.
3. **`accounts.user_id` era `RESTRICT`** → dashboard/GoTrue delete dava 500. Corrigido na `0020`.
4. **PowerShell 5.1**: sem `-SkipHttpErrorCheck`; usar try/catch + `$_.Exception.Response.StatusCode`.
5. **`npx tsc` apanha o pacote falso `tsc`** — usar `bunx tsc --noEmit`.
6. `accounts` não tem PK `id` (PK é `user_id` + colunas `currency/status/created_at/…`) — queries em `accounts` são por `user_id`.
7. Segredos do projeto antigo não davam para copiar (GET devolve hashes) — só Google client id/secret vieram do `config/auth`.
