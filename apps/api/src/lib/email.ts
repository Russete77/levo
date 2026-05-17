export interface EmailSender {
  sendVerificationCode(to: string, code: string): Promise<void>;
  sendPasswordReset(to: string, link: string): Promise<void>;
  sendNewDeviceAlert(to: string, info: string): Promise<void>;
}

export class DevEmailSender implements EmailSender {
  constructor(private readonly log: (msg: string) => void = console.log) {}
  async sendVerificationCode(to: string, code: string): Promise<void> {
    this.log(`[DEV EMAIL] verification code for ${to}: ${code}`);
  }
  async sendPasswordReset(to: string, link: string): Promise<void> {
    this.log(`[DEV EMAIL] password reset for ${to}: ${link}`);
  }
  async sendNewDeviceAlert(to: string, info: string): Promise<void> {
    this.log(`[DEV EMAIL] new device login for ${to}: ${info}`);
  }
}
