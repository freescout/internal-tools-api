# Internal Tools API

## Technologies

- **Langage :** TypeScript
- **Framework :** Express.js
- **ORM :** Sequelize v6
- **Base de données :** MySQL
- **Validation :** Zod
- **Logging :** Winston
- **Runtime :** Node.js
- **Port API :** 3000 (configurable via `.env`)

## Démarrage Rapide

1. Démarrer la base de données :

```bash
docker compose --profile mysql up -d
```

2. Installer les dépendances :

```bash
yarn install
```

3. Configurer les variables d'environnement :

```bash
cp .env.example .env
```

4. Démarrer le serveur :

```bash
yarn dev
```

5. API disponible sur : `http://localhost:3000/api`
6. Documentation Swagger : `http://localhost:3000/api/docs`

## Configuration

Créer un fichier `.env` à la racine du projet :

```env
PORT=3000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=internal_tools
DB_USER=your_db_user
DB_PASSWORD=your_db_password
NODE_ENV=development
```

> Les identifiants de connexion sont fournis dans le fichier `back_env.zip` du test technique.

## Docker

### Base de données uniquement

```bash
docker compose --profile mysql up -d
```

### API en conteneur

```bash
# Build
docker build -t internal-tools-api .

# Run
docker run -p 3000:3000 --env-file .env --network internal-tools-api_default internal-tools-api
```

| Service    | URL                     |
| ---------- | ----------------------- |
| API        | `http://localhost:3000` |
| MySQL      | `localhost:3306`        |
| phpMyAdmin | `http://localhost:8080` |

### Arrêter les conteneurs

```bash
docker compose --profile mysql down
```

## Endpoints

### Tools (Part 1)

| Méthode | Endpoint         | Description                         |
| ------- | ---------------- | ----------------------------------- |
| GET     | `/api/tools`     | Lister tous les outils avec filtres |
| GET     | `/api/tools/:id` | Détail complet d'un outil           |
| POST    | `/api/tools`     | Créer un nouvel outil               |
| PUT     | `/api/tools/:id` | Mettre à jour un outil              |

### Filtres disponibles (GET /api/tools)

| Paramètre    | Type   | Description                                   |
| ------------ | ------ | --------------------------------------------- |
| `department` | string | Filtrer par département                       |
| `status`     | string | Filtrer par statut                            |
| `category`   | string | Filtrer par nom de catégorie                  |
| `min_cost`   | number | Coût mensuel minimum                          |
| `max_cost`   | number | Coût mensuel maximum                          |
| `page`       | number | Numéro de page (défaut: 1)                    |
| `limit`      | number | Résultats par page (défaut: 10, max: 100)     |
| `sort_by`    | string | Champ de tri : name, monthly_cost, created_at |
| `order`      | string | ASC ou DESC (défaut: ASC)                     |
| `name`       | string | Filtrer par nom d'outil (recherche partielle) |

### Analytics (Part 2)

| Méthode | Endpoint                           | Description                                        |
| ------- | ---------------------------------- | -------------------------------------------------- |
| GET     | `/api/analytics/department-costs`  | Répartition des coûts par département              |
| GET     | `/api/analytics/expensive-tools`   | Top outils coûteux avec rating d'efficacité        |
| GET     | `/api/analytics/tools-by-category` | Répartition des outils et coûts par catégorie      |
| GET     | `/api/analytics/low-usage-tools`   | Outils sous-utilisés avec recommandations d'action |
| GET     | `/api/analytics/vendor-summary`    | Analyse et comparaison des fournisseurs            |

### Filtres disponibles (GET /api/analytics/expensive-tools)

| Paramètre  | Type    | Description                                        |
| ---------- | ------- | -------------------------------------------------- |
| `limit`    | integer | Nombre d'outils à retourner (défaut: 10, max: 100) |
| `min_cost` | number  | Coût mensuel minimum (défaut: 0)                   |

### Filtres disponibles (GET /api/analytics/low-usage-tools)

| Paramètre   | Type    | Description                                     |
| ----------- | ------- | ----------------------------------------------- |
| `max_users` | integer | Seuil maximum d'utilisateurs actifs (défaut: 5) |

### Filtres disponibles (GET /api/analytics/department-costs)

| Paramètre | Type   | Description                               |
| --------- | ------ | ----------------------------------------- |
| `sort_by` | string | Champ de tri : `total_cost`, `department` |
| `order`   | string | ASC ou DESC (défaut: DESC)                |

## Tests & Edge Cases

## Tests

```bash
yarn test          # Run all tests
yarn test:watch    # Watch mode
yarn test:coverage # Coverage report
```

## Approche Analytics

Les endpoints analytics sont conçus pour alimenter des dashboards de pilotage des coûts SaaS. Quelques principes appliqués :

- **Outils actifs uniquement** — tous les calculs excluent les outils avec `status != 'active'`
- **Moyenne pondérée** — le coût moyen par utilisateur entreprise est calculé globalement (`SUM(cost) / SUM(users)`) et non comme une moyenne de moyennes
- **Économies potentielles** — calculées sur l'ensemble des outils analysés, indépendamment du paramètre `limit`
- **Gestion des cas limites** — division par zéro protégée, `COALESCE` sur les agrégations SQL, outils à 0 utilisateurs traités explicitement

## Architecture

```
src/
├── config/        # Connexion base de données + Swagger
├── controllers/   # Gestion des requêtes et réponses
├── middlewares/   # Gestionnaire d'erreurs centralisé
├── models/        # Modèles Sequelize
├── routes/        # Définition des routes
├── services/      # Logique métier et requêtes DB
├── validators/    # Schémas de validation Zod
└── utils/         # Fonctions utilitaires
```

## Justification des Choix Techniques

- **Express.js** — Framework léger et flexible, idéal pour une API REST
- **Sequelize** — ORM mature avec support TypeScript natif, associations propres
- **Zod** — Validation avec inférence de types TypeScript, messages d'erreur détaillés
- **MySQL** — Base de données relationnelle robuste, environnement Docker fourni
