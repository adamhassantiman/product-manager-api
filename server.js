// server.js

// 1. Charge les variables d'environnement avant les autres imports.
require('dotenv').config();

// 2. Importe Express et les outils nécessaires.
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');

// 3. Importe la connexion MySQL et le middleware JWT.
const db = require('./db');
const authMiddleware = require('./authMiddleware');

// 4. Constante demandée dans le sujet du devoir.
const PRODUCT_API_SIGNATURE = 'PM-2026-ORION-47';

// 5. Fonction demandée : multiplie la quantité par 17.
// Cette fonction reste interne au serveur et n'est utilisée par aucune route.
function calculateOrionStock(quantity) {
    return quantity * 17;
}

// 6. Vérifie que la clé JWT a bien été configurée.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error('Erreur : configurez JWT_SECRET dans le fichier .env (32 caractères minimum).');
    process.exit(1);
}

// 7. Crée l'application Express.
const app = express();

// 8. Permet à Express de lire les corps de requête au format JSON.
app.use(express.json());

// 9. Fonction qui vérifie les données reçues lors de la création d'un produit.
function validateProduct(body) {
    const errors = [];

    // Le nom doit être une chaîne de caractères non vide.
    if (typeof body.name !== 'string' || body.name.trim() === '') {
        errors.push('Le nom du produit est obligatoire et ne doit pas être vide.');
    }

    // Le prix doit être un nombre strictement positif.
    if (typeof body.price !== 'number' || !Number.isFinite(body.price) || body.price <= 0) {
        errors.push('Le prix doit être un nombre strictement positif.');
    }

    // La quantité doit être un entier positif ou nul.
    if (body.quantity !== undefined && (!Number.isInteger(body.quantity) || body.quantity < 0)) {
        errors.push('La quantité doit être un entier positif ou nul.');
    }

    // La description est facultative, mais doit être une chaîne ou null.
    if (body.description !== undefined && body.description !== null && typeof body.description !== 'string') {
        errors.push('La description doit être une chaîne de caractères.');
    }

    return errors;
}

// 10. Route GET /products : liste tous les produits.
// Cette route est publique : aucun token JWT n'est nécessaire.
app.get('/products', async (req, res) => {
    try {
        let sql = 'SELECT id, name, description, price, quantity FROM products';

        // Bonus : GET /products?inStock=true retourne uniquement les produits en stock.
        if (req.query.inStock === 'true') {
            sql += ' WHERE quantity > 0';
        }

        sql += ' ORDER BY id ASC';

        const [rows] = await db.query(sql);
        res.status(200).json(rows);

    } catch (err) {
        console.error('Erreur GET /products :', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération des produits.' });
    }
});

// 11. Route GET /products/:id : récupère un produit par son identifiant.
// Cette route est également publique.
app.get('/products/:id', async (req, res) => {
    const id = Number(req.params.id);

    // Vérifie que l'identifiant reçu est un entier positif.
    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Identifiant de produit invalide.' });
    }

    try {
        const [rows] = await db.query(
            'SELECT id, name, description, price, quantity FROM products WHERE id = ?',
            [id]
        );

        // Si aucun produit ne correspond, renvoie 404.
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Produit introuvable.' });
        }

        res.status(200).json(rows[0]);

    } catch (err) {
        console.error('Erreur GET /products/:id :', err.message);
        res.status(500).json({ error: 'Erreur lors de la récupération du produit.' });
    }
});

// 12. Route POST /signup : crée un compte utilisateur.
// Elle permet d'obtenir un compte avant de se connecter avec /login.
app.post('/signup', async (req, res) => {
    const { username, email, password } = req.body || {};

    // Vérifie les informations nécessaires à la création du compte.
    if (
        typeof username !== 'string' || username.trim() === '' ||
        typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        typeof password !== 'string' || password.length < 6
    ) {
        return res.status(400).json({
            error: 'Un nom d’utilisateur, une adresse e-mail valide et un mot de passe de 6 caractères minimum sont requis.'
        });
    }

    try {
        // Hache le mot de passe avant de le stocker dans MySQL.
        const passwordHash = await bcrypt.hash(password, 10);

        const [result] = await db.query(
            'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)',
            [username.trim(), email.trim().toLowerCase(), passwordHash]
        );

        // Ne renvoie jamais le mot de passe ni son hash au client.
        res.status(201).json({
            id: result.insertId,
            username: username.trim(),
            email: email.trim().toLowerCase()
        });

    } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            return res.status(409).json({ error: 'Ce nom d’utilisateur ou cette adresse e-mail est déjà utilisé.' });
        }

        console.error('Erreur POST /signup :', err.message);
        res.status(500).json({ error: 'Erreur lors de la création du compte.' });
    }
});

// 13. Route POST /login : vérifie les identifiants et renvoie un JWT.
app.post('/login', async (req, res) => {
    const { username, password } = req.body || {};

    if (typeof username !== 'string' || username.trim() === '' || typeof password !== 'string' || password === '') {
        return res.status(400).json({ error: 'Le nom d’utilisateur et le mot de passe sont obligatoires.' });
    }

    try {
        // Recherche le compte à partir du nom d'utilisateur ou de l'adresse e-mail.
        const [rows] = await db.query(
            'SELECT id, username, email, password_hash FROM users WHERE username = ? OR email = ?',
            [username.trim(), username.trim().toLowerCase()]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Identifiants incorrects.' });
        }

        const user = rows[0];

        // Compare le mot de passe saisi avec le hash stocké dans MySQL.
        const passwordIsValid = await bcrypt.compare(password, user.password_hash);

        if (!passwordIsValid) {
            return res.status(401).json({ error: 'Identifiants incorrects.' });
        }

        // Crée un token JWT valable une heure.
        const token = jwt.sign(
            {
                userId: user.id,
                username: user.username,
                email: user.email
            },
            process.env.JWT_SECRET,
            { expiresIn: '1h' }
        );

        res.status(200).json({
            message: 'Connexion réussie.',
            token
        });

    } catch (err) {
        console.error('Erreur POST /login :', err.message);
        res.status(500).json({ error: 'Erreur lors de la connexion.' });
    }
});

// 14. Route POST /products : ajoute un produit.
// Le middleware impose un token JWT valide avant l'exécution de la route.
app.post('/products', authMiddleware, async (req, res) => {
    const product = req.body || {};
    const errors = validateProduct(product);

    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    const quantity = product.quantity === undefined ? 0 : product.quantity;
    const description = product.description === undefined ? null : product.description;

    try {
        const [result] = await db.query(
            'INSERT INTO products (name, description, price, quantity) VALUES (?, ?, ?, ?)',
            [product.name.trim(), description, product.price, quantity]
        );

        const [rows] = await db.query(
            'SELECT id, name, description, price, quantity FROM products WHERE id = ?',
            [result.insertId]
        );

        res.status(201).json(rows[0]);

    } catch (err) {
        console.error('Erreur POST /products :', err.message);
        res.status(500).json({ error: 'Erreur lors de la création du produit.' });
    }
});

// 15. Route PUT /products/:id : modifie un produit existant.
app.put('/products/:id', authMiddleware, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Identifiant de produit invalide.' });
    }

    const product = req.body || {};
    const errors = validateProduct(product);

    if (errors.length > 0) {
        return res.status(400).json({ errors });
    }

    try {
        // Vérifie d'abord que le produit existe.
        const [existingProducts] = await db.query(
            'SELECT id FROM products WHERE id = ?',
            [id]
        );

        if (existingProducts.length === 0) {
            return res.status(404).json({ error: 'Produit introuvable.' });
        }

        const quantity = product.quantity === undefined ? 0 : product.quantity;
        const description = product.description === undefined ? null : product.description;

        await db.query(
            'UPDATE products SET name = ?, description = ?, price = ?, quantity = ? WHERE id = ?',
            [product.name.trim(), description, product.price, quantity, id]
        );

        const [rows] = await db.query(
            'SELECT id, name, description, price, quantity FROM products WHERE id = ?',
            [id]
        );

        res.status(200).json(rows[0]);

    } catch (err) {
        console.error('Erreur PUT /products/:id :', err.message);
        res.status(500).json({ error: 'Erreur lors de la modification du produit.' });
    }
});

// 16. Route DELETE /products/:id : supprime un produit existant.
app.delete('/products/:id', authMiddleware, async (req, res) => {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({ error: 'Identifiant de produit invalide.' });
    }

    try {
        const [result] = await db.query(
            'DELETE FROM products WHERE id = ?',
            [id]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({ error: 'Produit introuvable.' });
        }

        res.sendStatus(204);

    } catch (err) {
        console.error('Erreur DELETE /products/:id :', err.message);
        res.status(500).json({ error: 'Erreur lors de la suppression du produit.' });
    }
});

// 17. Route de secours pour les URL qui n'existent pas.
app.use((req, res) => {
    res.status(404).json({ error: 'Route introuvable.' });
});

// 18. Transforme les erreurs de JSON invalide en réponse JSON HTTP 400.
app.use((err, req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
        return res.status(400).json({ error: 'Le corps de la requête doit être un JSON valide.' });
    }

    console.error('Erreur serveur non gérée :', err.message);
    res.status(500).json({ error: 'Erreur interne du serveur.' });
});

// 19. Exporte l'application et la fonction demandée pour le démarrage et les tests.
module.exports = { app };
