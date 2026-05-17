export interface EmailSender {
  sendVerificationCode(to: string, code: string): Promise<void>;
}

export class DevEmailSender implements EmailSender {
  constructor(private readonly log: (msg: string) => void = console.log) {}
  async sendVerificationCode(to: string, code: string): Promise<void> {
    this.log(`[DEV EMAIL] verification code for ${to}: ${code}`);
  }
}
