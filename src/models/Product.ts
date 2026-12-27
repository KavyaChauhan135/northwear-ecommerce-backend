import { Schema, model, type Types } from 'mongoose';
import { SIZES, type Size } from '../constants';
import { colorSchema, type IColor } from './shared';

export interface IProduct {
  name: string;
  slug: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: Types.ObjectId;
  images: string[];
  sizes: Size[];
  colors: IColor[];
  stock: number;
  rating: number;
  numReviews: number;
  isFeatured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    name: { type: String, required: [true, 'Product name is required'], trim: true, minlength: 3, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: 10,
      maxlength: 2000,
    },
    price: { type: Number, required: [true, 'Price is required'], min: [0, 'Price cannot be negative'] },
    originalPrice: {
      type: Number,
      min: 0,
      validate: {
        // Runs on save (products are updated with doc.set + save), so `this` is the document.
        validator(value: number | null | undefined): boolean {
          const price = (this as unknown as IProduct).price;
          return value === undefined || value === null || value > price;
        },
        message: 'Original price must be greater than the price',
      },
    },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: [true, 'Category is required'] },
    images: {
      type: [{ type: String, trim: true }],
      validate: { validator: (v: string[]) => v.length > 0 && v.length <= 10, message: 'Provide 1 to 10 images' },
    },
    sizes: {
      type: [{ type: String, enum: SIZES }],
      validate: { validator: (v: string[]) => v.length > 0, message: 'Select at least one size' },
    },
    colors: {
      type: [colorSchema],
      validate: { validator: (v: IColor[]) => v.length > 0, message: 'Select at least one colour' },
    },
    stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'], default: 0 },
    rating: { type: Number, min: 0, max: 5, default: 0 },
    numReviews: { type: Number, min: 0, default: 0 },
    isFeatured: { type: Boolean, default: false },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

// Indexes for the shop's filters and sorts.
productSchema.index({ category: 1, price: 1 });
productSchema.index({ createdAt: -1 });
productSchema.index({ isFeatured: 1, createdAt: -1 });
productSchema.index({ name: 'text', description: 'text' });

export const Product = model<IProduct>('Product', productSchema);
