import { FREE_SHIPPING_THRESHOLD, ORDER_STATUSES, SHIPPING_FEE, type OrderStatus, type Size } from '../constants';
import { Cart, Order, Product, type IOrderItem, type OrderDocument } from '../models';
import type { IShippingAddress } from '../models/Order';
import type { AuthUser } from '../types';
import { ApiError } from '../utils/ApiError';
import { buildPagination, getPageParams } from '../utils/pagination';
import { escapeRegex, isObjectId } from '../utils/strings';

interface OrderItemInput {
  product: string;
  size: Size;
  color: { name: string };
  quantity: number;
}

export interface CreateOrderInput {
  items: OrderItemInput[];
  shippingAddress: IShippingAddress;
}

export interface OrderListQuery {
  status?: OrderStatus;
  search?: string;
  page?: string;
  limit?: string;
}

/** Status changes that are allowed. Cancelled and delivered orders are final. */
const TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['processing', 'shipped', 'delivered', 'cancelled'],
  processing: ['pending', 'shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const restock = (items: IOrderItem[]) =>
  Promise.all(items.map((item) => Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })));

const findOrderOrThrow = async (id: string) => {
  const order = await Order.findById(id);
  if (!order) throw ApiError.notFound('Order not found');
  return order;
};

export const orderService = {
  /**
   * Creates an order using server-side prices. Stock is reserved with conditional
   * atomic updates (`stock >= qty`), and rolled back if any line cannot be fulfilled,
   * so concurrent orders can never oversell — no replica set / transaction needed.
   */
  async create(user: AuthUser, input: CreateOrderInput) {
    const ids = [...new Set(input.items.map((i) => i.product))];
    const products = await Product.find({ _id: { $in: ids } });
    const byId = new Map(products.map((p) => [p._id.toString(), p]));

    const items: IOrderItem[] = input.items.map((line) => {
      const product = byId.get(line.product);
      if (!product) throw ApiError.notFound('A product in your cart is no longer available');
      if (!product.sizes.includes(line.size))
        throw ApiError.unprocessable(`Size ${line.size} is not available for "${product.name}"`);
      const color = product.colors.find((c) => c.name.toLowerCase() === line.color.name.toLowerCase());
      if (!color) throw ApiError.unprocessable(`Colour ${line.color.name} is not available for "${product.name}"`);
      return {
        product: product._id,
        name: product.name,
        image: product.images[0] ?? '',
        price: product.price,
        size: line.size,
        color: { name: color.name, hex: color.hex },
        quantity: line.quantity,
      };
    });

    // Total quantity per product (the same product can appear in several sizes/colours).
    const needed = new Map<string, number>();
    for (const item of items)
      needed.set(item.product.toString(), (needed.get(item.product.toString()) ?? 0) + item.quantity);

    const reserved: { id: string; qty: number }[] = [];
    const release = () =>
      Promise.all(reserved.map((r) => Product.updateOne({ _id: r.id }, { $inc: { stock: r.qty } })));

    for (const [id, qty] of needed) {
      const result = await Product.updateOne({ _id: id, stock: { $gte: qty } }, { $inc: { stock: -qty } });
      if (result.modifiedCount === 0) {
        await release();
        const product = byId.get(id)!;
        const left = (await Product.findById(id).select('stock').lean())?.stock ?? 0;
        throw ApiError.conflict(
          left > 0 ? `Only ${left} left of "${product.name}"` : `"${product.name}" is out of stock`,
        );
      }
      reserved.push({ id, qty });
    }

    const itemsPrice = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FEE;

    try {
      const order = await Order.create({
        user: { _id: user.id, name: `${user.firstName} ${user.lastName}`.trim(), email: user.email },
        items,
        shippingAddress: input.shippingAddress,
        itemsPrice,
        shippingPrice,
        totalPrice: itemsPrice + shippingPrice,
      });
      await Cart.updateOne({ user: user.id }, { $set: { items: [] } });
      return order;
    } catch (error) {
      await release();
      throw error;
    }
  },

  listMine(userId: string) {
    return Order.find({ 'user._id': userId }).sort({ createdAt: -1 });
  },

  /** Admin listing with status filter, search (order id / customer) and per-status counts. */
  async list(query: OrderListQuery) {
    const base: Record<string, unknown> = {};
    const search = query.search?.trim();
    if (search) {
      const re = new RegExp(escapeRegex(search), 'i');
      base.$or = [{ 'user.name': re }, { 'user.email': re }, ...(isObjectId(search) ? [{ _id: search }] : [])];
    }
    const filter = query.status ? { ...base, status: query.status } : base;
    const page = getPageParams(query, 20);

    const [items, total, counts] = await Promise.all([
      Order.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
      Order.countDocuments(filter),
      Order.aggregate<{ _id: OrderStatus; count: number }>([
        { $match: base },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const statusCounts = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0])) as Record<OrderStatus, number>;
    for (const row of counts) statusCounts[row._id] = row.count;
    return { items, pagination: buildPagination(total, page), statusCounts };
  },

  async getForUser(id: string, user: AuthUser) {
    const order = await findOrderOrThrow(id);
    if (user.role !== 'admin' && order.user._id.toString() !== user.id) throw ApiError.notFound('Order not found');
    return order;
  },

  async updateStatus(id: string, status: OrderStatus): Promise<OrderDocument> {
    const order = await findOrderOrThrow(id);
    if (order.status === status) return order;
    if (!TRANSITIONS[order.status].includes(status)) {
      throw ApiError.badRequest(`Cannot change a ${order.status} order to ${status}`);
    }
    if (status === 'cancelled') {
      await restock(order.items);
      order.cancelledAt = new Date();
    }
    if (status === 'delivered') order.deliveredAt = new Date();
    order.status = status;
    return order.save();
  },

  /** Customers can cancel their own order until it ships. */
  async cancelMine(id: string, userId: string) {
    const order = await findOrderOrThrow(id);
    if (order.user._id.toString() !== userId) throw ApiError.notFound('Order not found');
    if (!['pending', 'processing'].includes(order.status))
      throw ApiError.badRequest('This order can no longer be cancelled');
    await restock(order.items);
    order.status = 'cancelled';
    order.cancelledAt = new Date();
    return order.save();
  },
};
