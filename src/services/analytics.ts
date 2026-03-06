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
): Promise<{ data: DepartmentCostRow[]; summary: DepartmentCostsSummary }> {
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
    data: allData.slice(0, limit), // ← top N only in response
    analysis: {
      total_tools_analyzed: totalToolsAnalyzed,
      avg_cost_per_user_company: round2(avgCostPerUser),
      potential_savings_identified: round2(potentialSavings), // ← across ALL tools
    },
  };
}
