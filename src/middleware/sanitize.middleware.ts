import type { NextFunction, Request, Response } from 'express';

/**
 * Strips keys starting with "$" or containing "." from the request body,
 * which blocks MongoDB operator injection such as { "email": { "$gt": "" } }.
 * Route params are always strings. Query strings are parsed with the "simple" parser (see app.ts), which never
 * produces nested objects, so they cannot carry operators either.
 */
const clean = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      result[key] = clean(child);
    }
    return result;
  }
  return value;
};

export const sanitizeRequest = (req: Request, _res: Response, next: NextFunction) => {
  if (req.body && typeof req.body === 'object') req.body = clean(req.body);
  next();
};
