import { describe, it, expect } from 'vitest';
import { DevCaptchaVerifier } from '../../src/lib/captcha.js';

describe('DevCaptchaVerifier', () => {
  it('accepts any non-empty token and rejects empty', async () => {
    const v = new DevCaptchaVerifier();
    expect(await v.verify('anything')).toBe(true);
    expect(await v.verify('')).toBe(false);
  });
});
