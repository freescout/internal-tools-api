import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../../src/app";
import { sequelize } from "../../src/config/database";

beforeAll(async () => {
  await sequelize.authenticate();
});

afterAll(async () => {
  await sequelize.close();
});

describe("GET /api/tools", () => {
  it("should return list of tools with pagination", async () => {
    const res = await request(app).get("/api/tools");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("data");
    expect(res.body).toHaveProperty("pagination");
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it("should filter tools by department", async () => {
    const res = await request(app).get("/api/tools?department=Engineering");
    expect(res.status).toBe(200);
    res.body.data.forEach((tool: any) => {
      expect(tool.owner_department).toBe("Engineering");
    });
  });

  it("should filter tools by min and max cost", async () => {
    const res = await request(app).get("/api/tools?min_cost=5&max_cost=20");
    expect(res.status).toBe(200);
    res.body.data.forEach((tool: any) => {
      expect(tool.monthly_cost).toBeGreaterThanOrEqual(5);
      expect(tool.monthly_cost).toBeLessThanOrEqual(20);
    });
  });
});

describe("GET /api/tools/:id", () => {
  it("should return tool detail with usage metrics", async () => {
    const res = await request(app).get("/api/tools/1");
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("usage_metrics");
    expect(res.body).toHaveProperty("total_monthly_cost");
  });

  it("should return 404 for non-existent tool", async () => {
    const res = await request(app).get("/api/tools/999999");
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });

  it("should return 400 for invalid id", async () => {
    const res = await request(app).get("/api/tools/abc");
    expect(res.status).toBe(400);
  });
});

describe("POST /api/tools", () => {
  it("should return 400 for missing required fields", async () => {
    const res = await request(app).post("/api/tools").send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("error", "Validation failed");
  });

  it("should return 400 for invalid department", async () => {
    const res = await request(app).post("/api/tools").send({
      name: "TestTool",
      vendor: "TestVendor",
      category_id: 1,
      monthly_cost: 10,
      owner_department: "InvalidDept",
    });
    expect(res.status).toBe(400);
  });
});

describe("PUT /api/tools/:id", () => {
  it("should return 404 for non-existent tool", async () => {
    const res = await request(app)
      .put("/api/tools/999999")
      .send({ monthly_cost: 10 });
    expect(res.status).toBe(404);
  });

  it("should return 400 for invalid status", async () => {
    const res = await request(app)
      .put("/api/tools/1")
      .send({ status: "invalid" });
    expect(res.status).toBe(400);
  });
});
