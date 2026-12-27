import type { Request, Response } from 'express';
import { cartService } from '../services/cart.service';
import { sendSuccess } from '../utils/apiResponse';

export const cartController = {
  async get(req: Request, res: Response) {
    sendSuccess(res, await cartService.get(req.user!.id));
  },

  async addItem(req: Request, res: Response) {
    const { productId, size, color, quantity = 1 } = req.body;
    sendSuccess(res, await cartService.addItem(req.user!.id, { productId, size, color, quantity }), 'Added to cart');
  },

  async updateItem(req: Request, res: Response) {
    sendSuccess(
      res,
      await cartService.updateItem(req.user!.id, req.params.itemId as string, req.body.quantity),
      'Cart updated',
    );
  },

  async removeItem(req: Request, res: Response) {
    sendSuccess(res, await cartService.removeItem(req.user!.id, req.params.itemId as string), 'Removed from cart');
  },

  async clear(req: Request, res: Response) {
    sendSuccess(res, await cartService.clear(req.user!.id), 'Cart cleared');
  },

  async merge(req: Request, res: Response) {
    sendSuccess(res, await cartService.merge(req.user!.id, req.body.items), 'Cart merged');
  },
};
