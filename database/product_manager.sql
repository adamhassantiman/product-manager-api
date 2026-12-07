-- Base de données du devoir Product Manager API - Mission Orion

CREATE DATABASE IF NOT EXISTS product_manager
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE product_manager;

-- Table des utilisateurs utilisée pour l'authentification JWT.
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table du catalogue des produits demandée dans le sujet.
CREATE TABLE IF NOT EXISTS products (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT NULL,
    price DECIMAL(10,2) NOT NULL,
    quantity INT NOT NULL DEFAULT 0
);

-- Compte de démonstration. Mot de passe de démonstration : OrionDemo2026!
-- Seul le hash bcrypt est enregistré dans la base.
INSERT INTO users (username, email, password_hash)
VALUES (
    'catalogue_orion',
    'orion47@example.com',
    '$2b$10$K6dJo7.ua9hdTawK2iw1jerR29//RtMIMNwFZs6.PKhV1oOyZ9uvC'
)
ON DUPLICATE KEY UPDATE
    email = VALUES(email),
    password_hash = VALUES(password_hash);

-- Produit initial demandé dans le sujet.
INSERT INTO products (id, name, description, price, quantity)
VALUES (
    1,
    'Clavier Nebula X47',
    'Clavier de démonstration du catalogue Orion.',
    47.83,
    17
)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    description = VALUES(description),
    price = VALUES(price),
    quantity = VALUES(quantity);
