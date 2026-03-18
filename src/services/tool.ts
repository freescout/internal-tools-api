import { col, fn, Op, Order, WhereOptions } from "sequelize";
import { Tool, Category, UsageLog } from "../models/index.js";
import { CreateToolInput, UpdateToolInput } from "../validators/tool.js";

export interface GetToolsFilters {
  department?: string;
  status?: string;
  category?: string;
  name?: string;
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
    name: toolName,
  } = filters;

  const where: WhereOptions = {};

  if (toolName) where["name"] = { [Op.like]: `%${toolName}%` };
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
    data: rows.map((tool) => tool.toJSON()),
    pagination: {
      total: count,
      page: safePage,
      limit: safeLimit,
      pages: Math.ceil(count / safeLimit),
    },
    filters_applied: filters,
  };
}

export async function getToolById(id: number) {
  const tool = await Tool.findByPk(id, {
    include: [
      {
        model: Category,
        as: "category",
        attributes: ["id", "name"],
      },
    ],
  });

  if (!tool) return null;

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const metrics = await UsageLog.findOne({
    where: {
      tool_id: id,
      session_date: { [Op.gte]: thirtyDaysAgo },
    },
    attributes: [
      [fn("COUNT", col("id")), "total_sessions"],
      [fn("AVG", col("usage_minutes")), "avg_session_minutes"],
    ],
    raw: true,
  });

  return {
    ...tool.toJSON(),
    total_monthly_cost:
      Math.round(Number(tool.monthly_cost) * tool.active_users_count * 100) /
      100,
    usage_metrics: {
      last_30_days: {
        total_sessions: Number((metrics as any)?.total_sessions) || 0,
        avg_session_minutes:
          Math.round(Number((metrics as any)?.avg_session_minutes)) || 0,
      },
    },
  };
}

export async function createTool(input: CreateToolInput) {
  const existingTool = await Tool.findOne({ where: { name: input.name } });

  if (existingTool) {
    throw new Error("DUPLICATE_NAME");
  }

  const category = await Category.findByPk(input.category_id);
  if (!category) {
    throw new Error("INVALID_CATEGORY");
  }

  const tool = await Tool.create(input);

  return getToolById(tool.id);
}

export async function updateTool(id: number, input: UpdateToolInput) {
  const tool = await Tool.findByPk(id);

  if (!tool) return null;

  if (input.name && input.name !== tool.name) {
    const existing = await Tool.findOne({ where: { name: input.name } });
    if (existing) throw new Error("DUPLICATE_NAME");
  }

  if (input.category_id) {
    const category = await Category.findByPk(input.category_id);
    if (!category) throw new Error("INVALID_CATEGORY");
  }

  await tool.update(input);

  return getToolById(id);
}
