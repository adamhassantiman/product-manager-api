// db.js
// Charge les variables du fichier .env.
require('dotenv').config();

// Importe le module mysql2 avec la prise en charge des promesses.
const mysql = require('mysql2/promise');

// Crée un pool de connexions pour communiquer avec MySQL.
const pool = mysql.createPool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'product_manager',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true
});

// Exporte le pool pour l'utiliser dans server.js.
module.exports = pool;
