import { Router } from 'express';
import { adminController } from '../controllers/admin.controller';
import { adminOnly } from '../middleware/auth.middleware';

const router = Router();
router.use(adminOnly);

router.get('/stats', adminController.stats);

export default router;
