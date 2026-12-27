import { Types } from 'mongoose';
import { MAX_CART_ITEM_QUANTITY, type Size } from '../constants';
import { Cart, Product, type CartDocument, type IProduct } from '../models';
import { ApiError } from '../utils/ApiError';

export interface CartItemInput {
  productId: string;
  size: Size;
  color: { name: string };
  quantity: number;
}

type PopulatedProduct = Pick<IProduct, 'name' | 'images' | 'price' | 'stock'> & { _id: Types.ObjectId };

/** Shape returned to the frontend — matches its `CartItem` type. */
export interface CartLine {
  id: string;
  productId: string;
  name: string;
  image: string;
  price: number;
  size: Size;
  color: { name: string; hex: string };
  quantity: number;
  stock: number;
}

const getOrCreateCart = (userId: string) =>
  Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { user: userId, items: [] } },
    { upsert: true, returnDocument: 'after' },
  ).orFail();

/** Populates products with live price/stock and drops lines whose product was deleted. */
const serialize = async (cart: CartDocument): Promise<CartLine[]> => {
  await cart.populate<{ items: { product: PopulatedProduct }[] }>('items.product', 'name images price stock');
  return cart.items.flatMap((item) => {
    const product = item.product as unknown as PopulatedProduct | null;
    if (!product) return [];
    return [
      {
        id: item._id.toString(),
        productId: product._id.toString(),
        name: product.name,
        image: product.images[0] ?? '',
        price: product.price,
        size: item.size,
        color: { name: item.color.name, hex: item.color.hex },
        quantity: item.quantity,
        stock: product.stock,
      },
    ];
  });
};

/** Adds (or merges) a line after validating size, colour and stock against the product. */
const applyAdd = (cart: CartDocument, product: IProduct & { _id: Types.ObjectId }, input: CartItemInput) => {
  if (!product.sizes.includes(input.size)) {
    throw ApiError.unprocessable(`Size ${input.size} is not available for this product`, {
      size: 'Size not available',
    });
  }
  const color = product.colors.find((c) => c.name.toLowerCase() === input.color.name.toLowerCase());
  if (!color)
    throw ApiError.unprocessable(`Colour ${input.color.name} is not available`, { color: 'Colour not available' });
  if (product.stock < 1) throw ApiError.conflict(`${product.name} is out of stock`);

  const max = Math.min(product.stock, MAX_CART_ITEM_QUANTITY);
  const existing = cart.items.find(
    (i) => i.product.equals(product._id) && i.size === input.size && i.color.name === color.name,
  );
  if (existing) existing.quantity = Math.min(existing.quantity + input.quantity, max);
  else
    cart.items.push({
      product: product._id,
      size: input.size,
      color: { name: color.name, hex: color.hex },
      quantity: Math.min(input.quantity, max),
    });
};

const findLineOrThrow = (cart: CartDocument, itemId: string) => {
  const item = cart.items.id(itemId);
  if (!item) throw ApiError.notFound('Cart item not found');
  return item;
};

export const cartService = {
  async get(userId: string) {
    return serialize(await getOrCreateCart(userId));
  },

  async addItem(userId: string, input: CartItemInput) {
    const product = await Product.findById(input.productId);
    if (!product) throw ApiError.notFound('Product not found');
    const cart = await getOrCreateCart(userId);
    applyAdd(cart, product, input);
    await cart.save();
    return serialize(cart);
  },

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await getOrCreateCart(userId);
    const item = findLineOrThrow(cart, itemId);
    const product = await Product.findById(item.product).select('stock');
    if (!product) throw ApiError.notFound('Product no longer available');
    if (product.stock < 1) throw ApiError.conflict('This product is out of stock');
    item.quantity = Math.max(1, Math.min(quantity, product.stock, MAX_CART_ITEM_QUANTITY));
    await cart.save();
    return serialize(cart);
  },

  async removeItem(userId: string, itemId: string) {
    const cart = await getOrCreateCart(userId);
    findLineOrThrow(cart, itemId).deleteOne();
    await cart.save();
    return serialize(cart);
  },

  async clear(userId: string) {
    await Cart.updateOne({ user: userId }, { $set: { items: [] } });
    return [] as CartLine[];
  },

  /** Merges a guest cart (from localStorage) into the user's cart after login. Invalid lines are skipped. */
  async merge(userId: string, items: CartItemInput[]) {
    const cart = await getOrCreateCart(userId);
    const products = await Product.find({ _id: { $in: items.map((i) => i.productId) } });
    const byId = new Map(products.map((p) => [p._id.toString(), p]));
    for (const input of items) {
      const product = byId.get(input.productId);
      if (!product) continue;
      try {
        applyAdd(cart, product, input);
      } catch {
        /* skip unavailable size/colour/stock */
      }
    }
    await cart.save();
    return serialize(cart);
  },
};
