import { DataTypes, Model } from "sequelize";
import { sequelize } from "../config/database";

export class Category extends Model {
  declare id: number;
  declare name: string;
  declare description: string | null;
  declare color_hex: string | null;
  declare created_at: Date;
}

Category.init(
  {
    id: {
      type: DataTypes.INTEGER.UNSIGNED,
      primaryKey: true,
      autoIncrement: true,
    },
    name: { type: DataTypes.STRING(50), allowNull: false },
    description: { type: DataTypes.TEXT, allowNull: true },
    color_hex: { type: DataTypes.STRING(7), allowNull: true },
    created_at: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: "categories",
    timestamps: false,
  },
);
