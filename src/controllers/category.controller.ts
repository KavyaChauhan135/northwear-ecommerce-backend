import type { Request, Response } from 'express';
import { categoryService } from '../services/category.service';
import { sendCreated, sendSuccess } from '../utils/apiResponse';

const pickInput = (body: Record<string, unknown>) => {
  const { name, description, image } = body as { name?: string; description?: string; image?: string };
  return Object.fromEntries(Object.entries({ name, description, image }).filter(([, v]) => v !== undefined));
};

export const categoryController = {
  async list(_req: Request, res: Response) {
    sendSuccess(res, await categoryService.list());
  },

  async get(req: Request, res: Response) {
    sendSuccess(res, await categoryService.get(req.params.idOrSlug as string));
  },

  async create(req: Request, res: Response) {
    const { name, description, image } = req.body;
    sendCreated(res, await categoryService.create({ name, description, image }), 'Category created');
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await categoryService.update(req.params.id as string, pickInput(req.body)), 'Category updated');
  },

  async remove(req: Request, res: Response) {
    sendSuccess(res, await categoryService.remove(req.params.id as string), 'Category deleted');
  },
};
