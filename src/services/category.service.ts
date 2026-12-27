import { Category, Product, type ICategory } from '../models';
import { ApiError } from '../utils/ApiError';
import { isObjectId } from '../utils/strings';

export type CategoryInput = Pick<ICategory, 'name' | 'description' | 'image'>;

const withCounts = async () => {
  const [categories, counts] = await Promise.all([
    Category.find().sort({ createdAt: 1, name: 1 }),
    Product.aggregate<{ _id: unknown; count: number }>([{ $group: { _id: '$category', count: { $sum: 1 } } }]),
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c.toJSON(), productCount: countMap.get(c._id.toString()) ?? 0 }));
};

const findOrThrow = async (idOrSlug: string) => {
  const category = isObjectId(idOrSlug)
    ? await Category.findById(idOrSlug)
    : await Category.findOne({ slug: idOrSlug.toLowerCase() });
  if (!category) throw ApiError.notFound('Category not found');
  return category;
};

export const categoryService = {
  list: withCounts,

  async get(idOrSlug: string) {
    const category = await findOrThrow(idOrSlug);
    const productCount = await Product.countDocuments({ category: category._id });
    return { ...category.toJSON(), productCount };
  },

  async create(input: CategoryInput) {
    const category = await Category.create(input);
    return { ...category.toJSON(), productCount: 0 };
  },

  async update(id: string, changes: Partial<CategoryInput>) {
    const category = await findOrThrow(id);
    category.set(changes);
    await category.save();
    const productCount = await Product.countDocuments({ category: category._id });
    return { ...category.toJSON(), productCount };
  },

  async remove(id: string) {
    const category = await findOrThrow(id);
    const inUse = await Product.countDocuments({ category: category._id });
    if (inUse > 0) throw ApiError.conflict(`Cannot delete: ${inUse} product(s) still use this category`);
    await category.deleteOne();
    return { _id: category._id.toString() };
  },
};
