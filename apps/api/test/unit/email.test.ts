import { describe, it, expect, vi } from 'vitest';
import { DevEmailSender } from '../../src/lib/email.js';
import { DevEmailSender as DevEmailSender2 } from '../../src/lib/email.js';

describe('DevEmailSender', () => {
  it('logs the code and resolves', async () => {
    const logs: string[] = [];
    const sender = new DevEmailSender((m) => logs.push(m));
    await sender.sendVerificationCode('a@b.com', '123456');
    expect(logs.join(' ')).toContain('a@b.com');
    expect(logs.join(' ')).toContain('123456');
  });
});

describe('DevEmailSender extra methods', () => {
  it('logs password reset and new-device alert', async () => {
    const logs: string[] = [];
    const s = new DevEmailSender2((m) => logs.push(m));
    await s.sendPasswordReset('a@b.com', 'https://x/reset?token=abc');
    await s.sendNewDeviceAlert('a@b.com', 'Chrome / 1.2.3.4');
    const all = logs.join(' ');
    expect(all).toContain('a@b.com');
    expect(all).toContain('https://x/reset?token=abc');
    expect(all).toContain('Chrome / 1.2.3.4');
  });
});
