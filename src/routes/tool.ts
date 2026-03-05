import { Router } from "express";
import {
  createTool,
  getToolByIdController,
  getToolsController,
  updateTool,
} from "../controllers/tool";

const router = Router();

router.get("/", getToolsController);

router.get("/:id", getToolByIdController);
router.post("/", createTool);
router.put("/:id", updateTool);

// GET /api/tools
// GET /api/tools/:id
// POST /api/tools
// PUT /api/tools/:id

export default router;
