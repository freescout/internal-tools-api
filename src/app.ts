import express from "express";
import cors from "cors";
import toolRoutes from "./routes/tool.js";
import { errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/tools", toolRoutes);

app.use(errorHandler);

export default app;
