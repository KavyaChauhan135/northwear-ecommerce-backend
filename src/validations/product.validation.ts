import { body, query } from 'express-validator';
import { PRODUCT_SORTS, SIZES } from '../constants';
import { idOrSlugParam, mongoIdParam, paginationQuery } from './common.validation';

export const listProductsRules = [
  ...paginationQuery,
  query('category').optional().isString().trim().isLength({ max: 60 }),
  query('search').optional().isString().trim().isLength({ max: 100 }),
  query('minPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('minPrice must be a positive number'),
  query('maxPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('maxPrice must be a positive number'),
  query('sort')
    .optional()
    .isIn(PRODUCT_SORTS)
    .withMessage(`sort must be one of: ${PRODUCT_SORTS.join(', ')}`),
  query('featured').optional().isBoolean(),
  query('inStock').optional().isBoolean(),
];

export const getProductRules = [idOrSlugParam()];

/** Shared rules; `partial` makes every field optional for updates. */
const productBody = (partial: boolean) => {
  const opt = <T extends { optional: () => T }>(chain: T) => (partial ? chain.optional() : chain);
  return [
    opt(body('name')).isString().trim().isLength({ min: 3, max: 120 }).withMessage('Name must be 3–120 characters'),
    opt(body('description'))
      .isString()
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage('Description must be at least 10 characters'),
    opt(body('price')).isFloat({ min: 0 }).withMessage('Enter a valid price').toFloat(),
    body('originalPrice')
      .optional({ values: 'null' })
      .isFloat({ min: 0 })
      .withMessage('Enter a valid original price')
      .toFloat(),
    opt(body('category')).isMongoId().withMessage('Select a valid category'),
    opt(body('stock')).isInt({ min: 0 }).withMessage('Stock must be a whole number (0 or more)').toInt(),
    opt(body('images')).isArray({ min: 1, max: 10 }).withMessage('Add 1 to 10 image URLs'),
    body('images.*')
      .isURL({ protocols: ['http', 'https'], require_protocol: true })
      .withMessage('Each image must be a valid http(s) URL'),
    opt(body('sizes')).isArray({ min: 1 }).withMessage('Select at least one size'),
    body('sizes.*')
      .isIn(SIZES)
      .withMessage(`Sizes must be among ${SIZES.join(', ')}`),
    opt(body('colors')).isArray({ min: 1 }).withMessage('Select at least one colour'),
    body('colors.*.name').isString().trim().notEmpty().withMessage('Colour name is required'),
    body('colors.*.hex')
      .matches(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i)
      .withMessage('Colour hex must look like #1A2B3C'),
    body('isFeatured').optional().isBoolean().toBoolean(),
    body('originalPrice').custom((value, { req }) => {
      if (value === undefined || value === null || req.body.price === undefined) return true;
      if (Number(value) <= Number(req.body.price)) throw new Error('Original price must be greater than the price');
      return true;
    }),
  ];
};

export const createProductRules = productBody(false);
export const updateProductRules = [mongoIdParam(), ...productBody(true)];
export const deleteProductRules = [mongoIdParam()];
