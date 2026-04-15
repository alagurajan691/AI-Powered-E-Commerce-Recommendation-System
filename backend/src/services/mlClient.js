import axios from "axios";
import { env } from "../config/env.js";

const mlClient = axios.create({
  baseURL: env.mlServiceUrl,
  timeout: 7000
});

export const fetchHybridRecommendations = async (userId, limit = 12) => {
  const response = await mlClient.get("/recommendations/" + userId, { params: { limit } });
  return response.data;
};

export const fetchSimilarRecommendations = async (productId, userId = null, limit = 8) => {
  const response = await mlClient.get("/similar/" + productId, {
    params: {
      user_id: userId,
      limit
    }
  });
  return response.data;
};

export const sendInteractionToMl = async (payload) => {
  const response = await mlClient.post("/feedback", payload);
  return response.data;
};

export const mlHealth = async () => {
  const response = await mlClient.get("/health");
  return response.data;
};
