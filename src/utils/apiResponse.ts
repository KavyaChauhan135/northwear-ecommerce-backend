import type { Response } from 'express';
import type { Pagination } from '../types';

/**
 * Every successful response uses the same envelope, which the frontend's
 * ApiResponse<T> / PaginatedResponse<T> types mirror.
 */
export const sendSuccess = <T>(res: Response, data: T, message?: string, statusCode = 200) =>
  res.status(statusCode).json({ success: true, message, data });

export const sendCreated = <T>(res: Response, data: T, message?: string) => sendSuccess(res, data, message, 201);

export const sendPaginated = <T>(
  res: Response,
  data: T[],
  pagination: Pagination,
  extra: Record<string, unknown> = {},
) => res.status(200).json({ success: true, data, pagination, ...extra });
