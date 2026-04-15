import mongoose from "mongoose";
import { Interaction } from "../models/Interaction.js";
import { Product } from "../models/Product.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  invalidateRecommendationCache,
  pushRealtimeRecommendations,
  trackInteractionForMl
} from "../services/recommendationService.js";

const ALLOWED_ACTIONS = ["view", "click", "add_to_cart", "purchase"];

export const createInteraction = asyncHandler(async (req, res) => {
  const { product_id, action_type, metadata } = req.body;

  if (!mongoose.Types.ObjectId.isValid(product_id)) {
    throw new ApiError(400, "Invalid product_id");
  }

  if (!ALLOWED_ACTIONS.includes(action_type)) {
    throw new ApiError(400, "Invalid action_type");
  }

  const product = await Product.findById(product_id).lean();
  if (!product) {
    throw new ApiError(404, "Product not found");
  }

  const interaction = await Interaction.create({
    user_id: req.user._id,
    product_id,
    action_type,
    metadata: {
      source: metadata?.source || "web",
      device: metadata?.device || req.headers["user-agent"] || "unknown"
    }
  });

  await Product.updateOne({ _id: product_id }, { $set: { updatedAt: new Date() } });

  await Promise.allSettled([
    updateUserPreferenceSignals(req.user._id, product),
    trackInteractionForMl(interaction, product),
    (async () => {
      invalidateRecommendationCache(String(req.user._id));
      await pushRealtimeRecommendations(String(req.user._id));
    })()
  ]);

  res.status(201).json({
    success: true,
    item: interaction
  });
});

const updateUserPreferenceSignals = async (userId, product) => {
  const updates = {
    $addToSet: {
      "preferences.categories": product.category,
      "preferences.tags": { $each: product.tags || [] }
    }
  };

  const { User } = await import("../models/User.js");
  await User.updateOne({ _id: userId }, updates);
};
