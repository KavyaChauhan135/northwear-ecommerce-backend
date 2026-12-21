export const ROLES = ['user', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;
export type Size = (typeof SIZES)[number];

export const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const PRODUCT_SORTS = ['newest', 'price-asc', 'price-desc', 'name-asc', 'rating'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

/** Keep in sync with the frontend (src/constants). */
export const FREE_SHIPPING_THRESHOLD = 1999;
export const SHIPPING_FEE = 99;

export const LOW_STOCK_THRESHOLD = 15;
export const MAX_CART_ITEM_QUANTITY = 20;

export const PAGINATION = { defaultLimit: 12, maxLimit: 100 } as const;

export const REFRESH_COOKIE_NAME = 'refreshToken';
