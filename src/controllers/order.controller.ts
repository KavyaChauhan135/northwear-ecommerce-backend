import type { Request, Response } from 'express';
import { orderService, type OrderListQuery } from '../services/order.service';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/apiResponse';

export const orderController = {
  async create(req: Request, res: Response) {
    const { items, shippingAddress } = req.body;
    sendCreated(res, await orderService.create(req.user!, { items, shippingAddress }), 'Order placed successfully');
  },

  async listMine(req: Request, res: Response) {
    sendSuccess(res, await orderService.listMine(req.user!.id));
  },

  async getById(req: Request, res: Response) {
    sendSuccess(res, await orderService.getForUser(req.params.id as string, req.user!));
  },

  async cancelMine(req: Request, res: Response) {
    sendSuccess(res, await orderService.cancelMine(req.params.id as string, req.user!.id), 'Order cancelled');
  },

  // ---------- admin ----------
  async list(req: Request, res: Response) {
    const result = await orderService.list(req.query as OrderListQuery);
    sendPaginated(res, result.items, result.pagination, { statusCounts: result.statusCounts });
  },

  async updateStatus(req: Request, res: Response) {
    sendSuccess(res, await orderService.updateStatus(req.params.id as string, req.body.status), 'Order status updated');
  },
};
