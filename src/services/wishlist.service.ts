import type { Types } from 'mongoose';
import { Product, Wishlist, type IProduct, type WishlistDocument } from '../models';
import { ApiError } from '../utils/ApiError';

type PopulatedProduct = Pick<IProduct, 'name' | 'images' | 'price' | 'originalPrice' | 'category'> & {
  _id: Types.ObjectId;
};

/** Shape returned to the frontend — matches its `WishlistItem` type. */
const serialize = async (wishlist: WishlistDocument) => {
  await wishlist.populate('items.product', 'name images price originalPrice category');
  return wishlist.items.flatMap((item) => {
    const product = item.product as unknown as PopulatedProduct | null;
    if (!product) return [];
    return [
      {
        productId: product._id.toString(),
        name: product.name,
        image: product.images[0] ?? '',
        price: product.price,
        originalPrice: product.originalPrice,
        category: product.category.toString(),
        addedAt: item.addedAt.toISOString(),
      },
    ];
  });
};

const getOrCreate = (userId: string) =>
  Wishlist.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, items: [] } },
    { upsert: true, returnDocument: 'after' },
  ).orFail();

export const wishlistService = {
  async get(userId: string) {
    return serialize(await getOrCreate(userId));
  },

  /** Idempotent: adding a product twice keeps a single entry (newest first). */
  async add(userId: string, productId: string) {
    if (!(await Product.exists({ _id: productId }))) throw ApiError.notFound('Product not found');
    await getOrCreate(userId);
    await Wishlist.updateOne(
      { user: userId, 'items.product': { $ne: productId } },
      { $push: { items: { $each: [{ product: productId, addedAt: new Date() }], $position: 0 } } },
    );
    return serialize(await getOrCreate(userId));
  },

  async remove(userId: string, productId: string) {
    await Wishlist.updateOne({ user: userId }, { $pull: { items: { product: productId } } });
    return serialize(await getOrCreate(userId));
  },

  async clear(userId: string) {
    await Wishlist.updateOne({ user: userId }, { $set: { items: [] } });
    return [];
  },
};
