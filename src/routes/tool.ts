import { Router } from "express";
import {
  createToolController,
  getToolByIdController,
  getToolsController,
  updateToolController,
} from "../controllers/tool";

const router = Router();

/**
 * @swagger
 * /api/tools:
 *   get:
 *     summary: List all tools with filters
 *     tags: [Tools]
 *     parameters:
 *       - in: query
 *         name: department
 *         schema:
 *           type: string
 *           enum: [Engineering, Sales, Marketing, HR, Finance, Operations, Design]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, deprecated, trial]
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: name
 *         schema:
 *           type: string
 *         description: Filter by tool name (partial match)
 *         example: "Slack"
 *       - in: query
 *         name: min_cost
 *         schema:
 *           type: number
 *       - in: query
 *         name: max_cost
 *         schema:
 *           type: number
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *       - in: query
 *         name: sort_by
 *         schema:
 *           type: string
 *           enum: [name, monthly_cost, created_at]
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [ASC, DESC]
 *     responses:
 *       200:
 *         description: List of tools
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Tool'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     total:
 *                       type: integer
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *                 filters_applied:
 *                   type: object
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/tools/{id}:
 *   get:
 *     summary: Get tool by ID
 *     tags: [Tools]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Tool detail
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ToolDetail'
 *       404:
 *         description: Tool not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/tools:
 *   post:
 *     summary: Create a new tool
 *     tags: [Tools]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, vendor, category_id, monthly_cost, owner_department]
 *             properties:
 *               name:
 *                 type: string
 *                 minLength: 2
 *                 maxLength: 100
 *                 example: "Linear"
 *               description:
 *                 type: string
 *                 example: "Issue tracking and project management"
 *               vendor:
 *                 type: string
 *                 maxLength: 100
 *                 example: "Linear Inc"
 *               website_url:
 *                 type: string
 *                 format: uri
 *                 example: "https://linear.app"
 *               category_id:
 *                 type: integer
 *                 example: 2
 *               monthly_cost:
 *                 type: number
 *                 minimum: 0
 *                 example: 8.00
 *               owner_department:
 *                 type: string
 *                 enum: [Engineering, Sales, Marketing, HR, Finance, Operations, Design]
 *                 example: "Engineering"
 *     responses:
 *       201:
 *         description: Tool created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ToolDetail'
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 */

/**
 * @swagger
 * /api/tools/{id}:
 *   put:
 *     summary: Update a tool
 *     tags: [Tools]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *         example: 5
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 example: "Confluence"
 *               description:
 *                 type: string
 *                 example: "Updated description after renewal"
 *               vendor:
 *                 type: string
 *                 example: "Atlassian"
 *               website_url:
 *                 type: string
 *                 format: uri
 *                 example: "https://confluence.atlassian.com"
 *               category_id:
 *                 type: integer
 *                 example: 2
 *               monthly_cost:
 *                 type: number
 *                 example: 7.00
 *               owner_department:
 *                 type: string
 *                 enum: [Engineering, Sales, Marketing, HR, Finance, Operations, Design]
 *                 example: "Engineering"
 *               status:
 *                 type: string
 *                 enum: [active, deprecated, trial]
 *                 example: "deprecated"
 *     responses:
 *       200:
 *         description: Tool updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ToolDetail'
 *       404:
 *         description: Tool not found
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       400:
 *         description: Validation failed
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ValidationError'
 */

router.get("/", getToolsController);

router.get("/:id", getToolByIdController);
router.post("/", createToolController);
router.put("/:id", updateToolController);

export default router;
