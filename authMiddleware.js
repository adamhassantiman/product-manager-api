// authMiddleware.js

// Importe jsonwebtoken pour vérifier les tokens JWT.
const jwt = require('jsonwebtoken');

// Récupère la clé secrète depuis le fichier .env.
const JWT_SECRET = process.env.JWT_SECRET;

// Middleware qui protège les routes nécessitant une authentification.
function authMiddleware(req, res, next) {

    // Récupère l'en-tête Authorization envoyé par le client.
    const authHeader = req.headers.authorization;

    // Extrait le token dans le format : Bearer <token>.
    const token = authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : null;

    // Refuse la requête si aucun token n'est fourni.
    if (!token) {
        return res.status(401).json({ error: 'Authentification requise. Token manquant.' });
    }

    try {
        // Vérifie la signature et la date d'expiration du token.
        const payload = jwt.verify(token, JWT_SECRET);

        // Rend les informations de l'utilisateur disponibles dans les routes suivantes.
        req.user = {
            id: payload.userId,
            username: payload.username,
            email: payload.email
        };

        // Autorise l'exécution de la route demandée.
        next();

    } catch (err) {
        // Un token invalide ou expiré entraîne une réponse 401.
        return res.status(401).json({ error: 'Token invalide ou expiré.' });
    }
}

// Exporte le middleware pour le réutiliser dans server.js.
module.exports = authMiddleware;
