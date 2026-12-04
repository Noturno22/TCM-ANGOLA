# Handoff — Paridade Web ↔ Mobile (Game / Settings / Rooms)

## Objetivo
Fazer as telas web de **jogo**, **configurações** e **salas/rooms** ficarem **exatamente iguais** às do mobile. O mobile é a fonte de verdade visual para estes 3 ecrãs.

- Repositório: `C:\Users\Noturno\Desktop\DEV\TCM`
- Web: Next.js 16, rota única `/`, navegação por Zustand (`src/store/app.ts`), renderização em `src/app/page.tsx`.
- Mobile: Expo Router (`apps/mobile/src/app/*`).
- Pedido original do usuário: _"tela game web deve ser igualzinha a do mobile a tela de configuracãodo game tabém , rooms também"_.

## Estado atual — implementado nesta sessão
Nenhum commit foi feito. Nenhum ficheiro mobile foi alterado de propósito nesta sessão. A árvore já estava sujeita a muchas alterações preexistentes (`M`/`D` em vários ficheiros) — **não fazer revert** sem confirmar.

### 1. Jogo (`GameScreen`)
Ficheiros alterados/criados:
- `src/components/screens/GameScreen.tsx` — reescrito (756 linhas) com header estilo mobile, stats inline, banner hexagonal, pedestal do tabuleiro, tabuleiro direto na arena, `ActionFan` no header, overlay de fim de jogo, `AlertDialog` para desistir/sair e timeout com jogada legal aleatória.
- `src/components/game/ActionFan.tsx` — novo menu flutuante web (API: `items`, `placement`, `topInset`, `bottomInset`, `reduceMotion`). No game é usado com `placement="header"` e `topInset={8}` (`GameScreen.tsx:298`).
- `src/components/game/GameOverOverlay.tsx` — novo overlay com stats, recompensas XP/Elo/KZ, level-up, conquista, tabuleiro final, nota e ações.
- `src/components/game/neon.ts` — nova paleta `NEON` / `TONE` (`#2DFF7E`, `#FF3B3B`, `#F5B426` etc.).
- `src/store/game.ts` — novo campo `lastResult`; captura snapshot do perfil antes/depois de `recordMatch` para calcular deltas. **Não foi alterada a assinatura de `useProfile.recordMatch`**.

Pontos-chave:
- `GameScreen.tsx:181` header: back 44px, `modeLabel · dificuldade`, stats Trophy/History/Eye, spacer 44px.
- `GameScreen.tsx:550` `BoardPedestal`: glow radial SVG animado (framer-motion).
- `GameScreen.tsx:617` `FinalOverlay`: usa `lastResult` para recompensas; `practice` não regista resultado (`lastResult = null`).
- Timeout: `handleTimeout` (`GameScreen.tsx:96`) escolhe movimento legal aleatório em vez de forfeit.
- Foram removidos os comentários temporários `/* memo removed */`.

### 2. Configurações (`SettingsScreen`)
Ficheiros alterados/criados:
- `src/components/screens/SettingsScreen.tsx` — reescrito (494 linhas): Conta, Apariência (3 toggles + Modo claro + card "Tabuleiro e peças"), Som e Háptico, Inteligência Artificial com controlador `+/-` próprio, Idioma com modal custom, Administração, Ajuda e Informação, Sair/Reiniciar e versão.
- `src/components/appearance/AppearancePicker.tsx` — novo picker com cards 92px, miniatura 52px, seleção dourada e cadeado em skins premium não possuídas.
- `src/lib/boardSkins.ts` — catálogos `BOARD_SKINS` / `PIECE_SKINS`, ids legacy, preços e tiers.
- `src/store/appearance.ts` — store Zustand persistente (`tira:appearance`, version 2), com `setBoardSkin`, `setPieceSkin`, `ownSkin` e migração de ids antigos.
- `src/store/settings.ts` — campo `notificationsEnabled` (default `true`).
- `public/images/` — 6 tabuleiros/thumbs, 2 peças free e 16 premium copiados dos assets do mobile.

Correções funcionais:
- Logout chama `useAuth.getState().signOut()` e navega para `welcome` (equivalente ao `/auth` do mobile).
- Elo e notificações passaram a ser reativos ao store.
- Reiniciar progresso mantém confirmação existente.

### 3. Salas (`Rooms` / `RoomRegion`)
Ficheiros alterados/criados:
- `src/components/screens/RoomsScreen.tsx` — substituído por layout mobile: `NeonFrame` de estatísticas, globo centrado, legenda (vermelho 30+, verde 12+, branco <12), rodapé e aviso "em breve" sem Supabase. Sem lista de salas/chat antigos neste ecrã.
- `src/components/rooms/GlobeMap.tsx` — globo portado via iframe `srcDoc` com `sandbox="allow-scripts"`; mesmos eventos `globe:hover` / `globe:location` via `postMessage` e tooltip.
- `src/lib/rooms/globeSvg.ts` — SVG do globo portado do mobile.
- `src/lib/rooms/regions.ts` e `src/lib/rooms/matchmaking.ts` — port web dos dados/funções do mobile (`REGIONS`, `getRegion`, `onlineForRegion`, `regionForRoomId`, `totalOnline`, rating band, roster, etc.).
- `src/components/screens/RoomRegionScreen.tsx` — novo ecrã da região (card regional, roster Elo, aposta, salas, torneios, Torneio Semanal, `AgeGateDialog`), usando stores web existentes.
- `src/store/app.ts` — nova screen `room-region`, estado `regionId` e ação `openRegion(id)`.
- `src/app/page.tsx` — render da nova screen; header global mantido; tab bar só em `rooms`.

## Verificação executada
- `bun run typecheck` — **PASSOU**.
- `bun run lint` — **0 erros**; 6 warnings preexistentes em `packages/ai` e `packages/engine` (`@typescript-eslint/no-unused-vars`).
- `bun run test` — **16 ficheiros / 175 testes PASSARAM**.
- `bun run build` — **bloqueado** por `EBUSY: resource busy or locked, rmdir '...\.next\standalone'`. Causa provável: servidor de desenvolvimento já em execução na porta 3000 (PID 7904, iniciado às 01:19). `Invoke-WebRequest http://localhost:3000` respondeu `STATUS=200`.
- Ferramenta Playwright da sessão ficou a dar `MCP error -32001: Request timed out` ao tentar `resize`/`navigate`; não foi possível fazer QA visual via browser nesta sessão.

## Divergências conhecidas / pendências
1. **QA visual pendente**: comparar os 3 ecrãs web com o mobile a 390x844 (usar prints do mobile ou `scripts/visual-compare/run-compare.ps1`). O dev server já está na porta 3000; alternatively parar o PID 7904 e correr `bun run build`.
2. **Board do jogo**: mantido o `Board` web existente (SVG/imagens) em vez do componente React Native do mobile; o layout está alinhado, mas pequenas diferenças de desenho/animação podem existir.
3. **Pedestal**: implementado em SVG/CSS; confirmar se o tamanho/posicionamento coincide com o `BoardPedestal` do mobile em vários larguras.
4. **CocoDoMeioPopup**: mantida a versão web existente.
5. **Recompensas**: só aparecem quando `lastResult` existe; em `practice` ficam ausentes (igual ao comportamento do mobile).
6. **AppearancePicker**: funcional para selecionar skins, mas **não está ligado ao `Board` da web**. Se for necessário, ligar `useAppearance` em `src/components/game/Board.tsx` (equivalente ao `useBoardSkin` do mobile).
7. **Atraso da IA**: segue `settings.aiThinkingDelay` do store web (default 650ms → mostra `0.7s`), não foi forçado para `0.8s` do mobile.
8. **CountryArt**: na região foi substituído por emoji de bandeira; se quiser exatidão, copiar os SVG/png de `apps/mobile/src/components/rooms/CountryArt.tsx` + assets para `public/images/` e usar `next/image`.
9. **Alertas do mobile**: viraram `toast`/navegação direta na web; chat antigo da sala web não foi portado (a fonte de verdade é o mobile).
10. **Globo**: porta via iframe com `postMessage`; confirmar que hover/clique funciona no browser real e que o tooltip aparece.

## Comandos úteis para continuar
```powershell
# Web
bun run typecheck
bun run lint
bun run test
bun run build          # depois de parar o dev server / liberar .next\standalone
bun run dev            # porta 3000

# Mobile (quando necessário)
cd apps/mobile
bunx tsc --noEmit
bunx expo lint
powershell -File scripts/visual-compare/run-compare.ps1
```

## Como retomar noutro chat
Copiar este ficheiro para o contexto e dizer:

> Continua a partir de `docs/WEB-PARITY-HANDOFF.md`. Faz QA visual dos 3 ecrãs a 390x844, corrige as divergências listadas, liga o `AppearancePicker` ao `Board` se necessário, corre typecheck/lint/test/build e não faças commit.

## Referências
- `docs/WEB-NEON-PARITY.md` — histórico da aproximação visual web → mobile.
- `docs/PARITY-REMAINING.md` — histórico e comandos de verificação (mais antigo; mobile seguia a web nessa altura).
- `apps/mobile/src/app/game.tsx`, `apps/mobile/src/app/settings.tsx`, `apps/mobile/src/app/rooms.tsx`, `apps/mobile/src/app/rooms/[region].tsx` — fontes de verdade visuais.
