import type { OrderStatus, Role, Size } from '../../constants';

/** Plain seed shapes (dates as ISO strings, ids as 24-char hex strings). */
export interface ProductColor {
  name: string;
  hex: string;
}

interface SeedDoc {
  _id: string;
  createdAt: string;
  updatedAt: string;
}

export interface Category extends SeedDoc {
  name: string;
  slug: string;
  description: string;
  image: string;
}

export interface Product extends SeedDoc {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  images: string[];
  sizes: Size[];
  colors: ProductColor[];
  stock: number;
  rating: number;
  numReviews: number;
  isFeatured: boolean;
}

export interface User extends SeedDoc {
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  phone?: string;
  isActive: boolean;
}

export interface Order extends SeedDoc {
  user: { _id: string; name: string; email: string };
  items: {
    product: string;
    name: string;
    image: string;
    price: number;
    size: Size;
    color: ProductColor;
    quantity: number;
  }[];
  shippingAddress: { fullName: string; address: string; city: string; postalCode: string; phone: string };
  itemsPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: OrderStatus;
}
