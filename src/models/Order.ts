import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { ORDER_STATUSES, SIZES, type OrderStatus, type Size } from '../constants';
import { colorSchema, type IColor } from './shared';

export interface IOrderItem {
  product: Types.ObjectId;
  name: string;
  image: string;
  price: number;
  size: Size;
  color: IColor;
  quantity: number;
}

export interface IShippingAddress {
  fullName: string;
  address: string;
  city: string;
  postalCode: string;
  phone: string;
}

/** Customer snapshot: `_id` references the User, name/email are kept even if the user is deleted. */
export interface IOrderUser {
  _id: Types.ObjectId;
  name: string;
  email: string;
}

export interface IOrder {
  user: IOrderUser;
  items: IOrderItem[];
  shippingAddress: IShippingAddress;
  paymentMethod: 'cod';
  itemsPrice: number;
  shippingPrice: number;
  totalPrice: number;
  status: OrderStatus;
  deliveredAt?: Date;
  cancelledAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export type OrderDocument = HydratedDocument<IOrder>;

const orderItemSchema = new Schema<IOrderItem>(
  {
    product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    size: { type: String, enum: SIZES, required: true },
    color: { type: colorSchema, required: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new Schema<IOrder>(
  {
    user: {
      type: new Schema<IOrderUser>({
        _id: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        name: { type: String, required: true },
        email: { type: String, required: true },
      }),
      required: true,
    },
    items: {
      type: [orderItemSchema],
      validate: { validator: (v: IOrderItem[]) => v.length > 0, message: 'An order needs at least one item' },
    },
    shippingAddress: {
      type: new Schema<IShippingAddress>(
        {
          fullName: { type: String, required: true, trim: true },
          address: { type: String, required: true, trim: true },
          city: { type: String, required: true, trim: true },
          postalCode: { type: String, required: true, match: /^\d{6}$/ },
          phone: { type: String, required: true, match: /^\d{10}$/ },
        },
        { _id: false },
      ),
      required: true,
    },
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' },
    itemsPrice: { type: Number, required: true, min: 0 },
    shippingPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ORDER_STATUSES, default: 'pending' },
    deliveredAt: Date,
    cancelledAt: Date,
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

orderSchema.index({ 'user._id': 1, createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });

export const Order = model<IOrder>('Order', orderSchema);
