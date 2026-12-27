import { Router } from 'express';
import { cartController } from '../controllers/cart.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  addCartItemRules,
  mergeCartRules,
  removeCartItemRules,
  updateCartItemRules,
} from '../validations/cart.validation';

const router = Router();
router.use(protect);

router.get('/', cartController.get);
router.delete('/', cartController.clear);
router.post('/items', validate(addCartItemRules), cartController.addItem);
router.patch('/items/:itemId', validate(updateCartItemRules), cartController.updateItem);
router.delete('/items/:itemId', validate(removeCartItemRules), cartController.removeItem);
router.post('/merge', validate(mergeCartRules), cartController.merge);

export default router;
