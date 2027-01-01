import { rateLimit } from 'express-rate-limit';

export const createAuthRateLimiter = ({ limit, message }) => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: message }
});
