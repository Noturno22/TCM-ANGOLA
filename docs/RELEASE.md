# Release

Instruções para publicar o **web** (Vercel), o **mobile** (EAS) e o **backend**
(Supabase). Antes de publicar, garantir:

```bash
bun run lint && bun run typecheck && bun run test && bun run e2e
```

## 1. Backend (Supabase)

Projeto de referência: **`TCM`** — ref `wkzjdcnxxkcyxbfylrmx`.

### Migrations

Num projeto novo, aplicar `supabase/sql/setup-complete.sql` (agrega 0001→0015
mais `0018_exact_stake_wagers.sql`) e depois as migrations
`0016_profile_topup.sql` e `0017_tournament_edit_invite.sql`, que não estão no
script agregado:

```bash
supabase link --project-ref wkzjdcnxxkcyxbfylrmx
supabase db query --remote --file supabase/sql/setup-complete.sql
supabase db query --remote --file supabase/migrations/0016_profile_topup.sql
supabase db query --remote --file supabase/migrations/0017_tournament_edit_invite.sql
```

Num projeto já existente, aplicar apenas a migration nova:

```bash
supabase db query --remote --file supabase/migrations/0018_exact_stake_wagers.sql
```

Helper local (Windows/PowerShell, via Management API):

```powershell
.\scripts\apply-supabase-migration.ps1 -File supabase\migrations\0015_manual_payments.sql
.\scripts\apply-supabase-migration.ps1 -File supabase\migrations\0018_exact_stake_wagers.sql
```

### Login com Google

No Google Cloud Console criar/validar o **OAuth client do tipo «Aplicação Web»**:
em *Authorized redirect URIs* adicionar
`https://wkzjdcnxxkcyxbfylrmx.supabase.co/auth/v1/callback`; em *Authorized
JavaScript origins* adicionar `http://localhost:3000` e o domínio de produção.

Registar no Supabase (Dashboard → Authentication → Providers → Google):

- *Client ID* = **Web Client ID**
- *Client Secret* = **Web Client Secret**

Redirects permitidos (Dashboard → Authentication → URL Configuration):
`http://localhost:3000/auth/callback` e `mobile://auth/callback` (mais
`https://<dominio>/auth/callback` em produção). O callback mobile já está
confirmado como aceite pelo Supabase.

Tanto o web como o mobile usam o mesmo fluxo OAuth do Supabase (PKCE). No mobile,
`signInWithGoogle` obtém a URL do Supabase com `skipBrowserRedirect`, abre o
browser com `expo-web-browser` e troca o `code` por sessão ao regressar a
`mobile://auth/callback`. Não é necessário cliente OAuth Android, SHA-1 nem
`EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`. Preencher apenas `EXPO_PUBLIC_SUPABASE_URL` e
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` em `apps/mobile/.env` (ou EAS Secrets).
O esquema `mobile` exige EAS development build; Expo Go não recebe esse redirect.

### Edge Functions

```bash
# Sincronizar o motor antes de publicar submit-move
bun run sync:engine

supabase functions deploy submit-move        --project-ref wkzjdcnxxkcyxbfylrmx
supabase functions deploy send-sms-hook      --project-ref wkzjdcnxxkcyxbfylrmx
supabase functions deploy admin-manage       --project-ref wkzjdcnxxkcyxbfylrmx --use-api
```

Funções de pagamento (manual + PSP automático):

```bash
supabase functions deploy create-deposit-intent --project-ref wkzjdcnxxkcyxbfylrmx
supabase functions deploy psp-webhook           --project-ref wkzjdcnxxkcyxbfylrmx --no-verify-jwt
supabase functions deploy submit-kyc            --project-ref wkzjdcnxxkcyxbfylrmx
supabase functions deploy request-payout        --project-ref wkzjdcnxxkcyxbfylrmx
supabase functions deploy payout-webhook        --project-ref wkzjdcnxxkcyxbfylrmx --no-verify-jwt
```

### Segredos das funções

```bash
supabase secrets set --project-ref wkzjdcnxxkcyxbfylrmx \
  REAL_MONEY_ENABLED=true \
  PAYOUTS_ENABLED=true \
  ADMIN_EMAILS="email-do-admin@exemplo.com"
```

> **Dinheiro real (D6, revista):** os depósitos/levantamentos **manuais** estão
> ligados. `ADMIN_EMAILS` (lista separada por vírgulas, emails dos admins) gateia
> a Edge Function `admin-manage`. Com `REAL_MONEY_ENABLED=false` todas as funções
> de pagamento respondem `403 real_money_disabled`.

### Segredos AppyPay (depósitos automáticos)

Só quando o PSP automático for ligado (sem eles `create-deposit-intent`
responde `checkout_failed appypay_not_configured`); detalhes em
`supabase/functions/PAYMENTS.md`:

```bash
supabase secrets set --project-ref wkzjdcnxxkcyxbfylrmx \
  APPYPAY_ENV=sandbox \
  APPYPAY_CLIENT_ID=<client-id> \
  APPYPAY_CLIENT_SECRET=<client-secret> \
  APPYPAY_PAYMENT_METHOD_GPO=<GPO_uuid> \
  APPYPAY_PAYMENT_METHOD_REF=<REF_uuid>
```

### Segredos BitPay (depósitos automáticos, sandbox)

O sandbox é aberto — criar conta em https://dashboard.bitpay.ao e copiar a
chave `sk_test_…` (Developers → Chaves). O webhook é registado
automaticamente na primeira cobrança; `BITPAY_WEBHOOK_SECRET` é opcional
(valida a assinatura, além da reconsulta à API).

```bash
supabase secrets set --project-ref wkzjdcnxxkcyxbfylrmx \
  BITPAY_SK=sk_test_...
# opcionais: BITPAY_WEBHOOK_SECRET=whsec_...  BITPAY_ENV=production
```

> A BitPay **ainda não está em produção** (certificação EMIS pendente): os
> depósitos via BitPay são simulados até haver chaves `sk_live_…`.

No portal AppyPay, configurar o webhook de cada aplicação (GPO e REF) para
`https://wkzjdcnxxkcyxbfylrmx.supabase.co/functions/v1/psp-webhook?provider=appypay`
(método POST). A AppyPay não assina os payloads — `psp-webhook` valida por
reconsulta `GET /v2.0/charges/{id}`.

## 2. Web (Vercel)

- **Build command:** `bun run build` · **Output:** Next.js standalone.
- Variáveis de ambiente (Project Settings → Environment Variables):
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `NEXT_PUBLIC_SITE_URL` (URL de produção)
  - `NEXT_PUBLIC_REAL_MONEY_ENABLED=true`
  - `NEXT_PUBLIC_PAYOUTS_ENABLED=true`
  - `NEXT_PUBLIC_ADMIN_EMAILS` (emails com acesso ao painel admin)
  - `NEXT_PUBLIC_PAYMENTS_ENABLED_PROVIDERS=appypay,bitpay` *(nunca `mock` em produção)*

**Nunca** definir `NEXT_PUBLIC_E2E_AUTH` em produção (só para testes).

## 3. Mobile (EAS)

Projeto Expo `tira-o-coco-do-meio` (`com.tiraococo.app`, projectId
`f5165061-9afa-4c45-a2c7-3a2bc7956a4d`). Perfis em `apps/mobile/eas.json`:
`development`, `preview`, `production`.

```bash
cd apps/mobile
eas build --profile preview --platform android
eas build --profile production --platform android
eas submit --profile production
```

Configurar `apps/mobile/.env` com `EXPO_PUBLIC_SUPABASE_URL` e
`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (equivalentes móveis das variáveis web).

## 4. CI

`.github/workflows/ci.yml`:

- **`quality`** — `bun install` → lint → typecheck → test → Playwright install →
  e2e (offline) + artefacto do relatório.
- **`build-web`** — `bun run build`.

**Fora do CI** (exigem secrets): `bun run e2e:online` (precisa de `.env.e2e` com
service role) e os builds EAS (exigem `EXPO_TOKEN`).

## 5. Verificação pós‑release

- [ ] Web carrega e o jogo offline funciona.
- [ ] Partida online a 2 clientes com jogadas validadas no servidor.
- [ ] Gate 18+ ao entrar numa sala com aposta.
- [ ] Apostas online com stake configurável ≥ 100 KZ; só o stake exatamente igual emparelha.
- [ ] Cancelar fila reembolsa; fim de partida credita o pote ao vencedor e nada é criado do zero.
- [ ] `submit-move` grava `result_reason` e `_verify_match_history` aprova a liquidação.
- [ ] Depósito manual (comprovativo) submetido e visível no painel admin.
- [ ] Admin aprova → saldo creditado; levantamento pago → saldo debitado.
- [ ] Depósito automático AppyPay (Express e referência) → webhook credita o saldo.
- [ ] Depósito automático BitPay (sandbox: `923000000` / referência simulada) → saldo creditado.
- [ ] Migrations/functions sem erros nos logs do Supabase.
