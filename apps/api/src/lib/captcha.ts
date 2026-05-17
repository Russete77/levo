export interface CaptchaVerifier {
  verify(token: string): Promise<boolean>;
}

// Dev seam: accepts any non-empty token. Real provider (Turnstile/hCaptcha)
// is a deferred subsystem; wired by env CAPTCHA_SECRET when added.
export class DevCaptchaVerifier implements CaptchaVerifier {
  async verify(token: string): Promise<boolean> {
    return token.length > 0;
  }
}
