import { Router } from "express";
import authRoutes from "./authRoutes.js";
import productRoutes from "./productRoutes.js";
import interactionRoutes from "./interactionRoutes.js";
import recommendationRoutes from "./recommendationRoutes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    success: true,
    status: "ok",
    service: "backend"
  });
});

router.use("/auth", authRoutes);
router.use("/products", productRoutes);
router.use("/interactions", interactionRoutes);
router.use("/recommendations", recommendationRoutes);

export default router;
