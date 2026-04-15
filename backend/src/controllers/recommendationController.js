import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/apiError.js";
import {
  getRecommendationsForUser,
  getSimilarProducts,
  getTrendingProducts
} from "../services/recommendationService.js";
import { mlHealth } from "../services/mlClient.js";

export const recommendationsForUser = asyncHandler(async (req, res) => {
  const { userId } = req.params;
  const limit = Number(req.query.limit || 12);

  if (String(req.user._id) !== userId && req.user.role !== "admin") {
    throw new ApiError(403, "You can only access your own recommendations");
  }

  const payload = await getRecommendationsForUser(userId, limit);
  res.json({ success: true, ...payload });
});

export const similarProducts = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const userId = req.query.userId || null;
  const limit = Number(req.query.limit || 8);

  const payload = await getSimilarProducts(productId, userId, limit);
  res.json({ success: true, ...payload });
});

export const trendingProducts = asyncHandler(async (req, res) => {
  const limit = Number(req.query.limit || 10);
  const payload = await getTrendingProducts(limit);
  res.json({ success: true, ...payload });
});

export const recommendationHealth = asyncHandler(async (_req, res) => {
  let ml = { status: "down" };
  try {
    ml = await mlHealth();
  } catch {
    ml = { status: "down" };
  }

  res.json({
    success: true,
    status: "ok",
    ml_service: ml
  });
});
