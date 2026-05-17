import type { EmailSender } from './email.js';

type FetchLike = (url: string, init: { method: string; headers: Record<string, string>; body: string }) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

export class ResendEmailSender implements EmailSender {
  constructor(
    private readonly apiKey: string,
    private readonly from: string,
    private readonly fetchImpl: FetchLike = fetch as unknown as FetchLike
  ) {}

  private async send(to: string, subject: string, text: string): Promise<void> {
    const res = await this.fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ from: this.from, to, subject, text })
    });
    if (!res.ok) {
      throw new Error(`Resend failed: ${res.status} ${await res.text()}`);
    }
  }

  async sendVerificationCode(to: string, code: string): Promise<void> {
    await this.send(to, 'Seu código LEVÔ', `Seu código de verificação: ${code}`);
  }
  async sendPasswordReset(to: string, link: string): Promise<void> {
    await this.send(to, 'Redefinir senha LEVÔ', `Redefina sua senha: ${link}`);
  }
  async sendNewDeviceAlert(to: string, info: string): Promise<void> {
    await this.send(to, 'Novo acesso à sua conta LEVÔ', `Login de um novo dispositivo: ${info}`);
  }
}
