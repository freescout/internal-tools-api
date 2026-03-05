import { Op, Order, WhereOptions } from "sequelize";
import { Tool, Category } from "../models/index.js";

export interface GetToolsFilters {
  department?: string;
  status?: string;
  category?: string;
  min_cost?: number;
  max_cost?: number;
  page?: number;
  limit?: number;
  sort_by?: string;
  order?: string;
}

export async function getTools(filters: GetToolsFilters = {}) {
  const {
    department,
    status,
    category,
    min_cost,
    max_cost,
    page = 1,
    limit = 10,
    sort_by = "name",
    order = "ASC",
  } = filters;

  const where: WhereOptions = {};

  if (department) where["owner_department"] = department;
  if (status) where["status"] = status;
  if (min_cost !== undefined && max_cost !== undefined) {
    where["monthly_cost"] = { [Op.gte]: min_cost, [Op.lte]: max_cost };
  } else if (min_cost !== undefined) {
    where["monthly_cost"] = { [Op.gte]: min_cost };
  } else if (max_cost !== undefined) {
    where["monthly_cost"] = { [Op.lte]: max_cost };
  }

  const validSortFields = ["name", "monthly_cost", "created_at"];
  const sortField = validSortFields.includes(sort_by) ? sort_by : "name";
  const sortOrder = order.toUpperCase() === "DESC" ? "DESC" : "ASC";
  const safePage = Math.max(1, page ?? 1);
  const safeLimit = Math.min(Math.max(limit ?? 10, 1), 100);
  const offset = (safePage - 1) * safeLimit;

  const { rows, count } = await Tool.findAndCountAll({
    where,
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["id", "name"],
        ...(category && { where: { name: category } }),
        required: !!category,
      },
    ],
    order: [[sortField, sortOrder]] as Order,
    limit: safeLimit,
    offset,
  });

  return {
    data: rows,
    pagination: {
      total: count,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(count / safeLimit),
    },
    filters_applied: filters,
  };
}
