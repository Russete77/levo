export type AppErrorCode =
  | 'VALIDATION'
  | 'AUTH_INVALID_CREDENTIALS'
  | 'AUTH_REQUIRED'
  | 'EMAIL_TAKEN'
  | 'CODE_INVALID'
  | 'CODE_EXPIRED'
  | 'CODE_ALREADY_USED'
  | 'REFRESH_INVALID'
  | 'RATE_LIMITED'
  | 'CAPTCHA_REQUIRED'
  | 'RESET_TOKEN_INVALID';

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
