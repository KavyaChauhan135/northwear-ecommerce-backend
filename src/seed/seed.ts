/**
 * Seeds MongoDB with the store's starter catalogue, demo accounts and sample orders.
 *
 *   npm run seed            → wipe the collections and insert the seed data
 *   npm run seed:destroy    → only wipe the collections
 *   npm run seed -- --if-empty → seed only if there are no users yet (used by docker-compose)
 */
import { connectDB, disconnectDB } from '../config/db';
import { Cart, Category, Order, Product, User, Wishlist } from '../models';
import { logger } from '../utils/logger';
import { categories } from './data/categories';
import { products } from './data/products';
import { users } from './data/users';
import { orders } from './data/orders';

const wipe = () =>
  Promise.all([
    Category.deleteMany({}),
    Product.deleteMany({}),
    User.deleteMany({}),
    Order.deleteMany({}),
    Cart.deleteMany({}),
    Wishlist.deleteMany({}),
  ]);

const seedDatabase = async () => {
  await wipe();
  // Make sure unique indexes exist before inserting.
  await Promise.all([Category.syncIndexes(), Product.syncIndexes(), User.syncIndexes(), Order.syncIndexes()]);

  await Category.insertMany(categories);
  await Product.insertMany(products);
  // `create` (not insertMany) so the pre-save hook hashes each password.
  for (const user of users) await User.create(user);
  await Order.insertMany(orders);

  return { categories: categories.length, products: products.length, users: users.length, orders: orders.length };
};

const run = async () => {
  const destroyOnly = process.argv.includes('--destroy');
  const onlyIfEmpty = process.argv.includes('--if-empty');
  await connectDB();
  if (onlyIfEmpty && (await User.exists({}))) {
    logger.info('Database already has data, seeding skipped.');
  } else if (destroyOnly) {
    await wipe();
    logger.info('All collections cleared.');
  } else {
    const counts = await seedDatabase();
    logger.info('Database seeded:', counts);
    logger.info('Demo logins → admin@northwear.com / admin123   ·   rahul@example.com / user123');
  }
  await disconnectDB();
};

run().catch(async (error) => {
  logger.error('Seeding failed:', error);
  await disconnectDB();
  process.exit(1);
});
