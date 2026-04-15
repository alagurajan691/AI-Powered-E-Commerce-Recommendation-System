import { User } from "../models/User.js";
import { ApiError } from "../utils/apiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { signToken } from "../utils/jwt.js";

const buildAuthResponse = (user) => ({
  token: signToken({ userId: String(user._id), role: user.role }),
  user: {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    preferences: user.preferences
  }
});

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    throw new ApiError(400, "name, email, and password are required");
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, "Email already exists");
  }

  const user = await User.create({ name, email, password });

  res.status(201).json({
    success: true,
    ...buildAuthResponse(user)
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, "email and password are required");
  }

  const user = await User.findOne({ email }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  res.json({
    success: true,
    ...buildAuthResponse(user)
  });
});

export const profile = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: {
      id: String(req.user._id),
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      preferences: req.user.preferences
    }
  });
});
