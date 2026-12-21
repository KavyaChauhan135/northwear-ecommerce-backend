import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

const message = (text: string) => ({ success: false, message: text });

/** General limiter for the whole API. */
export const apiLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.max,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: message('Too many requests, please try again later.'),
});

/** Stricter limiter for login / register to slow down credential stuffing. */
export const authLimiter = rateLimit({
  windowMs: env.rateLimit.windowMs,
  limit: env.rateLimit.authMax,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: message('Too many login attempts, please try again in a few minutes.'),
});
