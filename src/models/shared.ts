import { Schema } from 'mongoose';

export interface IColor {
  name: string;
  hex: string;
}

export const colorSchema = new Schema<IColor>(
  {
    name: { type: String, required: [true, 'Colour name is required'], trim: true, maxlength: 30 },
    hex: {
      type: String,
      required: [true, 'Colour hex is required'],
      match: [/^#([0-9a-f]{3}|[0-9a-f]{6})$/i, 'Colour hex must look like #1A2B3C'],
    },
  },
  { _id: false },
);
