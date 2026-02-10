import { useState, useEffect } from "react";
import { productApi, categoryApi } from "../api";
import type { Product, Category } from "../types";

// Fallback to local data if API is unavailable
import productsData from "../data/products.json";
import categoriesData from "../data/categories.json";

/**
 * Hook to fetch products from API with fallback to local data
 */
export function useProducts(filters?: {
  category?: string;
  featured?: boolean;
  enabled?: boolean;
  search?: string;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);

      try {
        const response = await productApi.getProducts(filters);

        if (response.success && response.data) {
          setProducts(response.data);
        } else {
          // Fallback to local data
          console.warn("API unavailable, using local data");
          let localProducts = productsData as Product[];

          if (filters?.category && filters.category !== "all") {
            localProducts = localProducts.filter(
              (p) => p.category === filters.category,
            );
          }
          if (filters?.featured !== undefined) {
            localProducts = localProducts.filter(
              (p) => p.featured === filters.featured,
            );
          }
          if (filters?.enabled !== undefined) {
            localProducts = localProducts.filter(
              (p) => p.enabled === filters.enabled,
            );
          }

          setProducts(localProducts);
        }
      } catch (err) {
        console.error("Error fetching products:", err);
        // Fallback to local data
        setProducts(productsData as Product[]);
        setError("Using offline data");
      } finally {
        setLoading(false);
      }
    }

    fetchProducts();
  }, [filters?.category, filters?.featured, filters?.enabled, filters?.search]);

  return { products, loading, error, refetch: () => {} };
}

/**
 * Hook to fetch a single product
 */
export function useProduct(id: string) {
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      setError(null);

      try {
        const response = await productApi.getProduct(id);

        if (response.success && response.data) {
          setProduct(response.data);
        } else {
          // Fallback to local data
          const localProduct = (productsData as Product[]).find(
            (p) => p.id === id,
          );
          setProduct(localProduct || null);
        }
      } catch (err) {
        console.error("Error fetching product:", err);
        const localProduct = (productsData as Product[]).find(
          (p) => p.id === id,
        );
        setProduct(localProduct || null);
        setError("Using offline data");
      } finally {
        setLoading(false);
      }
    }

    if (id) {
      fetchProduct();
    }
  }, [id]);

  return { product, loading, error };
}

/**
 * Hook to fetch categories from API with fallback to local data
 */
export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchCategories() {
      setLoading(true);
      setError(null);

      try {
        const response = await categoryApi.getCategories();

        if (response.success && response.data) {
          setCategories(response.data);
        } else {
          // Fallback to local data
          setCategories(categoriesData as Category[]);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
        setCategories(categoriesData as Category[]);
        setError("Using offline data");
      } finally {
        setLoading(false);
      }
    }

    fetchCategories();
  }, []);

  return { categories, loading, error };
}
