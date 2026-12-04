# Neon — handoff para estilizar as restantes telas mobile

Estado guardado para estender a reestilização neon (feita e aceite na home) às
outras telas de `apps/mobile`. **Nada foi implementado ainda** (ver "Estado
atual").

## Pedido original

> "ficou bom, mais crie um md para fazer o mesmo nas outras telas"
> "certo isso mesmo"

Rodada 1 (home) aceite pelo utilizador ("ficou bom"). Este ficheiro é o plano
para as restantes telas.

## Fontes de verdade

1. `apps/mobile/assets/images/home.png` — **único mock**. As outras telas não
   têm mock: aplica-se a **língua visual** do mock (chanfros, neon verde,
   dourado, glow), não cópia pixel-a-pixel.
2. `docs/HOME-NEON-REBUILD.md` — spec da rodada home + lições de fidelidade.
3. `apps/mobile/src/components/game/NeonFrame.tsx` — primitiva chanfrada
   (props: `cut`, `borderColor`, `glowColor`, `fill`, `strokeWidth`, `glow`,
   `style`, `contentStyle`, `onPress?`, `accessibilityRole?`,
   `accessibilityLabel?`; first-frame safe; glow com viewport expandido).
4. `apps/mobile/src/components/game/neon.ts` — paleta NEON/TONE de outro
   trabalho em curso; **só referência, não modificar**.

## O que já está feito (rodada home — não refazer)

- `NeonFrame.tsx` (novo), `index.tsx`, `AdSlot.tsx`, `TabBar.tsx`,
  `ui.tsx` (`BalancePill` com `frame?: 'rounded' | 'neon'`).
- Fidelidade verificada contra `home.png` (7 desvios corrigidos — checklist
  na secção "Lição de fidelidade").
- `tsc --noEmit` + `expo lint` limpos (0 erros; 4 warnings pré-existentes em
  ficheiros não tocados: `themed-view.tsx`, `matchLogic.ts`, `tournaments.ts`).

## Estratégia — ordem de execução

**Princípio: mudar primitivas partilhadas primeiro** — 5 ficheiros de
componentes mudam o aspeto de ~27 ecrãs de uma vez. Depois, ajustes pontuais
por ecrã. Não substituir `GameCard` por `NeonFrame` ecrã a ecrã (foi o método
da home porque lá houve reestruturação de secções; aqui as telas são listas/
cartéis padrão).

### Fase 0 — primitivas partilhadas (maior alavanca)

| Ficheiro | Mudança |
|---|---|
| `components/game/NeonFrame.tsx` | Acrescentar prop opcional `disabled?: boolean` (opacity 0.4, bloqueia `onPress` e `accessibilityState.disabled`) — necessário para converter GameButton/TiraButton. |
| `components/game/ui.tsx` | `GameCard` → render interno com `NeonFrame` (`cut={12}`, `fill={colors.card}`): `glow={null}` → `borderColor` NEON_DIM sem glow; `glow` `'gold'\|'p1'\|'p2'` → `borderColor` = `colors[glow]` + `glow`. `GameButton` → contentor `NeonFrame` (`cut={10}`), mantendo: altura 48 (`spacing[12]`), `paddingHorizontal spacing[6]`, mapa `VARIANT` (semântica de cores intacta), `playSound('click')`, `disabled`, `textStyle`, layout centrado. |
| `components/tira/TiraCard.tsx` | Idem `GameCard` (`cut={12}`, `fill={colors.card}`). |
| `components/tira/TiraButton.tsx` | Idem `GameButton` (`cut={10}`), mantendo `VARIANTS` e comportamento. |
| `components/game/AppHeader.tsx` | `BalancePill` → `frame="neon"`; botões trás/sino/definições → círculos neon (48×48, `radii.pill`, fundo `rgba(5,12,8,0.88)`, border 2 `#2DFF7E`, pressed `rgba(45,255,120,0.14)` — copiar do sino da home); `borderBottomColor` → NEON_DIM. |

Efeito propagado automático (não editar à mão, só verificar):
`TiraScreen` (usa AppHeader → todos os ecrãs tira), as sheets
`AgeGateSheet`/`ConfirmSheet`/`EmptyState` (TiraCard/TiraButton),
`ShopItemCard` (GameCard/GameButton), e os `GameButton` restantes da home
(`index.tsx`×5 — "Entrar" etc.). **A Fase 0 altera visualmente a home** —
esperado e desejável; re-verificar a home ao fim da Fase 0.

Cuidado conhecido: `GameCard` atual tem `overflow: 'hidden'` — `NeonFrame` não
clipa conteúdo (o polígono fica atrás dos children). Ecrãs com imagens/
headers full-bleed dentro de `GameCard` podem sangrar nos cantos chanfrados;
se acontecer, mover o clip para um `View` interno desse ecrã.

### Fase 1 — ecrãs das tabs (visíveis com a TabBar já neon)

`rooms.tsx` (TiraCard×9), `rankings.tsx` (GameCard×7),
`achievements.tsx` (GameCard×5), `profile.tsx` (GameCard×17,
GameButton×11).

### Fase 2 — ecrãs secundários mais usados

`wallet`, `tournament` (GameCard×23, GameButton×31 — o maior), `offline`,
`settings`, `stats`, `notifications`, `friends`, `challenge`, `campaign`,
`deposit`, `share`, `about`.

### Fase 3 — onboarding/auth

`welcome`, `auth`, `tutorial`, `how-to-play`.

### Fase 4 — ecrãs de jogo (ADIAR)

`game`, `match`, `tournament-play`, `campaign-play`, `replay`, `watch` +
`GameOverOverlay`/`Board`/peças. **Antes de tocar**: correr `git status` —
existem ficheiros untracked de trabalho paralelo em curso (`neon.ts`,
`ActionFan.tsx`, `RobotAvatar.tsx`, `GameOverOverlay.tsx`, `shop/`,
`appearance/`). Não editar esses ficheiros; coordenar numa fase posterior.
Na dúvida, deixar tudo isto para o fim.

## Inventário — uso de primitivas por ecrã

Família **Game** (`ui.tsx`): about (7C/5B), achievements (5C), admin (5C/3B),
campaign (7C), campaign-play (7C/7B), deposit (9C/23B), friends (11C/5B),
notifications (5C), offline (19C/3B), profile (17C/11B), rankings (7C),
settings (17C/5B), stats (21C/3B), tournament (23C/31B), tournament-play
(5C/5B), tutorial (3C/7B), wallet (13C/7B), watch (7C/13B), welcome (5B),
game (GameStat×1). `C`=GameCard, `B`=GameButton.

Família **Tira** (`components/tira/`): auth (5T/11B), challenge (7T/9B),
how-to-play (5T/3B), lightning (13T/13B), match (7T/9B), replay (9T/11B),
rooms (9T/5B), share (7T/5B). `T`=TiraCard, `B`=TiraButton.

Prontos (não tocar): `TabBar`, `AdSlot`, `BalancePill`, `NeonFrame`,
`LevelAvatar`, `XpBar`, `SectionTitle` (texto — mantém).

## Língua visual (extrato da rodada home)

- **Verde neon**: `#2DFF7E` — const local `NEON_GREEN` no ficheiro (padrão
  estabelecido em `index.tsx`/`TabBar`/`AdSlot`). Dim secundário:
  `rgba(45,255,120,0.35)`; dim tabs: `rgba(45,255,120,0.30)`.
- **Dourado**: `colors.gold` — só acentos (CTAs, prémios, ícones). **Nunca
  texto claro sobre dourado**: usar `colors.primaryForeground` (escuro).
- **Fill de painel**: `rgba(5,12,8,0.88)` (NeonFrame default). Tabs: ativa
  `rgba(5,12,8,0.92)` / inativa `rgba(5,12,8,0.55)`.
- **Cut**: 16 banner hero, 14 painéis/CTAs principais, 12 cartões secundários,
  10 pills/botões pequenos, 8 tabs.
- **Stroke**: 2 (destaque/ativa), 1 (dim/inativa).
- **Glow**: só em destaque (hero, tab ativa, CTA principal); secundários sem.
- **`glowColor`** pode diferir de `borderColor` (banner da home: stroke
  dourado + bloom verde).
- **Tipografia**: display (Bebas) em títulos hero; `numberOfLines={1}` +
  `adjustsFontSizeToFit` quando o texto pode transbordar.
- **Genuinamente redondos mantêm-se**: pills, avatares, Online dot, XP bar,
  sino circular, moeda/botão "+", badges.

### Lição de fidelidade (checklist das 7 correções da rodada home)

1. Texto sobre fundo dourado = escuro (`primaryForeground`), nunca branco.
2. Subtítulo de CTA sobre fundo escuro = branco quando o mock mostra branco
   (não assumir `textMuted`).
3. `glowColor` para bloom diferente da stroke.
4. Sem caixas decorativas atrás de ícones a menos que o mock as mostre.
5. Tabs/estados: labels brancas sempre; ícone inativo = gold, ativo = verde;
   marcador (losango) só no estado ativo.
6. Overlays funcionais (X de dismiss, badge de notificações) mantêm-se mesmo
   o mock não os mostrar — funcionalidade > píxeis.
7. Arte de fundo (silhuetas, robots) e colchetes dourados do mock: só com
   assets disponíveis; registar como desvio aceite, não inventar arte.

## Restrições (iguais à rodada home)

- Mobile only: nada fora de `apps/mobile/` (sem `src/` web, sem `packages/`).
- Não mudar rotas, keys i18n, array `TABS`, nem lógica de stores/navegação.
- Manter TODA a funcionalidade (onPress, sounds, badges, gates, estados).
- Strings PT hardcoded nos ecrãs mantêm-se (não converter para `useT()`).
- Sem novas dependências; sem `as any`/`@ts-ignore`; não silenciar lint.
- Não apagar/reordenar secções de ecrãs.
- Não criar mais `.md` sem pedido do utilizador.
- Não correr `expo start` (máquina 6,4 GB RAM).
- Não editar os ficheiros untracked de trabalho paralelo (Fase 4).
- Corrigir só erros que a nossa mudança introduza.

## Verificação obrigatória (por lote)

```powershell
# workdir: C:\Users\Noturno\Desktop\DEV\TCM\apps\mobile
node ..\..\node_modules\typescript\bin\tsc --noEmit   # tem de sair limpo
npx expo lint                                          # exit 0
```

**Quirks da máquina**: `npx tsc` resolve para o pacote-decoy `tsc` (imprime
"This is not the tsc command you are looking for") — usar sempre o binário
local acima. `look_at` em `home.png` dá timeout (2×) — para verificação
visual, usar agente `multimodal-looker` com pergunta específica.

Lint de referência: 0 erros + 4 warnings pré-existentes nos ficheiros
acima — não contar como regressão. Só erros novos em ficheiros alterados são
nossos.

Ritmo: Fase 0 completa → tsc+lint → re-verificar home visualmente → lotes de
4–6 ecrãs das Fases 1–3 → tsc+lint por lote.

## Estado atual

- [ ] Fase 0 — primitivas: nada alterado
- [ ] Fase 1 — tabs: nada alterado
- [ ] Fase 2 — secundários: nada alterado
- [ ] Fase 3 — onboarding: nada alterado
- [ ] Fase 4 — jogo: adiado (ver conflito de trabalho paralelo)

## Prompt de retoma (colar num task)

> Estende a reestilização neon da home às outras telas mobile seguindo
> `docs/SCREENS-NEON-REBUILD.md` como fonte de verdade. Lê primeiro: este
> ficheiro, `docs/HOME-NEON-REBUILD.md`, `NeonFrame.tsx` e a imagem
> `home.png`. Começa pela Fase 0 (primitivas partilhadas), corre
> `node ..\..\node_modules\typescript\bin\tsc --noEmit` + `npx expo lint`
> em `apps/mobile`, avança por fases com verificação por lote. Não toques na
> Fase 4 sem correr `git status` primeiro. Categorias sugeridas:
> `visual-engineering` com skill `frontend`.
