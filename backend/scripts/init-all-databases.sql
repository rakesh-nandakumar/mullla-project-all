-- Mulla Shop - Combined Database Initialization Script
-- Creates all databases, tables, and seeds sample data

-- ===========================================
-- Create Databases
-- ===========================================
CREATE DATABASE IF NOT EXISTS mulla_shop_auth;
CREATE DATABASE IF NOT EXISTS mulla_shop_products;
CREATE DATABASE IF NOT EXISTS mulla_shop_orders;

-- Grant permissions
GRANT ALL PRIVILEGES ON mulla_shop_auth.* TO 'mulla_user'@'%';
GRANT ALL PRIVILEGES ON mulla_shop_products.* TO 'mulla_user'@'%';
GRANT ALL PRIVILEGES ON mulla_shop_orders.* TO 'mulla_user'@'%';
FLUSH PRIVILEGES;

-- ===========================================
-- Auth Database Tables
-- ===========================================
USE mulla_shop_auth;

CREATE TABLE IF NOT EXISTS admins (
    id INT PRIMARY KEY AUTO_INCREMENT,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role ENUM('admin', 'manager', 'staff') DEFAULT 'admin',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
    id INT PRIMARY KEY AUTO_INCREMENT,
    admin_id INT NOT NULL,
    token VARCHAR(500) NOT NULL UNIQUE,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

-- Default admin: admin@mullashop.com / admin123
-- Password hash for 'admin123' using bcrypt
INSERT INTO admins (email, password, name, role) VALUES
('admin@mullashop.com', '$2b$10$J1nC7Lye3UWy2qCfMjE8QuvqV3hGnRSd8ZKuWf3BKrt32tL38h4iO', 'Admin User', 'admin')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ===========================================
-- Products Database Tables
-- ===========================================
USE mulla_shop_products;

CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    image VARCHAR(500),
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    category VARCHAR(50),
    images JSON,
    featured BOOLEAN DEFAULT FALSE,
    enabled BOOLEAN DEFAULT TRUE,
    stock INT DEFAULT 0,
    sku VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category) REFERENCES categories(id) ON DELETE SET NULL
);

CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_featured ON products(featured);
CREATE INDEX idx_products_enabled ON products(enabled);

-- Seed Categories
INSERT INTO categories (id, name, slug, description) VALUES
('bags', 'Bags', 'bags', 'Handcrafted bags and leather goods'),
('accessories', 'Accessories', 'accessories', 'Stylish accessories for every occasion'),
('clothing', 'Clothing', 'clothing', 'Premium clothing and apparel'),
('home', 'Home', 'home', 'Home decor and lifestyle products'),
('jewelry', 'Jewelry', 'jewelry', 'Fine jewelry and accessories')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Seed Products with placeholder images from picsum.photos
INSERT INTO products (id, name, description, price, category, images, featured, enabled, stock) VALUES
('prod-001', 'Artisan Leather Tote', 'Hand-crafted from premium full-grain leather, this spacious tote combines timeless elegance with everyday functionality. Features brass hardware and a soft suede interior lining.', 289.00, 'bags', '["https://picsum.photos/seed/bag1/600/800"]', TRUE, TRUE, 15),
('prod-002', 'Minimalist Watch - Rose Gold', 'Swiss movement with sapphire crystal glass. The rose gold case pairs beautifully with the genuine Italian leather strap. Water resistant to 50m.', 425.00, 'accessories', '["https://picsum.photos/seed/watch1/600/800"]', TRUE, TRUE, 8),
('prod-003', 'Cashmere Blend Scarf', 'Luxuriously soft cashmere-silk blend in a versatile neutral tone. Handwoven with traditional techniques for a unique texture.', 175.00, 'accessories', '["https://picsum.photos/seed/scarf1/600/800"]', TRUE, TRUE, 22),
('prod-004', 'Structured Wool Blazer', 'Tailored from Italian wool with a modern slim fit. Features peak lapels and functional button cuffs for a refined aesthetic.', 595.00, 'clothing', '["https://picsum.photos/seed/blazer1/600/800"]', TRUE, TRUE, 6),
('prod-005', 'Ceramic Pour-Over Set', 'Handmade ceramic dripper and carafe set. The porous ceramic filters oils naturally for a clean, bright cup of coffee.', 89.00, 'home', '["https://picsum.photos/seed/ceramic1/600/800"]', FALSE, TRUE, 30),
('prod-006', 'Leather Card Wallet', 'Slim profile card holder crafted from vegetable-tanned leather. Ages beautifully with use, developing a unique patina.', 75.00, 'accessories', '["https://picsum.photos/seed/wallet1/600/800"]', FALSE, TRUE, 45),
('prod-007', 'Linen Blend Shirt', 'Relaxed fit shirt in a breathable linen-cotton blend. Perfect for warm weather, with mother-of-pearl buttons.', 145.00, 'clothing', '["https://picsum.photos/seed/shirt1/600/800"]', FALSE, TRUE, 18),
('prod-008', 'Hand-Thrown Vase', 'Each piece is unique, shaped by hand on the potters wheel. A beautiful addition to any space.', 120.00, 'home', '["https://picsum.photos/seed/vase1/600/800"]', FALSE, TRUE, 12),
('prod-009', 'Weekend Duffle Bag', 'Waxed canvas body with leather trim and brass fittings. The perfect companion for short trips and adventures.', 345.00, 'bags', '["https://picsum.photos/seed/duffle1/600/800"]', FALSE, TRUE, 9),
('prod-010', 'Silk Pocket Square', 'Hand-rolled edges on pure Italian silk. Add a touch of elegance to any blazer or suit jacket.', 65.00, 'accessories', '["https://picsum.photos/seed/silk1/600/800"]', FALSE, TRUE, 35),
('prod-011', 'Merino Wool Sweater', 'Ultra-fine merino wool knit in a classic crewneck silhouette. Soft, breathable, and perfect for layering.', 225.00, 'clothing', '["https://picsum.photos/seed/sweater1/600/800"]', TRUE, TRUE, 14),
('prod-012', 'Brass Table Lamp', 'Minimalist brass lamp with a linen shade. Provides warm, ambient lighting for any room.', 195.00, 'home', '["https://picsum.photos/seed/lamp1/600/800"]', FALSE, TRUE, 8),
('prod-013', 'Canvas Messenger Bag', 'Durable waxed canvas with leather accents. Multiple compartments keep you organized on the go.', 189.00, 'bags', '["https://picsum.photos/seed/messenger1/600/800"]', FALSE, TRUE, 20),
('prod-014', 'Gold Hoop Earrings', '14k gold-filled hoops with a polished finish. Lightweight and comfortable for all-day wear.', 85.00, 'jewelry', '["https://picsum.photos/seed/earrings1/600/800"]', TRUE, TRUE, 25),
('prod-015', 'Leather Belt', 'Full-grain leather belt with an antique brass buckle. Hand-stitched edges for durability.', 95.00, 'accessories', '["https://picsum.photos/seed/belt1/600/800"]', FALSE, TRUE, 30)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- ===========================================
-- Orders Database Tables
-- ===========================================
USE mulla_shop_orders;

CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    order_number VARCHAR(50) NOT NULL UNIQUE,
    customer_name VARCHAR(255) NOT NULL,
    customer_email VARCHAR(255) NOT NULL,
    customer_phone VARCHAR(50),
    shipping_street VARCHAR(500),
    shipping_city VARCHAR(100),
    shipping_state VARCHAR(100),
    shipping_zip VARCHAR(20),
    shipping_country VARCHAR(100),
    billing_street VARCHAR(500),
    billing_city VARCHAR(100),
    billing_state VARCHAR(100),
    billing_zip VARCHAR(20),
    billing_country VARCHAR(100),
    subtotal DECIMAL(10, 2) NOT NULL,
    shipping DECIMAL(10, 2) DEFAULT 0,
    total DECIMAL(10, 2) NOT NULL,
    payment_method VARCHAR(50) DEFAULT 'cash_on_delivery',
    status ENUM('pending', 'approved', 'dispatched', 'delivered', 'cancelled') DEFAULT 'pending',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id VARCHAR(50) NOT NULL,
    product_id VARCHAR(50) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2) NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS order_events (
    id INT PRIMARY KEY AUTO_INCREMENT,
    order_id VARCHAR(50) NOT NULL,
    event_type VARCHAR(50) NOT NULL,
    old_status VARCHAR(50),
    new_status VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
);

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_email ON orders(customer_email);
CREATE INDEX idx_orders_created ON orders(created_at);
CREATE INDEX idx_order_items_order ON order_items(order_id);

-- Seed Sample Orders
INSERT INTO orders (id, order_number, customer_name, customer_email, customer_phone, shipping_street, shipping_city, shipping_state, shipping_zip, shipping_country, billing_street, billing_city, billing_state, billing_zip, billing_country, subtotal, shipping, total, payment_method, status, created_at) VALUES
('ord-001', 'ORD-2024-0001', 'Sarah Mitchell', 'sarah.mitchell@email.com', '+1 555 123 4567', '123 Oak Street', 'Brooklyn', 'NY', '11201', 'United States', '123 Oak Street', 'Brooklyn', 'NY', '11201', 'United States', 464.00, 0.00, 464.00, 'cash_on_delivery', 'pending', NOW() - INTERVAL 2 HOUR),
('ord-002', 'ORD-2024-0002', 'James Chen', 'j.chen@email.com', '+1 555 987 6543', '456 Maple Avenue', 'San Francisco', 'CA', '94102', 'United States', '456 Maple Avenue', 'San Francisco', 'CA', '94102', 'United States', 425.00, 0.00, 425.00, 'cash_on_delivery', 'approved', NOW() - INTERVAL 1 DAY),
('ord-003', 'ORD-2024-0003', 'Emily Rodriguez', 'emily.r@email.com', '+1 555 456 7890', '789 Pine Lane', 'Austin', 'TX', '78701', 'United States', '789 Pine Lane', 'Austin', 'TX', '78701', 'United States', 314.00, 0.00, 314.00, 'cash_on_delivery', 'dispatched', NOW() - INTERVAL 3 DAY),
('ord-004', 'ORD-2024-0004', 'Michael Brown', 'm.brown@email.com', '+1 555 321 0987', '321 Cedar Road', 'Seattle', 'WA', '98101', 'United States', '321 Cedar Road', 'Seattle', 'WA', '98101', 'United States', 595.00, 0.00, 595.00, 'cash_on_delivery', 'delivered', NOW() - INTERVAL 7 DAY),
('ord-005', 'ORD-2024-0005', 'Lisa Wang', 'lisa.wang@email.com', '+1 555 654 3210', '654 Birch Street', 'Chicago', 'IL', '60601', 'United States', '654 Birch Street', 'Chicago', 'IL', '60601', 'United States', 89.00, 15.00, 104.00, 'cash_on_delivery', 'pending', NOW() - INTERVAL 30 MINUTE)
ON DUPLICATE KEY UPDATE order_number = VALUES(order_number);

-- Seed Order Items
INSERT INTO order_items (order_id, product_id, product_name, price, quantity) VALUES
('ord-001', 'prod-001', 'Artisan Leather Tote', 289.00, 1),
('ord-001', 'prod-003', 'Cashmere Blend Scarf', 175.00, 1),
('ord-002', 'prod-002', 'Minimalist Watch - Rose Gold', 425.00, 1),
('ord-003', 'prod-001', 'Artisan Leather Tote', 289.00, 1),
('ord-003', 'prod-010', 'Silk Pocket Square', 65.00, 1),
('ord-004', 'prod-004', 'Structured Wool Blazer', 595.00, 1),
('ord-005', 'prod-005', 'Ceramic Pour-Over Set', 89.00, 1)
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity);

-- Seed Order Events
INSERT INTO order_events (order_id, event_type, old_status, new_status, notes) VALUES
('ord-001', 'status_change', NULL, 'pending', 'Order placed'),
('ord-002', 'status_change', NULL, 'pending', 'Order placed'),
('ord-002', 'status_change', 'pending', 'approved', 'Payment confirmed'),
('ord-003', 'status_change', NULL, 'pending', 'Order placed'),
('ord-003', 'status_change', 'pending', 'approved', 'Payment confirmed'),
('ord-003', 'status_change', 'approved', 'dispatched', 'Shipped via FedEx'),
('ord-004', 'status_change', NULL, 'pending', 'Order placed'),
('ord-004', 'status_change', 'pending', 'approved', 'Payment confirmed'),
('ord-004', 'status_change', 'approved', 'dispatched', 'Shipped via UPS'),
('ord-004', 'status_change', 'dispatched', 'delivered', 'Delivered to customer'),
('ord-005', 'status_change', NULL, 'pending', 'Order placed');
