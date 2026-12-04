# HANDOFF — Login (email/Google) + jogo online no app mobile

> Estado: **implementado (código) em 2026-11-30**; falta validar o fluxo real
> (login Google e matchmaking com 2 contas) e acrescentar o redirect web no
> Supabase.
> Criado em 2026-11-30 para retomar o trabalho mais tarde sem repetir a análise.

## 1. Objetivo e âmbito (confirmado com o utilizador)

- **Plataforma:** app mobile (`apps/mobile`, Expo SDK 57).
- **Login:** email/palavra-passe **+** conta Google.
- **Problemas a resolver:**
  1. Não conseguir entrar / jogar online (bloqueio no login ou no gate de auth).
  2. Entrar, mas o matchmaking não emparelha.
- **Como o utilizador testa:** `npx expo start --dev-client`, **mas está a abrir
  `http://localhost:8081/` no navegador** (Expo web).
- **Emparelhamento:** o utilizador **tem 2 contas/dispositivos** para testar
  jogadores reais. Não é preciso fallback contra IA.

## 2. Causas prováveis já identificadas (com evidências)

### 2.1 Login Google falha porque está a ser testado na web

- `apps/mobile/src/lib/supabase.ts:20` define
  `AUTH_REDIRECT_URL = 'mobile://auth/callback'`.
- `apps/mobile/src/store/auth.ts:89-142` (`signInWithGoogle`) usa sempre
  `WebBrowser.openAuthSessionAsync(data.url, AUTH_REDIRECT_URL)`.
- No **browser** (`localhost:8081`) o redirect `mobile://auth/callback` não
  regressa à app web. O `expo-web-browser` na web também exige HTTPS/ambiente
  seguro e o fluxo de popup. Logo, o login Google **não pode funcionar** no
  navegador com o código atual.
- No nativo (dev build com scheme `mobile`) o redirect está correto, segundo
  [`AUTH_SETUP_PROGRESS.md`](./AUTH_SETUP_PROGRESS.md).

### 2.2 Cliente Supabase no fluxo "implicit" mas o código faz PKCE

- `apps/mobile/src/lib/supabase.ts:32-39` cria o cliente **sem** `flowType`.
- O default do `@supabase/auth-js` é `flowType: 'implicit'`
  (confirmado em `node_modules/@supabase/auth-js/dist/main/GoTrueClient.js:24`).
- `apps/mobile/src/store/auth.ts:121` procura `?code=` e chama
  `exchangeCodeForSession(code)` — isto é o fluxo **PKCE**.
- Em implicit, a resposta vem no fragmento (`#access_token=...`), pelo que
  `code` é `null` e o login Google termina com
  "Não foi possível concluir o login com o Google."
- **Correção:** criar o cliente com `flowType: 'pkce'`.

### 2.3 Na web é preciso detetar a sessão no URL

- `apps/mobile/src/lib/supabase.ts:37` tem `detectSessionInUrl: false`.
- Para o retorno do OAuth na web (`?code=...`) ser trocado automaticamente, tem
  de ser `true` **apenas na web** (`Platform.OS === 'web'`).

### 2.4 Ecrã `/auth` não retoma a rota online depois de login externo

- `apps/mobile/src/app/auth.tsx:62-79`: quando `user` fica definido, mostra só
  o cartão "Sessão iniciada" + "Terminar sessão"; não navega para `next`.
- `finishAuth` (`auth.tsx:35-41`) só corre no fluxo em que a função de login
  devolve `true` na mesma sessão. No retorno de um redirect web a página
  recarrega e `finishAuth` já não corre.
- **Correção:** efeito que, quando `user` existe e `next` é rota online,
  faz `router.replace(next)`; e um botão "Continuar" no cartão de sucesso.

### 2.5 Matchmaking esconde a causa quando falha

- `apps/mobile/src/store/match.ts:98-132` (`joinQueue`) guarda `error`, mas
  `apps/mobile/src/app/rooms/[region].tsx:242-275` faz
  `void joinQueue(...)` **sem esperar** e navega logo para `/match`.
- `apps/mobile/src/app/match.tsx:264-280` (estado "Sem partida ativa") **não
  mostra o `error`**. O utilizador fica sem saber porquê (ex.:
  `not_enough_coins`, `age_restricted`, `invalid_stake`, `unknown_room`).
- O servidor valida sempre (`supabase/migrations/0018_exact_stake_wagers.sql`):
  - aposta mínima **100 KZ** (`min_match_stake`, linha ~21);
  - exige adulto (`_is_adult`, linha ~401);
  - exige saldo no servidor (linha ~405);
  - emparelha por **sala + valor de aposta exatamente iguais** (linhas ~415-421).
- O `useProfile` local começa com `coins: 5000` (AsyncStorage) e pode estar
  desatualizado face ao servidor — mais uma razão para o RPC falhar em silêncio.

### 2.6 Matchmaking depende só de Realtime para o 1.º jogador

- Quem fica à espera só avança quando chega o evento Realtime `INSERT` em
  `matches` (`subscribeToMyMatches`, `src/lib/online/match.ts:390-401`).
- A base está bem configurada (publicação + RLS em
  `supabase/migrations/0006_online_match.sql:503-506` e `:549-558`), mas se o
  Realtime atrasar/falhar o jogador fica preso em "À procura de adversário…".
- **Correção de robustez:** polling de `loadActiveMatch()` a cada ~3 s enquanto
  `queued && !match`.

## 3. O que NÃO está em causa (verificado)

- `bunx tsc --noEmit` → **sem erros**.
- `bunx expo lint` → **0 erros**, apenas 4 warnings antigos
  (`themed-view.tsx`, BOM em `src/game/matchLogic.ts`, `Array<T>` em
  `src/lib/online/tournaments.ts`).
- Realtime e RLS de `matches` corretos; `join_matchmaking(text, integer)`
  exposta a `authenticated`.
- O fluxo email/palavra-passe já está implementado e deve funcionar na web
  (usa `signInWithPassword`, sem redirect).
- A árvore de trabalho tem muitas alterações não relacionadas. **Tocar apenas
  nos ficheiros listados na secção 4.**

## 4. Plano de implementação (por ficheiro)

### 4.1 `apps/mobile/src/lib/supabase.ts`

- Importar `Platform` de `react-native` e `* as Linking` de `expo-linking`.
- Manter o redirect nativo e derivar o redirect por plataforma:

```ts
import * as Linking from 'expo-linking';
import { AppState, Platform } from 'react-native';

/** Deep link de retorno do OAuth no nativo (`mobile://auth/callback` no dev build). */
export const AUTH_REDIRECT_URL = Linking.createURL('auth/callback');

/** URL de retorno do OAuth para a plataforma atual. */
export function getOAuthRedirectUrl(): string {
  // Na web o redirect tem de ser uma URL do próprio site (ex.: http://localhost:8081/auth).
  return Platform.OS === 'web' ? Linking.createURL('auth') : AUTH_REDIRECT_URL;
}
```

- No `createClient`, no bloco `auth`, acrescentar:

```ts
auth: {
  storage: AsyncStorage,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: Platform.OS === 'web',
  flowType: 'pkce',
},
```

### 4.2 `apps/mobile/src/store/auth.ts`

- Importar `Platform` e `getOAuthRedirectUrl`.
- `signInWithGoogle` passa a ter dois caminhos.

**Web:** deixar o Supabase navegar (sem `skipBrowserRedirect`, sem
`openAuthSessionAsync`):

```ts
if (Platform.OS === 'web') {
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: getOAuthRedirectUrl(), // http://<host>/auth
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) {
    set({ pending: false, error: translateAuthError(error.message) });
    return false;
  }
  return true; // navegação em curso; a volta é tratada por detectSessionInUrl
}
```

**Nativo:** manter `openAuthSessionAsync`, mas com mais robustez:

```ts
const redirectTo = getOAuthRedirectUrl();
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo,
    skipBrowserRedirect: true,
    queryParams: { prompt: 'select_account' },
  },
});
// ...
const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
if (result.type !== 'success' || !result.url) {
  // Pode ter havido deep link que já criou a sessão.
  const { data: sessionData } = await supabase.auth.getSession();
  set({ pending: false });
  return Boolean(sessionData.session);
}

const cb = new URL(result.url);
const errParam = cb.searchParams.get('error_description') ?? cb.searchParams.get('error');
if (errParam) {
  set({ pending: false, error: translateAuthError(errParam) });
  return false;
}

const code = cb.searchParams.get('code');
if (code) {
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
  set({ pending: false, error: exchangeError ? translateAuthError(exchangeError.message) : null });
  return !exchangeError;
}

// Fallback (se o projeto ainda estiver em implicit): tokens no hash.
const hash = new URLSearchParams(cb.hash.replace(/^#/, ''));
const accessToken = hash.get('access_token');
const refreshToken = hash.get('refresh_token');
if (accessToken && refreshToken) {
  const { error: setError } = await supabase.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });
  set({ pending: false, error: setError ? translateAuthError(setError.message) : null });
  return !setError;
}

set({ pending: false, error: 'Não foi possível concluir o login com o Google.' });
return false;
```

> Nota: o fallback implicit é só rede de segurança. Com `flowType: 'pkce'` o
> caminho normal é `?code=`.

### 4.3 `apps/mobile/src/app/auth.tsx`

- Importar `useEffect`.
- Auto-retomar a rota online quando a sessão aparece após redirect externo:

```tsx
useEffect(() => {
  if (!user) return;
  if (typeof next === 'string' && isOnlineRoute(next)) {
    router.replace(next as never);
  }
}, [user, next, router]);
```

- No cartão "Sessão iniciada", acrescentar um botão "Continuar" que chama
  `finishAuth()` (e ajustar `finishAuth` para, sem `next`, ir para `/rooms` em
  vez de apenas `goBack`). Manter o botão "Terminar sessão".

### 4.4 `apps/mobile/src/lib/online/match.ts`

Acrescentar um mapeamento único de mensagens (usado pela sala e pelo `/match`):

```ts
export function matchErrorMessage(code: MoveErrorCode | 'unknown' | null | undefined): string {
  switch (code) {
    case 'not_authenticated': return 'Precisas de sessão para jogar online.';
    case 'not_enough_coins': return 'Moedas insuficientes para esta aposta.';
    case 'invalid_stake': return `A aposta mínima é ${MIN_STAKE} KZ.`;
    case 'stake_mismatch': return 'A aposta já não coincide. Tenta novamente.';
    case 'age_restricted': return 'Confirma que tens 18 anos ou mais para apostar.';
    case 'unknown_room': return 'Esta sala não está disponível.';
    case 'not_your_turn': return 'Não é a tua vez.';
    case 'turn_expired': return 'O teu tempo esgotou.';
    case 'destination_occupied': return 'Casa ocupada.';
    case 'path_blocked': return 'Caminho bloqueado.';
    case 'not_your_piece': return 'Essa peça não é tua.';
    default: return 'Não foi possível concluir. Tenta novamente.';
  }
}
```

### 4.5 `apps/mobile/src/store/match.ts`

- Mudar `joinQueue` para devolver `Promise<boolean>` (interface + implementação).
- Antes de entrar na fila, sincronizar a verdade do servidor e falhar cedo:

```ts
const stats = await fetchMyProfileStats();
if (stats) {
  useProfile.getState().applyServerStats(stats);
  if (stats.coins < stake) {
    set({ queued: false, loading: false, error: 'not_enough_coins', queuedStake: 0, roomId: null });
    return false;
  }
}
const gate = await fetchMyAgeGate(); // importar de '@/lib/online/age'
if (gate && !gate.isAdult) {
  set({ queued: false, loading: false, error: 'age_restricted', queuedStake: 0, roomId: null });
  return false;
}
```

- `return true` quando `queued` ou `matched`; `return false` em erro.

### 4.6 `apps/mobile/src/app/rooms/[region].tsx`

- `proceedPlay` passa a `async` e espera pelo matchmaking:

```ts
const proceedPlay = async (room: DisplayRoom, stake: number) => {
  if (!isValidStake(stake)) {
    Alert.alert('Aposta inválida', `Escolhe uma aposta de pelo menos ${MIN_STAKE} KZ.`);
    return;
  }
  if (!isAdult) {
    setAgeEntry({ room, stake });
    return;
  }
  const ok = await joinQueue(room.id, stake);
  if (!ok) {
    Alert.alert('Não foi possível entrar', matchErrorMessage(useMatch.getState().error));
    return;
  }
  router.push('/match');
};
```

- Remover/relaxar a pré-verificação com `coins` local (pode estar desatualizada);
  o servidor decide e o `joinQueue` devolve o erro certo.
- `onVerified` do `AgeGateSheet` → `void proceedPlay(...)`; `handlePlay` →
  `void proceedPlay(...)`.

### 4.7 `apps/mobile/src/app/match.tsx`

- Importar `matchErrorMessage` e substituir o `ERROR_MESSAGES` local (ou usá-lo
  também no estado sem partida).
- Mostrar o `error` no cartão "Sem partida ativa":

```tsx
{error ? (
  <TiraText size="xs" variant="p2" align="center">
    {`⚠️ ${matchErrorMessage(error)}`}
  </TiraText>
) : null}
```

- Polling de segurança enquanto se espera adversário:

```tsx
useEffect(() => {
  if (!enabled || !queued || match) return;
  const id = setInterval(() => { void loadActiveMatch(); }, 3000);
  return () => clearInterval(id);
}, [enabled, queued, match, loadActiveMatch]);
```

## 5. Configuração Supabase necessária (não é código)

- **Redirect URLs** em Authentication → URL Configuration:
  - `mobile://auth/callback` (nativo; já estava aceite segundo
    `AUTH_SETUP_PROGRESS.md`).
  - `http://localhost:8081/auth` (web/dev do Expo; **falta acrescentar** para o
    login Google funcionar no navegador).
  - Se mudarem de porta/host, ajustar em conformidade (ex.: `192.168.x.x`).
- Google provider continua habilitado. O Client ID/secret do Google não mudam.
- Não é preciso mexer no SQL para o login. Para o matchmaking, o deploy já tem
  a migração `0018` com `join_matchmaking(text, integer)`.

## 6. Verificação após implementar

```bash
# em apps/mobile
bunx tsc --noEmit
bunx expo lint
```

Testes manuais:

1. **Web, email/password:** abrir `http://localhost:8081/`, ir a Salas, entrar
   com email; confirmar que volta à rota online.
2. **Web, Google:** "Continuar com Google" → Google → volta a
   `http://localhost:8081/auth` → sessão criada → entra nas salas.
3. **Nativo dev build, Google:** mesmo fluxo com retorno `mobile://auth/callback`.
4. **Matchmaking (2 contas):**
   - Ambos escolhem **a mesma sala e a mesma aposta** (ex.: Angola + 100 KZ).
   - Confirmar: adulto verificado; saldo ≥ aposta no servidor.
   - A fica "À procura"; quando B entra, ambos devem abrir o tabuleiro
     (Realtime ou polling ≤ 3 s).
   - Fazer uma jogada em A e confirmar propagação para B.
   - Testar "Desistir" e fim de partida com prémio.

## 7. Riscos / decisões a confirmar ao retomar

- **Preservar `next` no redirect web:** o plano usa `/auth` sem `next`; depois
  do login o botão "Continuar" leva às salas. Se se quiser voltar exatamente à
  região anterior, guardar `next` em `sessionStorage` antes do OAuth e lê-lo no
  regresso (ou incluí-lo no `redirectTo` como `?next=`).
- **Migração 0018:** o `join_matchmaking` exige adulto mesmo para `p_stake = 0`
  (linha ~401). No mobile a aposta mínima é 100, por isso não bloqueia; mas as
  salas semeadas têm stakes 10/25/50 e a função antiga de 1 argumento usaria
  esse valor e falharia no mínimo de 100. **Fora do âmbito atual**, só relevante
  se se quiser suportar salas gratuitas/baratas.
- **Expo Go:** continua a não suportar Google via scheme próprio; o handoff
  assume dev build/web. Email/password funciona em ambos.

## 8. Ficheiros a alterar (checklist)

- [x] `apps/mobile/src/lib/supabase.ts` — pkce, detectSessionInUrl, redirect.
- [x] `apps/mobile/src/store/auth.ts` — Google web + nativo robusto.
- [x] `apps/mobile/src/app/auth.tsx` — auto-retomar `next` + "Continuar".
- [x] `apps/mobile/src/lib/online/match.ts` — `matchErrorMessage`.
- [x] `apps/mobile/src/store/match.ts` — `joinQueue` → boolean + sync servidor.
- [x] `apps/mobile/src/app/rooms/[region].tsx` — esperar resultado e alertar.
- [x] `apps/mobile/src/app/match.tsx` — mostrar erro + polling.
- [ ] (Config) Supabase Redirect URLs: `http://localhost:8081/auth`.
- [x] `bunx tsc --noEmit` e `bunx expo lint` (0 erros; 4 warnings antigos).

## 9. Referências de código (estado atual)

| Tema | Ficheiro:linha |
|---|---|
| Redirect OAuth | `apps/mobile/src/lib/supabase.ts:20` |
| Config cliente Supabase | `apps/mobile/src/lib/supabase.ts:32-39` |
| Login Google | `apps/mobile/src/store/auth.ts:89-142` |
| Gate de auth no layout | `apps/mobile/src/app/_layout.tsx:69-74` |
| Rotas online | `apps/mobile/src/lib/authRoutes.ts:5` |
| Ecrã Auth | `apps/mobile/src/app/auth.tsx:35-79` |
| `joinQueue` | `apps/mobile/src/store/match.ts:98-132` |
| `joinMatchmaking` | `apps/mobile/src/lib/online/match.ts:229-242` |
| Sala regional / jogar | `apps/mobile/src/app/rooms/[region].tsx:242-275` |
| Ecrã de partida | `apps/mobile/src/app/match.tsx:99-126`, `:264-280` |
| RPC matchmaking (servidor) | `supabase/migrations/0018_exact_stake_wagers.sql:362-456` |
| Gate 18+ / idade | `supabase/migrations/0014_age_gate.sql:37-105` |

## 10. Contexto do repositório

- Monorepo: web Next.js em `src/`, mobile Expo em `apps/mobile/`, motor em
  `packages/engine/`.
- A árvore de trabalho tem **muitas alterações pré-existentes** (ver
  `git status`), incluindo precisamente os ficheiros deste handoff. Não fazer
  commit nem reverter nada sem pedido explícito.
- Docs relacionados: `AUTH_SETUP_PROGRESS.md`, `HANDOFF-TIRA-COCO-MEIO.md`,
  `docs/PROGRESS.md`.
