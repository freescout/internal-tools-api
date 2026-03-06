// src/routes/analytics.ts
import { Router } from "express";
import {
  departmentCosts,
  expensiveTools,
  lowUsageTools,
  toolsByCategory,
  vendorSummary,
} from "../controllers/analytics.js";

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

/**
 * @swagger
 * /analytics/expensive-tools:
 *   get:
 *     summary: Top outils les plus coûteux avec analyse d'efficacité
 *     description: >
 *       Retourne les outils les plus coûteux triés par coût décroissant,
 *       avec un rating d'efficacité basé sur le coût par utilisateur.
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *         description: Nombre d'outils à retourner
 *       - in: query
 *         name: min_cost
 *         schema:
 *           type: number
 *           minimum: 0
 *           default: 0
 *         description: Coût mensuel minimum (filtre)
 *     responses:
 *       200:
 *         description: Liste des outils coûteux avec ratings d'efficacité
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
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       monthly_cost:
 *                         type: number
 *                       active_users_count:
 *                         type: integer
 *                       cost_per_user:
 *                         type: number
 *                       department:
 *                         type: string
 *                       vendor:
 *                         type: string
 *                       efficiency_rating:
 *                         type: string
 *                         enum: [excellent, good, average, low]
 *                 analysis:
 *                   type: object
 *                   properties:
 *                     total_tools_analyzed:
 *                       type: integer
 *                     avg_cost_per_user_company:
 *                       type: number
 *                     potential_savings_identified:
 *                       type: number
 *       400:
 *         description: Paramètre invalide
 */

router.get("/expensive-tools", expensiveTools);

/**
 * @swagger
 * /analytics/tools-by-category:
 *   get:
 *     summary: Répartition des outils et coûts par catégorie
 *     description: >
 *       Retourne les coûts agrégés par catégorie pour les outils actifs,
 *       avec pourcentage du budget et coût moyen par utilisateur.
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Analyse par catégorie avec insights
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
 *                       category_name:
 *                         type: string
 *                         example: Development
 *                       tools_count:
 *                         type: integer
 *                         example: 8
 *                       total_cost:
 *                         type: number
 *                         example: 650.00
 *                       total_users:
 *                         type: integer
 *                         example: 67
 *                       percentage_of_budget:
 *                         type: number
 *                         example: 26.5
 *                       average_cost_per_user:
 *                         type: number
 *                         example: 9.70
 *                 insights:
 *                   type: object
 *                   properties:
 *                     most_expensive_category:
 *                       type: string
 *                       example: Development
 *                     most_efficient_category:
 *                       type: string
 *                       example: Communication
 *       500:
 *         description: Erreur serveur
 */

router.get("/tools-by-category", toolsByCategory);

/**
 * @swagger
 * /analytics/low-usage-tools:
 *   get:
 *     summary: Outils sous-utilisés avec analyse d'économies potentielles
 *     description: >
 *       Retourne les outils actifs avec peu d'utilisateurs,
 *       avec niveau d'alerte et recommandations d'action.
 *     tags: [Analytics]
 *     parameters:
 *       - in: query
 *         name: max_users
 *         schema:
 *           type: integer
 *           minimum: 0
 *           default: 5
 *         description: Seuil maximum d'utilisateurs actifs
 *     responses:
 *       200:
 *         description: Liste des outils sous-utilisés avec recommandations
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
 *                       id:
 *                         type: integer
 *                       name:
 *                         type: string
 *                       monthly_cost:
 *                         type: number
 *                       active_users_count:
 *                         type: integer
 *                       cost_per_user:
 *                         type: number
 *                       department:
 *                         type: string
 *                       vendor:
 *                         type: string
 *                       warning_level:
 *                         type: string
 *                         enum: [low, medium, high]
 *                       potential_action:
 *                         type: string
 *                 savings_analysis:
 *                   type: object
 *                   properties:
 *                     total_underutilized_tools:
 *                       type: integer
 *                     potential_monthly_savings:
 *                       type: number
 *                     potential_annual_savings:
 *                       type: number
 *       400:
 *         description: Paramètre invalide
 *       500:
 *         description: Erreur serveur
 */
router.get("/low-usage-tools", lowUsageTools);

/**
 * @swagger
 * /analytics/vendor-summary:
 *   get:
 *     summary: Analyse et comparaison des fournisseurs
 *     description: >
 *       Retourne les coûts agrégés par fournisseur pour les outils actifs,
 *       avec rating d'efficacité et insights de consolidation.
 *     tags: [Analytics]
 *     responses:
 *       200:
 *         description: Résumé par vendor avec insights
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
 *                       vendor:
 *                         type: string
 *                         example: Google
 *                       tools_count:
 *                         type: integer
 *                         example: 4
 *                       total_monthly_cost:
 *                         type: number
 *                         example: 234.50
 *                       total_users:
 *                         type: integer
 *                         example: 67
 *                       departments:
 *                         type: string
 *                         example: "Engineering,Marketing,Sales"
 *                       average_cost_per_user:
 *                         type: number
 *                         example: 3.50
 *                       vendor_efficiency:
 *                         type: string
 *                         enum: [excellent, good, average, poor]
 *                 vendor_insights:
 *                   type: object
 *                   properties:
 *                     most_expensive_vendor:
 *                       type: string
 *                     most_efficient_vendor:
 *                       type: string
 *                     single_tool_vendors:
 *                       type: integer
 *       500:
 *         description: Erreur serveur
 */
router.get("/vendor-summary", vendorSummary);

export default router;
