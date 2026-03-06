// src/services/analytics.ts
import { QueryTypes } from "sequelize";
import { sequelize } from "../config/database";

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

export async function getDepartmentCosts(
  sortBy: SortByDept = "total_cost",
  order: SortOrder = "DESC",
): Promise<{
  data: DepartmentCostRow[];
  summary: DepartmentCostsSummary;
  message?: string;
}> {
  const sortField = sortBy === "department" ? "department" : "total_cost";

  const rows = await sequelize.query<{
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
     ORDER BY ${sortField} ${order}`,
    { type: QueryTypes.SELECT },
  );

  const totalCompanyCost = rows.reduce(
    (acc, r) => acc + parseFloat(r.total_cost),
    0,
  );

  const data: DepartmentCostRow[] = rows.map((r) => {
    const totalCost = parseFloat(r.total_cost);
    const toolsCount = parseInt(r.tools_count, 10);

    return {
      department: r.department,
      total_cost: round2(totalCost),
      tools_count: toolsCount,
      total_users: parseInt(r.total_users, 10),
      average_cost_per_tool:
        toolsCount > 0 ? round2(totalCost / toolsCount) : 0,
      cost_percentage:
        totalCompanyCost > 0 ? round1((totalCost / totalCompanyCost) * 100) : 0,
    };
  });

  // most_expensive_department: highest total_cost, alphabetical on tie
  const sorted = [...data].sort((a, b) =>
    b.total_cost !== a.total_cost
      ? b.total_cost - a.total_cost
      : a.department.localeCompare(b.department),
  );

  const summary: DepartmentCostsSummary = {
    total_company_cost: round2(totalCompanyCost),
    departments_count: data.length,
    most_expensive_department: sorted[0]?.department ?? "",
  };

  if (data.length === 0) {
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

  return { data, summary };
}

// ─── GET /api/analytics/expensive-tools ──────────────────────────────────────

type EfficiencyRating = "excellent" | "good" | "average" | "low";

function getEfficiencyRating(
  costPerUser: number,
  avgCostPerUser: number,
): EfficiencyRating {
  if (avgCostPerUser === 0) return "average";

  const ratio = costPerUser / avgCostPerUser;

  if (ratio < 0.5) return "excellent";
  if (ratio < 0.8) return "good";
  if (ratio <= 1.2) return "average";
  return "low";
}

export async function getExpensiveTools(
  limit: number = 10,
  minCost: number = 0,
) {
  // Weighted average cost per user across all active tools (0-user tools excluded)
  const [avgRow] = await sequelize.query<{ avg_cpu: string }>(
    `SELECT
       COALESCE(SUM(monthly_cost) / NULLIF(SUM(active_users_count), 0), 0) AS avg_cpu
     FROM tools
     WHERE status = 'active' AND active_users_count > 0`,
    { type: QueryTypes.SELECT },
  );
  const avgCostPerUser = parseFloat(avgRow?.avg_cpu ?? "0");

  // Fetch ALL tools (respects min_cost, no limit yet)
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
     WHERE status = 'active' AND monthly_cost >= :minCost
     ORDER BY monthly_cost DESC`,
    { type: QueryTypes.SELECT, replacements: { minCost } },
  );

  if (rows.length === 0) {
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

  const totalToolsAnalyzed = rows.length;
  let potentialSavings = 0;

  // Map all tools, compute savings on all of them
  const allData = rows.map((r) => {
    const monthlyCost = parseFloat(r.monthly_cost);
    const activeUsers = parseInt(r.active_users_count, 10);
    const costPerUser =
      activeUsers > 0 ? round2(monthlyCost / activeUsers) : round2(monthlyCost);
    const efficiencyRating: EfficiencyRating =
      activeUsers === 0
        ? "low"
        : getEfficiencyRating(costPerUser, avgCostPerUser);

    if (efficiencyRating === "low") potentialSavings += monthlyCost;

    return {
      id: parseInt(r.id, 10),
      name: r.name,
      monthly_cost: round2(monthlyCost),
      active_users_count: activeUsers,
      cost_per_user: costPerUser,
      department: r.owner_department,
      vendor: r.vendor,
      efficiency_rating: efficiencyRating,
    };
  });

  return {
    data: allData.slice(0, limit),
    analysis: {
      total_tools_analyzed: totalToolsAnalyzed,
      avg_cost_per_user_company: round2(avgCostPerUser),
      potential_savings_identified: round2(potentialSavings),
    },
  };
}

// ─── GET /api/analytics/tools-by-category ────────────────────────────────────

export async function getToolsByCategory() {
  const rows = await sequelize.query<{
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

  if (rows.length === 0) {
    return {
      data: [],
      message: "No analytics data available - ensure tools data exists",
      insights: { most_expensive_category: "", most_efficient_category: "" },
    };
  }

  const totalCompanyCost = rows.reduce(
    (acc, r) => acc + parseFloat(r.total_cost),
    0,
  );

  const data = rows.map((r) => {
    const totalCost = parseFloat(r.total_cost);
    const totalUsers = parseInt(r.total_users, 10);

    return {
      category_name: r.category_name,
      tools_count: parseInt(r.tools_count, 10),
      total_cost: round2(totalCost),
      total_users: totalUsers,
      percentage_of_budget:
        totalCompanyCost > 0 ? round1((totalCost / totalCompanyCost) * 100) : 0,
      average_cost_per_user:
        totalUsers > 0 ? round2(totalCost / totalUsers) : 0,
    };
  });

  const mostExpensiveCategory =
    [...data].sort((a, b) =>
      b.total_cost !== a.total_cost
        ? b.total_cost - a.total_cost
        : a.category_name.localeCompare(b.category_name),
    )[0]?.category_name ?? "";

  const withUsers = data.filter((d) => d.total_users > 0);
  const mostEfficientCategory =
    [...withUsers].sort((a, b) =>
      a.average_cost_per_user !== b.average_cost_per_user
        ? a.average_cost_per_user - b.average_cost_per_user
        : a.category_name.localeCompare(b.category_name),
    )[0]?.category_name ?? "";

  return {
    data,
    insights: {
      most_expensive_category: mostExpensiveCategory,
      most_efficient_category: mostEfficientCategory,
    },
  };
}

// ─── GET /api/analytics/low-usage-tools ──────────────────────────────────────

type WarningLevel = "low" | "medium" | "high";

function getWarningLevel(
  costPerUser: number,
  hasNoUsers: boolean,
): WarningLevel {
  if (hasNoUsers) return "high";
  if (costPerUser > 50) return "high";
  if (costPerUser >= 20) return "medium";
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
  if (avgCostPerUser < 5) return "excellent";
  if (avgCostPerUser < 15) return "good";
  if (avgCostPerUser <= 25) return "average";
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
