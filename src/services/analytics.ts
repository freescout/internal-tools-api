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
