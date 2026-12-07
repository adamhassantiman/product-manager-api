// app.js

// Importe l'application Express définie dans server.js.
const { app } = require('./server');

// Récupère le port depuis .env, ou utilise le port 3000 par défaut.
const PORT = Number(process.env.PORT || 3000);

// Démarre le serveur HTTP.
app.listen(PORT, () => {
    // Message exact demandé dans le sujet du devoir.
    console.log('Product Manager API - Orion Engine v1.7');
    console.log(`Serveur démarré sur http://localhost:${PORT}`);
});
