# Economia de apostas online (stake exato)

> Estado: **implementado** (migração `supabase/migrations/0018_exact_stake_wagers.sql`,
> sincronizada em `supabase/sql/setup-complete.sql`). Decisão **I23** em
> [`DECISIONS.md`](DECISIONS.md); visão geral em [`ARCHITECTURE.md`](ARCHITECTURE.md).

Tudo o que se descreve aqui é **moeda virtual KZ** (`profiles.coins`). Não há
dinheiro real, não há taxa da casa e nenhuma função desta página toca no ledger
real (`accounts`/`ledger_entries`) — dinheiro real vive em `PAYMENTS.md`.

## Regras

| Regra | Valor |
|---|---|
| Mínimo por aposta | **100 KZ** (`min_match_stake()` = 100) |
| Presets do cliente | 100 · 250 · 500 · 1000 KZ (`STAKE_PRESETS`) |
| Emparelhamento | só entre `match_queue.stake` **exatamente iguais**, dentro da mesma sala |
| Pote | `2 × stake` (as duas entradas já debitadas) |
| Empate | reembolso das duas entradas (`REFUND`) |
| Saldo insuficiente | `not_enough_coins`; stake inválido | `invalid_stake`; pareamento de valores diferentes | `stake_mismatch` |
| Idade | gate 18+ validado no cliente **e** no servidor (`age_restricted`) |

## Fluxo (zero-sum)

1. **Entrar na fila** — `join_matchmaking(p_room_id, p_stake)` valida o stake
   (`>= min_match_stake()`), o saldo e a idade, e **debita a aposta** com
   `_record_settlement(null, 'LOCK', uid, -stake, 'match_stake_lock')` (escrow).
   Um utilizador só pode estar numa fila; a fila anterior é reembolsada na
   mesma transação.
2. **Pareamento** — advisory locks por utilizador e por `(sala, stake)`;
   `... for update skip locked` escolhe o adversário mais antigo **com o mesmo
   stake**. Cria `matches` com `stakes_held = true`.
3. **Cancelar/sair** — `cancel_matchmaking()` devolve exatamente a aposta
   (`REFUND` + `match_queue_cancel`).
4. **Liquidação** — `_settle_match()` só corre depois de
   `_verify_match_history()` reconstruir o histórico completo; credita o pote ao
   vencedor (`PAYOUT` `2×stake`) ou devolve as entradas em empate, e grava Elo/XP.

O cliente **nunca** escreve `profiles.coins` (RLS revogado em I19); todas as
movimentações passam por `security definer` com `service_role`.

## `result_reason`

Cada partida terminal guarda o motivo (constraint
`matches_result_reason_check`):

| Valor | Origem |
|---|---|
| `LINE` | linha de 3 completada por quem moveu |
| `REPETITION` | 3.ª ocorrência da mesma posição + jogador a jogar |
| `NO_MOVES` | adversário sem jogada legal |
| `RESIGN` | desistência (`resign_match`) |
| `TIMEOUT` | relógio esgotado (`claim_timeout`) |
| `DISCONNECT` | desconexão reportada pelo servidor |

`finish_match(match, winner, reason)` é a única porta de fim para
`RESIGN`/`TIMEOUT`/`DISCONNECT` e só é alcançável por `resign_match` e
`claim_timeout` (revogada de `anon`/`authenticated`). A Edge Function
`submit-move` deriva o motivo dos eventos do motor
(`resultReasonFromEvents`) e recusa o fim sem motivo (`result_reason_missing`);
a RPC `submit_move` faz o mesmo em SQL como fallback.

## Verificação antes de pagar

`_verify_match_history(uuid)` (apenas `service_role`) percorre
`match_moves` em ordem `seq` e confirma, a cada jogada:

- `seq` contíguo e lado coerente com o turno; jogador aderente a `p1_id`/`p2_id`;
- origem com peça do jogador, destino vazio e casas **vizinhas pelas 8 linhas**
  (`_adjacent` corrigido em 0018 — a definição antiga de 0006 aceitava
  diagonais fora das linhas);
- vitória/empate/sem-movimentos exatamente como `result_reason` diz, com
  `move_count`, `board` e `pos_counts` finais iguais aos gravados;
- partidas sem fim no tabuleiro só terminam em `RESIGN`/`TIMEOUT`/`DISCONNECT`.

Sem verificação válida **não há pagamento**: `_settle_match` levanta
`match_history_verification_failed`.

## Auditoria (`match_settlements`)

Tabela **append-only** (RLS: o jogador lê as suas linhas; escrita só
`service_role`), uma linha por evento:

| Campo | Conteúdo |
|---|---|
| `status` | `LOCK` (escrow) · `REFUND` (cancelamento/empate) · `PAYOUT` (pote) |
| `amount` | delta aplicado (negativo no LOCK) |
| `balance_before` / `balance_after` | carteira antes/depois |
| `reason` | `match_stake_lock`, `match_queue_cancel`, `match_draw_refund`, `match_pot_p1`, `match_pot_p2` |
| `verification` / `history_checked` | `APPROVED` quando a liquidação passou pela verificação do histórico |

Idempotência: índice único
`(match_id, player_id, status, reason)` — `_record_settlement` devolve sem
efeito se a chave já existir, e `_settle_match` também exige `settled = false`.
Zero-sum garantido: nenhuma função cria moedas; um saldo nunca fica negativo
(`settlement_insufficient_funds`).

## Onde se controla a aposta (cliente)

- **Gate de saldo** — `canEnterOnlineRooms(coins)` (`src/lib/online/match.ts` +
  `apps/mobile/src/lib/online/match.ts`) devolve `coins >= MIN_STAKE`. O hook
  `useFundsGate` (`src/hooks/use-funds-gate.ts` +
  `apps/mobile/src/hooks/use-funds-gate.ts`) lê o saldo local, sincroniza com o
  servidor no mount (falha → mantém o saldo local) e devolve
  `{ coins, blocked, checking }`. Com `blocked && !checking`, o globo
  (`RoomsScreen` / `rooms.tsx`), a sala da região (`RoomRegionScreen` /
  `rooms/[region].tsx`) e o lobby são substituídos por
  `InsufficientFundsPanel` ("Saldo insuficiente" + saldo atual +
  **Ir para a carteira** + **Jogar offline**); a presença (`enterRoom`) e a
  lista de salas não carregam bloqueados.
- **Web** — `RoomsScreen`: diálogo da sala com presets (`STAKE_PRESETS`),
  `proceedPlay` valida `isValidStake` + saldo antes de
  `joinQueue(room.id, selectedStake)`. `OnlineMatchScreen` mostra
  `Aposta X KZ · Pot 2X KZ`, o escrow (`stakesHeld`) e o resultado com
  `±stake`/`resultReason`.
- **Mobile** — `apps/mobile/src/app/rooms/[region].tsx`: chips de preset,
  validação de saldo no `joinQueue` (pré-sync do servidor →
  `not_enough_coins` antes do RPC) com `Alert` antes de `joinQueue`;
  `match.tsx` mostra o pote e o prémio.
- **Partilhado** — `src/lib/online/match.ts` e
  `apps/mobile/src/lib/online/match.ts`: `MIN_STAKE`, `STAKE_PRESETS`,
  `isValidStake`, `canEnterOnlineRooms`, `parseResultReason`, `potForStake`,
  `MATCH_COLUMNS` com `stakes_held`/`result_reason`, e
  `joinMatchmaking(roomId, stake)` que **valida no cliente antes de ir ao
  backend** (`invalid_stake` local). `joinQueue` (web e mobile) faz pré-sync
  do saldo do servidor e falha com `not_enough_coins` antes do RPC.

## Aplicação

```bash
# via SQL Editor do Supabase (o projeto não usa CLI local):
supabase/migrations/0018_exact_stake_wagers.sql
```

A migração é idempotente (`create or replace` / `add column if not exists` /
`on conflict`) e faz backfill de `result_reason` para partidas já terminadas.
`supabase/sql/setup-complete.sql` contém a secção `-- SECCAO:
0018_exact_stake_wagers.sql` como última definição de `_settle_match`,
`join_matchmaking`, `submit_move` e `finish_match`.

## Verificação feita

- Parser real do Postgres (`libpg_query`): **18/18 migrações** OK em SQL e
  PL/pgSQL, incluindo `0018` e `setup-complete.sql`.
- `bun run typecheck` limpo · `bun run test` **175/175** (16 ficheiros; os
  testes de `match.test.ts` cobrem stake, motivos e matchmaking) ·
  `bun run lint` 0 erros.
- Pendente (sem CLI/Docker na máquina): execução real da migração contra um
  Postgres; confirmar no SQL Editor antes de libertar em produção.
