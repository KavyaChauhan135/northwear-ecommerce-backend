import { Router } from 'express';
import { userController } from '../controllers/user.controller';
import { adminOnly, protect } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { mongoIdParam } from '../validations/common.validation';
import {
  adminUpdateUserRules,
  changePasswordRules,
  listUsersRules,
  updateProfileRules,
} from '../validations/user.validation';

const router = Router();

// Current user's profile
router.get('/me', protect, userController.getProfile);
router.patch('/me', protect, validate(updateProfileRules), userController.updateProfile);
router.patch('/me/password', protect, validate(changePasswordRules), userController.changePassword);

// Admin user management
router.get('/', adminOnly, validate(listUsersRules), userController.list);
router.get('/:id', adminOnly, validate([mongoIdParam()]), userController.getById);
router.patch('/:id', adminOnly, validate(adminUpdateUserRules), userController.update);
router.delete('/:id', adminOnly, validate([mongoIdParam()]), userController.remove);

export default router;
