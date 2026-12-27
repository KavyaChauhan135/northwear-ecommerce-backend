import { body } from 'express-validator';
import { httpUrl, idOrSlugParam, mongoIdParam } from './common.validation';

const name = () =>
  body('name').isString().trim().isLength({ min: 2, max: 40 }).withMessage('Name must be 2–40 characters');
const description = () =>
  body('description').isString().trim().notEmpty().withMessage('Description is required').isLength({ max: 300 });

export const getCategoryRules = [idOrSlugParam()];

export const createCategoryRules = [name(), description(), httpUrl('image')];

export const updateCategoryRules = [
  mongoIdParam(),
  name().optional(),
  description().optional(),
  httpUrl('image').optional(),
];

export const deleteCategoryRules = [mongoIdParam()];
