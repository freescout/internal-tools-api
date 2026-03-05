import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

export class Tool extends Model {
  declare id: number;
  declare name: string;
  declare description: string | null;
  declare vendor: string | null;
  declare website_url: string | null;
  declare category_id: number;
  declare monthly_cost: number;
  declare active_users_count: number;
  declare owner_department: string;
  declare status: "active" | "deprecated" | "trial";
  declare created_at: Date;
  declare updated_at: Date;
}

Tool.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: { type: DataTypes.STRING(100), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    vendor: { type: DataTypes.STRING(100), allowNull: true },
    website_url: { type: DataTypes.STRING(255), allowNull: true },
    category_id: { type: DataTypes.INTEGER.UNSIGNED, allowNull: false },
    monthly_cost: { type: DataTypes.DECIMAL(10, 2), allowNull: false },
    active_users_count: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
    },
    owner_department: {
      type: DataTypes.ENUM(
        "Engineering",
        "Sales",
        "Marketing",
        "HR",
        "Finance",
        "Operations",
        "Design",
      ),
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM("active", "deprecated", "trial"),
      allowNull: false,
      defaultValue: "active",
    },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    updated_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: "tools",
    timestamps: false,
  },
);
