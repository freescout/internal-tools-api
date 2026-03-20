// src/services/analytics.ts
import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database";
import {
  EFFICIENCY_THRESHOLDS,
  WARNING_THRESHOLDS,
  VENDOR_EFFICIENCY_THRESHOLDS,
  DEFAULT_MAX_USERS,
  DEFAULT_LIMIT,
  MAX_LIMIT,
} from "../config/constants.js";

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

// ─── GET /api/analytics/department-costs ─────────────────────────────────────

type SortByDept = "total_cost" | "department";
type SortOrder = "ASC" | "DESC";

interface DepartmentCostRow {
  department: string;
  total_cost: number;
  tools_count: number;
  total_users: number;
  average_cost_per_tool: number;
  cost_percentage: number;
}

interface DepartmentCostsSummary {
  total_company_cost: number;
  departments_count: number;
  most_expensive_department: string;
}

function mapDepartmentRow(
  r: {
    department: string;
    total_cost: string;
    tools_count: string;
    total_users: string;
  },
  totalCompanyCost: number,
): DepartmentCostRow {
  const totalCost = parseFloat(r.total_cost);
  const toolsCount = parseInt(r.tools_count, 10);
  return {
    department: r.department,
    total_cost: round2(totalCost),
    tools_count: toolsCount,
    total_users: parseInt(r.total_users, 10),
    average_cost_per_tool: toolsCount > 0 ? round2(totalCost / toolsCount) : 0,
    cost_percentage:
      totalCompanyCost > 0 ? round1((totalCost / totalCompanyCost) * 100) : 0,
  };
}

function getMostExpensiveDepartment(data: DepartmentCostRow[]): string {
  return (
    [...data].sort((a, b) =>
      b.total_cost !== a.total_cost
        ? b.total_cost - a.total_cost
        : a.department.localeCompare(b.department),
    )[0]?.department ?? ""
  );
}

async function queryDepartmentCosts(sortField: string, order: SortOrder) {
  return sequelize.query<{
    department: string;
    total_cost: string;
    tools_count: string;
    total_users: string;
  }>(
    `SELECT
       owner_department        AS department,
       SUM(monthly_cost)       AS total_cost,
       COUNT(*)                AS tools_count,
       SUM(active_users_count) AS total_users
     FROM tools
     WHERE status = 'active'
     GROUP BY owner_department
    ORDER BY ${sortField === "department" ? "owner_department COLLATE utf8mb4_unicode_ci" : "total_cost"} ${order}`,
    { type: QueryTypes.SELECT },
  );
}

function emptyDepartmentResponse() {
  return {
    data: [],
    message: "No analytics data available - ensure tools data exists",
    summary: {
      total_company_cost: 0,
      departments_count: 0,
      most_expensive_department: "",
    },
  };
}

export async function getDepartmentCosts(
  sortBy: SortByDept = "total_cost",
  order: SortOrder = "DESC",
) {
  const sortField = sortBy === "department" ? "department" : "total_cost";
  const rows = await queryDepartmentCosts(sortField, order);

  if (rows.length === 0) return emptyDepartmentResponse();

  const totalCompanyCost = rows.reduce(
    (acc: number, r) => acc + parseFloat(r.total_cost),
    0,
  );
  const data = rows.map((r) => mapDepartmentRow(r, totalCompanyCost));

  return {
    data,
    summary: {
      total_company_cost: round2(totalCompanyCost),
      departments_count: data.length,
      most_expensive_department: getMostExpensiveDepartment(data),
    },
  };
}

// ─── GET /api/analytics/expensive-tools ──────────────────────────────────────

type EfficiencyRating = "excellent" | "good" | "average" | "low";

function getEfficiencyRating(
  costPerUser: number,
  avgCostPerUser: number,
): EfficiencyRating {
  if (avgCostPerUser === 0) return "average";

  const ratio = costPerUser / avgCostPerUser;

  if (ratio < EFFICIENCY_THRESHOLDS.EXCELLENT) return "excellent";
  if (ratio < EFFICIENCY_THRESHOLDS.GOOD) return "good";
  if (ratio <= EFFICIENCY_THRESHOLDS.AVERAGE) return "average";
  return "low";
}

async function getAvgCostPerUser(): Promise<number> {
  const [avgRow] = await sequelize.query<{ avg_cpu: string }>(
    `SELECT
       COALESCE(SUM(monthly_cost) / NULLIF(SUM(active_users_count), 0), 0) AS avg_cpu
     FROM tools
     WHERE status = 'active' AND active_users_count > 0`,
    { type: QueryTypes.SELECT },
  );
  return parseFloat(avgRow?.avg_cpu ?? "0");
}

async function queryExpensiveTools(minCost: number) {
  return sequelize.query<{
    id: string;
    name: string;
    monthly_cost: string;
    active_users_count: string;
    owner_department: string;
    vendor: string;
  }>(
    `SELECT id, name, monthly_cost, active_users_count, owner_department, vendor
     FROM tools
     WHERE status = 'active' AND monthly_cost >= :minCost
     ORDER BY monthly_cost DESC`,
    { type: QueryTypes.SELECT, replacements: { minCost } },
  );
}

function mapExpensiveTool(
  r: {
    id: string;
    name: string;
    monthly_cost: string;
    active_users_count: string;
    owner_department: string;
    vendor: string;
  },
  avgCostPerUser: number,
) {
  const monthlyCost = parseFloat(r.monthly_cost);
  const activeUsers = parseInt(r.active_users_count, 10);
  const costPerUser =
    activeUsers > 0 ? round2(monthlyCost / activeUsers) : round2(monthlyCost);
  const efficiencyRating: EfficiencyRating =
    activeUsers === 0
      ? "low"
      : getEfficiencyRating(costPerUser, avgCostPerUser);

  return {
    tool: {
      id: parseInt(r.id, 10),
      name: r.name,
      monthly_cost: round2(monthlyCost),
      active_users_count: activeUsers,
      cost_per_user: costPerUser,
      department: r.owner_department,
      vendor: r.vendor,
      efficiency_rating: efficiencyRating,
    },
    saving: efficiencyRating === "low" ? monthlyCost : 0,
  };
}

function emptyExpensiveToolsResponse() {
  return {
    data: [],
    message: "No analytics data available - ensure tools data exists",
    analysis: {
      total_tools_analyzed: 0,
      avg_cost_per_user_company: 0,
      potential_savings_identified: 0,
    },
  };
}

export async function getExpensiveTools(limit = DEFAULT_LIMIT, minCost = 0) {
  const avgCostPerUser = await getAvgCostPerUser();
  const rows = await queryExpensiveTools(minCost);

  if (rows.length === 0) return emptyExpensiveToolsResponse();

  let potentialSavings = 0;
  const allData = rows.map((r) => {
    const { tool, saving } = mapExpensiveTool(r, avgCostPerUser);
    potentialSavings += saving;
    return tool;
  });

  return {
    data: allData.slice(0, limit),
    analysis: {
      total_tools_analyzed: rows.length,
      avg_cost_per_user_company: round2(avgCostPerUser),
      potential_savings_identified: round2(potentialSavings),
    },
  };
}

// ─── GET /api/analytics/tools-by-category ────────────────────────────────────

async function queryToolsByCategory() {
  return sequelize.query<{
    category_name: string;
    tools_count: string;
    total_cost: string;
    total_users: string;
  }>(
    `SELECT
       c.name                                 AS category_name,
       COUNT(t.id)                            AS tools_count,
       COALESCE(SUM(t.monthly_cost), 0)       AS total_cost,
       COALESCE(SUM(t.active_users_count), 0) AS total_users
     FROM categories c
     LEFT JOIN tools t ON t.category_id = c.id AND t.status = 'active'
     GROUP BY c.id, c.name
     ORDER BY total_cost DESC`,
    { type: QueryTypes.SELECT },
  );
}

function mapCategoryRow(
  r: {
    category_name: string;
    tools_count: string;
    total_cost: string;
    total_users: string;
  },
  totalCompanyCost: number,
) {
  const totalCost = parseFloat(r.total_cost);
  const totalUsers = parseInt(r.total_users, 10);

  return {
    category_name: r.category_name,
    tools_count: parseInt(r.tools_count, 10),
    total_cost: round2(totalCost),
    total_users: totalUsers,
    percentage_of_budget:
      totalCompanyCost > 0 ? round1((totalCost / totalCompanyCost) * 100) : 0,
    average_cost_per_user: totalUsers > 0 ? round2(totalCost / totalUsers) : 0,
  };
}

function getCategoryInsights(data: ReturnType<typeof mapCategoryRow>[]) {
  const mostExpensiveCategory =
    [...data].sort((a, b) =>
      b.total_cost !== a.total_cost
        ? b.total_cost - a.total_cost
        : a.category_name.localeCompare(b.category_name),
    )[0]?.category_name ?? "";

  const mostEfficientCategory =
    [...data]
      .filter((d) => d.total_users > 0)
      .sort((a, b) =>
        a.average_cost_per_user !== b.average_cost_per_user
          ? a.average_cost_per_user - b.average_cost_per_user
          : a.category_name.localeCompare(b.category_name),
      )[0]?.category_name ?? "";

  return {
    most_expensive_category: mostExpensiveCategory,
    most_efficient_category: mostEfficientCategory,
  };
}

export async function getToolsByCategory() {
  const rows = await queryToolsByCategory();

  if (rows.length === 0) {
    return {
      data: [],
      message: "No analytics data available - ensure tools data exists",
      insights: { most_expensive_category: "", most_efficient_category: "" },
    };
  }

  const totalCompanyCost = rows.reduce(
    (acc: number, r) => acc + parseFloat(r.total_cost),
    0,
  );
  const data = rows.map((r) => mapCategoryRow(r, totalCompanyCost));

  return {
    data,
    insights: getCategoryInsights(data),
  };
}

// ─── GET /api/analytics/low-usage-tools ──────────────────────────────────────

type WarningLevel = "low" | "medium" | "high";

function getWarningLevel(
  costPerUser: number,
  hasNoUsers: boolean,
): WarningLevel {
  if (hasNoUsers) return "high";
  if (costPerUser > WARNING_THRESHOLDS.MEDIUM) return "high";
  if (costPerUser >= WARNING_THRESHOLDS.LOW) return "medium";
  return "low";
}

function getPotentialAction(warningLevel: WarningLevel): string {
  switch (warningLevel) {
    case "high":
      return "Consider canceling or downgrading";
    case "medium":
      return "Review usage and consider optimization";
    case "low":
      return "Monitor usage trends";
    default:
      return "Monitor usage trends";
  }
}

export async function getLowUsageTools(maxUsers: number = 5) {
  const rows = await sequelize.query<{
    id: string;
    name: string;
    monthly_cost: string;
    active_users_count: string;
    owner_department: string;
    vendor: string;
  }>(
    `SELECT id, name, monthly_cost, active_users_count, owner_department, vendor
     FROM tools
     WHERE status = 'active' AND active_users_count <= :maxUsers
     ORDER BY monthly_cost DESC`,
    { type: QueryTypes.SELECT, replacements: { maxUsers } },
  );

  if (rows.length === 0) {
    return {
      data: [],
      message: "No analytics data available - ensure tools data exists",
      savings_analysis: {
        total_underutilized_tools: 0,
        potential_monthly_savings: 0,
        potential_annual_savings: 0,
      },
    };
  }

  let potentialMonthlySavings = 0;

  const data = rows.map((r) => {
    const monthlyCost = parseFloat(r.monthly_cost);
    const activeUsers = parseInt(r.active_users_count, 10);
    const hasNoUsers = activeUsers === 0;
    const costPerUser = hasNoUsers
      ? round2(monthlyCost)
      : round2(monthlyCost / activeUsers);
    const warningLevel = getWarningLevel(costPerUser, hasNoUsers);

    if (warningLevel === "high" || warningLevel === "medium") {
      potentialMonthlySavings += monthlyCost;
    }

    return {
      id: parseInt(r.id, 10),
      name: r.name,
      monthly_cost: round2(monthlyCost),
      active_users_count: activeUsers,
      cost_per_user: costPerUser,
      department: r.owner_department,
      vendor: r.vendor,
      warning_level: warningLevel,
      potential_action: getPotentialAction(warningLevel),
    };
  });

  const potentialMonthly = round2(potentialMonthlySavings);

  return {
    data,
    savings_analysis: {
      total_underutilized_tools: data.length,
      potential_monthly_savings: potentialMonthly,
      potential_annual_savings: round2(potentialMonthly * 12),
    },
  };
}

// ─── GET /api/analytics/vendor-summary ───────────────────────────────────────

type VendorEfficiency = "excellent" | "good" | "average" | "poor";

function getVendorEfficiency(avgCostPerUser: number): VendorEfficiency {
  if (avgCostPerUser < VENDOR_EFFICIENCY_THRESHOLDS.EXCELLENT)
    return "excellent";
  if (avgCostPerUser < VENDOR_EFFICIENCY_THRESHOLDS.GOOD) return "good";
  if (avgCostPerUser <= VENDOR_EFFICIENCY_THRESHOLDS.AVERAGE) return "average";
  return "poor";
}

export async function getVendorSummary() {
  const rows = await sequelize.query<{
    vendor: string;
    tools_count: string;
    total_monthly_cost: string;
    total_users: string;
    departments: string;
  }>(
    `SELECT
       vendor,
       COUNT(*)                                                                    AS tools_count,
       COALESCE(SUM(monthly_cost), 0)                                              AS total_monthly_cost,
       COALESCE(SUM(active_users_count), 0)                                        AS total_users,
       GROUP_CONCAT(DISTINCT owner_department ORDER BY owner_department ASC SEPARATOR ',') AS departments
     FROM tools
     WHERE status = 'active'
     GROUP BY vendor
     ORDER BY total_monthly_cost DESC`,
    { type: QueryTypes.SELECT },
  );

  if (rows.length === 0) {
    return {
      data: [],
      message: "No analytics data available - ensure tools data exists",
      vendor_insights: {
        most_expensive_vendor: "",
        most_efficient_vendor: "",
        single_tool_vendors: 0,
      },
    };
  }

  const data = rows.map((r) => {
    const totalUsers = parseInt(r.total_users, 10);
    const totalCost = parseFloat(r.total_monthly_cost);
    const avgCostPerUser = totalUsers > 0 ? round2(totalCost / totalUsers) : 0;

    return {
      vendor: r.vendor,
      tools_count: parseInt(r.tools_count, 10),
      total_monthly_cost: round2(totalCost),
      total_users: totalUsers,
      departments: r.departments ?? "",
      average_cost_per_user: avgCostPerUser,
      vendor_efficiency: getVendorEfficiency(avgCostPerUser),
    };
  });

  const mostExpensiveVendor =
    [...data].sort((a, b) => b.total_monthly_cost - a.total_monthly_cost)[0]
      ?.vendor ?? "";

  const vendorsWithUsers = data.filter((d) => d.total_users > 0);
  const mostEfficientVendor =
    [...vendorsWithUsers].sort((a, b) =>
      a.average_cost_per_user !== b.average_cost_per_user
        ? a.average_cost_per_user - b.average_cost_per_user
        : a.vendor.localeCompare(b.vendor),
    )[0]?.vendor ?? "";

  const singleToolVendors = data.filter((d) => d.tools_count === 1).length;

  return {
    data,
    vendor_insights: {
      most_expensive_vendor: mostExpensiveVendor,
      most_efficient_vendor: mostEfficientVendor,
      single_tool_vendors: singleToolVendors,
    },
  };
}
