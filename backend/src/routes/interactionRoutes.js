import { Router } from "express";
import { createInteraction } from "../controllers/interactionController.js";
import { requireAuth } from "../middlewares/authMiddleware.js";

const router = Router();

router.post("/", requireAuth, createInteraction);

export default router;
