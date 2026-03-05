import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

export class UsageLog extends Model {
  declare id: number;
  declare user_id: number;
  declare tool_id: number;
  declare session_date: Date;
  declare usage_minutes: number | null;
  declare actions_count: number | null;
  declare created_at: Date;
}

UsageLog.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    user_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    tool_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    session_date: { type: DataTypes.DATEONLY, allowNull: false },
    usage_minutes: { type: DataTypes.INTEGER, allowNull: true },
    actions_count: { type: DataTypes.INTEGER, allowNull: true },
    created_at: { type: DataTypes.DATE, allowNull: false },
  },
  {
    sequelize,
    tableName: "usage_logs",
    timestamps: false,
  },
);
