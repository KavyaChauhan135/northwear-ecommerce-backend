import { Router } from 'express';
import { categoryController } from '../controllers/category.controller';
import { adminOnly } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createCategoryRules,
  deleteCategoryRules,
  getCategoryRules,
  updateCategoryRules,
} from '../validations/category.validation';

const router = Router();

router.get('/', categoryController.list);
router.get('/:idOrSlug', validate(getCategoryRules), categoryController.get);
router.post('/', adminOnly, validate(createCategoryRules), categoryController.create);
router.put('/:id', adminOnly, validate(updateCategoryRules), categoryController.update);
router.delete('/:id', adminOnly, validate(deleteCategoryRules), categoryController.remove);

export default router;
