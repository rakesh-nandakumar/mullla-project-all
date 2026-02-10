const { getPool } = require("../config/database");

class ProductService {
  /**
   * Get all products with optional filtering
   */
  async getAllProducts(filters = {}) {
    const pool = getPool();
    let query = "SELECT * FROM products WHERE 1=1";
    const params = [];

    if (filters.category && filters.category !== "all") {
      query += " AND category = ?";
      params.push(filters.category);
    }

    if (filters.featured !== undefined) {
      query += " AND featured = ?";
      params.push(filters.featured);
    }

    if (filters.enabled !== undefined) {
      query += " AND enabled = ?";
      params.push(filters.enabled);
    }

    if (filters.search) {
      query += " AND (name LIKE ? OR description LIKE ?)";
      const searchTerm = `%${filters.search}%`;
      params.push(searchTerm, searchTerm);
    }

    query += " ORDER BY created_at DESC";

    if (filters.limit) {
      query += " LIMIT ?";
      params.push(parseInt(filters.limit));
    }

    const [products] = await pool.query(query, params);

    // Parse images JSON
    return products.map((p) => ({
      ...p,
      images: typeof p.images === "string" ? JSON.parse(p.images) : p.images,
      featured: Boolean(p.featured),
      enabled: Boolean(p.enabled),
    }));
  }

  /**
   * Get a product by ID
   */
  async getProductById(id) {
    const pool = getPool();
    const [products] = await pool.query("SELECT * FROM products WHERE id = ?", [
      id,
    ]);

    if (products.length === 0) {
      return null;
    }

    const product = products[0];
    return {
      ...product,
      images:
        typeof product.images === "string"
          ? JSON.parse(product.images)
          : product.images,
      featured: Boolean(product.featured),
      enabled: Boolean(product.enabled),
    };
  }

  /**
   * Create a new product
   */
  async createProduct(productData) {
    const pool = getPool();
    const {
      id,
      name,
      description,
      price,
      category,
      images,
      featured,
      enabled,
      stock,
    } = productData;

    await pool.query(
      `INSERT INTO products (id, name, description, price, category, images, featured, enabled, stock)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        name,
        description,
        price,
        category,
        JSON.stringify(images || []),
        featured || false,
        enabled !== false,
        stock || 0,
      ],
    );

    return this.getProductById(id);
  }

  /**
   * Update a product
   */
  async updateProduct(id, updateData) {
    const pool = getPool();
    const fields = [];
    const values = [];

    const allowedFields = [
      "name",
      "description",
      "price",
      "category",
      "images",
      "featured",
      "enabled",
      "stock",
    ];

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        fields.push(`${field} = ?`);
        if (field === "images") {
          values.push(JSON.stringify(updateData[field]));
        } else {
          values.push(updateData[field]);
        }
      }
    }

    if (fields.length === 0) {
      return this.getProductById(id);
    }

    values.push(id);
    await pool.query(
      `UPDATE products SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );

    return this.getProductById(id);
  }

  /**
   * Delete a product
   */
  async deleteProduct(id) {
    const pool = getPool();
    const [result] = await pool.query("DELETE FROM products WHERE id = ?", [
      id,
    ]);
    return result.affectedRows > 0;
  }

  /**
   * Update stock quantity
   */
  async updateStock(id, quantity) {
    const pool = getPool();
    await pool.query("UPDATE products SET stock = ? WHERE id = ?", [
      quantity,
      id,
    ]);
    return this.getProductById(id);
  }

  /**
   * Decrease stock (for orders) — atomic SQL operation
   */
  async decreaseStock(id, quantity) {
    const pool = getPool();

    // Atomic: only decreases if sufficient stock exists (prevents negative stock)
    const [result] = await pool.query(
      "UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?",
      [quantity, id, quantity],
    );

    if (result.affectedRows === 0) {
      // Either product not found or insufficient stock
      const product = await this.getProductById(id);
      if (!product) {
        throw new Error(`Product ${id} not found`);
      }
      throw new Error(
        `Insufficient stock for ${product.name}. Available: ${product.stock}, Requested: ${quantity}`,
      );
    }

    return this.getProductById(id);
  }

  /**
   * Check stock availability for multiple products
   */
  async checkStock(items) {
    const results = [];

    for (const item of items) {
      const product = await this.getProductById(item.productId);
      results.push({
        productId: item.productId,
        requested: item.quantity,
        available: product ? product.stock : 0,
        sufficient: product ? product.stock >= item.quantity : false,
      });
    }

    return results;
  }
}

module.exports = new ProductService();
