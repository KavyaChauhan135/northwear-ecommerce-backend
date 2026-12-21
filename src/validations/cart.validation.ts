import { body } from 'express-validator';
import { MAX_CART_ITEM_QUANTITY, SIZES } from '../constants';
import { mongoIdParam } from './common.validation';

const quantity = (path: string, optional = false) => {
  const chain = body(path);
  return (optional ? chain.optional() : chain)
    .isInt({ min: 1, max: MAX_CART_ITEM_QUANTITY })
    .withMessage(`Quantity must be between 1 and ${MAX_CART_ITEM_QUANTITY}`)
    .toInt();
};

export const addCartItemRules = [
  body('productId').isMongoId().withMessage('Invalid product'),
  body('size').isIn(SIZES).withMessage('Please select a size'),
  body('color.name').isString().trim().notEmpty().withMessage('Please select a colour'),
  quantity('quantity', true),
];

export const updateCartItemRules = [mongoIdParam('itemId'), quantity('quantity')];
export const removeCartItemRules = [mongoIdParam('itemId')];

export const mergeCartRules = [
  body('items').isArray({ max: 50 }).withMessage('items must be an array'),
  body('items.*.productId').isMongoId().withMessage('Invalid product'),
  body('items.*.size').isIn(SIZES).withMessage('Invalid size'),
  body('items.*.color.name').isString().trim().notEmpty().withMessage('Invalid colour'),
  quantity('items.*.quantity'),
];
