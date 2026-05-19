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
  | 'RESET_TOKEN_INVALID'
  | 'ESTABLISHMENT_NOT_FOUND'
  | 'NOT_ESTABLISHMENT_OWNER'
  | 'ESTABLISHMENT_NOT_READY'
  | 'FORBIDDEN_ROLE'
  | 'BOOST_PLAN_INVALID'
  | 'PRODUCT_NOT_FOUND'
  | 'INVALID_STATE'
  | 'ORDER_NOT_FOUND'
  | 'NOT_ORDER_OWNER'
  | 'FORBIDDEN_TRANSITION'
  | 'EMPTY_ORDER'
  | 'PAYMENT_NOT_FOUND'
  | 'PAYMENT_ALREADY_SETTLED'
  | 'WALLET_NOT_FOUND'
  | 'WEBHOOK_SIGNATURE_INVALID'
  | 'PROVIDER_ERROR';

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
