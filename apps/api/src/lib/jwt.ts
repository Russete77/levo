import jwt from 'jsonwebtoken';

export interface TokenClaims { sub: string; }

const ALG: jwt.Algorithm = 'HS256';

export function signAccess(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '15m', algorithm: ALG });
}

export function signRefresh(claims: TokenClaims, secret: string): string {
  return jwt.sign(claims, secret, { expiresIn: '30d', algorithm: ALG });
}

function verifyToken(token: string, secret: string): TokenClaims {
  const d = jwt.verify(token, secret, { algorithms: [ALG] }) as jwt.JwtPayload;
  return { sub: String(d.sub) };
}

export function verifyAccess(token: string, secret: string): TokenClaims {
  return verifyToken(token, secret);
}

export function verifyRefresh(token: string, secret: string): TokenClaims {
  return verifyToken(token, secret);
}
