import type { NextFunction, Request, Response } from 'express';
import { validationResult, type ValidationChain } from 'express-validator';
import { ApiError } from '../utils/ApiError';

/**
 * Runs express-validator chains and turns failures into a 422 with a
 * `{ field: message }` map. The first message becomes the main error message.
 */
export const validate =
  (chains: ValidationChain[]) => async (req: Request, _res: Response, next: NextFunction) => {
    await Promise.all(chains.map((chain) => chain.run(req)));
    const result = validationResult(req);
    if (result.isEmpty()) return next();

    const errors: Record<string, string> = {};
    for (const error of result.array()) {
      const field = error.type === 'field' ? error.path : error.type;
      if (!errors[field]) errors[field] = String(error.msg);
    }
    throw ApiError.unprocessable(Object.values(errors)[0] ?? 'Validation failed', errors);
  };
