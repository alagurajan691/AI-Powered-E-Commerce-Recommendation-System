import NodeCache from "node-cache";
import { env } from "../config/env.js";
import { Product } from "../models/Product.js";
import { Interaction } from "../models/Interaction.js";
import { emitToUser } from "../sockets/realtime.js";
import {
  fetchHybridRecommendations,
  fetchSimilarRecommendations,
  sendInteractionToMl
} from "./mlClient.js";

const recommendationCache = new NodeCache({ stdTTL: env.cacheTtlSeconds, checkperiod: 120 });

const ACTION_WEIGHTS = {
  view: 1,
  click: 2,
  add_to_cart: 3,
  purchase: 5
};

const scoreProductForUser = (product, summary) => {
  let score = 0;
  if (summary.favoriteCategories.has(product.category)) {
    score += 3;
  }

  const overlap = product.tags.filter((tag) => summary.favoriteTags.has(tag)).length;
  score += overlap * 2;

  if (product.featured) {
    score += 1;
  }

  score += (product.rating || 0) / 5;
  return score;
};

const buildReason = (summary, fallbackReason) => {
  if (summary.lastViewedProduct) {
    return "Recommended because you viewed " + summary.lastViewedProduct;
  }
  return fallbackReason;
};

const summarizeUserInteractions = async (userId) => {
  const interactions = await Interaction.find({ user_id: userId })
    .sort({ timestamp: -1 })
    .limit(80)
    .populate("product_id", "title category tags")
    .lean();

  const seenProductIds = new Set();
  const categoryFrequency = new Map();
  const tagFrequency = new Map();

  for (const interaction of interactions) {
    if (!interaction.product_id || !interaction.product_id._id) {
      continue;
    }
    const product = interaction.product_id;
    seenProductIds.add(String(product._id));

    const cValue = categoryFrequency.get(product.category) || 0;
    categoryFrequency.set(product.category, cValue + (ACTION_WEIGHTS[interaction.action_type] || 1));

    for (const tag of product.tags || []) {
      const tValue = tagFrequency.get(tag) || 0;
      tagFrequency.set(tag, tValue + (ACTION_WEIGHTS[interaction.action_type] || 1));
    }
  }

  const favoriteCategories = new Set(
    [...categoryFrequency.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map((entry) => entry[0])
  );

  const favoriteTags = new Set(
    [...tagFrequency.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map((entry) => entry[0])
  );

  const lastViewed = interactions.find((item) => item.action_type === "view" || item.action_type === "click");

  return {
    seenProductIds,
    favoriteCategories,
    favoriteTags,
    lastViewedProduct: lastViewed?.product_id?.title || null
  };
};

const formatRecommendation = (product, source, reason, score) => ({
  product,
  source,
  reason,
  score: Number(score.toFixed(4))
});

const fallbackRecommendations = async (userId, limit = 12) => {
  const summary = await summarizeUserInteractions(userId);

  const candidates = await Product.find({ _id: { $nin: [...summary.seenProductIds] } })
    .limit(250)
    .lean();

  if (!candidates.length) {
    const fallback = await Product.find({}).sort({ featured: -1, rating: -1 }).limit(limit).lean();
    return fallback.map((product) =>
      formatRecommendation(product, "fallback", "Trending among all shoppers", 0.5)
    );
  }

  const ranked = candidates
    .map((product) => ({
      product,
      score: scoreProductForUser(product, summary)
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) =>
      formatRecommendation(
        item.product,
        "content_fallback",
        buildReason(summary, "Recommended from your category preferences"),
        item.score
      )
    );

  return ranked;
};

const hydrateMlRecommendations = async (mlRecommendations = []) => {
  const ids = mlRecommendations.map((item) => item.product_id);
  const products = await Product.find({ _id: { $in: ids } }).lean();
  const productMap = new Map(products.map((product) => [String(product._id), product]));

  return mlRecommendations
    .map((item) => {
      const product = productMap.get(String(item.product_id));
      if (!product) {
        return null;
      }
      return formatRecommendation(
        product,
        item.source || "hybrid",
        item.reason || "Recommended for your shopping pattern",
        item.score || 0
      );
    })
    .filter(Boolean);
};

export const getRecommendationsForUser = async (userId, limit = 12) => {
  const cacheKey = "rec:" + userId + ":" + limit;
  const cached = recommendationCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let recommendations = [];
  let strategy = "hybrid";

  try {
    const mlPayload = await fetchHybridRecommendations(userId, limit);
    recommendations = await hydrateMlRecommendations(mlPayload.recommendations || []);
    strategy = mlPayload.strategy || "hybrid";
  } catch {
    recommendations = [];
  }

  if (!recommendations.length) {
    recommendations = await fallbackRecommendations(userId, limit);
    strategy = "fallback";
  }

  const result = {
    user_id: userId,
    strategy,
    generated_at: new Date().toISOString(),
    recommendations: recommendations.slice(0, limit)
  };

  recommendationCache.set(cacheKey, result);
  return result;
};

export const getSimilarProducts = async (productId, userId = null, limit = 8) => {
  const cacheKey = "similar:" + productId + ":" + (userId || "anon") + ":" + limit;
  const cached = recommendationCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  let recommendations = [];
  let strategy = "content_based";

  try {
    const mlPayload = await fetchSimilarRecommendations(productId, userId, limit);
    recommendations = await hydrateMlRecommendations(mlPayload.recommendations || []);
    strategy = mlPayload.strategy || "content_based";
  } catch {
    recommendations = [];
  }

  if (!recommendations.length) {
    const baseProduct = await Product.findById(productId).lean();
    if (!baseProduct) {
      return {
        product_id: productId,
        strategy: "content_based",
        generated_at: new Date().toISOString(),
        recommendations: []
      };
    }

    const fallback = await Product.find({ _id: { $ne: productId }, category: baseProduct.category })
      .sort({ rating: -1 })
      .limit(limit)
      .lean();

    recommendations = fallback.map((product) => {
      const overlap = product.tags.filter((tag) => baseProduct.tags.includes(tag)).length;
      const score = 0.5 + overlap * 0.15 + (product.rating || 0) / 15;
      return formatRecommendation(
        product,
        "content_fallback",
        "Similar category and tags to " + baseProduct.title,
        score
      );
    });

    strategy = "content_fallback";
  }

  const result = {
    product_id: productId,
    strategy,
    generated_at: new Date().toISOString(),
    recommendations: recommendations.slice(0, limit)
  };

  recommendationCache.set(cacheKey, result);
  return result;
};

export const getTrendingProducts = async (limit = 10) => {
  const cacheKey = "trending:" + limit;
  const cached = recommendationCache.get(cacheKey);
  if (cached) {
    return cached;
  }

  const lastWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const interactions = await Interaction.find({ timestamp: { $gte: lastWeek } }, "product_id action_type").lean();

  const scoreByProduct = new Map();
  for (const interaction of interactions) {
    const id = String(interaction.product_id);
    const current = scoreByProduct.get(id) || 0;
    scoreByProduct.set(id, current + (ACTION_WEIGHTS[interaction.action_type] || 1));
  }

  const rankedIds = [...scoreByProduct.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map((entry) => entry[0]);

  let products = [];
  if (rankedIds.length) {
    const trendingDocs = await Product.find({ _id: { $in: rankedIds } }).lean();
    const map = new Map(trendingDocs.map((doc) => [String(doc._id), doc]));
    products = rankedIds.map((id) => map.get(id)).filter(Boolean);
  }

  if (products.length < limit) {
    const filler = await Product.find({ _id: { $nin: products.map((p) => p._id) } })
      .sort({ featured: -1, rating: -1 })
      .limit(limit - products.length)
      .lean();
    products = [...products, ...filler];
  }

  const result = {
    generated_at: new Date().toISOString(),
    products: products.slice(0, limit)
  };

  recommendationCache.set(cacheKey, result, 90);
  return result;
};

export const trackInteractionForMl = async (interactionDoc, product = null) => {
  try {
    await sendInteractionToMl({
      user_id: String(interactionDoc.user_id),
      product_id: String(interactionDoc.product_id),
      action_type: interactionDoc.action_type,
      timestamp: interactionDoc.timestamp,
      product: product
        ? {
            title: product.title,
            category: product.category,
            description: product.description,
            tags: product.tags || []
          }
        : null
    });
  } catch {
    // ML service may be unavailable. Backend still functions with fallback recommender.
  }
};

export const invalidateRecommendationCache = (userId = null) => {
  if (!userId) {
    recommendationCache.flushAll();
    return;
  }

  const userPrefix = "rec:" + userId + ":";
  const keys = recommendationCache.keys().filter((key) => key.startsWith(userPrefix));
  if (keys.length) {
    recommendationCache.del(keys);
  }
};

export const pushRealtimeRecommendations = async (userId) => {
  const payload = await getRecommendationsForUser(userId, 8);
  emitToUser(userId, "recommendations:updated", payload);
};
