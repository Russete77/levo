import rateLimit from 'express-rate-limit';

// cap. 15.3 — 5 attempts / 15 min on sensitive auth endpoints.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ error: { code: 'RATE_LIMITED', message: 'Too many attempts' } });
  }
});
