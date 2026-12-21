import { PAGINATION } from '../constants';
import type { Pagination } from '../types';

export interface PageParams {
  page: number;
  limit: number;
  skip: number;
}

const toPositiveInt = (value: unknown, fallback: number) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

export const getPageParams = (
  query: { page?: unknown; limit?: unknown },
  defaultLimit: number = PAGINATION.defaultLimit,
): PageParams => {
  const page = toPositiveInt(query.page, 1);
  const limit = Math.min(toPositiveInt(query.limit, defaultLimit), PAGINATION.maxLimit);
  return { page, limit, skip: (page - 1) * limit };
};

export const buildPagination = (total: number, { page, limit }: PageParams): Pagination => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});
