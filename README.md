# Product Manager API

API REST de gestion de produits réalisée avec **Node.js**, **Express** et **MySQL** dans le cadre de la mission Orion.

## Fonctionnalités

- Consultation de la liste des produits et d'un produit par son identifiant.
- Ajout, modification et suppression de produits (CRUD).
- Validation des données : nom obligatoire, prix strictement positif et quantité entière positive ou nulle.
- Création de compte et connexion avec authentification JWT.
- Protection des opérations de création, modification et suppression par un token JWT.
- Filtre bonus pour afficher uniquement les produits en stock.

## Prérequis

- Node.js et npm
- MySQL

## Installation

1. Cloner le dépôt puis ouvrir un terminal dans le dossier du projet.
2. Installer les dépendances :

```bash
npm install
```

3. Créer la base de données en important le fichier `database/product_manager.sql` dans MySQL.
4. Créer un fichier `.env` à la racine du projet avec les paramètres de connexion :

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=votre_mot_de_passe_mysql
DB_NAME=product_manager
JWT_SECRET=remplacer_par_une_cle_secrete_d_au_moins_32_caracteres
```

La variable `JWT_SECRET` doit contenir au moins 32 caractères. Le fichier `.env` contient des informations confidentielles : il ne doit pas être publié sur GitHub.

## Démarrage

```bash
npm start
```

Le serveur démarre sur `http://localhost:3000` par défaut. Le port peut être modifié avec la variable `PORT`.

## Routes de l'API

Toutes les routes utilisent et renvoient des données au format JSON.

| Méthode | Route | Accès | Description |
|---|---|---|---|
| `GET` | `/products` | Public | Récupérer tous les produits |
| `GET` | `/products/:id` | Public | Récupérer un produit par son identifiant |
| `POST` | `/signup` | Public | Créer un compte utilisateur |
| `POST` | `/login` | Public | Se connecter et obtenir un token JWT |
| `POST` | `/products` | JWT requis | Ajouter un produit |
| `PUT` | `/products/:id` | JWT requis | Modifier un produit |
| `DELETE` | `/products/:id` | JWT requis | Supprimer un produit |

### Filtre bonus

La route suivante retourne uniquement les produits dont la quantité est supérieure à zéro :

```http
GET /products?inStock=true
```

### Authentification

Après une connexion réussie sur `/login`, l'API renvoie un token JWT valable une heure. Pour les routes protégées, transmettre ce token dans l'en-tête HTTP :

```http
Authorization: Bearer <token>
```

### Exemple de données pour un produit

```json
{
  "name": "Clavier Nebula X47",
  "description": "Clavier mécanique",
  "price": 47.83,
  "quantity": 17
}
```

## Structure du projet

- `server.js` : configuration Express, routes, validations et logique d'authentification.
- `app.js` : démarrage du serveur HTTP.
- `db.js` : connexion à la base de données MySQL.
- `authMiddleware.js` : vérification des tokens JWT.
- `database/` : script SQL de création de la base et des tables.
- `captures/` : captures des tests réalisés.

Le catalogue numérique est prêt pour la mission Orion.
