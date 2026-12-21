import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';
import { logger } from '../utils/logger';

export const notFound = (req: Request, _res: Response, next: NextFunction) => {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
};

interface MongoServerError {
  code?: number;
  keyValue?: Record<string, unknown>;
}

/** Converts known library errors into ApiErrors. */
const normalize = (err: unknown): ApiError => {
  if (err instanceof ApiError) return err;

  if (err instanceof mongoose.Error.ValidationError) {
    const errors: Record<string, string> = {};
    for (const [field, detail] of Object.entries(err.errors)) errors[field] = detail.message;
    return ApiError.unprocessable(Object.values(errors)[0] ?? 'Validation failed', errors);
  }
  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`);
  }
  const mongoErr = err as MongoServerError;
  if (mongoErr?.code === 11000) {
    const field = Object.keys(mongoErr.keyValue ?? {})[0] ?? 'field';
    const label = field === 'email' ? 'An account with this email' : `A record with this ${field}`;
    return ApiError.conflict(`${label} already exists`);
  }
  const httpErr = err as { type?: string; status?: number };
  if (httpErr?.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON body');
  if (httpErr?.type === 'entity.too.large') return new ApiError(413, 'Request body is too large');

  return new ApiError(500, 'Something went wrong. Please try again later.');
};

// Express recognises error handlers by their 4 arguments, so `_next` must stay.
export const errorHandler = (err: unknown, req: Request, res: Response, _next: NextFunction) => {
  const apiError = normalize(err);
  if (apiError.statusCode >= 500) logger.error(`${req.method} ${req.originalUrl}`, err);

  res.status(apiError.statusCode).json({
    success: false,
    message: apiError.message,
    ...(apiError.errors && { errors: apiError.errors }),
    ...(!env.isProduction && apiError.statusCode >= 500 && err instanceof Error && { stack: err.stack }),
  });
};
