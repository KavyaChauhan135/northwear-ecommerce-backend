import { body, query } from 'express-validator';
import { ORDER_STATUSES, SIZES } from '../constants';
import { mongoIdParam, paginationQuery } from './common.validation';

export const createOrderRules = [
  body('items').isArray({ min: 1, max: 50 }).withMessage('Your cart is empty'),
  body('items.*.product').isMongoId().withMessage('Invalid product'),
  body('items.*.size').isIn(SIZES).withMessage('Invalid size'),
  body('items.*.color.name').isString().trim().notEmpty().withMessage('Invalid colour'),
  body('items.*.quantity').isInt({ min: 1, max: 100 }).withMessage('Invalid quantity').toInt(),
  body('shippingAddress.fullName')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Full name is required')
    .isLength({ max: 100 }),
  body('shippingAddress.address')
    .isString()
    .trim()
    .notEmpty()
    .withMessage('Address is required')
    .isLength({ max: 200 }),
  body('shippingAddress.city').isString().trim().notEmpty().withMessage('City is required').isLength({ max: 60 }),
  body('shippingAddress.postalCode')
    .isString()
    .trim()
    .matches(/^\d{6}$/)
    .withMessage('Enter a valid 6-digit PIN code'),
  body('shippingAddress.phone')
    .isString()
    .trim()
    .matches(/^\d{10}$/)
    .withMessage('Enter a valid 10-digit phone number'),
];

export const listOrdersRules = [
  ...paginationQuery,
  query('status').optional().isIn(ORDER_STATUSES).withMessage('Invalid status'),
  query('search').optional().isString().trim().isLength({ max: 100 }),
];

export const orderIdRules = [mongoIdParam()];

export const updateOrderStatusRules = [
  mongoIdParam(),
  body('status')
    .isIn(ORDER_STATUSES)
    .withMessage(`Status must be one of: ${ORDER_STATUSES.join(', ')}`),
];
