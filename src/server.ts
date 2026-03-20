import { sequelize } from "./config/database";
import app from "./app";
import "./models/index.js";
import { logger } from "./utils/logger";

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await sequelize.authenticate();
    logger.info("✅ Database connected");

    app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
    });
  } catch (err) {
    logger.error("❌ Database connection failed:", {
      error: err instanceof Error ? err.message : String(err),
    });
    process.exit(1);
  }
}

start();
