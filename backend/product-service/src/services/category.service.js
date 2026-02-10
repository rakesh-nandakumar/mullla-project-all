const { getPool } = require("../config/database");

class CategoryService {
  /**
   * Get all categories
   */
  async getAllCategories() {
    const pool = getPool();
    const [categories] = await pool.query(
      "SELECT * FROM categories ORDER BY name",
    );
    return categories;
  }

  /**
   * Get a category by ID
   */
  async getCategoryById(id) {
    const pool = getPool();
    const [categories] = await pool.query(
      "SELECT * FROM categories WHERE id = ?",
      [id],
    );
    return categories[0] || null;
  }

  /**
   * Get a category by slug
   */
  async getCategoryBySlug(slug) {
    const pool = getPool();
    const [categories] = await pool.query(
      "SELECT * FROM categories WHERE slug = ?",
      [slug],
    );
    return categories[0] || null;
  }

  /**
   * Create a new category
   */
  async createCategory(categoryData) {
    const pool = getPool();
    const { id, name, slug, description } = categoryData;

    await pool.query(
      "INSERT INTO categories (id, name, slug, description) VALUES (?, ?, ?, ?)",
      [id, name, slug, description || ""],
    );

    return this.getCategoryById(id);
  }

  /**
   * Update a category
   */
  async updateCategory(id, updateData) {
    const pool = getPool();
    const fields = [];
    const values = [];

    const allowedFields = ["name", "slug", "description"];

    for (const field of allowedFields) {
      if (updateData[field] !== undefined) {
        fields.push(`${field} = ?`);
        values.push(updateData[field]);
      }
    }

    if (fields.length === 0) {
      return this.getCategoryById(id);
    }

    values.push(id);
    await pool.query(
      `UPDATE categories SET ${fields.join(", ")} WHERE id = ?`,
      values,
    );

    return this.getCategoryById(id);
  }

  /**
   * Delete a category
   */
  async deleteCategory(id) {
    const pool = getPool();
    const [result] = await pool.query("DELETE FROM categories WHERE id = ?", [
      id,
    ]);
    return result.affectedRows > 0;
  }
}

module.exports = new CategoryService();
