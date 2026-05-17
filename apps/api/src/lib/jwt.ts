import jwt from 'jsonwebtoken';

export interface TokenClaims { sub: string; }

export function signAccess(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '15m' });
}

export function signRefresh(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '30d' });
}

export function verifyAccess(token: string, secret: string): TokenClaims {
  const d = jwt.verify(token, secret) as jwt.JwtPayload;
  return { sub: String(d.sub) };
}

export function verifyRefresh(token: string, secret: string): TokenClaims {
  const d = jwt.verify(token, secret) as jwt.JwtPayload;
  return { sub: String(d.sub) };
}
