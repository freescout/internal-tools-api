import { Request, Response } from "express";
import {
  createTool,
  getToolById,
  getTools,
  GetToolsFilters,
  updateTool,
} from "../services/tool.js";
import { createToolSchema, updateToolSchema } from "../validators/tool.js";

export async function getToolsController(req: Request, res: Response) {
  try {
    const filters: GetToolsFilters = {
      ...(req.query["department"] && {
        department: req.query["department"] as string,
      }),
      ...(req.query["status"] && { status: req.query["status"] as string }),
      ...(req.query["category"] && {
        category: req.query["category"] as string,
      }),
      ...(req.query["name"] && { name: req.query["name"] as string }),
      ...(req.query["min_cost"] && {
        min_cost: Number(req.query["min_cost"]) || undefined,
      }),
      ...(req.query["max_cost"] && {
        max_cost: Number(req.query["max_cost"]) || undefined,
      }),
      ...(req.query["page"] && {
        page: Number(req.query["page"]) || undefined,
      }),
      ...(req.query["limit"] && {
        limit: Number(req.query["limit"]) || undefined,
      }),
      ...(req.query["sort_by"] && { sort_by: req.query["sort_by"] as string }),
      ...(req.query["order"] && { order: req.query["order"] as string }),
    };
    const tools = await getTools(filters);
    res.json(tools);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch tools" });
  }
}

export async function getToolByIdController(req: Request, res: Response) {
  try {
    const id = Number(req.params["id"]);

    if (isNaN(id)) {
      res
        .status(400)
        .json({ error: "Invalid ID", message: "ID must be a number" });
      return;
    }

    const tool = await getToolById(id);

    if (!tool) {
      res.status(404).json({
        error: "Tool not found",
        message: `Tool with ID ${id} does not exist`,
      });
      return;
    }

    res.status(200).json(tool);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to fetch tool",
    });
  }
}

export async function createToolController(req: Request, res: Response) {
  try {
    const parsed = createToolSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const tool = await createTool(parsed.data);
    res.status(201).json(tool);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DUPLICATE_NAME") {
        res.status(400).json({
          error: "Validation failed",
          details: { name: "Name already exists" },
        });
        return;
      }
      if (error.message === "INVALID_CATEGORY") {
        res.status(400).json({
          error: "Validation failed",
          details: { category_id: "Category does not exist" },
        });
        return;
      }
    }
    console.error(error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to create tool",
    });
  }
}

export async function updateToolController(req: Request, res: Response) {
  try {
    const id = Number(req.params["id"]);

    if (isNaN(id)) {
      res
        .status(400)
        .json({ error: "Invalid ID", message: "ID must be a number" });
      return;
    }

    const parsed = updateToolSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const tool = await updateTool(id, parsed.data);

    if (!tool) {
      res.status(404).json({
        error: "Tool not found",
        message: `Tool with ID ${id} does not exist`,
      });
      return;
    }

    res.json(tool);
  } catch (error) {
    if (error instanceof Error) {
      if (error.message === "DUPLICATE_NAME") {
        res.status(400).json({
          error: "Validation failed",
          details: { name: "Name already exists" },
        });
        return;
      }
      if (error.message === "INVALID_CATEGORY") {
        res.status(400).json({
          error: "Validation failed",
          details: { category_id: "Category does not exist" },
        });
        return;
      }
    }
    console.error(error);
    res.status(500).json({
      error: "Internal server error",
      message: "Failed to update tool",
    });
  }
}
