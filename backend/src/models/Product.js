import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, required: true, index: true },
    price: { type: Number, required: true, min: 0 },
    description: { type: String, required: true },
    tags: { type: [String], default: [] },
    images: { type: [String], default: [] },
    rating: { type: Number, default: 4.2, min: 0, max: 5 },
    stock: { type: Number, default: 100, min: 0 },
    featured: { type: Boolean, default: false }
  },
  { timestamps: true }
);

productSchema.index({ title: "text", description: "text", tags: "text", category: "text" });

export const Product = mongoose.model("Product", productSchema);
