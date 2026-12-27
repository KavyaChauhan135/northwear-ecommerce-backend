import type { Request, Response } from 'express';
import type { Role } from '../constants';
import { userService } from '../services/user.service';
import { sendPaginated, sendSuccess } from '../utils/apiResponse';

export const userController = {
  // ---------- current user ----------
  async getProfile(req: Request, res: Response) {
    sendSuccess(res, await userService.getProfile(req.user!.id));
  },

  async updateProfile(req: Request, res: Response) {
    const { firstName, lastName, phone } = req.body;
    sendSuccess(res, await userService.updateProfile(req.user!.id, { firstName, lastName, phone }), 'Profile updated');
  },

  async changePassword(req: Request, res: Response) {
    await userService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
    sendSuccess(res, null, 'Password changed. Other sessions have been signed out.');
  },

  // ---------- admin ----------
  async list(req: Request, res: Response) {
    const { search, role, page, limit } = req.query as Record<string, string | undefined>;
    const result = await userService.list({ search, role: role as Role | undefined, page, limit });
    sendPaginated(res, result.items, result.pagination);
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await userService.getProfile(req.params.id as string));
  },

  async update(req: Request, res: Response) {
    const { role, isActive } = req.body;
    sendSuccess(
      res,
      await userService.updateByAdmin(req.user!.id, req.params.id as string, { role, isActive }),
      'User updated',
    );
  },

  async remove(req: Request, res: Response) {
    sendSuccess(res, await userService.remove(req.user!.id, req.params.id as string), 'User deleted');
  },
};
