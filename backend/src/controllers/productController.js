import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const parseSort = (sort) => {
  if (sort === "price_asc") return { price: 1 };
  if (sort === "price_desc") return { price: -1 };
  if (sort === "rating") return { rating: -1 };
  if (sort === "latest") return { createdAt: -1 };
  return { featured: -1, rating: -1, createdAt: -1 };
};

export const listProducts = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 12), 1), 60);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.category) {
    filter.category = req.query.category;
  }
  if (req.query.featured) {
    filter.featured = req.query.featured === "true";
  }

  if (req.query.search) {
    filter.$text = { $search: req.query.search };
  }

  const [products, total] = await Promise.all([
    Product.find(filter).sort(parseSort(req.query.sort)).skip(skip).limit(limit).lean(),
    Product.countDocuments(filter)
  ]);

  res.json({
    success: true,
    page,
    limit,
    total,
    items: products
  });
});

export const getFeaturedProducts = asyncHandler(async (_req, res) => {
  const products = await Product.find({ featured: true }).sort({ rating: -1, createdAt: -1 }).limit(12).lean();
  res.json({ success: true, items: products });
});

export const getProductById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.productId)) {
    throw new ApiError(400, "Invalid product id");
  }

  const product = await Product.findById(req.params.productId).lean();
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  res.json({ success: true, item: product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const payload = req.body;
  const product = await Product.create(payload);
  res.status(201).json({ success: true, item: product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndUpdate(req.params.productId, req.body, {
    new: true,
    runValidators: true
  });

  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  res.json({ success: true, item: product });
});

export const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.productId);
  if (!product) {
    throw new ApiError(404, "Product not found");
  }
  res.json({ success: true, message: "Product deleted" });
});
