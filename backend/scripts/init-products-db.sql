-- Products Database Initialization Script
-- This script creates the necessary tables for the Product Service

USE mulla_shop_products;

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    image VARCHAR(500),
    parent_id VARCHAR(50),
    sort_order INT DEFAULT 0,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (parent_id) REFERENCES categories(id) ON DELETE SET NULL
);

-- Products table
CREATE TABLE IF NOT EXISTS products (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    price DECIMAL(10, 2) NOT NULL,
    compare_at_price DECIMAL(10, 2),
    cost_price DECIMAL(10, 2),
    category VARCHAR(50),
    images JSON,
    featured BOOLEAN DEFAULT FALSE,
    enabled BOOLEAN DEFAULT TRUE,
    stock INT DEFAULT 0,
    low_stock_threshold INT DEFAULT 5,
    sku VARCHAR(100) UNIQUE,
    barcode VARCHAR(100),
    weight DECIMAL(10, 2),
    dimensions JSON,
    tags JSON,
    metadata JSON,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (category) REFERENCES categories(id) ON DELETE SET NULL
);

-- Product variants table
CREATE TABLE IF NOT EXISTS product_variants (
    id VARCHAR(50) PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) UNIQUE,
    price DECIMAL(10, 2) NOT NULL,
    stock INT DEFAULT 0,
    options JSON,
    enabled BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
);

-- Inventory log for tracking stock changes
CREATE TABLE IF NOT EXISTS inventory_log (
    id INT PRIMARY KEY AUTO_INCREMENT,
    product_id VARCHAR(50) NOT NULL,
    variant_id VARCHAR(50),
    quantity_change INT NOT NULL,
    reason VARCHAR(50) NOT NULL,
    reference_id VARCHAR(50),
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
);

-- Indexes for performance
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_featured ON products(featured);
CREATE INDEX idx_products_enabled ON products(enabled);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_enabled ON categories(enabled);
CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_inventory_product ON inventory_log(product_id);
CREATE INDEX idx_inventory_created ON inventory_log(created_at);

-- Insert default categories
INSERT INTO categories (id, name, description, sort_order) VALUES
('bags', 'Bags', 'Handcrafted bags and accessories', 1),
('accessories', 'Accessories', 'Stylish accessories for every occasion', 2),
('clothing', 'Clothing', 'Premium clothing and apparel', 3),
('home', 'Home', 'Home decor and lifestyle products', 4),
('jewelry', 'Jewelry', 'Fine jewelry and accessories', 5)
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- Insert sample products
INSERT INTO products (id, name, description, price, category, images, featured, enabled, stock) VALUES
('prod-001', 'Artisan Leather Tote', 'Hand-crafted from premium full-grain leather, this spacious tote combines timeless elegance with everyday functionality.', 289.00, 'bags', '[\"/placeholder.svg\"]', TRUE, TRUE, 15),
('prod-002', 'Minimalist Watch - Rose Gold', 'Swiss movement with sapphire crystal glass. The rose gold case pairs beautifully with the genuine Italian leather strap.', 425.00, 'accessories', '[\"/placeholder.svg\"]', TRUE, TRUE, 8),
('prod-003', 'Cashmere Blend Scarf', 'Luxuriously soft cashmere-silk blend in a versatile neutral tone.', 175.00, 'accessories', '[\"/placeholder.svg\"]', TRUE, TRUE, 22),
('prod-004', 'Structured Wool Blazer', 'Tailored from Italian wool with a modern slim fit.', 595.00, 'clothing', '[\"/placeholder.svg\"]', TRUE, TRUE, 6),
('prod-005', 'Ceramic Pour-Over Set', 'Handmade ceramic dripper and carafe set.', 89.00, 'home', '[\"/placeholder.svg\"]', FALSE, TRUE, 30),
('prod-006', 'Leather Card Wallet', 'Slim profile card holder crafted from vegetable-tanned leather.', 75.00, 'accessories', '[\"/placeholder.svg\"]', FALSE, TRUE, 45),
('prod-007', 'Linen Blend Shirt', 'Relaxed fit shirt in a breathable linen-cotton blend.', 145.00, 'clothing', '[\"/placeholder.svg\"]', FALSE, TRUE, 18),
('prod-008', 'Hand-Thrown Vase', 'Each piece is unique, shaped by hand on the potters wheel.', 120.00, 'home', '[\"/placeholder.svg\"]', FALSE, TRUE, 12),
('prod-009', 'Weekend Duffle Bag', 'Waxed canvas body with leather trim and brass fittings.', 345.00, 'bags', '[\"/placeholder.svg\"]', FALSE, TRUE, 9),
('prod-010', 'Silk Pocket Square', 'Hand-rolled edges on pure Italian silk.', 65.00, 'accessories', '[\"/placeholder.svg\"]', FALSE, TRUE, 35)
ON DUPLICATE KEY UPDATE name = VALUES(name);
