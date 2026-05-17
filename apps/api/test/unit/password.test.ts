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
