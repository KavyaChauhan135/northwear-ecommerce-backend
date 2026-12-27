import { body, query } from 'express-validator';
import { ROLES } from '../constants';
import { mongoIdParam, paginationQuery } from './common.validation';

export const updateProfileRules = [
  body('firstName')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('First name cannot be empty')
    .isLength({ max: 50 }),
  body('lastName')
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Last name cannot be empty')
    .isLength({ max: 50 }),
  body('phone')
    .optional({ values: 'null' })
    .isString()
    .trim()
    .matches(/^(\d{10})?$/)
    .withMessage('Phone must be 10 digits'),
];

export const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isString()
    .isLength({ min: 6, max: 128 })
    .withMessage('New password must be at least 6 characters'),
];

export const listUsersRules = [
  ...paginationQuery,
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('role').optional().isIn(ROLES).withMessage('Invalid role'),
];

export const adminUpdateUserRules = [
  mongoIdParam(),
  body('role').optional().isIn(ROLES).withMessage('Role must be user or admin'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false').toBoolean(),
  body()
    .custom((value) => value?.role !== undefined || value?.isActive !== undefined)
    .withMessage('Nothing to update'),
];
