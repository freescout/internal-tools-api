# Internal Tools API

## Technologies

- **Langage:** TypeScript
- **Framework:** Express.js
- **ORM:** Sequelize v6
- **Base de données:** MySQL
- **Validation:** Zod
- **Runtime:** Node.js
- **Port API:** 3000 (configurable via `.env`)

## Démarrage Rapide

1. Démarrer la base de données :

```bash
docker-compose --profile mysql up -d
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
```

> Les identifiants de connexion sont fournis dans le fichier `back_env.zip` du test technique.

## Endpoints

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
