# Progresso — Login Google + Telefone/OTP via WhatsApp

Atualizado em: 2026-11-30

## Validação de 2026-11-30

- Web: o botão «Continuar com Google» redirecionou para o Google e voltou a
  `http://localhost:3001/auth/callback`, com sessão Supabase criada (cookies de
  auth presentes) e sem `auth_error`.
- Mobile: o fluxo nativo com `@react-native-google-signin/google-signin` foi
  substituído por OAuth do Supabase via `expo-web-browser`, usando o redirect
  `mobile://auth/callback` (confirmado como aceite pelo Supabase). Requer
  development build com o scheme `mobile`, não Expo Go.

## Objetivo

- Fazer login com conta Google funcionar de forma simples.
- Fazer login por número de telefone com código OTP enviado automaticamente para WhatsApp.
- Continuar usando as abas já abertas do navegador; **não abrir nova aba**.

## Restrição importante do usuário

- O usuário disse: "as telas no navegador já estão abertas navegue entre elas, não abra outra aba".
- Navegar uma aba existente é aceitável; abrir nova aba não é.
- O bridge MCP antigo pode criar/selecionar abas; preferir o bridge CDP direto descrito abaixo.

## Estado atual do Supabase

- Projeto: `TCM`
- Project ref: `ypkibbqnsvuuaqtshmsh`
- Dashboard base: `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh`
- Provedores: `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/providers`
- Hooks: `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/hooks`
- Funções: `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/functions`
- Segredos: `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/functions/secrets`

Confirmado por snapshot:

- `Google Habilitado`
- `Telefone Desabilitado`

Página de Auth Hooks:

- Mostrou apenas `Add hook` / `Add a new hook`.
- Não há hook `send-sms` configurado.

Página de Edge Functions:

- Mostrou apenas `Implantar uma nova função`.
- Não há função `send-sms-hook` visível/deployada.

## Estado atual do navegador

Abas vistas mais recentemente via CDP direto:

1. `http://localhost:8081/rooms/benguela`
2. `chrome://inspect/#remote-debugging`
3. `https://business.facebook.com/latest/home?nav_ref=biz_unified_f3_login_page_to_mbs&asset_id=1443936858800994`
4. `chrome-error://chromewebdata/` (antes era `vercel.com`; foi reaproveitada para navegar no Supabase)
5. `http://localhost:8081/rooms/angola` (apareceu durante tentativas com MCP; provavelmente extra)

Observações:

- A aba `https://web.whatsapp.com/` existia no início, mas desapareceu das listagens posteriores.
- A aba Supabase foi navegada na aba que antes estava em erro do `vercel.com`.
- A aba atual do Supabase estava em `/functions` quando este arquivo foi escrito.
- Se precisar testar WhatsApp, reaproveitar uma aba existente (por exemplo a aba extra `rooms/angola`) em vez de abrir nova.
- Se a aba extra `rooms/angola` não for mais necessária, pode ser fechada no final.

## Código de autenticação já existente

### Web

- `src/store/auth.ts`
  - Google OAuth: linhas ~76–93.
  - `sendPhoneOtp`: linhas ~107–117; usa Supabase `signInWithOtp({ phone })`.
  - `verifyOtp`: linhas ~119–129; usa `verifyOtp({ phone, token, type: 'sms' })`.
- `src/components/screens/AuthScreen.tsx`
  - DDI padrão: `+244`.
  - Normalização de número angolano.
  - UI Google/telefone: linhas ~166–216.
  - UI OTP: linhas ~271–324.
- `src/app/auth/callback/route.ts`
  - Callback PKCE do OAuth, troca `code` por sessão e redireciona.
- `src/lib/supabase/client.ts`
  - Browser client Supabase.
- `src/lib/supabase/server.ts`
  - Server client Supabase com cookies.

### Mobile

- `apps/mobile/src/store/auth.ts`
  - Login Google nativo.
- `apps/mobile/src/lib/supabase.ts`
  - `GOOGLE_WEB_CLIENT_ID` / `isGoogleSignInConfigured`.
- `apps/mobile/app.json`
  - Plugin `@react-native-google-signin/google-signin`.

### Edge Function / hook

- `supabase/functions/send-sms-hook/index.ts`
  - Hook "Send SMS" do Supabase Auth.
  - Entrega OTP via WhatsApp Cloud API (Meta).
  - Payload esperado: `{ user: { phone }, sms: { otp } }`.
  - Variáveis obrigatórias:
    - `WHATSAPP_PHONE_NUMBER_ID`
    - `WHATSAPP_ACCESS_TOKEN`
  - Variáveis opcionais:
    - `WHATSAPP_API_VERSION` (padrão `v21.0`)
    - `WHATSAPP_TEMPLATE_NAME`
    - `WHATSAPP_TEMPLATE_LANG` (padrão `pt_PT`)
    - `SUPABASE_AUTH_HOOK_SECRET`
  - Verifica assinatura Standard Webhooks via headers:
    - `webhook-id`
    - `webhook-timestamp`
    - `webhook-signature`
  - O segredo é limpo com `replace(/^v1,/, '').replace(/^whsec_/, '')` antes do HMAC SHA-256.
  - Endpoint Meta: `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`.
  - Número enviado só com dígitos (`to.replace(/\D/g, '')`).
  - Se `WHATSAPP_TEMPLATE_NAME` não estiver definido, envia texto livre; isso só funciona dentro da janela de 24h da conversa.
- `supabase/config.toml` não existe neste checkout.

### Ambiente

- `.env.local` contém apenas nomes relevantes já vistos:
  - `NEXT_PUBLIC_SUPABASE_URL`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
  - `NEXT_PUBLIC_SITE_URL`
- Valores de secrets/tokens não foram lidos, não devem ser colocados neste arquivo nem em logs.

### E2E / auxiliares

- `e2e/online/auth.ts`
- `e2e/helpers.ts`
- `worklog.md`

## Working tree

- Há muitas alterações/deleções pré-existentes no repositório, incluindo arquivos de auth como:
  - `src/components/screens/AuthScreen.tsx`
  - `e2e/online/auth.ts`
  - `e2e/helpers.ts`
- O assistente não alterou arquivos do projeto para configuração de auth.
- Foram criados apenas scripts temporários fora do repo:
  - `C:\Users\Noturno\AppData\Local\Temp\opencode\cdp-browser.js`
  - `C:\Users\Noturno\AppData\Local\Temp\opencode\mcp-browser.js`
- Este arquivo MD foi criado agora no repo.

## Acesso ao navegador — bridge recomendado

### Bridge CDP direto (preferido)

Arquivo:

`C:\Users\Noturno\AppData\Local\Temp\opencode\cdp-browser.js`

Características:

- Lê `C:\Users\Noturno\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`.
- Monta endpoint `ws://127.0.0.1:<porta><path>`.
- Usa `playwright-core` do próprio workspace:
  - `C:\Users\Noturno\Desktop\DEV\TCM\node_modules\playwright-core`
- Conecta com retry (5 tentativas).
- Não usa MCP e não abre nova aba.
- Recebe um código JS em base64 e executa com `{ browser, pages }`.

Exemplo de chamada:

```powershell
$code='async ({pages}) => { const p=pages.find(x=>x.url().includes("supabase.com/dashboard/project")); return JSON.stringify({url:p.url(), snap:(await p.locator("html body").first().ariaSnapshot()).slice(0,16000)}); }'; $b=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($code)); node 'C:\Users\Noturno\AppData\Local\Temp\opencode\cdp-browser.js' $b
```

Para navegar uma aba existente:

```powershell
$code='async ({pages}) => { const p=pages.find(x=>x.url().startsWith("chrome-error")); await p.goto("https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/providers",{waitUntil:"domcontentloaded",timeout:60000}); await p.waitForTimeout(4000); return p.url(); }'; $b=[Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($code)); node 'C:\Users\Noturno\AppData\Local\Temp\opencode\cdp-browser.js' $b
```

Dica: `body.innerText()` retorna vazio no dashboard Supabase (há dois elementos `body`, um injetado). Usar:

```js
await p.locator('html body').first().ariaSnapshot()
```

### Bridge MCP antigo (evitar se possível)

Arquivo:

`C:\Users\Noturno\AppData\Local\Temp\opencode\mcp-browser.js`

- Usa `@playwright/mcp --cdp-endpoint=chrome --ignore-roots`.
- Chamadas JSON-RPC via argumento base64.
- Funcionou para ler snapshots, mas teve problemas de seleção de aba e pode criar aba extra.
- `browser_run_code_unsafe` recebia a aba do app (`http://localhost:8081/rooms/benguela`), não a aba Supabase atual.

## Erros já encontrados

Preservar para não repetir:

- `Ref e513 not found in the current page snapshot. Try capturing new snapshot.`
- `"button:has-text(\"Telefone\")" does not match any elements.`
- `Error: Tab 2 not found`
- `async initializeServer: Could not connect to chrome. Make sure chrome is running with remote debugging enabled. Navigate to chrome://inspect/#remote-debugging and check "Allow remote debugging for this browser instance".`
- `TimeoutError: locator.click: Timeout 30000ms exceeded. Call log: - waiting for getByRole('button', { name: /Telefone Desabilitado/ })`
- `locator('body').ariaSnapshot: Error: strict mode violation: locator('body') resolved to 2 elements`
- `browserType.connectOverCDP: Timeout 30000ms exceeded. Call log: <ws connecting> ws://127.0.0.1:9222/devtools/browser/f1c53868-76d4-4f72-b839-272d7fdf8107`

O timeout de CDP foi mitigado lendo o endpoint dinamicamente de `DevToolsActivePort` e usando retry.

## Próximos passos

1. **Habilitar Phone provider no Supabase**
   - Navegar aba existente do Supabase para:
     - `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/providers`
   - Capturar `ariaSnapshot()` novo.
   - Localizar a linha/botão `Telefone Desabilitado` com o snapshot atual.
   - Clicar, habilitar e salvar.
   - Confirmar que passou a mostrar `Telefone Habilitado`.

2. **Configurar segredos e deploy da Edge Function**
   - Abrir em aba existente:
     - `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/functions/secrets`
   - Verificar quais dos segredos existem:
     - `WHATSAPP_PHONE_NUMBER_ID`
     - `WHATSAPP_ACCESS_TOKEN`
     - `WHATSAPP_API_VERSION`
     - `WHATSAPP_TEMPLATE_NAME`
     - `WHATSAPP_TEMPLATE_LANG`
     - `SUPABASE_AUTH_HOOK_SECRET`
   - Não inventar valores; pedir ao usuário se faltarem.
   - Fazer deploy de `send-sms-hook`:
     - Preferencialmente via `supabase functions deploy send-sms-hook` se CLI estiver linkada e autenticada.
     - Senão, usar botão `Implantar uma nova função` no dashboard e colar o conteúdo de `supabase/functions/send-sms-hook/index.ts`.
   - Confirmar que a função aparece em `/functions`.

3. **Configurar Auth Hook Send SMS**
   - Abrir em aba existente:
     - `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/hooks`
   - Clicar em `Add hook` / `Add a new hook`.
   - Configurar evento `send-sms`.
   - Endpoint HTTPS:
     - `https://ypkibbqnsvuuaqtshmsh.supabase.co/functions/v1/send-sms-hook`
   - Usar o webhook secret gerado pelo Supabase e garantir que o mesmo valor esteja em `SUPABASE_AUTH_HOOK_SECRET` nos segredos da função.
   - Salvar e confirmar que o hook aparece na lista.

4. **Validar Google OAuth**
   - Conferir em:
     - `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/providers`
     - `https://supabase.com/dashboard/project/ypkibbqnsvuuaqtshmsh/auth/url-configuration`
   - Garantir callback/redirect URL do app, por exemplo:
     - `https://<dominio-do-site>/auth/callback`
     - `http://localhost:3000/auth/callback` para dev local, se aplicável.
   - Conferir também a URI autorizada no Google Cloud Console.

5. **Teste ponta a ponta**
   - Reaproveitar aba existente para WhatsApp Web, sem abrir nova aba.
   - Iniciar app web se necessário.
   - Solicitar OTP pelo número angolano com `+244`.
   - Confirmar chegada da mensagem no WhatsApp.
   - Verificar código no app.
   - Testar login Google e callback.
   - Ao final, se a aba extra `http://localhost:8081/rooms/angola` foi criada apenas pelas tentativas de automação, fechá-la.

## Critérios de sucesso

- Supabase mostra `Google Habilitado`.
- Supabase mostra `Telefone Habilitado`.
- Edge Function `send-sms-hook` aparece deployada.
- Auth Hook `send-sms` aparece configurado apontando para a Edge Function.
- OTP chega no WhatsApp e `verifyOtp` completa o login.
- Google OAuth completa o login e volta para `/auth/callback` sem erro.
