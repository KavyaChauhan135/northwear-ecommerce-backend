import { Types, type SortOrder } from 'mongoose';
import type { ProductSort } from '../constants';
import { Cart, Category, Product, Wishlist, type IProduct } from '../models';
import { ApiError } from '../utils/ApiError';
import { buildPagination, getPageParams } from '../utils/pagination';
import { escapeRegex, isObjectId, slugify } from '../utils/strings';

export type ProductInput = Omit<
  IProduct,
  'slug' | 'rating' | 'numReviews' | 'createdAt' | 'updatedAt' | 'category' | 'originalPrice'
> & {
  category: string;
  /** `null` removes the discount. */
  originalPrice?: number | null;
};

export interface ProductListQuery {
  category?: string;
  search?: string;
  minPrice?: string;
  maxPrice?: string;
  sort?: ProductSort;
  featured?: string;
  inStock?: string;
  page?: string;
  limit?: string;
}

const SORTS: Record<ProductSort, Record<string, SortOrder>> = {
  newest: { createdAt: -1 },
  'price-asc': { price: 1 },
  'price-desc': { price: -1 },
  'name-asc': { name: 1 },
  rating: { rating: -1, numReviews: -1 },
};

/** Generates a unique slug, suffixing -2, -3… when needed. */
const uniqueSlug = async (name: string, excludeId?: Types.ObjectId): Promise<string> => {
  const base = slugify(name) || 'product';
  let slug = base;
  for (let i = 2; await Product.exists({ slug, ...(excludeId && { _id: { $ne: excludeId } }) }); i++)
    slug = `${base}-${i}`;
  return slug;
};

const assertCategoryExists = async (categoryId: string) => {
  if (!isObjectId(categoryId) || !(await Category.exists({ _id: categoryId }))) {
    throw ApiError.unprocessable('Selected category does not exist', { category: 'Selected category does not exist' });
  }
};

/** Accepts a category _id or slug. Returns null when the slug is unknown. */
const resolveCategoryId = async (value: string): Promise<Types.ObjectId | null> => {
  if (isObjectId(value)) return new Types.ObjectId(value);
  const category = await Category.findOne({ slug: value.toLowerCase() }).select('_id').lean();
  return category?._id ?? null;
};

export const productService = {
  /**
   * Search, filter, sort and paginate products.
   * `facets.categories` holds per-category counts for the current search/price filter
   * (ignoring the category filter itself) so the shop sidebar can show counts.
   */
  async list(query: ProductListQuery) {
    const base: Record<string, unknown> = {};
    if (query.search?.trim()) {
      const re = new RegExp(escapeRegex(query.search.trim()), 'i');
      base.$or = [{ name: re }, { description: re }];
    }
    const price: Record<string, number> = {};
    if (query.minPrice !== undefined && query.minPrice !== '') price.$gte = Number(query.minPrice);
    if (query.maxPrice !== undefined && query.maxPrice !== '') price.$lte = Number(query.maxPrice);
    if (Object.keys(price).length) base.price = price;
    if (query.featured === 'true') base.isFeatured = true;
    if (query.inStock === 'true') base.stock = { $gt: 0 };

    const filter = { ...base };
    if (query.category) {
      const categoryId = await resolveCategoryId(query.category);
      filter.category = categoryId ?? new Types.ObjectId(); // unknown slug → no results
    }

    const page = getPageParams(query);
    const sort = { ...SORTS[query.sort ?? 'newest'], _id: -1 as SortOrder };

    const [items, total, facetRows] = await Promise.all([
      Product.find(filter).sort(sort).skip(page.skip).limit(page.limit),
      Product.countDocuments(filter),
      Product.aggregate<{ _id: Types.ObjectId; count: number }>([
        { $match: base },
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
    ]);

    const categories = Object.fromEntries(facetRows.map((row) => [row._id.toString(), row.count]));
    return { items, pagination: buildPagination(total, page), facets: { categories } };
  },

  async get(idOrSlug: string) {
    const product = isObjectId(idOrSlug)
      ? await Product.findById(idOrSlug)
      : await Product.findOne({ slug: idOrSlug.toLowerCase() });
    if (!product) throw ApiError.notFound('Product not found');
    return product;
  },

  async create(input: ProductInput) {
    await assertCategoryExists(input.category);
    const { originalPrice, ...rest } = input;
    return Product.create({ ...rest, ...(originalPrice ? { originalPrice } : {}), slug: await uniqueSlug(input.name) });
  },

  async update(id: string, changes: Partial<ProductInput>) {
    const product = await Product.findById(id);
    if (!product) throw ApiError.notFound('Product not found');
    if (changes.category) await assertCategoryExists(changes.category);

    const { originalPrice, ...rest } = changes;
    product.set(rest);
    // `originalPrice: null` (or 0) removes the discount.
    if ('originalPrice' in changes) product.set('originalPrice', originalPrice || undefined);
    if (changes.name && product.isModified('name')) product.slug = await uniqueSlug(changes.name, product._id);
    return product.save();
  },

  async remove(id: string) {
    const product = await Product.findByIdAndDelete(id);
    if (!product) throw ApiError.notFound('Product not found');
    // Remove it from carts and wishlists. Orders keep their own snapshot.
    await Promise.all([
      Cart.updateMany({}, { $pull: { items: { product: product._id } } }),
      Wishlist.updateMany({}, { $pull: { items: { product: product._id } } }),
    ]);
    return { _id: product._id.toString() };
  },
};
