import { Router } from 'express';
import { productController } from '../controllers/product.controller';
import { adminOnly } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createProductRules,
  deleteProductRules,
  getProductRules,
  listProductsRules,
  updateProductRules,
} from '../validations/product.validation';

const router = Router();

router.get('/', validate(listProductsRules), productController.list);
router.get('/:idOrSlug', validate(getProductRules), productController.get);
router.post('/', adminOnly, validate(createProductRules), productController.create);
router.put('/:id', adminOnly, validate(updateProductRules), productController.update);
router.delete('/:id', adminOnly, validate(deleteProductRules), productController.remove);

export default router;
