// src/routes/analytics.ts
import { Router } from "express";
import { departmentCosts } from "../controllers/analytics.js";

const router = Router();

/**
 * @swagger
 * tags:
 *   name: Analytics
 *   description: Analyse des coûts et usages des outils SaaS
 */

/**
 * @swagger
 * /analytics/department-costs:
 *   get:
 *     summary: Répartition des coûts par département
 *     description: >
 *       Retourne les coûts agrégés par département pour les outils actifs,
 *       avec pourcentage du budget total et coût moyen par outil.
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: sort_by
 *         schema:
 *           type: string
 *           enum: [total_cost, department]
 *           default: total_cost
 *         description: Champ de tri
 *       - in: query
 *         name: order
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *         description: Ordre de tri
 *     responses:
 *       200:
 *         description: Répartition des coûts par département
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       department:
 *                         type: string
 *                         example: Engineering
 *                       total_cost:
 *                         type: number
 *                         example: 890.50
 *                       tools_count:
 *                         type: integer
 *                         example: 12
 *                       total_users:
 *                         type: integer
 *                         example: 45
 *                       average_cost_per_tool:
 *                         type: number
 *                         example: 74.21
 *                       cost_percentage:
 *                         type: number
 *                         example: 36.2
 *                 summary:
 *                   type: object
 *                   properties:
 *                     total_company_cost:
 *                       type: number
 *                       example: 2450.80
 *                     departments_count:
 *                       type: integer
 *                       example: 6
 *                     most_expensive_department:
 *                       type: string
 *                       example: Engineering
 *       500:
 *         description: Erreur serveur
 */
router.get("/department-costs", departmentCosts);

export default router;
