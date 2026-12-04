# Home neon — handoff da tarefa (tela home × home.png)

Estado guardado para retomar a reestilização da tela home mobile a partir da
referência visual. **IMPLEMENTADO E VERIFICADO** (ver "Estado atual").

## Pedido original

> "para a tela home siga esta referencia home.png"
> "VAMOS CONTINUAR DEPOIS SALVE TUDO EM UM .md"

Alvo: **mobile** (`apps/mobile`) — a referência vive em
`apps/mobile/assets/images/home.png` e a app ativa em git é o mobile.
A tela web (`src/components/screens/HomeScreen.tsx`) está **fora de escopo**.

## A referência (home.png) — descrição visual

UI de jogo escura com neon verde + dourado, painéis **chanfrados (cantos
cortados em oitogonal)** com bordas neon verde a brilhar:

1. **Header** — logo `logoh.png` à esquerda; à direita botão circular do sino
   (borda neon) + pill de saldo chanfrada (ícone de moeda dourado, número +
   "KZ", botão "+" dourado).
2. **Cartão do utilizador** — painel chanfrado borda neon; avatar com coroa +
   badge de nível (ícone genérico de utilizador, NÃO inicial), "Jogador" +
   pill "Online" verde, "Nível 1 • Elo 1038", XpBar dourada ("Nível 1" /
   "455 / 750 XP").
3. **Banner do torneio** — painel chanfrado; trophy pequeno à esquerda em caixa
   dourada, eyebrow "Torneio Semanal" dourado, título display **"PRÉMIO:
   50.000 KZ"** (~30–34 branco), subtexto muted, ilustração de trophy grande
   (~80px) à direita, botão dourado chanfrado centrado em baixo "▶
   Participar agora" → `/rooms`. Manter o X de dismiss.
4. **Faixa de anúncio** — AdSlot horizontal: chanfro verde, Megaphone
   dourado, "ANÚNCIO" verde + "Google Ads" branco, ChevronRight à direita.
5. **Dois CTAs lado a lado** (~150–170 alt, chanfrados):
   - Esquerda: fundo `colors.gold`, Gamepad2, **"JOGAR ONLINE"** display
     branco, "Jogadores em tempo real", chevron → `/rooms`.
   - Direita: fundo escuro + borda neon, Bot dourado, **"JOGAR OFFLINE"**,
     "Contra a IA ou um amigo" → `/offline`.
6. **Desafio diário** — painel chanfrado borda neon; Target em círculo escuro
   com anel dourado, eyebrow **"Desafio Diário" em NEON VERDE** (hoje é
   dourado), título display, meta `{difficulty} • +200 KZ • …`, arte
   decorativa `require('@/assets/images/table/Egyptian.png')` ~110 antes do
   ChevronRight, → `/challenge`. Manter badge "Resolvido".
7. **Tab bar** — cada tab vira chanfro pequeno (cut ~8–10): ativa = borda
   verde brilhante + glow + ícone/label verdes; inativas = borda esmaecida.
   **TABS array (rotas/labels/ícones) fica byte-idêntico** — só estilo.
8. **Secções abaixo do fold** (shortcuts, Campanha/Assistir, Salas em
   destaque, stats, tutorial) — **manter todas** com as navegações
   intactas; apenas reestilizar contentores para o look chanfrado neon.

Background: manter `TiraScreen` com
`backgroundImage={require('@/assets/images/Background.png')}` (já faz match
com a referência).

## Ficheros a tocar (apenas estes, em `apps/mobile/`)

| Ficheiro | Ação |
|---|---|
| `src/components/game/NeonFrame.tsx` | **NOVO** — primitiva de painel chanfrado |
| `src/app/index.tsx` | reestilizar top-to-bottom (objeto principal) |
| `src/components/game/TabBar.tsx` | tabs chanfradas neon (só estilo) |
| `src/components/game/AdSlot.tsx` | faixa horizontal neon (único consumidor = home) |
| `src/components/game/ui.tsx` | prop opcional `frame?: 'rounded' \| 'neon'` em `BalancePill` (default `'rounded'` para não mexer no AppHeader) |

## Especificação do NeonFrame (novo)

- `react-native-svg` (15.15.4 já instalado) — polígono absolute atrás dos
  children; medir com `onLayout` → estado `{w,h}`; não renderizar SVG até
  `w > 0` (first-frame safe).
- Pontos do chanfro (corte `c`): `(c,0) (w-c,0) (w,c) (w,h-c) (w-c,h) (c,h) (0,h-c) (0,c)`.
- Props: `children`, `cut` (default ~14), `borderColor` (default `'#2DFF7E'`),
  `fill` (default `'rgba(5,12,8,0.88)'`), `strokeWidth` (default 2), `glow`
  (boolean → camadas extra de stroke baixa opacidade), `style`, `contentStyle`,
  `onPress?`, `accessibilityRole?`, `accessibilityLabel?`.
- Padding do conteúdo ≥ `cut` para o texto não tocar na diagonal.

## Tokens e referências de código (já mapeados)

- Tokens: `@/theme` re-exporta `@tira/design-tokens` — `colors` (bg, surface,
  surfaceAlt, card, gold, p1, p2, text, textMuted, border…), `radii`,
  `spacing` (grid 4), `typography` (`fontFamily.display = 'Bebas Neue'`,
  `body = 'Inter'`; fontSize base 18px).
- Neon verde: const local `'#2DFF7E'` (usa-se já em
  `ArenaBackground.tsx` com `#45FF95`, `#F5B426` dourado). **Não** adicionar
  tokens a `packages/design-tokens` (design system: gold é o único acento;
  verde p1 é semântico das peças).
- Existe `src/components/game/neon.ts` (NEON/TONE) — paleta partilhada da
  **arena/jogo**; pode ser usada como referência de valores mas não é nossa.
- Primitivas: `GameButton` (não chanfra — para o botão do torneio, Pressable
  dentro de NeonFrame fill gold + `playSound('click')` de `@/lib/sound`),
  `GameCard`, `LevelAvatar` (props `level/size/isTop/online`; sem `name` →
  ícone User), `XpBar` (já dourado), `BalancePill`, `SectionTitle`.
- Navegação: `router.push` do expo-router (não há store `useApp` no mobile).
- i18n: `index.tsx` usa strings PT hardcodadas — **manter**; TabBar usa
  `useT()` — manter.
- Ícones: `lucide-react-native`.

## Restrições (MUST NOT)

- Não tocar fora de `apps/mobile/` (nada no web `src/`, nada em `packages/`).
- Não apagar/reordenar secções; não mudar rotas nem keys i18n; TABS intacto.
- Sem novas dependências; sem `as any`/`@ts-ignore`; não silenciar lint.
- Não reestilizar outros ecrãs (AppHeader etc.).
- Não criar outros .md; não correr `expo start` (máquina 6,4 GB RAM).
- Corrigir só erros que a nossa mudança introduza.

## Verificação obrigatória (antes de declarar feito)

```powershell
# workdir: C:\Users\Noturno\Desktop\DEV\TCM\apps\mobile
npx tsc --noEmit     # tem de sair limpo
npx expo lint        # tem de sair limpo
```

Depois: revisão visual do diff contra `home.png` (header, cartão utilizador,
torneio, anúncio, CTAs, desafio diário, tab bar) e reportar desvios.

## Estado atual (última verificação)

- [x] `NeonFrame.tsx` — criado (`apps/mobile/src/components/game/NeonFrame.tsx`,
      144 linhas): polígono rn-svg absolute via `onLayout`, first-frame safe,
      glow com viewport expandido + `overflow: 'visible'`, props conforme spec.
- [x] `index.tsx` — reestilizado (385 linhas no diff): header (logo 156×52,
      sino neon circular, `BalancePill frame="neon"`), cartão utilizador
      (NeonFrame cut 14 glow, `LevelAvatar` lg/isTop sem name), banner torneio
      (NeonFrame borda dourada, Trophy 80, display 30, botão dourado
      Play+`playSound('click')` → `/rooms`, X dismiss mantido), CTAs
      (gold/Gamepad2 → `/rooms`, escuro+Bot → `/offline`, height 160),
      desafio diário (eyebrow verde, `Egyptian.png` 110×90, → `/challenge`),
      atalhos/FeatureCards/salas/estatísticas em NeonFrame dim; gate
      `totalMatches < 3` intacto; strings PT hardcoded mantidas.
- [x] `AdSlot.tsx` — faixa horizontal neon (cut 10, Megaphone dourado,
      "Anúncio" verde uppercase, "Google Ads" branco, ChevronRight); API e
      HEIGHTS preservados.
- [x] `ui.tsx` — `BalancePill` com `frame?: 'rounded' | 'neon'` (default
      'rounded' = caminho AppHeader byte-idêntico).
- [x] `TabBar.tsx` — tabs chanfradas cut 8 (ativa: borda #2DFF7E + glow +
      ícone/label verdes; inativa: borda esmaecida). `TABS` byte-idêntico;
      diffs pré-existentes (`useIsFocused`, `router.navigate`) mantidos.
- [x] typecheck — limpo (`node node_modules/typescript/bin/tsc --noEmit`;
      o `npx tsc` do projeto resolve para o pacote-decoy `tsc`).
- [x] lint — `npx expo lint` exit 0: **0 erros**, 4 warnings pré-existentes
      em ficheiros que não tocámos (`themed-view.tsx`, `matchLogic.ts`,
      `tournaments.ts`).
- [x] revisão de fidelidade — `look_at` falhou 2× por timeout; substituído por
      agente multimodal que leu `home.png` de forma independente (inventário
      secção-a-secção + 7 perguntas de precisão). Desvios encontrados e
      corrigidos:
      1. CTA "JOGAR ONLINE": título/subtítulo brancos sobre dourado →
         `primaryForeground` (escuro), subtítulo com opacity 0.85.
      2. Banner torneio: glow dourado → `glowColor` verde no NeonFrame (stroke
         dourada + bloom verde, como no mock).
      3. Trophy pequeno do banner: caixa 48×48 com fundo gold12 removida →
         `Trophy size={32}` direto sobre o fill (const `alphaGold12` removida).
      4. Desafio diário:anel do círculo gold → verde neon (alvo continua gold).
      5. CTA "JOGAR OFFLINE": subtítulo `textMuted` → branco.
      6. TabBar: labels passam a brancas sempre; ícones inativos passam a
         gold (ativos continuam verde); losango verde 9×9 rotado 45° acima da
         tab ativa (`top:-4`, `left:50%`); `paddingTop` 4→6 para o losango.
      7. NeonFrame: nova prop opcional `glowColor` (default = `borderColor`).
  Re-verificado: `tsc --noEmit` exit 0 + `expo lint` exit 0 (0 erros; 4
  warnings pré-existentes em ficheiros não tocados).
- Decisões de NÃO alterar (desvios aceites): X de dismiss do banner mantido
  (funcionalidade > píxeis; o mock não o mostra); badge do sino mantido
  (lógica dinâmica); ícone `Bot` mantido (leitura do mock ambígua:
  briefcase vs bot; era o original); arte de fundo dos CTAs (silhuetas/robot)
  e colchetes dourados do cartão sem assets disponíveis; largura do logo 156
  mantida (proporção 0.28 do mock confirma a escala usada na spec).

Escopo: só os 5 ficheiros acima + este `.md`. Resto do `git status` é
trabalho pré-existente de outros ecrãs/shop/appearance — não tocar.

## Prompt de retoma (colar num task visual-engineering)

Usar como fonte de verdade este ficheiro + ler primeiro
`apps/mobile/assets/images/home.png`. Spec completa: secção "A referência"
+ "Ficheros a tocar" + "Especificação do NeonFrame" + "Restrições" +
"Verificação" acima. Categorias: `visual-engineering`, skill `frontend`.
