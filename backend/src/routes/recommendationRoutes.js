import { Router } from "express";
import {
  recommendationHealth,
  recommendationsForUser,
  similarProducts,
  trendingProducts
} from "../controllers/recommendationController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/health", recommendationHealth);
router.get("/trending", trendingProducts);
router.get("/similar/:productId", similarProducts);
router.get("/:userId", requireAuth, recommendationsForUser);

export default router;
