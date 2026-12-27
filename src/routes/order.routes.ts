import { Router } from 'express';
import { orderController } from '../controllers/order.controller';
import { adminOnly, protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createOrderRules,
  listOrdersRules,
  orderIdRules,
  updateOrderStatusRules,
} from '../validations/order.validation';

const router = Router();

router.post('/', protect, validate(createOrderRules), orderController.create);
router.get('/mine', protect, orderController.listMine);
router.get('/', adminOnly, validate(listOrdersRules), orderController.list);
router.get('/:id', protect, validate(orderIdRules), orderController.getById);
router.patch('/:id/cancel', protect, validate(orderIdRules), orderController.cancelMine);
router.patch('/:id/status', adminOnly, validate(updateOrderStatusRules), orderController.updateStatus);

export default router;
