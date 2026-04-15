import { Router } from "express";
import {
  createProduct,
  deleteProduct,
  getFeaturedProducts,
  getProductById,
  listProducts,
  updateProduct
} from "../controllers/productController.js";
import { requireAdmin, requireAuth } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listProducts);
router.get("/featured", getFeaturedProducts);
router.get("/:productId", getProductById);

router.post("/", requireAuth, requireAdmin, createProduct);
router.put("/:productId", requireAuth, requireAdmin, updateProduct);
router.delete("/:productId", requireAuth, requireAdmin, deleteProduct);

export default router;
