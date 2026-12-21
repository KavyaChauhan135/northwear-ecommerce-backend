import { Router } from 'express';
import { wishlistController } from '../controllers/wishlist.controller';
import { protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { wishlistProductRules } from '../validations/wishlist.validation';

const router = Router();
router.use(protect);

router.get('/', wishlistController.get);
router.delete('/', wishlistController.clear);
router.post('/:productId', validate(wishlistProductRules), wishlistController.add);
router.delete('/:productId', validate(wishlistProductRules), wishlistController.remove);

export default router;
