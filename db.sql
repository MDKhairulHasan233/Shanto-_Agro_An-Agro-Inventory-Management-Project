-- Create Database
CREATE DATABASE IF NOT EXISTS shanto_agro;
USE shanto_agro;

-- Drop existing tables to ensure clean schema
DROP TABLE IF EXISTS money_transaction_log;
DROP TABLE IF EXISTS expenses;
DROP TABLE IF EXISTS sale_history;
DROP TABLE IF EXISTS purchase_history;
DROP TABLE IF EXISTS crop_storage;
DROP TABLE IF EXISTS storage;
DROP TABLE IF EXISTS crop_submissions;
DROP TABLE IF EXISTS crops;
DROP TABLE IF EXISTS contact_messages;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS money_inventory;

-- Create Tables
CREATE TABLE users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    role ENUM('admin', 'farmer') NOT NULL,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    address TEXT,
    password VARCHAR(255) NOT NULL
);

CREATE TABLE contact_messages (
    id INT AUTO_INCREMENT PRIMARY KEY,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    created_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    solved_date TIMESTAMP NULL
);

CREATE TABLE crops (
    crop_id INT AUTO_INCREMENT PRIMARY KEY,
    crop_name VARCHAR(255) NOT NULL,
    buying_price DECIMAL(10,2) NOT NULL,
    selling_price DECIMAL(10,2) NOT NULL,
    conversion_ratio DECIMAL(10,2) NOT NULL
);

CREATE TABLE crop_submissions (
    submission_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    crop_id INT,
    quantity DECIMAL(10,2) NOT NULL,
    buying_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) GENERATED ALWAYS AS (quantity * buying_price) STORED,
    submission_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status ENUM('pending', 'accepted', 'rejected') DEFAULT 'pending',
    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (crop_id) REFERENCES crops(crop_id)
);

CREATE TABLE storage (
    storage_id INT AUTO_INCREMENT PRIMARY KEY,
    total_storage DECIMAL(10,2) DEFAULT 1000.00,
    used_storage DECIMAL(10,2) DEFAULT 0.00
);

CREATE TABLE crop_storage (
    crop_id INT PRIMARY KEY,
    quantity DECIMAL(10,2) DEFAULT 0.00,
    FOREIGN KEY (crop_id) REFERENCES crops(crop_id),
    UNIQUE (crop_id)
);

CREATE TABLE purchase_history (
    purchase_id INT AUTO_INCREMENT PRIMARY KEY,
    submission_id INT,
    crop_id INT,
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    total_price DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    farmer_id INT,
    purchase_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (submission_id) REFERENCES crop_submissions(submission_id),
    FOREIGN KEY (crop_id) REFERENCES crops(crop_id),
    FOREIGN KEY (farmer_id) REFERENCES users(user_id)
);

CREATE TABLE sale_history (
    sale_id INT AUTO_INCREMENT PRIMARY KEY,
    crop_id INT,
    quantity DECIMAL(10,2) NOT NULL,
    unit_price DECIMAL(10,2) NOT NULL,
    buyer_name VARCHAR(255) NOT NULL,
    buyer_phone VARCHAR(20) NOT NULL,
    total_price DECIMAL(10,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    sale_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (crop_id) REFERENCES crops(crop_id)
);

CREATE TABLE expenses (
    expense_id INT AUTO_INCREMENT PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL,
    expense_date DATE NOT NULL
);

CREATE TABLE money_inventory (
    inventory_id INT AUTO_INCREMENT PRIMARY KEY,
    total_amount DECIMAL(10,2) DEFAULT 0.00
);

CREATE TABLE money_transaction_log (
    transaction_id INT AUTO_INCREMENT PRIMARY KEY,
    amount DECIMAL(10,2) NOT NULL,
    description TEXT NOT NULL,
    action ENUM('add', 'remove') NOT NULL,
    transaction_date TIMESTAMP NOT NULL
);

-- Consolidate duplicate crop_storage entries (if any exist from previous data)
-- This step assumes prior data may have duplicates
CREATE TEMPORARY TABLE temp_crop_storage AS
SELECT crop_id, SUM(quantity) as total_quantity
FROM crop_storage
GROUP BY crop_id;

-- Clear existing crop_storage data
DELETE FROM crop_storage;

-- Insert consolidated data
INSERT INTO crop_storage (crop_id, quantity)
SELECT crop_id, total_quantity
FROM temp_crop_storage;

-- Drop temporary table
DROP TEMPORARY TABLE temp_crop_storage;

-- Insert Sample Data
INSERT INTO users (role, name, email, phone, address, password) VALUES
('admin', 'Admin', 'admin@shantoagro.com', '01712345678', 'Dhaka', 'admin123'),
('farmer', 'Farmer John', 'john@shantoagro.com', '01812345678', 'Gazipur', 'farmer123');

INSERT INTO crops (crop_name, buying_price, selling_price, conversion_ratio) VALUES
('Chili Powder', 100.00, 120.00, 1.00);

INSERT INTO crop_storage (crop_id, quantity) VALUES
(1, 50.00); -- Consolidated Chili Powder (10 + 40 kg)

INSERT INTO storage (total_storage, used_storage) VALUES
(1000.00, 50.00);

INSERT INTO money_inventory (total_amount) VALUES
(10000.00);
UPDATE crop_storage cs
JOIN crops c ON cs.crop_id = c.crop_id
SET cs.quantity = cs.quantity * c.conversion_ratio
WHERE cs.crop_id = 2;
UPDATE storage
SET used_storage = (SELECT SUM(cs.quantity * c.conversion_ratio) FROM crop_storage cs JOIN crops c ON cs.crop_id = c.crop_id)
WHERE storage_id = 1;