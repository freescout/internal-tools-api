// src/controllers/analytics.ts
import { Request, Response, NextFunction } from "express";
import { getDepartmentCosts } from "../services/analytics.js";

// ─── GET /api/analytics/department-costs ─────────────────────────────────────

export async function departmentCosts(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const sortBy =
      req.query.sort_by === "department" ? "department" : "total_cost";
    const order =
      (req.query.order as string)?.toUpperCase() === "ASC" ? "ASC" : "DESC";

    const result = await getDepartmentCosts(sortBy, order);
    res.json(result);
  } catch (err) {
    next(err);
  }
}
