# Subsistema #4a — Núcleo Wallet + Payments + Split (PIX/Asaas) — Design

> Decomposição do capítulo 11 do Documento Mestre (Pagamentos, Wallet Interna e Reconciliação). Este spec cobre **somente o #4a**. Sub-projetos derivados, fora deste spec: **#4b** saques/repasse + hold/OTP; **#4c** Stripe/câmbio/3DS ao vivo; reconciliação cruzada diária + retry real de webhook → **#10 Workers**; buffer/reconciliação freeform → depende do **#5 Freeform**.

**Data:** 2026-05-19
**Branch:** `feat/backend-foundation` (continuação da cadência subsistema-a-subsistema)
**Stack:** Node 22 + Express 5 + TypeScript ESM + Supabase (service_role) + Vitest. Frontend React 18 + Vite (`apps/web`).

## 1. Objetivo

Substituir os hooks stand-in operator-gated do #3 (`paymentConfirmed`/`paymentFailed`, hoje só `applyTransition`) por lógica financeira real: cobrança PIX via interface de provider, registro normalizado de pagamento, split interno na wallet do LEVÔ (fonte da verdade em PostgreSQL), liberação de saldo no COMPLETED, e estorno no REFUNDED — tudo atômico, idempotente e em centavos inteiros. Conectar o checkout do cliente (`[[frontend-must-be-wired]]`).

Verificação Supabase/Asaas ao vivo é **adiada por design** (`[[backend-build-cadence]]`, `[[supabase-provisioning-workflow]]`): o gate de aceitação é build + unit/fake; as suites e2e contra Supabase placeholder falham por design (~5 s timeout), não são defeito.

## 2. Princípio arquitetural

Matemática de negócio em TypeScript puro e testável; o Postgres só faz persistência atômica. O split **não** é feito pelo gateway — é feito no banco do LEVÔ via lançamentos na wallet interna (cap. 11.4).

## 3. Componentes

Espelha o padrão #1/#2/#3 (`repository`/`service`/`routes` + libs puras; service via factory com DI; fake em memória para testes; `now: () => Date` injetado).

- `apps/api/src/lib/money.ts` — helpers de centavos inteiros: rateio sem perda de centavo (o resto/sobra de arredondamento vai para a plataforma), soma conferida.
- `apps/api/src/lib/paymentSplit.ts` — calculadora **pura**. Entrada: `{ itemsTotalCents, deliveryFeeCents, serviceFeeCents, markupCents, commissionBps, courierTakeRateBps }`. Saída: lista de linhas de ledger `{ walletRef, type, amountCents }` para estabelecimento (`credit_blocked`), frete-suspense (`credit_blocked`, ver §5), plataforma (`credit_available`). Soma das linhas == total recebido (assert). Reusa `commissionBpsForVolume`/`commission_bps_snapshot` do #3. Inclui `refundLines(orderState, payment)` que codifica a matriz de absorção de perdas do cap. 11.9.
- `apps/api/src/modules/payments/payment.provider.ts` — `interface PaymentProvider { name; createPayment(input); getStatus(id); refund(id, amount?); handleWebhook(rawBody, signature) }`. `FakeProvider` (default em runtime e em todos os unit/fake tests; QR/copia-e-cola PIX determinístico; status avança por chamada explícita; modo de falha explícito para testes). `AsaasProvider` estruturalmente completo (cobrança PIX, mapeamento de status PENDING/RECEIVED/CONFIRMED/OVERDUE/REFUNDED/RECEIVED_IN_CASH, refund, `handleWebhook` com verificação de assinatura HMAC + idempotência por `event_id`) selecionado **apenas** quando `ASAAS_API_KEY`/`ASAAS_WEBHOOK_SECRET` presentes no env — código presente, **não verificado live por design**. `selectProvider(ctx)`: no #4a sempre Fake/Asaas; gancho de roteamento dinâmico reservado para #4c.
- `apps/api/src/modules/payments/payments.repository.ts` — acesso Supabase: `rpcApplyPayment`, `rpcReleaseBlocked`, `rpcReversePayment` (chamam `supabase.rpc(...)`), `getPaymentByOrder`, `upsertPendingPayment`, `getWalletByOwner`, `listWalletTx`. Tipos de linha + `interface PaymentsRepo`. Fake em memória simula as 3 RPCs (transação lógica + idempotência) para os testes de service.
- `apps/api/src/modules/payments/payments.service.ts` — `makePaymentsService({ repo, provider, orders, now })`. **Direção de dependência: payments → orders (sem ciclo).** `orders` é uma fatia injetada do orders.service do #3 (`paymentConfirmed`, `paymentFailed`, `loadOrder`); o código do #3 **não é modificado** — o caminho operator-driven de confirmação passa a ser `/payments-api/.../simulate-confirm`, que chama `payments.settlePayment` → `orders.paymentConfirmed` injetado. O método/rota `paymentConfirmed` original do #3 fica superseded mas intacto (mesma filosofia de "legacy intocado" do #3). Métodos: `initiatePayment`, `settlePayment`, `releaseOnCompleted`, `refundOrder`, `getOrderPayment`, `getMyWallet`, `listMyWalletTx`. `_internal` por último (padrão #3).
- `apps/api/src/modules/payments/payments.routes.ts` — router injetável montado em `/payments-api` (2 edições cirúrgicas em `app.ts`, após `/orders-api`).
- `packages/shared/src/payments.ts` — zod + interfaces `InitiatePaymentResponse`, `PaymentView`, `WalletView`, `WalletTxView`; `index.ts` ganha `export * from './payments.js'`.
- `apps/web/src/lib/payments-api.js` — `payOrder(id)`, `getOrderPayment(id)`, `getWallet()`, `listWalletTx()` (idioma `withAuthRetry(() => apiX(path, body, { accessToken: getAccess() }))`).

**Endpoints** (`api.js` é GET/POST-only → tudo GET/POST, sem aliases):

| Método/rota | Auth | Função |
|---|---|---|
| `POST /payments-api/orders/:id/pay` | dono do pedido | inicia cobrança PIX, retorna `{ provider, qr, copiaECola, paymentId, status }` (reentrante) |
| `GET /payments-api/orders/:id/payment` | dono do pedido ou merchant do estabelecimento | status do pagamento do pedido |
| `GET /payments-api/wallet` | autenticado | saldo do próprio (`available_cents`/`blocked_cents`) |
| `GET /payments-api/wallet/transactions` | autenticado | extrato (ledger paginado simples) |
| `POST /payments-api/webhooks/asaas` | assinatura HMAC (sem JWT), `express.raw()` | webhook real — **presente, live-adiado** |
| `POST /payments-api/orders/:id/simulate-confirm` | operator (stand-in) | dirige `settlePayment(confirmed)` em teste/UI |
| `POST /payments-api/orders/:id/simulate-fail` | operator (stand-in) | dirige `settlePayment(failed)` |
| `POST /payments-api/orders/:id/release` | operator (stand-in) | dispara `releaseOnCompleted` (blocked→available) sem modificar a rota `markDelivered` do #3; #10 automatiza |

`AppError` ganha: `PAYMENT_NOT_FOUND`, `PAYMENT_ALREADY_SETTLED`, `WALLET_NOT_FOUND`, `WEBHOOK_SIGNATURE_INVALID`, `PROVIDER_ERROR`.

## 4. Modelo de dados — migração `0005_payments_wallet.sql`

Idempotente, aditiva a `0001`/`0004`, RLS habilitado **sem policies** (backstop service_role — "Approach A", igual #0–#3; a API usa service_role e bypassa RLS; não é bug). Entregue como arquivo `.sql` para o usuário aplicar no SQL Editor — **nunca aplicada por agente** (`[[supabase-provisioning-workflow]]`).

**`wallets`**: `id uuid pk default gen_random_uuid()`, `user_id uuid null` (null = wallet de plataforma/suspense), `user_type text not null check ('customer','courier','merchant','lodging','platform','platform_suspense')`, `available_cents bigint not null default 0`, `blocked_cents bigint not null default 0`, `currency text not null default 'BRL'`, `updated_at timestamptz not null default now()`. Índice único parcial `(user_id,user_type,currency) where user_id is not null`; wallets `platform`/`platform_suspense` resolvidas por `user_type` (uma de cada por currency, índice único parcial `where user_id is null`). Extensão consciente do schema do doc com `platform`/`platform_suspense` para acomodar a parcela da plataforma e o frete líquido pré-#6.

**`wallet_transactions`** (ledger append-only): `id uuid pk default gen_random_uuid()`, `wallet_id uuid not null references wallets(id)`, `order_id uuid null references orders(id)`, `type text not null check ('credit_blocked','credit_available','debit_withdraw','debit_chargeback','credit_adjustment','debit_adjustment','transfer_blocked_to_available')`, `amount_cents bigint not null` (sempre positivo; o sinal/efeito é implícito no `type`), `balance_after_cents bigint not null`, `reference text null` (id do pagamento de origem), `provider text null`, `created_at timestamptz not null default now()`. Índices: `(wallet_id, created_at)`, `(order_id)`. Append-only por convenção do service (nunca UPDATE/DELETE).

**`payments`**: `id uuid pk default gen_random_uuid()`, `order_id uuid not null references orders(id)`, `provider text not null check ('asaas','stripe','fake')`, `provider_payment_id text null`, `amount_cents bigint not null`, `currency text not null default 'BRL'`, `fx_rate numeric null`, `amount_brl_cents bigint null`, `status text not null check ('pending','confirmed','failed','refunded')`, `method text null`, `event_id text null`, `raw_response jsonb null`, `created_at timestamptz not null default now()`, `updated_at timestamptz not null default now()`. Índices únicos parciais: `(provider, provider_payment_id) where provider_payment_id is not null` e `(provider, event_id) where event_id is not null` — idempotência no nível do banco. Índice `(order_id)`.

**RPCs** (mesma migração, `language plpgsql security definer`, transacionais, idempotentes; **não recalculam split** — só persistem linhas já calculadas em TS e derivam `balance_after_cents`):

- `apply_payment(p_payment jsonb, p_ledger jsonb)` → marca/insere `payments` como `confirmed` (no-op se já `confirmed` ou `event_id`/`provider_payment_id` já visto), insere N `wallet_transactions`, faz upsert incremental de `wallets.available_cents`/`blocked_cents`. Retorna o `payment` resultante.
- `release_blocked(p_order_id uuid)` → para cada wallet com saldo bloqueado do pedido, gera `transfer_blocked_to_available` (blocked→available). No-op se já liberado.
- `reverse_payment(p_order_id uuid, p_reason text, p_lines jsonb)` → gera `debit_chargeback` (se ainda blocked) ou `debit_adjustment` (se já available) zerando os créditos do pedido; marca `payments.status='refunded'`. No-op se já `refunded`.

## 5. Frete líquido pré-#6

Enquanto o subsistema de entregadores (#6) não existe, a parcela de frete líquido (frete − take rate) é creditada `credit_blocked` numa wallet `platform_suspense` (não inventa usuário entregador). O split aritmético permanece completo e auditável (a soma fecha com o total). #6 fará a transferência suspense→entregador quando atribuir o courier. Registrado como follow-up carry-forward.

## 6. Fluxo de dados (centavos inteiros)

1. Pedido em `PAYMENT_PENDING` (criado no #3; `items_total_cents`, `commission_bps_snapshot` já congelados; `pix_initial` deadline já no #3).
2. `POST /payments-api/orders/:id/pay` → `selectProvider` → `createPayment` (Fake/Asaas) → `upsertPendingPayment` (`payments` pending) → resposta `{ provider, qr, copiaECola, paymentId, status }`. **Reentrante**: pending existente do mesmo pedido é retornado como está (idempotente, não duplica cobrança).
3. Confirmação: webhook real (`POST /payments-api/webhooks/asaas`, `express.raw()`, assinatura) **ou** `POST /payments-api/orders/:id/simulate-confirm` (operator stand-in) → `settlePayment`: mapeia status do provider → `paymentSplit` calcula linhas → `rpcApplyPayment` (atômico, idempotente) → `orders.paymentConfirmed` (`applyTransition` conforme máquina do #3) → `seek_courier` segue como no #3.
4. Falha/expiração (deadline `pix_initial` do #3): webhook OVERDUE / `simulate-fail` → `payments.status='failed'` + `orders.paymentFailed` (→`PAYMENT_FAILED`). Sem lançamentos de ledger.
5. Pedido em `COMPLETED` (#3, via `markDelivered`) → `POST /payments-api/orders/:id/release` (operator stand-in até #10; **não modifica** a rota `markDelivered` do #3) → `releaseOnCompleted` → `rpcReleaseBlocked` (blocked→available estabelecimento + frete-suspense). Verifica que o pedido está `COMPLETED` antes de liberar.
6. Estado `REFUNDED` (#3) → `refundOrder` → `provider.refund` + `rpcReversePayment` com `paymentSplit.refundLines(orderState, payment)` (matriz cap. 11.9). Sempre pelo mesmo provider do pagamento original.

## 7. Erros

Envelope `{ error: { code, message } }` via `errorMiddleware` (igual #3); `AppError(code, status, message, details?)`. Webhook com assinatura inválida → 401 `WEBHOOK_SIGNATURE_INVALID` sem vazar detalhe. Falha de gateway → `PROVIDER_ERROR` (Fake nunca falha salvo modo de teste explícito). RPC idempotente: reentrega de webhook não duplica ledger (no-op se `event_id`/`provider_payment_id` já visto). Soma do split conferida em TS antes de tocar o banco: divergência de arredondamento ≤ Nº de linhas em centavos → resto para a plataforma (sem erro); divergência maior → lança `PROVIDER_ERROR` antes de qualquer escrita.

## 8. Frontend (apps/web)

`apps/web/src/lib/payments-api.js` no idioma estabelecido. Telas (padrão de fiação #2/#3: export nomeado, hooks aliasados, `busy`/`err` locais, nunca crasha em falha de API — fallback estático + mensagem não-bloqueante, seam `window.__levoOrderId`, copy PT e layout preservados):

- `ScreenCheckout` (Checkout.jsx): botão pagar → `payOrder(id)` → exibe QR + copia-e-cola PIX retornados; poll de `getOrderPayment(id)` (intervalo simples com cleanup `alive`); ao `confirmed` → `onContinue()` (Sucesso); ao `failed` → navega para `ScreenPaymentFailed`. `data-testid` para QR, status e erro.
- `ScreenPaymentFailed` (ClientCritical.jsx): retry chama `payOrder(id)` novamente; export nomeado; sem crash.
- Endpoint de saldo/extrato exposto (`GET /payments-api/wallet`, `/wallet/transactions`) e exibido onde houver ponto natural já existente (sem criar tela nova de carteira no #4a).

## 9. Testes (TDD; gate = build + unit/fake; live adiado)

- `money.test.ts`, `paymentSplit.test.ts` — puros, exaustivos: fluxo verificado, refund matrix (cap. 11.9), sem perda de centavo, resto para plataforma.
- `payment.provider.test.ts` — FakeProvider completo; AsaasProvider apenas mapeamento puro de status e verificação de assinatura (sem rede).
- `paymentsService.test.ts` — fake `PaymentsRepo` em memória simulando as 3 RPCs: pay → confirm → split → release → refund; idempotência (webhook duplicado), reentrância (pay duas vezes), settle de pagamento inexistente, refund de pedido não pago.
- `paymentsRoutes.test.ts` — supertest com service injetado: auth/owner/operator, webhook `express.raw()` + assinatura válida/inválida, idempotência de evento.
- `payments.test.ts` — e2e live **adiado por design** (tsc 0; falha ~5 s contra Supabase placeholder, igual `orders.test.ts` do #3 — deferred-not-defect).
- Frontend: `payments-api.test.js` (client) + `payments-wiring.test.jsx` (jsdom, mock do client: pay→QR visível, poll→confirmed→onContinue, failed→PaymentFailed, falha de API não crasha).
- Regressão: suites #0–#3 (apps/api scoped, packages/shared, apps/web) permanecem verdes.

## 10. Fora de escopo do #4a

Saques/repasse + hold/OTP (#4b); Stripe/câmbio/3DS ao vivo (#4c); reconciliação cruzada diária + retry real de webhook (worker #10); buffer/reconciliação freeform (#5); fundo de garantia (apenas registrado como lançamento contábil leve quando aplicável, sem motor de realocação). Verificação Supabase/Asaas ao vivo (aplicar `0005`, preencher `SUPABASE_URL`/service_role/`ASAAS_*` reais, rodar e2e + FE↔BE) **adiada** conforme `[[backend-build-cadence]]`.

## 11. Follow-ups carry-forward (registrar em memória ao concluir)

- Frete-suspense → transferência para entregador real em **#6**.
- Roteamento dinâmico de provider + Stripe/câmbio em **#4c**.
- Saques/repasse/hold/OTP em **#4b**.
- Reconciliação cruzada diária + retry de webhook em **#10**.
- Webhook Asaas real e `AsaasProvider` são estruturais, **não verificados live** — destravar no batch de verificação live junto com `0001`–`0005`.
- Mantém `[[subsystem2-followups]]` / `[[subsystem3-followups]]` inalterados.
