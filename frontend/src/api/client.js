const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";
export const SOCKET_BASE_URL = import.meta.env.VITE_SOCKET_BASE_URL || "http://localhost:5000";

export const apiRequest = async (path, options = {}) => {
  const token = localStorage.getItem("shopai_token");
  const config = {
    method: options.method || "GET",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    }
  };

  if (options.auth && token) {
    config.headers.Authorization = "Bearer " + token;
  }

  if (options.body) {
    config.body = JSON.stringify(options.body);
  }

  const response = await fetch(API_BASE_URL + path, config);
  const payload = await response.json().catch(() => ({}));

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || "Request failed");
  }

  return payload;
};
