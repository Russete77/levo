# Backend Foundation (Subsistema #0) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up the LEVÔ backend skeleton (Express 5 + TS + Supabase) as an npm-workspaces monorepo, with the central DB schema modeled and one end-to-end auth vertical slice proving the stack.

**Architecture:** Monorepo (`apps/web`, `apps/api`, `packages/shared`). API connects to hosted Supabase with the `service_role` key; authorization is enforced in Express middleware against a custom JWT (no Supabase Auth). RLS is enabled as a backstop. Layers are isolated: `http` (no SQL) → `service` (no Express) → `repository` (only DB access).

**Tech Stack:** Node 22, Express 5, TypeScript, Zod, bcryptjs, jsonwebtoken, @supabase/supabase-js, pino, express-rate-limit, Vitest, supertest, tsx.

**Scope:** This plan implements ONLY subsystem #0 (Fundação) per `docs/superpowers/specs/2026-05-17-backend-foundation-design.md`. It does NOT build orders/payments/freeform/geo/B2B/antifraud/workers — only the skeleton, the central schema, and the auth slice.

---

## File Structure

```
levo/
├─ package.json                         # MODIFY → workspaces root manifest
├─ apps/
│  ├─ web/                              # MOVE current frontend here
│  │  ├─ package.json                   # the old root package.json
│  │  ├─ index.html, vite.config.js, src/
│  └─ api/
│     ├─ package.json
│     ├─ tsconfig.json
│     ├─ vitest.config.ts
│     ├─ .env.example
│     └─ src/
│        ├─ config/env.ts               # Zod-validated env, fails at boot
│        ├─ db/supabase.ts              # service_role client
│        ├─ errors/AppError.ts          # typed errors
│        ├─ http/app.ts                 # Express app factory
│        ├─ http/middleware/error.ts    # central error → HTTP
│        ├─ http/middleware/requestId.ts
│        ├─ http/middleware/auth.ts     # JWT guard
│        ├─ http/middleware/rateLimit.ts
│        ├─ lib/password.ts             # bcryptjs wrapper
│        ├─ lib/jwt.ts                  # access/refresh sign+verify
│        ├─ lib/email.ts                # EmailSender interface + dev impl
│        ├─ lib/orderState.ts           # pure state-transition validator
│        ├─ modules/auth/auth.repository.ts
│        ├─ modules/auth/auth.service.ts
│        ├─ modules/auth/auth.routes.ts
│        └─ server.ts                   # bootstrap
│     └─ test/
│        ├─ unit/*.test.ts
│        └─ integration/auth.test.ts
├─ packages/
│  └─ shared/
│     ├─ package.json
│     ├─ tsconfig.json
│     └─ src/auth.ts                    # Zod request/response contracts
└─ supabase/
   └─ migrations/0001_core_schema.sql
```

---

### Task 1: Convert root to npm workspaces, move frontend to `apps/web`

**Files:**
- Create: `apps/web/` (move target)
- Modify: root `package.json`
- Create: root `package.json` (workspaces manifest)

- [ ] **Step 1: Inspect current root package.json**

Run: `cat package.json`
Expected: the current frontend manifest (`name: levo-app`, vite scripts, react deps).

- [ ] **Step 2: Move frontend files into `apps/web`**

Run:
```bash
mkdir -p apps/web
git mv package.json apps/web/package.json 2>/dev/null || mv package.json apps/web/package.json
mv src apps/web/src
mv index.html apps/web/index.html
mv vite.config.js apps/web/vite.config.js
[ -f README.md ] && mv README.md apps/web/README.md || true
```
Expected: `apps/web/` now contains `package.json`, `src/`, `index.html`, `vite.config.js`.

- [ ] **Step 3: Write the new root workspaces manifest**

Create `package.json`:
```json
{
  "name": "levo",
  "private": true,
  "version": "0.1.0",
  "workspaces": ["apps/*", "packages/*"],
  "scripts": {
    "dev:web": "npm run dev -w apps/web",
    "dev:api": "npm run dev -w apps/api",
    "test:api": "npm run test -w apps/api"
  }
}
```

- [ ] **Step 4: Install and verify the web app still builds**

Run:
```bash
npm install
npm run build -w apps/web
```
Expected: install succeeds; `vite build` completes with `dist/` output and no error.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: convert repo to npm workspaces, move frontend to apps/web"
```

---

### Task 2: Scaffold `packages/shared` with auth Zod contracts

**Files:**
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/auth.ts`
- Test: `packages/shared/src/auth.test.ts`

- [ ] **Step 1: Create the package manifest**

Create `packages/shared/package.json`:
```json
{
  "name": "@levo/shared",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "src/index.ts",
  "exports": { ".": "./src/index.ts" },
  "dependencies": { "zod": "^3.23.8" }
}
```

Create `packages/shared/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "declaration": true,
    "skipLibCheck": true
  },
  "include": ["src"]
}
```

- [ ] **Step 2: Write the failing test**

Create `packages/shared/src/auth.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { RegisterRequest, VerifyEmailRequest } from './auth.js';

describe('auth contracts', () => {
  it('accepts a valid register payload', () => {
    const r = RegisterRequest.safeParse({
      email: 'a@b.com', password: '12345678', fullName: 'Ana'
    });
    expect(r.success).toBe(true);
  });
  it('rejects short password', () => {
    const r = RegisterRequest.safeParse({
      email: 'a@b.com', password: '123', fullName: 'Ana'
    });
    expect(r.success).toBe(false);
  });
  it('requires a 6-digit code', () => {
    const r = VerifyEmailRequest.safeParse({ email: 'a@b.com', code: '12' });
    expect(r.success).toBe(false);
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npx vitest run packages/shared/src/auth.test.ts`
Expected: FAIL — cannot resolve `./auth.js`.

- [ ] **Step 4: Implement the contracts**

Create `packages/shared/src/auth.ts`:
```ts
import { z } from 'zod';

export const RegisterRequest = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(1)
});
export type RegisterRequest = z.infer<typeof RegisterRequest>;

export const VerifyEmailRequest = z.object({
  email: z.string().email(),
  code: z.string().regex(/^\d{6}$/)
});
export type VerifyEmailRequest = z.infer<typeof VerifyEmailRequest>;

export const LoginRequest = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});
export type LoginRequest = z.infer<typeof LoginRequest>;

export const RefreshRequest = z.object({ refreshToken: z.string().min(1) });
export type RefreshRequest = z.infer<typeof RefreshRequest>;

export const TokenPair = z.object({
  accessToken: z.string(),
  refreshToken: z.string()
});
export type TokenPair = z.infer<typeof TokenPair>;

export const MeResponse = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  fullName: z.string(),
  emailVerified: z.boolean()
});
export type MeResponse = z.infer<typeof MeResponse>;
```

Create `packages/shared/src/index.ts`:
```ts
export * from './auth.js';
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run packages/shared/src/auth.test.ts`
Expected: PASS (3 tests).

- [ ] **Step 6: Commit**

```bash
git add packages/shared
git commit -m "feat(shared): auth request/response Zod contracts"
```

---

### Task 3: Scaffold `apps/api` (Express skeleton + env config + health route)

**Files:**
- Create: `apps/api/package.json`, `apps/api/tsconfig.json`, `apps/api/vitest.config.ts`, `apps/api/.env.example`
- Create: `apps/api/src/config/env.ts`, `apps/api/src/http/app.ts`, `apps/api/src/server.ts`
- Test: `apps/api/test/integration/health.test.ts`

- [ ] **Step 1: Create manifests and config**

Create `apps/api/package.json`:
```json
{
  "name": "@levo/api",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/server.js",
    "test": "vitest run"
  },
  "dependencies": {
    "@levo/shared": "*",
    "@supabase/supabase-js": "^2.45.4",
    "bcryptjs": "^2.4.3",
    "express": "^5.0.1",
    "express-rate-limit": "^7.4.0",
    "jsonwebtoken": "^9.0.2",
    "pino": "^9.4.0",
    "pino-http": "^10.3.0",
    "zod": "^3.23.8"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/express": "^5.0.0",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/supertest": "^6.0.2",
    "supertest": "^7.0.0",
    "tsx": "^4.19.1",
    "typescript": "^5.6.2",
    "vitest": "^2.1.1"
  }
}
```

Create `apps/api/tsconfig.json`:
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "outDir": "dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true
  },
  "include": ["src"]
}
```

Create `apps/api/vitest.config.ts`:
```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: { environment: 'node', include: ['test/**/*.test.ts'] }
});
```

Create `apps/api/.env.example`:
```
PORT=3000
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
```

- [ ] **Step 2: Write the failing test**

Create `apps/api/test/integration/health.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';

describe('GET /health', () => {
  it('returns 200 ok', async () => {
    const res = await request(createApp()).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});
```

- [ ] **Step 3: Run test to verify it fails**

Run: `npm install && npx vitest run test/integration/health.test.ts -w apps/api`
Expected: FAIL — cannot resolve `../../src/http/app.js`.

- [ ] **Step 4: Implement env, app factory, server**

Create `apps/api/src/config/env.ts`:
```ts
import { z } from 'zod';

const Env = z.object({
  PORT: z.coerce.number().default(3000),
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16)
});

const parsed = Env.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}
export const env = parsed.data;
```

Create `apps/api/src/http/app.ts`:
```ts
import express, { type Express } from 'express';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  return app;
}
```

Create `apps/api/src/server.ts`:
```ts
import { env } from './config/env.js';
import { createApp } from './http/app.js';

const app = createApp();
app.listen(env.PORT, () => {
  console.log(`levo-api listening on :${env.PORT}`);
});
```

- [ ] **Step 5: Run test to verify it passes**

Run: `npx vitest run test/integration/health.test.ts -w apps/api`
Expected: PASS (1 test). Note: `health.test.ts` imports only `app.ts`, which does not import `env.ts`, so no env is required for this test.

- [ ] **Step 6: Commit**

```bash
git add apps/api package-lock.json
git commit -m "feat(api): express skeleton, env config, health route"
```

---

### Task 4: Typed errors + central error middleware

**Files:**
- Create: `apps/api/src/errors/AppError.ts`
- Create: `apps/api/src/http/middleware/error.ts`
- Modify: `apps/api/src/http/app.ts`
- Test: `apps/api/test/integration/error.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/error.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { AppError } from '../../src/errors/AppError.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';

describe('errorMiddleware', () => {
  it('maps AppError to its status and code', async () => {
    const app = express();
    app.get('/boom', () => { throw new AppError('AUTH_INVALID_CREDENTIALS', 401, 'bad creds'); });
    app.use(errorMiddleware);
    const res = await request(app).get('/boom');
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: { code: 'AUTH_INVALID_CREDENTIALS', message: 'bad creds' }
    });
  });
  it('maps unknown errors to 500 without leaking', async () => {
    const app = express();
    app.get('/boom', () => { throw new Error('secret stack detail'); });
    app.use(errorMiddleware);
    const res = await request(app).get('/boom');
    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: { code: 'INTERNAL', message: 'Internal error' } });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/integration/error.test.ts -w apps/api`
Expected: FAIL — cannot resolve `AppError.js`.

- [ ] **Step 3: Implement AppError and middleware**

Create `apps/api/src/errors/AppError.ts`:
```ts
export type AppErrorCode =
  | 'VALIDATION'
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_REQUIRED'
  | 'EMAIL_TAKEN'
  | 'CODE_INVALID'
  | 'CODE_EXPIRED'
  | 'CODE_ALREADY_USED'
  | 'REFRESH_INVALID'
  | 'RATE_LIMITED';

export class AppError extends Error {
  constructor(
    public readonly code: AppErrorCode,
    public readonly status: number,
    message: string,
    public readonly details?: unknown
  ) {
    super(message);
  }
}
```

Create `apps/api/src/http/middleware/error.ts`:
```ts
import type { ErrorRequestHandler } from 'express';
import { AppError } from '../../errors/AppError.js';

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    res.status(err.status).json({
      error: { code: err.code, message: err.message, ...(err.details ? { details: err.details } : {}) }
    });
    return;
  }
  res.status(500).json({ error: { code: 'INTERNAL', message: 'Internal error' } });
};
```

Modify `apps/api/src/http/app.ts` — add the middleware as the LAST `app.use` before `return app;`:
```ts
import express, { type Express } from 'express';
import { errorMiddleware } from './middleware/error.js';

export function createApp(): Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });
  app.use(errorMiddleware);
  return app;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/integration/error.test.ts -w apps/api`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/errors apps/api/src/http apps/api/test/integration/error.test.ts
git commit -m "feat(api): typed AppError + central error middleware"
```

---

### Task 5: Password hashing (bcryptjs, cost 12)

**Files:**
- Create: `apps/api/src/lib/password.ts`
- Test: `apps/api/test/unit/password.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/password.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { hashPassword, verifyPassword } from '../../src/lib/password.js';

describe('password', () => {
  it('hashes and verifies correctly', async () => {
    const hash = await hashPassword('hunter2pw');
    expect(hash).not.toBe('hunter2pw');
    expect(await verifyPassword('hunter2pw', hash)).toBe(true);
    expect(await verifyPassword('wrong', hash)).toBe(false);
  });
  it('uses cost factor 12', async () => {
    const hash = await hashPassword('x12345678');
    expect(hash.split('$')[2]).toBe('12');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/password.test.ts -w apps/api`
Expected: FAIL — cannot resolve `password.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/password.ts`:
```ts
import bcrypt from 'bcryptjs';

const COST = 12;

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, COST);
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/password.test.ts -w apps/api`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/password.ts apps/api/test/unit/password.test.ts
git commit -m "feat(api): bcrypt password hashing (cost 12)"
```

---

### Task 6: JWT sign/verify (access 15min, refresh 30d)

**Files:**
- Create: `apps/api/src/lib/jwt.ts`
- Test: `apps/api/test/unit/jwt.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/jwt.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { signAccess, signRefresh, verifyAccess, verifyRefresh } from '../../src/lib/jwt.js';

const secrets = { access: 'a'.repeat(20), refresh: 'r'.repeat(20) };

describe('jwt', () => {
  it('round-trips an access token', () => {
    const t = signAccess({ sub: 'user-1' }, secrets.access);
    expect(verifyAccess(t, secrets.access).sub).toBe('user-1');
  });
  it('round-trips a refresh token', () => {
    const t = signRefresh({ sub: 'user-1' }, secrets.refresh);
    expect(verifyRefresh(t, secrets.refresh).sub).toBe('user-1');
  });
  it('rejects an access token verified with the refresh secret', () => {
    const t = signAccess({ sub: 'user-1' }, secrets.access);
    expect(() => verifyAccess(t, secrets.refresh)).toThrow();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/jwt.test.ts -w apps/api`
Expected: FAIL — cannot resolve `jwt.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/jwt.ts`:
```ts
import jwt from 'jsonwebtoken';

export interface TokenClaims { sub: string; }

const ALG: jwt.Algorithm = 'HS256';

export function signAccess(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '15m', algorithm: ALG });
}

export function signRefresh(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '30d', algorithm: ALG });
}

function verifyToken(token: string, secret: string): TokenClaims {
  const d = jwt.verify(token, secret, { algorithms: [ALG] }) as jwt.JwtPayload;
  return { sub: String(d.sub) };
}

export function verifyAccess(token: string, secret: string): TokenClaims {
  return verifyToken(token, secret);
}

export function verifyRefresh(token: string, secret: string): TokenClaims {
  return verifyToken(token, secret);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/jwt.test.ts -w apps/api`
Expected: PASS (3 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/jwt.ts apps/api/test/unit/jwt.test.ts
git commit -m "feat(api): JWT access/refresh sign+verify"
```

---

### Task 7: EmailSender interface + dev implementation

**Files:**
- Create: `apps/api/src/lib/email.ts`
- Test: `apps/api/test/unit/email.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/email.test.ts`:
```ts
import { describe, it, expect, vi } from 'vitest';
import { DevEmailSender } from '../../src/lib/email.js';

describe('DevEmailSender', () => {
  it('logs the code and resolves', async () => {
    const logs: string[] = [];
    const sender = new DevEmailSender((m) => logs.push(m));
    await sender.sendVerificationCode('a@b.com', '123456');
    expect(logs.join(' ')).toContain('a@b.com');
    expect(logs.join(' ')).toContain('123456');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/email.test.ts -w apps/api`
Expected: FAIL — cannot resolve `email.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/email.ts`:
```ts
export interface EmailSender {
  sendVerificationCode(to: string, code: string): Promise<void>;
}

export class DevEmailSender implements EmailSender {
  constructor(private readonly log: (msg: string) => void = console.log) {}
  async sendVerificationCode(to: string, code: string): Promise<void> {
    this.log(`[DEV EMAIL] verification code for ${to}: ${code}`);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/email.test.ts -w apps/api`
Expected: PASS (1 test).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/email.ts apps/api/test/unit/email.test.ts
git commit -m "feat(api): EmailSender interface + dev sender"
```

---

### Task 8: Pure order-state transition validator

**Files:**
- Create: `apps/api/src/lib/orderState.ts`
- Test: `apps/api/test/unit/orderState.test.ts`

Implements the canonical states of Documento Mestre cap. 10.1 and a minimal
legal-transition guard (used by future subsystem #3; included here as the pure
unit the spec §9 calls for).

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/orderState.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import { ORDER_STATES, canTransition } from '../../src/lib/orderState.js';

describe('orderState', () => {
  it('includes canonical common, verified and freeform states', () => {
    expect(ORDER_STATES).toContain('CREATED');
    expect(ORDER_STATES).toContain('AWAITING_MERCHANT_ACCEPT');
    expect(ORDER_STATES).toContain('BROADCASTING');
    expect(ORDER_STATES).toContain('COMPLETED');
  });
  it('allows CREATED -> PAYMENT_PENDING', () => {
    expect(canTransition('CREATED', 'PAYMENT_PENDING')).toBe(true);
  });
  it('forbids CREATED -> COMPLETED', () => {
    expect(canTransition('CREATED', 'COMPLETED')).toBe(false);
  });
  it('forbids leaving a terminal state', () => {
    expect(canTransition('COMPLETED', 'IN_DELIVERY')).toBe(false);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/orderState.test.ts -w apps/api`
Expected: FAIL — cannot resolve `orderState.js`.

- [ ] **Step 3: Implement**

Create `apps/api/src/lib/orderState.ts`:
```ts
export const ORDER_STATES = [
  // common (cap. 10.1.1)
  'CREATED', 'PAYMENT_PENDING', 'PAYMENT_FAILED', 'IN_DELIVERY',
  'DELIVERED', 'COMPLETED', 'CANCELED_BY_CUSTOMER', 'DISPUTED', 'REFUNDED',
  // verified (cap. 10.1.2)
  'AWAITING_MERCHANT_ACCEPT', 'MERCHANT_ACCEPTED', 'MERCHANT_REJECTED',
  'MERCHANT_TIMEOUT', 'PREPARING', 'AWAITING_COURIER', 'COURIER_ASSIGNED',
  'COURIER_AT_PICKUP', 'PICKED_UP', 'NO_COURIER_AVAILABLE',
  // freeform (cap. 10.1.3)
  'BROADCASTING', 'NEGOTIATING_VALUE', 'VALUE_AGREED', 'AWAITING_PAYMENT',
  'PURCHASING', 'RECEIPT_PHOTO_PENDING', 'VALUE_OVERFLOW_ALERT', 'RECONCILED'
] as const;

export type OrderState = (typeof ORDER_STATES)[number];

const TERMINAL: ReadonlySet<OrderState> = new Set([
  'COMPLETED', 'CANCELED_BY_CUSTOMER', 'REFUNDED'
]);

// Minimal legal map for subsystem #0. Subsystem #3 extends this.
const ALLOWED: Partial<Record<OrderState, OrderState[]>> = {
  CREATED: ['PAYMENT_PENDING', 'CANCELED_BY_CUSTOMER'],
  PAYMENT_PENDING: ['AWAITING_MERCHANT_ACCEPT', 'BROADCASTING', 'PAYMENT_FAILED'],
  IN_DELIVERY: ['DELIVERED'],
  DELIVERED: ['COMPLETED', 'DISPUTED']
};

export function canTransition(from: OrderState, to: OrderState): boolean {
  if (TERMINAL.has(from)) return false;
  return (ALLOWED[from] ?? []).includes(to);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/orderState.test.ts -w apps/api`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/lib/orderState.ts apps/api/test/unit/orderState.test.ts
git commit -m "feat(api): canonical order states + pure transition guard"
```

---

### Task 9: Create the core schema migration and apply it to hosted Supabase

**Files:**
- Create: `supabase/migrations/0001_core_schema.sql`

This task uses the connected Supabase MCP integration. If no project exists,
create one (the operator confirms cost). Tables/columns copy the doc contracts
verbatim (cap. 10.4 `order_events`, cap. 11.4 wallet/payments).

- [ ] **Step 1: Write the migration SQL**

Create `supabase/migrations/0001_core_schema.sql`:
```sql
create extension if not exists "pgcrypto";

create type order_flow as enum ('verified','freeform');
create type order_state as enum (
  'CREATED','PAYMENT_PENDING','PAYMENT_FAILED','IN_DELIVERY','DELIVERED',
  'COMPLETED','CANCELED_BY_CUSTOMER','DISPUTED','REFUNDED',
  'AWAITING_MERCHANT_ACCEPT','MERCHANT_ACCEPTED','MERCHANT_REJECTED',
  'MERCHANT_TIMEOUT','PREPARING','AWAITING_COURIER','COURIER_ASSIGNED',
  'COURIER_AT_PICKUP','PICKED_UP','NO_COURIER_AVAILABLE',
  'BROADCASTING','NEGOTIATING_VALUE','VALUE_AGREED','AWAITING_PAYMENT',
  'PURCHASING','RECEIPT_PHOTO_PENDING','VALUE_OVERFLOW_ALERT','RECONCILED'
);

create table users (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  password_hash text not null,
  full_name text not null,
  phone text,
  phone_verified_at timestamptz,
  context_mode text check (context_mode in ('tourist','resident','guest')),
  email_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table email_verification_codes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  code text not null,
  expires_at timestamptz not null,
  consumed_at timestamptz,
  created_at timestamptz not null default now()
);

create table refresh_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table establishments (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid references users(id),
  cnpj text,
  name text not null,
  pix_key text,
  status text not null default 'pending',
  commission_bps int not null default 900,
  created_at timestamptz not null default now()
);

create table products (
  id uuid primary key default gen_random_uuid(),
  establishment_id uuid not null references establishments(id) on delete cascade,
  name text not null,
  price_cents bigint not null,
  photo_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references users(id),
  establishment_id uuid references establishments(id),
  flow order_flow not null,
  state order_state not null default 'CREATED',
  total_cents bigint not null default 0,
  created_at timestamptz not null default now()
);

-- cap. 10.4
create table order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  event_type text not null,
  from_state order_state,
  to_state order_state,
  actor_type text,
  actor_id uuid,
  triggered_by text,
  payload_json jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz not null default now()
);

-- cap. 11.4.1
create table wallets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id),
  user_type text check (user_type in ('customer','courier','merchant','lodging')),
  available_cents bigint not null default 0,
  blocked_cents bigint not null default 0,
  currency text default 'BRL',
  updated_at timestamptz default now()
);

create table wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_id uuid references wallets(id),
  order_id uuid references orders(id),
  type text check (type in ('credit_blocked','credit_available','debit_withdraw','debit_chargeback','credit_adjustment','debit_adjustment')),
  amount_cents bigint not null,
  balance_after_cents bigint not null,
  reference text,
  provider text,
  created_at timestamptz default now()
);

-- cap. 11.4.2
create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references orders(id),
  provider text check (provider in ('asaas','stripe')),
  provider_payment_id text,
  amount_cents bigint not null,
  currency text not null,
  fx_rate numeric,
  amount_brl_cents bigint,
  status text,
  method text,
  raw_response jsonb,
  created_at timestamptz default now()
);

-- RLS backstop: enabled everywhere; the API uses service_role.
alter table users enable row level security;
alter table email_verification_codes enable row level security;
alter table refresh_tokens enable row level security;
alter table establishments enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_events enable row level security;
alter table wallets enable row level security;
alter table wallet_transactions enable row level security;
alter table payments enable row level security;
```

- [ ] **Step 2: Supabase project is user-designated (out of band)**

The Supabase project is in a separate account designated by the user; no MCP
provisioning is used. The user creates or selects their project independently
in the Supabase dashboard.

- [ ] **Step 3: User applies the migration via the Supabase SQL Editor**

Open the Supabase dashboard for the designated project → SQL Editor → New
query. Paste the full contents of `supabase/migrations/0001_core_schema.sql`
and click Run. Expected: all statements execute without error; 10 tables
and 2 enum types are created with RLS enabled on every table.

- [ ] **Step 4: Schema verification deferred to Task 14 end-to-end test**

No MCP `list_tables` call. Correctness of the schema is verified at the end
of Task 14, when the full test suite (`npm test -w apps/api`) runs the e2e
auth flow against the real `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`.

- [ ] **Step 5: Populate `apps/api/.env` (gitignored, never committed)**

`apps/api/.env` is created from `.env.example` with the following keys:
- `PORT=3000`
- `SUPABASE_URL=` — fill from Supabase dashboard → Project Settings → API → Project URL
- `SUPABASE_SERVICE_ROLE_KEY=` — fill from Supabase dashboard → Project Settings → API → service_role key
- `JWT_ACCESS_SECRET=` and `JWT_REFRESH_SECRET=` — two distinct 32-byte hex secrets generated via:
  `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`

`.env` is already matched by the root `.gitignore` and must not be committed.

- [ ] **Step 6: Commit the migration file only**

```bash
git add supabase/migrations/0001_core_schema.sql
git commit -m "feat(db): core schema migration (users, orders, wallet, payments) + RLS"
```

---

### Task 10: Supabase client + auth repository

**Files:**
- Create: `apps/api/src/db/supabase.ts`
- Create: `apps/api/src/modules/auth/auth.repository.ts`

No new test here (exercised by the Task 14 integration test against the real DB;
unit-testing the thin repository in isolation would only assert mocks).

- [ ] **Step 1: Implement the Supabase service client**

Create `apps/api/src/db/supabase.ts`:
```ts
import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

export const db = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } }
);
```

- [ ] **Step 2: Implement the repository**

Create `apps/api/src/modules/auth/auth.repository.ts`:
```ts
import { db } from '../../db/supabase.js';

export interface UserRow {
  id: string;
  email: string;
  password_hash: string;
  full_name: string;
  email_verified_at: string | null;
}

export const authRepo = {
  async findUserByEmail(email: string): Promise<UserRow | null> {
    const { data } = await db.from('users')
      .select('id,email,password_hash,full_name,email_verified_at')
      .eq('email', email).maybeSingle();
    return (data as UserRow) ?? null;
  },

  async findUserById(id: string): Promise<UserRow | null> {
    const { data } = await db.from('users')
      .select('id,email,password_hash,full_name,email_verified_at')
      .eq('id', id).maybeSingle();
    return (data as UserRow) ?? null;
  },

  async createUser(email: string, passwordHash: string, fullName: string): Promise<UserRow> {
    const { data, error } = await db.from('users')
      .insert({ email, password_hash: passwordHash, full_name: fullName })
      .select('id,email,password_hash,full_name,email_verified_at').single();
    if (error) throw error;
    return data as UserRow;
  },

  async insertCode(userId: string, code: string, expiresAt: Date): Promise<void> {
    const { error } = await db.from('email_verification_codes')
      .insert({ user_id: userId, code, expires_at: expiresAt.toISOString() });
    if (error) throw error;
  },

  async findActiveCode(userId: string, code: string) {
    const { data } = await db.from('email_verification_codes')
      .select('id,expires_at,consumed_at')
      .eq('user_id', userId).eq('code', code)
      .is('consumed_at', null).maybeSingle();
    return data as { id: string; expires_at: string; consumed_at: string | null } | null;
  },

  async consumeCode(id: string): Promise<void> {
    const { error } = await db.from('email_verification_codes')
      .update({ consumed_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async markEmailVerified(userId: string): Promise<void> {
    const { error } = await db.from('users')
      .update({ email_verified_at: new Date().toISOString() }).eq('id', userId);
    if (error) throw error;
  },

  async storeRefresh(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    const { error } = await db.from('refresh_tokens')
      .insert({ user_id: userId, token_hash: tokenHash, expires_at: expiresAt.toISOString() });
    if (error) throw error;
  },

  async findRefresh(tokenHash: string) {
    const { data } = await db.from('refresh_tokens')
      .select('id,user_id,expires_at,revoked_at')
      .eq('token_hash', tokenHash).maybeSingle();
    return data as { id: string; user_id: string; expires_at: string; revoked_at: string | null } | null;
  },

  async revokeRefresh(id: string): Promise<void> {
    const { error } = await db.from('refresh_tokens')
      .update({ revoked_at: new Date().toISOString() }).eq('id', id);
    if (error) throw error;
  },

  async deleteUserByEmail(email: string): Promise<void> {
    await db.from('users').delete().eq('email', email);
  }
};
```

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/db apps/api/src/modules/auth/auth.repository.ts
git commit -m "feat(api): supabase service client + auth repository"
```

---

### Task 11: Auth service (register, verify, login, refresh, logout)

**Files:**
- Create: `apps/api/src/modules/auth/auth.service.ts`
- Test: `apps/api/test/unit/authService.test.ts`

The service takes its dependencies as arguments so it can be unit-tested with an
in-memory fake repo (no DB, no Express).

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/unit/authService.test.ts`:
```ts
import { describe, it, expect, beforeEach } from 'vitest';
import { makeAuthService, type AuthDeps } from '../../src/modules/auth/auth.service.js';
import { AppError } from '../../src/errors/AppError.js';

function fakeDeps(): AuthDeps {
  const users: any[] = [];
  const codes: any[] = [];
  const refresh: any[] = [];
  return {
    repo: {
      findUserByEmail: async (e) => users.find(u => u.email === e) ?? null,
      findUserById: async (id) => users.find(u => u.id === id) ?? null,
      createUser: async (email, password_hash, full_name) => {
        const u = { id: 'u' + (users.length + 1), email, password_hash, full_name, email_verified_at: null };
        users.push(u); return u;
      },
      insertCode: async (user_id, code, expiresAt) =>
        { codes.push({ id: 'c' + (codes.length + 1), user_id, code, expires_at: expiresAt.toISOString(), consumed_at: null }); },
      findActiveCode: async (user_id, code) =>
        codes.find(c => c.user_id === user_id && c.code === code && !c.consumed_at) ?? null,
      consumeCode: async (id) => { const c = codes.find(x => x.id === id); if (c) c.consumed_at = 'now'; },
      markEmailVerified: async (id) => { const u = users.find(x => x.id === id); if (u) u.email_verified_at = 'now'; },
      storeRefresh: async (user_id, token_hash, expiresAt) =>
        { refresh.push({ id: 'r' + (refresh.length + 1), user_id, token_hash, expires_at: expiresAt.toISOString(), revoked_at: null }); },
      findRefresh: async (h) => refresh.find(r => r.token_hash === h) ?? null,
      revokeRefresh: async (id) => { const r = refresh.find(x => x.id === id); if (r) r.revoked_at = 'now'; },
      deleteUserByEmail: async (e) => { const i = users.findIndex(u => u.email === e); if (i >= 0) users.splice(i, 1); }
    },
    email: { sendVerificationCode: async () => {} },
    secrets: { access: 'a'.repeat(20), refresh: 'r'.repeat(20) }
  };
}

describe('authService', () => {
  let deps: AuthDeps;
  beforeEach(() => { deps = fakeDeps(); });

  it('registers, verifies, logs in and returns tokens', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    const codeSpy: string[] = [];
    // re-register path not needed; pull the code via a second deps capture:
    deps.email.sendVerificationCode = async (_to, code) => { codeSpy.push(code); };
    await svc.register('c@d.com', 'password1', 'Cid');
    await svc.verifyEmail('c@d.com', codeSpy[0]);
    const tokens = await svc.login('c@d.com', 'password1');
    expect(tokens.accessToken).toBeTruthy();
    expect(tokens.refreshToken).toBeTruthy();
  });

  it('rejects duplicate email', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    await expect(svc.register('a@b.com', 'password1', 'Ana'))
      .rejects.toMatchObject({ code: 'EMAIL_TAKEN' });
  });

  it('rejects bad login credentials', async () => {
    const svc = makeAuthService(deps);
    await svc.register('a@b.com', 'password1', 'Ana');
    await expect(svc.login('a@b.com', 'wrongpass'))
      .rejects.toBeInstanceOf(AppError);
  });

  it('refresh rotates and old token stops working', async () => {
    const svc = makeAuthService(deps);
    const codeSpy: string[] = [];
    deps.email.sendVerificationCode = async (_t, c) => { codeSpy.push(c); };
    await svc.register('a@b.com', 'password1', 'Ana');
    await svc.verifyEmail('a@b.com', codeSpy[0]);
    const t1 = await svc.login('a@b.com', 'password1');
    const t2 = await svc.refresh(t1.refreshToken);
    expect(t2.refreshToken).not.toBe(t1.refreshToken);
    await expect(svc.refresh(t1.refreshToken)).rejects.toMatchObject({ code: 'REFRESH_INVALID' });
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/unit/authService.test.ts -w apps/api`
Expected: FAIL — cannot resolve `auth.service.js`.

- [ ] **Step 3: Implement the service**

Create `apps/api/src/modules/auth/auth.service.ts`:
```ts
import crypto from 'node:crypto';
import type { authRepo } from './auth.repository.js';
import type { EmailSender } from '../../lib/email.js';
import { hashPassword, verifyPassword } from '../../lib/password.js';
import { signAccess, signRefresh, verifyRefresh } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';
import type { TokenPair } from '@levo/shared';

export interface AuthDeps {
  repo: typeof authRepo;
  email: EmailSender;
  secrets: { access: string; refresh: string };
}

function sha256(s: string): string {
  return crypto.createHash('sha256').update(s).digest('hex');
}
function sixDigitCode(): string {
  return String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
}

export function makeAuthService(deps: AuthDeps) {
  const { repo, email, secrets } = deps;

  async function issueTokens(userId: string): Promise<TokenPair> {
    const accessToken = signAccess({ sub: userId }, secrets.access);
    // jti makes each refresh token unique within a 1s window; cast satisfies TokenClaims (sub) without widening jwt.ts
    const refreshToken = signRefresh(
      { sub: userId, jti: crypto.randomUUID() } as { sub: string },
      secrets.refresh
    );
    const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    await repo.storeRefresh(userId, sha256(refreshToken), expires);
    return { accessToken, refreshToken };
  }

  return {
    async register(emailAddr: string, password: string, fullName: string): Promise<void> {
      if (await repo.findUserByEmail(emailAddr)) {
        throw new AppError('EMAIL_TAKEN', 409, 'Email already registered');
      }
      const user = await repo.createUser(emailAddr, await hashPassword(password), fullName);
      const code = sixDigitCode();
      await repo.insertCode(user.id, code, new Date(Date.now() + 15 * 60 * 1000));
      await email.sendVerificationCode(emailAddr, code);
    },

    async verifyEmail(emailAddr: string, code: string): Promise<void> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user) throw new AppError('CODE_INVALID', 400, 'Invalid code');
      const row = await repo.findActiveCode(user.id, code);
      if (!row) throw new AppError('CODE_INVALID', 400, 'Invalid code');
      if (new Date(row.expires_at).getTime() < Date.now()) {
        throw new AppError('CODE_EXPIRED', 400, 'Code expired');
      }
      await repo.consumeCode(row.id);
      await repo.markEmailVerified(user.id);
    },

    async login(emailAddr: string, password: string): Promise<TokenPair> {
      const user = await repo.findUserByEmail(emailAddr);
      if (!user || !(await verifyPassword(password, user.password_hash))) {
        throw new AppError('AUTH_INVALID_CREDENTIALS', 401, 'Invalid credentials');
      }
      return issueTokens(user.id);
    },

    async refresh(refreshToken: string): Promise<TokenPair> {
      let sub: string;
      try { sub = verifyRefresh(refreshToken, secrets.refresh).sub; }
      catch { throw new AppError('REFRESH_INVALID', 401, 'Invalid refresh token'); }
      const row = await repo.findRefresh(sha256(refreshToken));
      if (!row || row.revoked_at || new Date(row.expires_at).getTime() < Date.now()) {
        throw new AppError('REFRESH_INVALID', 401, 'Invalid refresh token');
      }
      await repo.revokeRefresh(row.id);
      return issueTokens(sub);
    },

    async logout(refreshToken: string): Promise<void> {
      const row = await repo.findRefresh(sha256(refreshToken));
      if (row && !row.revoked_at) await repo.revokeRefresh(row.id);
    },

    async me(userId: string) {
      const user = await repo.findUserById(userId);
      if (!user) throw new AppError('AUTH_REQUIRED', 401, 'Not authenticated');
      return {
        id: user.id, email: user.email, fullName: user.full_name,
        emailVerified: !!user.email_verified_at
      };
    }
  };
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/unit/authService.test.ts -w apps/api`
Expected: PASS (4 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/modules/auth/auth.service.ts apps/api/test/unit/authService.test.ts
git commit -m "feat(api): auth service (register/verify/login/refresh/logout)"
```

---

### Task 12: Auth middleware (JWT guard) + rate-limit middleware + requestId

**Files:**
- Create: `apps/api/src/http/middleware/auth.ts`
- Create: `apps/api/src/http/middleware/rateLimit.ts`
- Create: `apps/api/src/http/middleware/requestId.ts`
- Test: `apps/api/test/integration/authMiddleware.test.ts`

- [ ] **Step 1: Write the failing test**

Create `apps/api/test/integration/authMiddleware.test.ts`:
```ts
import { describe, it, expect } from 'vitest';
import express from 'express';
import request from 'supertest';
import { requireAuth } from '../../src/http/middleware/auth.js';
import { errorMiddleware } from '../../src/http/middleware/error.js';
import { signAccess } from '../../src/lib/jwt.js';

const SECRET = 'a'.repeat(20);

function app() {
  const a = express();
  a.get('/p', requireAuth(SECRET), (req, res) =>
    res.json({ uid: (req as any).userId }));
  a.use(errorMiddleware);
  return a;
}

describe('requireAuth', () => {
  it('401 without a token', async () => {
    const res = await request(app()).get('/p');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('AUTH_REQUIRED');
  });
  it('passes with a valid bearer token', async () => {
    const token = signAccess({ sub: 'user-9' }, SECRET);
    const res = await request(app()).get('/p').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.uid).toBe('user-9');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run test/integration/authMiddleware.test.ts -w apps/api`
Expected: FAIL — cannot resolve `auth.js`.

- [ ] **Step 3: Implement the three middlewares**

Create `apps/api/src/http/middleware/auth.ts`:
```ts
import type { RequestHandler } from 'express';
import { verifyAccess } from '../../lib/jwt.js';
import { AppError } from '../../errors/AppError.js';

export function requireAuth(accessSecret: string): RequestHandler {
  return (req, _res, next) => {
    const h = req.header('authorization');
    if (!h?.startsWith('Bearer ')) {
      return next(new AppError('AUTH_REQUIRED', 401, 'Not authenticated'));
    }
    try {
      const { sub } = verifyAccess(h.slice(7), accessSecret);
      (req as unknown as { userId: string }).userId = sub;
      next();
    } catch {
      next(new AppError('AUTH_REQUIRED', 401, 'Not authenticated'));
    }
  };
}
```

Create `apps/api/src/http/middleware/rateLimit.ts`:
```ts
import rateLimit from 'express-rate-limit';

// cap. 15.3 — 5 attempts / 15 min on sensitive auth endpoints.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts' } });
  }
});
```

Create `apps/api/src/http/middleware/requestId.ts`:
```ts
import type { RequestHandler } from 'express';
import crypto from 'node:crypto';

export const requestId: RequestHandler = (req, res, next) => {
  const id = req.header('x-request-id') ?? crypto.randomUUID();
  (req as unknown as { requestId: string }).requestId = id;
  res.setHeader('x-request-id', id);
  next();
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run test/integration/authMiddleware.test.ts -w apps/api`
Expected: PASS (2 tests).

- [ ] **Step 5: Commit**

```bash
git add apps/api/src/http/middleware apps/api/test/integration/authMiddleware.test.ts
git commit -m "feat(api): auth guard, rate-limit and requestId middleware"
```

---

### Task 13: Auth routes wired into the Express app

**Files:**
- Create: `apps/api/src/modules/auth/auth.routes.ts`
- Modify: `apps/api/src/http/app.ts`
- Test: covered by Task 14 integration test.

- [ ] **Step 1: Implement the routes**

Create `apps/api/src/modules/auth/auth.routes.ts`:
```ts
import { Router, type RequestHandler } from 'express';
import {
  RegisterRequest, VerifyEmailRequest, LoginRequest, RefreshRequest
} from '@levo/shared';
import { AppError } from '../../errors/AppError.js';
import { makeAuthService } from './auth.service.js';
import { authRepo } from './auth.repository.js';
import { DevEmailSender } from '../../lib/email.js';
import { requireAuth } from '../../http/middleware/auth.js';
import { authRateLimit } from '../../http/middleware/rateLimit.js';
import { env } from '../../config/env.js';

const validate = (schema: { safeParse: (v: unknown) => { success: boolean; data?: unknown; error?: unknown } }): RequestHandler =>
  (req, _res, next) => {
    const r = schema.safeParse(req.body);
    if (!r.success) return next(new AppError('VALIDATION', 400, 'Invalid request body', r.error));
    req.body = r.data;
    next();
  };

export function authRouter(): Router {
  const svc = makeAuthService({
    repo: authRepo,
    email: new DevEmailSender(),
    secrets: { access: env.JWT_ACCESS_SECRET, refresh: env.JWT_REFRESH_SECRET }
  });
  const r = Router();

  r.post('/register', authRateLimit, validate(RegisterRequest), async (req, res, next) => {
    try { await svc.register(req.body.email, req.body.password, req.body.fullName); res.status(201).json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.post('/verify-email', authRateLimit, validate(VerifyEmailRequest), async (req, res, next) => {
    try { await svc.verifyEmail(req.body.email, req.body.code); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.post('/login', authRateLimit, validate(LoginRequest), async (req, res, next) => {
    try { res.json(await svc.login(req.body.email, req.body.password)); }
    catch (e) { next(e); }
  });

  r.post('/refresh', validate(RefreshRequest), async (req, res, next) => {
    try { res.json(await svc.refresh(req.body.refreshToken)); }
    catch (e) { next(e); }
  });

  r.post('/logout', validate(RefreshRequest), async (req, res, next) => {
    try { await svc.logout(req.body.refreshToken); res.json({ status: 'ok' }); }
    catch (e) { next(e); }
  });

  r.get('/me', requireAuth(env.JWT_ACCESS_SECRET), async (req, res, next) => {
    try { res.json(await svc.me((req as unknown as { userId: string }).userId)); }
    catch (e) { next(e); }
  });

  return r;
}
```

- [ ] **Step 2: Wire router + requestId into the app**

Replace `apps/api/src/http/app.ts` entirely with:
```ts
import express, { type Express } from 'express';
import { errorMiddleware } from './middleware/error.js';
import { requestId } from './middleware/requestId.js';
import { authRouter } from '../modules/auth/auth.routes.js';

export function createApp(): Express {
  const app = express();
  app.use(requestId);
  app.use(express.json());
  app.get('/health', (_req, res) => { res.status(200).json({ status: 'ok' }); });
  app.use('/auth', authRouter());
  app.use(errorMiddleware);
  return app;
}
```

Note: `app.ts` now transitively imports `config/env.ts`, so the `health.test.ts`
and `error.test.ts` integration tests now need env vars. They are provided in
Task 14 Step 1 via the test setup file.

- [ ] **Step 3: Commit**

```bash
git add apps/api/src/modules/auth/auth.routes.ts apps/api/src/http/app.ts
git commit -m "feat(api): wire auth routes into express app"
```

---

### Task 14: End-to-end auth integration test against hosted Supabase

**Files:**
- Create: `apps/api/test/setup.ts`
- Modify: `apps/api/vitest.config.ts`
- Create: `apps/api/test/integration/auth.test.ts`

- [ ] **Step 1: Add a test setup that loads `.env` and capture dev codes**

Create `apps/api/test/setup.ts`:
```ts
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// Load apps/api/.env into process.env for tests (no dotenv dependency).
try {
  const raw = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
  for (const line of raw.split('\n')) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
} catch { /* env may already be set in CI */ }
```

Replace `apps/api/vitest.config.ts` with:
```ts
import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    setupFiles: ['test/setup.ts']
  }
});
```

- [ ] **Step 2: Write the failing end-to-end test**

Create `apps/api/test/integration/auth.test.ts`:
```ts
import { describe, it, expect, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/http/app.js';
import { authRepo } from '../../src/modules/auth/auth.repository.js';
import { db } from '../../src/db/supabase.js';

const app = createApp();
const email = `test_${crypto.randomUUID()}@levo.test`;

afterAll(async () => { await authRepo.deleteUserByEmail(email); });

describe('auth flow (e2e against hosted Supabase)', () => {
  it('register -> verify -> login -> /me -> refresh -> logout', async () => {
    const reg = await request(app).post('/auth/register')
      .send({ email, password: 'password1', fullName: 'E2E' });
    expect(reg.status).toBe(201);

    const { data: user } = await db.from('users').select('id').eq('email', email).single();
    const { data: codeRow } = await db.from('email_verification_codes')
      .select('code').eq('user_id', user!.id).single();

    const ver = await request(app).post('/auth/verify-email')
      .send({ email, code: codeRow!.code });
    expect(ver.status).toBe(200);

    const login = await request(app).post('/auth/login')
      .send({ email, password: 'password1' });
    expect(login.status).toBe(200);
    expect(login.body.accessToken).toBeTruthy();

    const me = await request(app).get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`);
    expect(me.status).toBe(200);
    expect(me.body.email).toBe(email);
    expect(me.body.emailVerified).toBe(true);

    const refreshed = await request(app).post('/auth/refresh')
      .send({ refreshToken: login.body.refreshToken });
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.refreshToken).not.toBe(login.body.refreshToken);

    const reuse = await request(app).post('/auth/refresh')
      .send({ refreshToken: login.body.refreshToken });
    expect(reuse.status).toBe(401);

    const logout = await request(app).post('/auth/logout')
      .send({ refreshToken: refreshed.body.refreshToken });
    expect(logout.status).toBe(200);
  });
});
```

- [ ] **Step 3: Run the full suite to verify everything passes**

Run: `npm test -w apps/api`
Expected: ALL tests pass — unit (password, jwt, email, orderState, authService)
and integration (health, error, authMiddleware, auth e2e). The e2e test
requires a populated `apps/api/.env` (Task 9 Step 5) and the applied migration.

- [ ] **Step 4: Manual curl smoke check (definition of "works")**

Run in one terminal: `npm run dev -w apps/api`
In another:
```bash
curl -s -X POST localhost:3000/auth/register -H 'content-type: application/json' -d '{"email":"smoke@levo.test","password":"password1","fullName":"Smoke"}'
# read the 6-digit code from the dev server log line "[DEV EMAIL] ..."
curl -s -X POST localhost:3000/auth/verify-email -H 'content-type: application/json' -d '{"email":"smoke@levo.test","code":"<CODE>"}'
curl -s -X POST localhost:3000/auth/login -H 'content-type: application/json' -d '{"email":"smoke@levo.test","password":"password1"}'
curl -s localhost:3000/auth/me -H 'Authorization: Bearer <ACCESS_TOKEN>'
```
Expected: register → `{"status":"ok"}` (201); verify → `{"status":"ok"}`;
login → `{accessToken, refreshToken}`; `/me` → the user JSON with
`emailVerified: true`.

- [ ] **Step 5: Commit**

```bash
git add apps/api/test apps/api/vitest.config.ts
git commit -m "test(api): end-to-end auth flow against hosted Supabase"
```

---

## Self-Review

**1. Spec coverage:**
- Spec §3 monorepo → Task 1. §4 api layers → Tasks 3,4,10–13. §5 central schema (all 10 tables, RLS, doc-faithful) → Task 9. §6 auth slice endpoints (register/verify/login/refresh/logout/me) → Tasks 11–14. EmailSender dev-mode → Task 7. Rate-limit + CAPTCHA hook → Task 12 (rate-limit implemented; CAPTCHA explicitly deferred per spec §11). §7 errors/validation → Tasks 4,13. §8 env config → Task 3, secrets → Task 9 Step 5. §9 tests (unit list incl. pure state validator + integration flow) → Tasks 5,6,7,8,11 + 14. §10 success criteria → Task 14 Steps 3–4. §11 out-of-scope respected (no Redis/workers/gateways/Realtime/other apps).
- Gap check: none. CAPTCHA provider intentionally out of scope (spec §6/§11); rate-limit gives the hook.

**2. Placeholder scan:** No "TBD/TODO/handle edge cases/similar to Task N". Every code step contains full code. The only `<CODE>`/`<ACCESS_TOKEN>` tokens are in a manual curl step where the value is necessarily runtime-produced — acceptable, not a code placeholder.

**3. Type consistency:** `TokenPair`/`RegisterRequest`/`VerifyEmailRequest`/`LoginRequest`/`RefreshRequest`/`MeResponse` defined in Task 2 and consumed unchanged in Tasks 11/13. `AppError(code,status,message,details?)` signature consistent across Tasks 4/11/13. `authRepo` method names match between Task 10 (definition), Task 11 (`AuthDeps.repo` shape + fake), and Task 14. `requireAuth(secret)` sets `req.userId`, read identically in Tasks 12/13. `signAccess/signRefresh/verifyAccess/verifyRefresh` signatures consistent Tasks 6/11/12.

No issues outstanding.
