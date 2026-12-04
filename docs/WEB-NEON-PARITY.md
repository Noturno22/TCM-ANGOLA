# Web neon - handoff da paridade com o mobile

Estado guardado para retomar a aproximação da app web ao look da home mobile.
Data: 2026-11-27.

## Pedido original

> "web precisa ser exatamente igual ao mobile"
> "sim isso mesmo"

Interpretacao adotada: shell, home, navegacao e primitivas visuais da web devem
usar a mesma lingua visual do app Expo: verde neon `#2DFF7E`, dourado, paineis
chanfrados, brilho controlado, fundo `Background.png` e arte `Egyptian.png`.

## Escopo implementado

Implementado e verificado nesta rodada:

- primitiva `NeonFrame` na web;
- `GameButton`, `GameCard`, `BalancePill` adaptados a `NeonFrame`;
- home web reestruturada na ordem da home mobile;
- `TabBar`, `AppHeader`, `AdSlot` e shell da pagina adaptados;
- assets mobile copiados para `public/images/`.

Nao verificado individualmente nesta rodada: as outras telas/web (27+ ecras).
Elas herdam as primitivas alteradas, mas nao foram comparadas uma a uma contra
os ecras mobile. Se o pedido "exatamente igual" incluir todas as telas, essa e a
proxima fase.

## Fontes de verdade

- `apps/mobile/src/app/index.tsx` - ordem e conteudo da home mobile.
- `apps/mobile/src/components/game/NeonFrame.tsx` - primitiva chanfrada mobile.
- `apps/mobile/src/components/game/TabBar.tsx` - navegacao com losango ativo.
- `apps/mobile/src/components/game/AdSlot.tsx` - faixa de anuncio.
- `packages/design-tokens/src/index.ts` - tokens partilhados.
- `docs/HOME-NEON-REBUILD.md` - spec da rodada home mobile.
- `docs/SCREENS-NEON-REBUILD.md` - plano para as restantes telas mobile.
- `docs/design/mockups.png` e `docs/design/mockup-promo.png` - referencias
  visuais.

## Ficheiros alterados

| Ficheiro | Mudanca |
|---|---|
| `src/components/game/NeonFrame.tsx` | Nova primitiva web com moldura octogonal, glow, fill e prop `onClick`. |
| `src/app/globals.css` | Tokens `--neon*`, classes `.neon-frame`, `.neon-frame--glow` e `.neon-frame__inner` com `clip-path`. |
| `src/components/game/ui.tsx` | `GameButton` reescrito sem hack de evento; `GameCard` com props explicitas; `BalancePill` com `frame: 'rounded' | 'neon'`. |
| `src/components/screens/HomeScreen.tsx` | Home web reescrita: header, cartao do jogador, torneio, anuncio, CTAs, desafio diario, atalhos, campanha, espectador, salas, estatisticas e tutorial. |
| `src/components/game/TabBar.tsx` | Cinco tabs reais com chanfro neon e marked diamond na tab ativa; `max-w-[420px]`. |
| `src/components/game/AppHeader.tsx` | Header partilhado limitado a `max-w-[420px]`, botoes circulares e `BalancePill frame="neon"`. |
| `src/components/game/AdSlot.tsx` | Slots `banner-top`, `banner-inline`, `square` e `responsive` com `NeonFrame` e `Megaphone`. |
| `src/app/page.tsx` | Root `relative min-h-screen-safe overflow-x-hidden`, fundo fixo `/images/Background.png` com `opacity-40`, `main` com `max-w-[420px]`. |
| `public/images/Background.png` | Copiado de `apps/mobile/assets/images/Background.png`. |
| `public/images/logoh.png` | Copiado de `apps/mobile/assets/images/logoh.png`. |
| `public/images/table/Egyptian.png` | Copiado de `apps/mobile/assets/images/table/Egyptian.png`. |

## Contrato do NeonFrame

`NeonFrameProps` estende
`Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'className' | 'style' | 'onClick'>`.

Props proprias: `children`, `cut`, `pad`, `borderColor`, `glowColor`, `fill`,
`strokeWidth`, `glow`, `className`, `style`, `contentClassName`,
`'data-testid'` e `onClick?: React.MouseEventHandler<HTMLButtonElement>`.

Comportamento:

- renderiza `<button>` quando existe `onClick`, senao `<div>`;
- variaveis CSS: `--neon-cut`, `--neon-stroke`, `--neon-pad`, `--neon-border`,
  `--neon-frame-fill`, `--neon-glow`;
- defaults visuais: cut 14, pad 14, stroke 2, borda `#2DFF7E`, fill
  `rgba(5, 12, 8, 0.88)`;
- `GameButton` usa `onClick={(event) => { if (disabled) return; playSound('click'); onClick?.(event); }}`;
- `BalancePill` mantem `rounded` por default para nao alterar outros headers.

## Tokens e layout

- `--neon: #2DFF7E`
- `--neon-dim: rgba(45, 255, 120, 0.35)`
- `--neon-quiet: rgba(45, 255, 120, 0.20)`
- `--neon-fill: rgba(5, 12, 8, 0.88)`
- Largura util da web: `max-w-[420px]`, centrada.
- Fundo: `/images/Background.png`, `position: fixed`, `z-0`, `opacity-40`.
- Home: logo `logoh.png`, sino, saldo neon, cartao do jogador, banner
  `PRÉMIO: 50.000 KZ`, `ANÚNCIO / Google Ads`, `JOGAR ONLINE`,
  `JOGAR OFFLINE`, `DESAFIO DIÁRIO - Linha do Meio`, atalhos, `Campanha`,
  `Assistir IA vs IA`, salas em destaque, estatisticas e tutorial.
- Tab bar: `Inicio`, `Salas`, `Rankings`, `Prémios`, `Perfil`.

## Verificacao

Comandos corridos na raiz `C:\Users\Noturno\Desktop\DEV\TCM`:

```powershell
bun run typecheck
bun run lint
bun run build
bun run start
```

Resultados:

- `bun run typecheck`: passou sem erros.
- `bun run lint`: 0 erros; 6 warnings pre-existentes em `packages/ai` e
  `packages/engine`.
- `bun run build`: `✓ Compiled successfully in 74s`, 7 paginas estaticas
  geradas.
- Servidor de QA: `bun run start`, PID `15668`, `HTTP 200` em
  `http://localhost:3000`.
- Logs: `C:\Users\Noturno\AppData\Local\Temp\opencode\tcm-web-start.out.log` e
  `C:\Users\Noturno\AppData\Local\Temp\opencode\tcm-web-start.err.log`.

Validacao Playwright com metricas moveis reais:

```js
const session = await page.context().newCDPSession(page);
await session.send('Emulation.setDeviceMetricsOverride', {
  width: 390,
  height: 844,
  deviceScaleFactor: 1,
  mobile: true,
});
```

Medicoes finais na home:

- `innerWidth: 390`, `devicePixelRatio: 1`;
- `document.documentElement.scrollWidth: 390`, `document.body.scrollWidth: 390`;
- `main`: largura `390`, `left: 0`, `maxWidth: 420px`;
- `nav`: largura `390`, 5 tabs;
- 28 elementos `.neon-frame`;
- titulo da pagina: `Tira o Cocó do Meio — Jogo de Estratégia Angolano`;
- console: 0 erros e 0 warnings;
- assets: `/images/Background.png`, `/images/logoh.png` e
  `/images/table/Egyptian.png` com HTTP 200.

Evidencias:

- `./web-home-390-final.png` - screenshot final da home a 390px.
- `./web-home-390.png` - screenshot anterior.
- `.playwright-mcp\page-2026-11-27T19-03-53-025Z.yml` - snapshot inicial.

## Notas de QA

- O `browser_resize` simples reportou `innerWidth: 433` por causa de DPR
  diferente de 1; a medicao valida so foi obtida com
  `Emulation.setDeviceMetricsOverride`.
- O clique em `Continuar como convidado` foi intermitentemente interceptado por
  `Entrar` no Playwright durante a animacao de entrada. O handler real foi
  exercido via clique DOM e chegou a home. Nao foi feita alteracao de codigo
  para esse comportamento.
- Nao foi possivel inspecionar imagens diretamente neste ambiente:
  `ERROR: Cannot read image (this model does not support image input).`
  `look_at` com `shot-home.png`, `docs\design\mockups.png` e
  `docs\design\mockup-promo.png` expirou. A comparacao final usou medicoes DOM,
  ordem das seccoes, tokens CSS e respostas HTTP dos assets.

## Estado operacional

- Nenhum agente de review ativo; nao houve aprovacao formal de `momus`/`oracle`.
- Current Agent: implementacao e verificacao direta.
- Agentes/tarefas anteriores cancelados: `bg_ef7ae0f0`, `bg_cd4f35b4`,
  `bg_d68fc64f`, `bg_2df917c0`, `bg_db0f8c45`.
- Nenhum commit feito. O `git status` ja estava sujo antes desta tarefa; nao
  reverter alteracoes pre-existentes.

## Proximos passos

1. Confirmar com o utilizador se "exatamente igual ao mobile" inclui todas as
   telas web, nao apenas shell/home.
2. Se sim, aplicar a lingua visual neon e a ordem/conteudo mobile tela a tela,
   usando `docs/SCREENS-NEON-REBUILD.md` como guia e validando por lote.
3. Re-verificar o clique de convidado em browser real, sem animacao em curso,
   se esse fluxo for considerado bloqueante.

## Prompt de retoma

> Continuar a paridade web/mobile usando `docs/WEB-NEON-PARITY.md` como fonte
> de verdade. Ler tambem `apps/mobile/src/app/index.tsx`,
> `apps/mobile/src/components/game/NeonFrame.tsx`, `docs/HOME-NEON-REBUILD.md`
> e `docs/SCREENS-NEON-REBUILD.md`. Na duvida sobre o escopo, perguntar se
> todas as telas web devem ser convertidas antes de editar. Nao reverter o
> working tree pre-existente e nao fazer commit sem pedido explicito.
