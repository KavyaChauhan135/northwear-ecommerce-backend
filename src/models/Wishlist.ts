import { Schema, model, type HydratedDocument, type Types } from 'mongoose';

export interface IWishlistItem {
  product: Types.ObjectId;
  addedAt: Date;
}

export interface IWishlist {
  user: Types.ObjectId;
  items: Types.DocumentArray<IWishlistItem>;
}

export type WishlistDocument = HydratedDocument<IWishlist>;

const wishlistSchema = new Schema<IWishlist>(
  {
    user: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    items: {
      type: [
        new Schema<IWishlistItem>(
          {
            product: { type: Schema.Types.ObjectId, ref: 'Product', required: true },
            addedAt: { type: Date, default: Date.now },
          },
          { _id: false },
        ),
      ],
      default: [],
    },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

export const Wishlist = model<IWishlist>('Wishlist', wishlistSchema);
