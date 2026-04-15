import { User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { verifyToken } from "../utils/jwt.js";

const extractBearerToken = (headerValue = "") => {
  if (!headerValue.startsWith("Bearer ")) {
    return null;
  }
  return headerValue.slice(7);
};

export const requireAuth = async (req, _res, next) => {
  try {
    const token = extractBearerToken(req.headers.authorization || "");
    if (!token) {
      return next(new ApiError(401, "Authentication token missing"));
    }

    const payload = verifyToken(token);
    const user = await User.findById(payload.userId).select("_id name email role preferences");

    if (!user) {
      return next(new ApiError(401, "User no longer exists"));
    }

    req.user = user;
    next();
  } catch (error) {
    next(new ApiError(401, "Invalid or expired token"));
  }
};

export const requireAdmin = (req, _res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new ApiError(403, "Admin access required"));
  }
  return next();
};
