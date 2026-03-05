import { Request, Response } from "express";
import { getTools, GetToolsFilters } from "../services/tool.js";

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
    console.log("Query params:", req.query);
    console.log("Filters:", filters);
    const tools = await getTools(filters);
    res.json(tools);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to fetch tools" });
  }
}

export function getToolById(_req: Request, res: Response) {
  res.json({ message: "get tools controller working" });
}

export function createTool(_req: Request, res: Response) {
  res.json({ message: "get tools controller working" });
}

export function updateTool(_req: Request, res: Response) {
  res.json({ message: "get tools controller working" });
}
