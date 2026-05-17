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
