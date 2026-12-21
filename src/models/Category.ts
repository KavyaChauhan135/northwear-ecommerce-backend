import { Schema, model } from 'mongoose';
import { slugify } from '../utils/strings';

export interface ICategory {
  name: string;
  slug: string;
  description: string;
  image: string;
  createdAt: Date;
  updatedAt: Date;
}

const categorySchema = new Schema<ICategory>(
  {
    name: {
      type: String,
      required: [true, 'Category name is required'],
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 40,
    },
    slug: { type: String, unique: true, lowercase: true, index: true },
    description: { type: String, required: [true, 'Description is required'], trim: true, maxlength: 300 },
    image: { type: String, required: [true, 'Image URL is required'], trim: true },
  },
  { timestamps: true, toJSON: { versionKey: false } },
);

categorySchema.pre('validate', function () {
  if (this.isModified('name') || !this.slug) this.slug = slugify(this.name ?? '');
});

export const Category = model<ICategory>('Category', categorySchema);
