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
