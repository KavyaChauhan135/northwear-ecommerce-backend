import { body, param, query } from 'express-validator';

export const mongoIdParam = (name = 'id') => param(name).isMongoId().withMessage(`Invalid ${name}`);

/** Accepts a Mongo ObjectId or a URL slug. */
export const idOrSlugParam = (name = 'idOrSlug') =>
  param(name)
    .trim()
    .matches(/^([a-f\d]{24}|[a-z0-9]+(?:-[a-z0-9]+)*)$/i)
    .withMessage('Invalid id or slug');

export const paginationQuery = [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be a positive integer'),
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be between 1 and 100'),
];

export const httpUrl = (field: string) =>
  body(field)
    .trim()
    .isURL({ protocols: ['http', 'https'], require_protocol: true })
    .withMessage('Enter a valid image URL (http/https)');
