import { apiRequest } from "./client";

export const authApi = {
  login: (body) => apiRequest("/auth/login", { method: "POST", body }),
  register: (body) => apiRequest("/auth/register", { method: "POST", body }),
  me: () => apiRequest("/auth/me", { auth: true })
};

export const productApi = {
  list: (params = {}) => {
    const query = new URLSearchParams(
      Object.entries(params).filter((entry) => entry[1] !== undefined && entry[1] !== null && entry[1] !== "")
    ).toString();
    return apiRequest("/products" + (query ? "?" + query : ""));
  },
  featured: () => apiRequest("/products/featured"),
  detail: (productId) => apiRequest("/products/" + productId)
};

export const interactionApi = {
  track: (body) => apiRequest("/interactions", { method: "POST", body, auth: true })
};

export const recommendationApi = {
  forUser: (userId, limit = 12) => apiRequest("/recommendations/" + userId + "?limit=" + limit, { auth: true }),
  similar: (productId, userId, limit = 8) => {
    const params = new URLSearchParams({ limit: String(limit) });
    if (userId) {
      params.set("userId", userId);
    }
    return apiRequest("/recommendations/similar/" + productId + "?" + params.toString());
  },
  trending: (limit = 10) => apiRequest("/recommendations/trending?limit=" + limit)
};
