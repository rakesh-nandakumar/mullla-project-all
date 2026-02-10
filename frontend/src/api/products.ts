import { apiClient } from "./client";
import type { Product, Category } from "../types";

interface ProductsResponse {
  data: Product[];
}

interface ProductResponse {
  data: Product;
}

interface CategoriesResponse {
  data: Category[];
}

export const productApi = {
  /**
   * Get all products
   */
  async getProducts(filters?: {
    category?: string;
    featured?: boolean;
    enabled?: boolean;
    search?: string;
    limit?: number;
  }) {
    const params = new URLSearchParams();

    if (filters?.category) params.append("category", filters.category);
    if (filters?.featured !== undefined)
      params.append("featured", String(filters.featured));
    if (filters?.enabled !== undefined)
      params.append("enabled", String(filters.enabled));
    if (filters?.search) params.append("search", filters.search);
    if (filters?.limit) params.append("limit", String(filters.limit));

    const queryString = params.toString();
    const endpoint = `/api/products${queryString ? `?${queryString}` : ""}`;

    return apiClient.get<Product[]>(endpoint);
  },

  /**
   * Get a product by ID
   */
  async getProduct(id: string) {
    return apiClient.get<Product>(`/api/products/${id}`);
  },

  /**
   * Create a new product (admin only)
   */
  async createProduct(product: Partial<Product>) {
    return apiClient.post<Product>("/api/products", product);
  },

  /**
   * Update a product (admin only)
   */
  async updateProduct(id: string, updates: Partial<Product>) {
    return apiClient.put<Product>(`/api/products/${id}`, updates);
  },

  /**
   * Delete a product (admin only)
   */
  async deleteProduct(id: string) {
    return apiClient.delete(`/api/products/${id}`);
  },

  /**
   * Update product stock (admin only)
   */
  async updateStock(id: string, quantity: number) {
    return apiClient.patch<Product>(`/api/products/${id}/stock`, { quantity });
  },

  /**
   * Check stock availability
   */
  async checkStock(items: Array<{ productId: string; quantity: number }>) {
    return apiClient.post<
      Array<{
        productId: string;
        requested: number;
        available: number;
        sufficient: boolean;
      }>
    >("/api/products/check-stock", { items });
  },
};

export const categoryApi = {
  /**
   * Get all categories
   */
  async getCategories() {
    return apiClient.get<Category[]>("/api/categories");
  },

  /**
   * Get a category by ID
   */
  async getCategory(id: string) {
    return apiClient.get<Category>(`/api/categories/${id}`);
  },

  /**
   * Create a new category (admin only)
   */
  async createCategory(category: Partial<Category>) {
    return apiClient.post<Category>("/api/categories", category);
  },

  /**
   * Update a category (admin only)
   */
  async updateCategory(id: string, updates: Partial<Category>) {
    return apiClient.put<Category>(`/api/categories/${id}`, updates);
  },

  /**
   * Delete a category (admin only)
   */
  async deleteCategory(id: string) {
    return apiClient.delete(`/api/categories/${id}`);
  },
};
