# Spec — Backend Subsistema #1: Auth Completo (fatia enxuta) + ligação das telas de auth

**Data:** 2026-05-17
**Status:** Aprovado para virar plano de implementação
**Escopo:** Subsistema #1 de ~10. Fatia enxuta de Auth completo + conexão do frontend de auth. NÃO é o backend completo.

---

## 1. Contexto e fronteira

O subsistema #0 (Fundação) entregou: JWT custom (access 15m / refresh 30d, HS256
pinado), bcrypt cost 12, código de verificação de 6 dígitos com `DevEmailSender`
(Resend adiado), `register/verifyEmail/login/refresh/logout/me`, middleware de
rate-limit 5/15min, schema central (`0001_core_schema.sql`), e a fatia vertical
de auth. O frontend (`apps/web`) é hoje um catálogo de 92 telas com navegação
por estado, sem chamadas de API.

Este spec cobre o **#1 Auth completo (fatia enxuta)** mais a **ligação das telas
de auth do frontend ao backend** — requisito explícito do usuário de que o
frontend seja conectado, não um catálogo isolado.

**Inclui (backend):**
- Seam de email real: `ResendEmailSender implements EmailSender` (via `fetch`),
  usado só se `RESEND_API_KEY` presente; caso contrário segue `DevEmailSender`.
  A interface `EmailSender` ganha `sendPasswordReset` e `sendNewDeviceAlert`.
- Reset de senha: token de uso único, validade 1h; ao consumir invalida o token
  e revoga todos os refresh tokens do usuário (re-login forçado em todos os
  dispositivos).
- Notificação de login em novo dispositivo (email). "Novo dispositivo" =
  `sha256(User-Agent + IP)` não visto antes para aquele usuário.
- Gate de CAPTCHA: após 3 falhas de login por email dentro de uma janela,
  exigir e verificar um `captchaToken` via seam `CaptchaVerifier`
  (`DevCaptchaVerifier` passa-tudo; provider real adiado).

**Inclui (frontend, `apps/web`):**
- Fundação de API compartilhada: cliente `fetch` com base URL via
  `import.meta.env.VITE_API_URL` (default `http://localhost:3000`), store de
  token em `localStorage`, tratamento do envelope de erro `{error:{code,message}}`,
  auto-refresh em 401.
- Ligar as telas `ScreenLogin`, `ScreenOTP` (código por email),
  `ScreenForgotPassword`, `ScreenResetPassword` aos endpoints reais; navegação
  dessas telas passa a reagir ao resultado real.
- API habilita CORS para a origem do dev do `apps/web` (Vite :5173).

**Exclui (YAGNI / outras fatias):** validação de telefone e OTP WhatsApp/SMS
(vai para #1b ou junto de #3 Pedidos, onde mora o gate de checkout); gate de
checkout (#3); push notifications (sem subsistema web-push); providers reais de
Resend e CAPTCHA (apenas seams aqui); React Router e i18n no frontend
(navegação por estado permanece, só passa a reagir a respostas reais);
refatorar telas não-auth.

## 2. Decisões fixadas (entrada deste spec)

- Abordagem **A**: estender o módulo `auth` existente (service/repository/routes),
  reusar os seams do #0, adicionar adapters em `lib/` e a migration `0002`.
  Lógica de negócio fica no service (spec §4 do #0 — isolamento de camadas).
- Reset de senha: token invalidado no uso + revoga todos os refresh tokens.
- "Novo dispositivo": `sha256(User-Agent + IP)` por usuário (tabela
  `login_devices`).
- Rastreio de falhas de login para CAPTCHA: contador no banco por email +
  janela de **15 minutos** (tabela `login_attempts`); ≥3 falhas na janela →
  CAPTCHA exigido. Janela alinhada ao rate-limit 5/15min do #0.
- Providers externos (Resend, CAPTCHA) atrás de seam com impl dev; fiação real
  adiada (mesma postura do Supabase, ver build cadence).
- Migration `0002` aplicada pelo usuário no SQL Editor junto da `0001` no
  destrave do Supabase; verificação e2e/FE↔BE ao vivo adiada para esse momento.

## 3. Backend — dados (migration `supabase/migrations/0002_auth_completo.sql`)

- **password_reset_tokens** — id uuid pk, user_id uuid not null references
  users(id) on delete cascade, token_hash text not null unique, expires_at
  timestamptz not null, consumed_at timestamptz, created_at timestamptz not
  null default now().
- **login_devices** — id uuid pk, user_id uuid not null references users(id)
  on delete cascade, device_hash text not null, first_seen_at timestamptz not
  null default now(), last_seen_at timestamptz not null default now(),
  unique(user_id, device_hash).
- **login_attempts** — id uuid pk, email text not null, ip text, success
  boolean not null, created_at timestamptz not null default now(). (Índice por
  (email, created_at) para a contagem por janela.)

RLS habilitado nas 3 tabelas (backstop; a API usa `service_role`).

## 4. Backend — adapters/seams (`apps/api/src/lib/`)

- `EmailSender` (interface, estendida): `sendVerificationCode(to, code)` (já
  existe), `sendPasswordReset(to, link)`, `sendNewDeviceAlert(to, info)`.
- `DevEmailSender` (já existe) implementa os novos métodos logando no terminal.
- `ResendEmailSender implements EmailSender`: envia via `fetch` à API do Resend;
  selecionado em `auth.routes` somente se `RESEND_API_KEY` estiver no env,
  senão usa `DevEmailSender`. `RESEND_API_KEY` é opcional no `config/env.ts`.
- `CaptchaVerifier` (interface): `verify(token: string): Promise<boolean>`.
  `DevCaptchaVerifier` retorna sempre `true`. Provider real (Cloudflare
  Turnstile/hCaptcha) adiado; seleção análoga via env opcional
  `CAPTCHA_SECRET`.

## 5. Backend — contratos, repository, service, routes

- `@levo/shared`: `ForgotPasswordRequest { email }`,
  `ResetPasswordRequest { token, password: min(8) }`; `LoginRequest` ganha
  `captchaToken?: string` opcional.
- `auth.repository` (novos métodos, padrão do #0, error-throwing nas escritas):
  `createResetToken(userId, tokenHash, expiresAt)`,
  `findResetToken(tokenHash)`, `consumeResetToken(id)`,
  `revokeAllRefreshForUser(userId)`, `setPassword(userId, passwordHash)`,
  `recordLoginAttempt(email, ip, success)`,
  `countRecentFailures(email, sinceISO): number` (chamado com
  `since = agora - 15min`),
  `touchDevice(userId, deviceHash): { isNew: boolean }`.
- `auth.service` (novos / alterados):
  - `forgotPassword(email)`: se o usuário existe, cria token (hash
    `sha256(random)`), válido 1h, e chama `email.sendPasswordReset`. Resposta
    sempre genérica/silenciosa (não revela existência do email).
  - `resetPassword(token, password)`: valida token (existe, não consumido, não
    expirado) → `setPassword` (bcrypt 12) → `consumeResetToken` →
    `revokeAllRefreshForUser`. Token inválido → `AppError RESET_TOKEN_INVALID`.
  - `login(email, password, ctx)`: ctx = `{ ip, userAgent, captchaToken? }`.
    Passos: contar falhas recentes; se ≥3 e `captchaToken` ausente/ inválido →
    `AppError CAPTCHA_REQUIRED`; verificar senha; `recordLoginAttempt`
    (success/fail) sempre; no sucesso: `touchDevice` → se `isNew` chamar
    `email.sendNewDeviceAlert`; emitir tokens (como no #0).
- `auth.routes`: `POST /auth/forgot-password` e `POST /auth/reset-password`
  (ambos `authRateLimit` + `validate`); `/auth/login` passa `ctx`
  (ip/userAgent do request, captchaToken do body) ao service. Seleção do
  `EmailSender`/`CaptchaVerifier` por env. `errorMiddleware` mapeia os novos
  códigos. `AppError` ganha `CAPTCHA_REQUIRED` e `RESET_TOKEN_INVALID`.

## 6. Frontend — fundação de API + ligação das telas (`apps/web`)

- `apps/web/src/lib/api.js`: `apiPost(path, body, { auth })` /
  `apiGet(path, { auth })` usando `fetch`; base URL
  `import.meta.env.VITE_API_URL ?? 'http://localhost:3000'`; injeta
  `Authorization: Bearer <access>` quando `auth`; em resposta não-ok parseia o
  envelope `{ error: { code, message } }` e lança um erro tipado com `code`.
- `apps/web/src/lib/auth-store.js`: get/set/clear de access+refresh em
  `localStorage`; `withAuthRetry` que, em 401, tenta `POST /auth/refresh` uma
  vez e repete a chamada; `logout()` chama `/auth/logout` e limpa.
- Ligar telas (mantendo a navegação por estado do catálogo, só reagindo ao
  resultado real):
  - `ScreenLogin` → `POST /auth/login`; trata `CAPTCHA_REQUIRED` (mostra campo
    captcha — em dev o `DevCaptchaVerifier` aceita qualquer valor); em sucesso
    guarda tokens e avança.
  - `ScreenOTP` → `POST /auth/verify-email`; em dev, exibe dica de que o código
    sai no log do servidor (Resend adiado).
  - `ScreenForgotPassword` → `POST /auth/forgot-password` (mensagem genérica).
  - `ScreenResetPassword` → `POST /auth/reset-password` (token do input/URL +
    nova senha).
- API: habilitar CORS para `http://localhost:5173` (origem dev do Vite) via
  middleware no `createApp` (origem configurável por env `WEB_ORIGIN`, default
  o dev do Vite).
- `apps/web/.env.example` ganha `VITE_API_URL=http://localhost:3000`.

## 7. Tratamento de erros e contratos

- Backend: validação Zod na borda (`validate` do #0) → `AppError VALIDATION`
  400; novos códigos `CAPTCHA_REQUIRED` (HTTP 403), `RESET_TOKEN_INVALID` (400)
  mapeados pelo `errorMiddleware` único. `forgotPassword` nunca vaza existência
  de email (resposta `{status:'ok'}` sempre).
- Frontend: `api.js` converte o envelope em erro com `.code` para as telas
  decidirem a UI (ex.: `CAPTCHA_REQUIRED`, `AUTH_INVALID_CREDENTIALS`).

## 8. Testes

- **Unit backend (Vitest + fakes, padrão #0/Task 11):** forgotPassword
  (silencioso quando email não existe; cria token quando existe),
  resetPassword (token expirado/consumido/ inválido → erro; sucesso troca
  senha + revoga refresh), login: 3+ falhas exige captcha, captcha dev aceita,
  device novo dispara alerta e conhecido não, `recordLoginAttempt` chamado em
  falha e sucesso. `DevCaptchaVerifier`/`ResendEmailSender` (modo sem key cai
  no Dev).
- **Unit frontend (Vitest + fetch mock):** `api.js` (base URL, Bearer,
  envelope de erro → erro com code) e `auth-store.js` (persistência;
  `withAuthRetry` faz refresh em 401 e repete uma vez).
- **Deferido ao destrave do Supabase (lote):** e2e real backend
  (forgot→código/link via DevEmailSender no log→reset→login; CAPTCHA após 3
  falhas; alerta de novo dispositivo) e a verificação FE↔BE ao vivo
  (Vite ↔ API com Supabase real). Honesto: a fatia fica
  *code-complete, não verificada ao vivo* até o destrave.

## 9. Critérios de sucesso (definição de "funciona")

1. `npm test -w apps/api` e o teste de frontend verdes (unit/fakes), sem
   regressão da suíte do #0.
2. `npm run build -w apps/api` e `npm run build -w apps/web` exit 0.
3. Migration `0002_auth_completo.sql` escrita e versionada (aplicação no
   Supabase é ação do usuário no destrave).
4. No destrave (verificação em lote): e2e backend verde e fluxo FE↔BE de auth
   (login/forgot/reset/verify) funcionando ponta-a-ponta contra o Supabase
   real, com mensagens de erro tipadas exibidas nas telas.

## 10. Fora de escopo (YAGNI explícito)

Telefone/OTP WhatsApp-SMS; gate de checkout; push/web-push; providers reais de
Resend e CAPTCHA (somente seams + impl dev); React Router; i18n das strings;
qualquer tela do catálogo que não seja de auth; subsistemas #2–#10.
