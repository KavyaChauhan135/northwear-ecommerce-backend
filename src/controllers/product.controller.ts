import type { Request, Response } from 'express';
import { productService, type ProductInput, type ProductListQuery } from '../services/product.service';
import { sendCreated, sendPaginated, sendSuccess } from '../utils/apiResponse';

const FIELDS = [
  'name',
  'description',
  'price',
  'originalPrice',
  'category',
  'images',
  'sizes',
  'colors',
  'stock',
  'isFeatured',
] as const;

/** Whitelists writable fields (rating, slug, timestamps etc. can't be set by clients). */
const pickInput = (body: Record<string, unknown>): Partial<ProductInput> =>
  Object.fromEntries(FIELDS.filter((key) => key in body).map((key) => [key, body[key]])) as Partial<ProductInput>;

export const productController = {
  async list(req: Request, res: Response) {
    const result = await productService.list(req.query as ProductListQuery);
    sendPaginated(res, result.items, result.pagination, { facets: result.facets });
  },

  async get(req: Request, res: Response) {
    sendSuccess(res, await productService.get(req.params.idOrSlug as string));
  },

  async create(req: Request, res: Response) {
    sendCreated(res, await productService.create(pickInput(req.body) as ProductInput), 'Product created');
  },

  async update(req: Request, res: Response) {
    sendSuccess(res, await productService.update(req.params.id as string, pickInput(req.body)), 'Product updated');
  },

  async remove(req: Request, res: Response) {
    sendSuccess(res, await productService.remove(req.params.id as string), 'Product deleted');
  },
};
