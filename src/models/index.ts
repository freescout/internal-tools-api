import { Category } from "./Category.js";
import { Tool } from "./Tool.js";
import { UsageLog } from "./UsageLog.js";

// Associations
Tool.belongsTo(Category, { foreignKey: "category_id", as: "category" });
Category.hasMany(Tool, { foreignKey: "category_id", as: "tools" });

Tool.hasMany(UsageLog, { foreignKey: "tool_id", as: "usage_logs" });
UsageLog.belongsTo(Tool, { foreignKey: "tool_id", as: "tool" });

export { Category, Tool, UsageLog };
