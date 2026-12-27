import type { Request, Response } from 'express';
import { wishlistService } from '../services/wishlist.service';
import { sendSuccess } from '../utils/apiResponse';

export const wishlistController = {
  async get(req: Request, res: Response) {
    sendSuccess(res, await wishlistService.get(req.user!.id));
  },

  async add(req: Request, res: Response) {
    sendSuccess(res, await wishlistService.add(req.user!.id, req.params.productId as string), 'Added to wishlist');
  },

  async remove(req: Request, res: Response) {
    sendSuccess(
      res,
      await wishlistService.remove(req.user!.id, req.params.productId as string),
      'Removed from wishlist',
    );
  },

  async clear(req: Request, res: Response) {
    sendSuccess(res, await wishlistService.clear(req.user!.id), 'Wishlist cleared');
  },
};
