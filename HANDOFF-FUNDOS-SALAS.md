# HANDOFF — Bloquear salas online sem fundos

> Regra: **se `profiles.coins` < 100 KZ (`MIN_STAKE`), o utilizador não abre
> nenhuma parte da secção online** (globo de salas, sala da região, lobby).
> Web + Mobile. Aviso + botão "Ir para a carteira".
> O servidor já recusa (`not_enough_coins`, `0018_exact_stake_wagers.sql:405-407`);
> falta o gate na **entrada**, no cliente.

## Lacunas atuais

- Gate só ao clicar "Jogar": web `src/components/screens/RoomRegionScreen.tsx:261-266`.
- Web usa `coins` local (possivelmente desatualizado); `src/store/match.ts:75-109`
  não sincroniza saldo do servidor antes da fila (o mobile já faz em
  `apps/mobile/src/store/match.ts:106-114`).
- Lobby livre: web `RoomRegionScreen.tsx:198-202`, mobile `rooms/[region].tsx:160-164`.

## Mudanças

### 1. Predicado partilhado (2 cópias, convenção do repo)
- [x] `src/lib/online/match.ts` + `apps/mobile/src/lib/online/match.ts`:
      exportar `canEnterOnlineRooms(coins)` → `coins >= MIN_STAKE`.

### 2. Hook `useFundsGate` (sync + predicado)
- [x] Novo `src/hooks/use-funds-gate.ts` e `apps/mobile/src/hooks/use-funds-gate.ts`:
  - lê `useProfile().coins`; com sessão + Supabase, no mount faz
    `fetchMyProfileStats()` → `applyServerStats()` (falha → mantém saldo local);
  - devolve `{ coins, blocked, checking }`.

### 3. Web
- [x] `src/components/screens/RoomsScreen.tsx`: `blocked && !checking` →
      early-return painel (padrão `:105-114`): "Saldo insuficiente" +
      `Precisas de pelo menos 100 KZ…` + saldo atual +
      `Ir para a carteira` → `navigate('wallet')` +
      `Jogar offline` → `navigate('offline-select')`. Não carregar rooms bloqueado.
- [x] `src/components/screens/RoomRegionScreen.tsx`: mesmo painel após `if (!region)`
      (`:229`); `|| blocked` no guard de `enterRoom` (`:199`); manter toast `:261`.
- [x] `src/store/match.ts` `joinQueue`: pré-sync do servidor (como mobile `:106-114`)
      → `error: 'not_enough_coins'` antes do RPC
      (`OnlineMatchScreen.tsx:210-241` já tem cartão "Ver carteira").

### 4. Mobile
- [x] `apps/mobile/src/app/rooms.tsx`: bloqueado → painel `NeonFrame` +
      `Ir para a carteira` → `router.push('/wallet')` +
      `Jogar offline` → `router.push('/offline')`; sem globo.
- [x] `apps/mobile/src/app/rooms/[region].tsx`: painel após `if (!region)` (`:173`);
      `!blocked` no guard de `enterRoom` (`:161`).
      `joinQueue` mobile já valida saldo ✓. `/rooms*` exige login (`authRoutes.ts:5`).

### 5. Docs/tests
- [x] `docs/ECONOMIA_APOSTAS.md` §"Onde se controla a aposta (cliente)" (`:98-113`).
- [x] Testes de `canEnterOnlineRooms` em `src/lib/online/match.test.ts`.

## Verificação

```bash
bun run lint && bun run typecheck && bun run test
# mobile (em apps/mobile):
npx tsc --noEmit && bunx expo lint
```

## Casos de limite

- Convidado web: saldo local 5000 → não bloqueado; e2e offline OK.
- e2e online: perfis novos recebem 5000 KZ (`0011_virtual_bets.sql:36`) → OK.
- Sala grátis (`stake=0`): exige 100 KZ na mesma (decisão do utilizador).
- Torneios ficam inacessíveis quando bloqueados (estão na sala da região).
- Sync inicial: conteúdo normal; se servidor <100, painel substitui o globo.
