import { Schema, model, type HydratedDocument, type Types } from 'mongoose';
import { MAX_CART_ITEM_QUANTITY, SIZES, type Size } from '../constants';
import { colorSchema, type IColor } from './shared';

interface ICartItem {
  _id: Types.ObjectId;
  product: Types.ObjectId;
  size: Size;
  color: IColor;
  quantity: number;
}

export interface ICart {
  user: Types.ObjectId;
  items: Types.DocumentArray<ICartItem>;
  createdAt: Date;
  updatedAt: Date;
}

export type CartDocument = HydratedDocument<ICart>;

const cartItemSchema = new Schema<ICartItem>({
  product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
  size: { type: String, enum: SIZES, required: true },
  color: { type: colorSchema, required: true },
  quantity: { type: Number, required: true, min: 1, max: MAX_CART_ITEM_QUANTITY },
});

const cartSchema = new Schema<ICart>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: { type: [cartItemSchema], default: [] },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

export const Cart = model<ICart>('Cart', cartSchema);
