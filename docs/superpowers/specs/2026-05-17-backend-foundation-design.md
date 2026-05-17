# Spec — Backend Subsistema #0: Fundação

**Data:** 2026-05-17
**Status:** Aprovado para virar plano de implementação
**Escopo:** Subsistema #0 de ~10. Esta é a primeira fatia do backend, **não** o backend completo.

---

## 1. Contexto e fronteira de escopo

O projeto LEVÔ hoje tem apenas um catálogo de design de 92 telas (React+Vite, sem
camada de dados) e o Documento Mestre v2.1, cujo capítulo 8 já especifica a
arquitetura completa (Node 22 + Express 5 + TS, fetch nativo, Supabase
Postgres/RLS/Realtime, workers BullMQ/Redis, Asaas/Stripe, etc.).

"Fazer todo o backend funcionar" são ~10 subsistemas independentes. Foram
decompostos assim, cada um com seu próprio ciclo spec → plano → implementação:

| # | Subsistema | Cap. doc |
|---|---|---|
| **0** | **Fundação (este spec)** | 8 |
| 1 | Auth completo | 15 |
| 2 | Catálogo & Estabelecimentos | 6 |
| 3 | Pedidos & Máquina de Estados | 10 |
| 4 | Pagamentos, Wallet & Reconciliação | 11 |
| 5 | Freeform | 7 |
| 6 | Geo & POI | 9 |
| 7 | B2B Pousadas | 13 |
| 8 | Trust/Antifraude | 12 |
| 9 | Surge/Pricing | 19 |
| 10 | Infra de Workers | 8.2 |

**Este spec cobre exclusivamente o #0.** Ele entrega o esqueleto do backend de
pé, o schema central já modelado (para os subsistemas seguintes não
retrabalharem) e UMA fatia vertical (auth) que prova o stack
Express+Supabase+JWT-custom ponta-a-ponta. Não entrega pedidos, pagamentos,
freeform, geo, B2B, antifraude nem workers funcionando.

## 2. Decisões fixadas (entrada deste spec)

- **Infra (lean):** Express + Supabase apenas. Sem Redis/BullMQ/workers/gateways
  de pagamento nesta fatia — entram nos subsistemas que de fato os exigem.
- **Schema:** modelar agora as tabelas centrais (não só o mínimo da fatia, não o
  schema inteiro de 40+ tabelas).
- **Auth:** JWT custom no Express, fiel ao cap. 15 (bcrypt cost 12, código de 6
  dígitos por email, access 15min + refresh 30d). **Sem Supabase Auth.**
- **Estrutura:** monorepo npm workspaces — frontend atual movido para `apps/web`,
  backend novo em `apps/api`.
- **Supabase:** projeto hosted via a integração já conectada na sessão.
  Migrations aplicadas no projeto remoto.
- **Acesso a dados — Abordagem A:** API conecta com `service_role`; autorização
  aplicada na camada Express (middleware valida o JWT custom). RLS habilitado em
  todas as tabelas como defesa em profundidade (backstop), não como barreira
  primária. Espelha a arquitetura do cap. 8.3 (Frontend → levo-api REST;
  levo-api → Postgres direto; Frontend → Supabase Realtime via WebSocket).

## 3. Arquitetura — estrutura do monorepo

```
levo/                      ← raiz: git + npm workspaces ["apps/*","packages/*"]
├─ package.json
├─ apps/
│  ├─ web/                 ← frontend atual movido (src/, index.html, vite.config.js)
│  └─ api/                 ← Express 5 + TS (levo-api)
├─ packages/
│  └─ shared/              ← schemas Zod compartilhados web↔api (validação + tipos)
├─ supabase/
│  └─ migrations/          ← SQL versionado, aplicado no projeto hosted
└─ LEVO_Documento_Mestre_v2.0.txt
```

`apps/web` continua rodando sem mudança de comportamento
(`npm run dev -w apps/web`). `packages/shared` exporta os contratos Zod que
servem tanto como validação na API quanto como tipos no front.

## 4. Componentes — estrutura interna do `apps/api`

```
apps/api/src/
├─ config/        ← env validado por Zod (falha no boot se faltar var)
├─ db/            ← client Supabase (service_role) + helpers de query
├─ http/          ← app Express; middlewares: requestId, auth, rateLimit, error
├─ modules/
│  └─ auth/       ← routes + service + repository (a fatia vertical)
├─ lib/           ← jwt, password (bcrypt), EmailSender (interface + impl dev)
├─ errors/        ← AppError tipado + mapeamento → HTTP
└─ server.ts      ← bootstrap
```

Regras de isolamento (cada unidade tem um propósito, testável isolada):

- `http` não conhece SQL.
- `modules/*/service` não conhece Express (recebe/retorna dados puros).
- `repository` é o único que toca o DB.
- `errors` centraliza o mapeamento; nada de `try/catch` espalhado nas rotas.

## 5. Dados — schema central + migrations

Migration inicial em `supabase/migrations/`, aplicada no projeto hosted via a
integração conectada. Contratos copiados fielmente do doc onde já existem.

Tabelas:

- **users** — id (uuid pk), email (unique, not null), password_hash (bcrypt
  cost 12), full_name, phone (nullable), phone_verified_at (nullable),
  context_mode (`tourist|resident|guest`, nullable), created_at.
- **email_verification_codes** — id, user_id (fk), code (6 dígitos), expires_at,
  consumed_at (nullable).
- **refresh_tokens** — id, user_id (fk), token_hash, expires_at (30d),
  revoked_at (nullable).
- **establishments** — id, owner_user_id (fk), cnpj, name, pix_key, status,
  commission_bps.
- **products** — id, establishment_id (fk), name, price_cents (bigint),
  photo_url (nullable), active (bool).
- **orders** — id, customer_id (fk), establishment_id (fk, nullable para
  freeform), flow (`verified|freeform`), state (enum com TODOS os estados
  canônicos do cap. 10.1: comuns + verificado + freeform), total_cents,
  created_at.
- **order_events** — append-only, shape exato do cap. 10.4: id, order_id,
  event_type, from_state, to_state, actor_type, actor_id, triggered_by,
  payload_json, ip_address, user_agent, created_at.
- **wallets** — `CREATE TABLE` exato do cap. 11.4.1 (id, user_id, user_type
  check `customer|courier|merchant|lodging`, available_cents, blocked_cents,
  currency, updated_at).
- **wallet_transactions** — `CREATE TABLE` exato do cap. 11.4.1 (ledger
  append-only com type check, amount_cents, balance_after_cents, reference,
  provider, created_at).
- **payments** — `CREATE TABLE` exato do cap. 11.4.2 (provider check
  `asaas|stripe`, provider_payment_id, amount_cents, currency, fx_rate,
  amount_brl_cents, status, method, raw_response jsonb, created_at).

RLS habilitado em todas as tabelas com políticas mínimas (dono lê o próprio
registro) como backstop. A API usa `service_role`, então o gatekeeper efetivo
nesta fatia é a camada de autorização Express.

Tabelas de pedidos/wallet/payments são criadas agora (decisão "schema completo
das centrais") mas só `users`, `email_verification_codes` e `refresh_tokens`
têm lógica exercitada nesta fatia. As demais ficam prontas para os
subsistemas #2–#4.

## 6. Fluxo de dados — fatia vertical de auth

Contratos em `packages/shared` como schemas Zod (request + response).

| Método | Rota | Comportamento |
|---|---|---|
| POST | `/auth/register` | valida body; cria user (senha→bcrypt cost 12); gera código 6 dígitos; `EmailSender.send()` |
| POST | `/auth/verify-email` | valida código não-consumido e não-expirado; marca email verificado; consome o código |
| POST | `/auth/login` | valida senha; emite access JWT (15min) + refresh token (30d, armazenado como hash) |
| POST | `/auth/refresh` | valida refresh não-revogado/não-expirado; rotaciona refresh; emite novo access |
| POST | `/auth/logout` | revoga o refresh token atual |
| GET | `/me` | rota protegida; retorna o usuário a partir do access JWT — prova o middleware ponta-a-ponta |

- **EmailSender:** interface `send(to, code)` com implementação **dev-mode** que
  loga o código no terminal. Adapter Resend real é escopo do subsistema #1.
- **Rate limit:** 5 tentativas / 15 min nos endpoints sensíveis (cap. 15.3).
  Gancho para CAPTCHA após 3 falhas previsto no middleware, sem implementar o
  provedor de CAPTCHA nesta fatia.
- **JWT:** access e refresh com segredos distintos; refresh rotacionado a cada
  uso; refresh persistido apenas como hash.

## 7. Tratamento de erros e validação

- Toda entrada validada por Zod na borda. Body inválido → HTTP 400 com payload
  padronizado `{ error: { code, message, details } }`.
- `AppError` tipado (ex.: `AUTH_INVALID_CREDENTIALS`, `CODE_EXPIRED`,
  `CODE_ALREADY_USED`, `REFRESH_REVOKED`) mapeado para status HTTP por um único
  error-middleware. Erros não previstos → 500 genérico (sem vazar stack), logado
  estruturado.
- Logs estruturados (Pino), com `requestId` por requisição.

## 8. Configuração e segredos

`config/env.ts` valida no boot (Zod) e mata o processo se faltar:
`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `JWT_ACCESS_SECRET`,
`JWT_REFRESH_SECRET`, `PORT`. Segredos via `.env` (gitignored). A lista exata e
de onde obter cada valor será entregue no plano de implementação.

## 9. Estratégia de testes

- **Unit (Vitest):** assinar/verificar JWT; hash e verificação de senha;
  geração/expiração/consumo de código; validador puro de transição de estado do
  pedido (sem I/O).
- **Integração (supertest):** fluxo completo `register → verify-email → login →
  refresh → /me → logout` contra um schema de teste no Supabase, com asserts no
  banco (user criado, código consumido, refresh revogado).

## 10. Critérios de sucesso (definição de "funciona")

1. `npm test -w apps/api` verde (unit + integração).
2. `apps/web` continua rodando como antes após a migração para o monorepo.
3. Fluxo manual via `curl`: registrar → pegar o código do log dev → verificar →
   logar → chamar `GET /me` com o access JWT e receber o usuário; `refresh`
   devolve novo access; `logout` invalida o refresh.
4. Migrations aplicadas com sucesso no projeto Supabase hosted; todas as tabelas
   centrais existem com RLS habilitado.

## 11. Fora de escopo (YAGNI explícito)

Redis/BullMQ/workers; Asaas/Stripe; Mapbox/PostGIS; adapter Resend real;
WhatsApp/SMS OTP e validação de telefone; antifraude/device fingerprint/velocity;
Supabase Realtime; apps Entregador/Painel/Backoffice; lógica de negócio de
pedidos/catálogo/pagamentos. Cada item pertence ao seu subsistema (#1–#10). As
tabelas centrais já são criadas aqui para que esses subsistemas não retrabalhem
o schema.
