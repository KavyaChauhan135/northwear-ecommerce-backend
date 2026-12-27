import { LOW_STOCK_THRESHOLD } from '../constants';
import { Category, Order, Product, User } from '../models';

export const adminService = {
  /** Everything the dashboard overview needs, in one request. */
  async stats() {
    const [
      revenueRows,
      totalOrders,
      pendingOrders,
      totalProducts,
      totalCategories,
      totalUsers,
      customers,
      lowStock,
      recentOrders,
    ] = await Promise.all([
      Order.aggregate<{ total: number }>([
        { $match: { status: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$totalPrice' } } },
      ]),
      Order.countDocuments(),
      Order.countDocuments({ status: 'pending' }),
      Product.countDocuments(),
      Category.countDocuments(),
      User.countDocuments(),
      User.countDocuments({ role: 'user' }),
      Product.find({ stock: { $lt: LOW_STOCK_THRESHOLD } })
        .sort({ stock: 1 })
        .limit(5),
      Order.find().sort({ createdAt: -1 }).limit(5),
    ]);

    return {
      revenue: revenueRows[0]?.total ?? 0,
      totalOrders,
      pendingOrders,
      totalProducts,
      totalCategories,
      totalUsers,
      customers,
      lowStock,
      recentOrders,
    };
  },
};
