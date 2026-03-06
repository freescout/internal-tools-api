// src/controllers/analytics.ts
import { Request, Response, NextFunction } from "express";
import {
  getDepartmentCosts,
  getExpensiveTools,
  getLowUsageTools,
  getToolsByCategory,
  getVendorSummary,
} from "../services/analytics.js";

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

export async function expensiveTools(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const limitRaw =
      req.query.limit !== undefined ? Number(req.query.limit) : 10;
    const minCostRaw =
      req.query.min_cost !== undefined ? Number(req.query.min_cost) : 0;

    if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 100) {
      res.status(400).json({
        error: "Invalid analytics parameter",
        details: { limit: "Must be a positive integer between 1 and 100" },
      });
      return;
    }

    if (isNaN(minCostRaw) || minCostRaw < 0) {
      res.status(400).json({
        error: "Invalid analytics parameter",
        details: { min_cost: "Must be a non-negative number" },
      });
      return;
    }

    const result = await getExpensiveTools(limitRaw, minCostRaw);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/analytics/tools-by-category ────────────────────────────────────

export async function toolsByCategory(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await getToolsByCategory();
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/analytics/low-usage-tools ──────────────────────────────────────

export async function lowUsageTools(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const maxUsersRaw =
      req.query.max_users !== undefined ? Number(req.query.max_users) : 5;

    if (!Number.isInteger(maxUsersRaw) || maxUsersRaw < 0) {
      res.status(400).json({
        error: "Invalid analytics parameter",
        details: { max_users: "Must be a non-negative integer" },
      });
      return;
    }

    const result = await getLowUsageTools(maxUsersRaw);
    res.json(result);
  } catch (err) {
    next(err);
  }
}

// ─── GET /api/analytics/vendor-summary ───────────────────────────────────────

export async function vendorSummary(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const result = await getVendorSummary();
    res.json(result);
  } catch (err) {
    next(err);
  }
}
