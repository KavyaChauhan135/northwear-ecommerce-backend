import type { Request, Response } from 'express';
import { adminService } from '../services/admin.service';
import { sendSuccess } from '../utils/apiResponse';

export const adminController = {
  async stats(_req: Request, res: Response) {
    sendSuccess(res, await adminService.stats());
  },
};
