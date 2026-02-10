import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { productApi, categoryApi } from "@/api/products";
import { orderApi } from "@/api/orders";
import type { Product, Category, Order, OrderStatus } from "@/types";

// ============================================
// Product Hooks
// ============================================

export function useProducts(filters?: {
  category?: string;
  featured?: boolean;
  enabled?: boolean;
  search?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["products", filters],
    queryFn: async () => {
      const response = await productApi.getProducts(filters);
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch products");
      }
      return response.data as Product[];
    },
  });
}

export function useProduct(id: string) {
  return useQuery({
    queryKey: ["product", id],
    queryFn: async () => {
      const response = await productApi.getProduct(id);
      if (!response.success) {
        throw new Error(response.message || "Product not found");
      }
      return response.data as Product;
    },
    enabled: !!id,
  });
}

export function useCreateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (product: Partial<Product>) => {
      const response = await productApi.createProduct(product);
      if (!response.success) {
        throw new Error(response.message || "Failed to create product");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useUpdateProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Product>;
    }) => {
      const response = await productApi.updateProduct(id, updates);
      if (!response.success) {
        throw new Error(response.message || "Failed to update product");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

export function useDeleteProduct() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await productApi.deleteProduct(id);
      if (!response.success) {
        throw new Error(response.message || "Failed to delete product");
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["products"] });
    },
  });
}

// ============================================
// Category Hooks
// ============================================

export function useCategories() {
  return useQuery({
    queryKey: ["categories"],
    queryFn: async () => {
      const response = await categoryApi.getCategories();
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch categories");
      }
      return response.data as Category[];
    },
  });
}

export function useCreateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (category: Partial<Category>) => {
      const response = await categoryApi.createCategory(category);
      if (!response.success) {
        throw new Error(response.message || "Failed to create category");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useUpdateCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<Category>;
    }) => {
      const response = await categoryApi.updateCategory(id, updates);
      if (!response.success) {
        throw new Error(response.message || "Failed to update category");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

export function useDeleteCategory() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const response = await categoryApi.deleteCategory(id);
      if (!response.success) {
        throw new Error(response.message || "Failed to delete category");
      }
      return response;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["categories"] });
    },
  });
}

// ============================================
// Order Hooks
// ============================================

export function useOrders(filters?: {
  status?: OrderStatus;
  email?: string;
  limit?: number;
}) {
  return useQuery({
    queryKey: ["orders", filters],
    queryFn: async () => {
      const response = await orderApi.getOrders(filters);
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch orders");
      }
      return response.data as Order[];
    },
  });
}

export function useOrderStats() {
  return useQuery({
    queryKey: ["order-stats"],
    queryFn: async () => {
      const response = await orderApi.getStats();
      if (!response.success) {
        throw new Error(response.message || "Failed to fetch order stats");
      }
      return response.data as {
        total: number;
        today: number;
        revenue: number;
        byStatus: Record<string, number>;
      };
    },
  });
}

export function useOrder(id: string) {
  return useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const response = await orderApi.getOrder(id);
      if (!response.success) {
        throw new Error(response.message || "Order not found");
      }
      return response.data as Order;
    },
    enabled: !!id,
  });
}

export function useOrderByNumber(orderNumber: string) {
  return useQuery({
    queryKey: ["order", "number", orderNumber],
    queryFn: async () => {
      const response = await orderApi.getOrderByNumber(orderNumber);
      if (!response.success) {
        throw new Error(response.message || "Order not found");
      }
      return response.data as Order;
    },
    enabled: !!orderNumber,
  });
}

export function useCreateOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (
      orderData: Parameters<typeof orderApi.createOrder>[0],
    ) => {
      const response = await orderApi.createOrder(orderData);
      if (!response.success) {
        throw new Error(response.message || "Failed to create order");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
    },
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: OrderStatus }) => {
      const response = await orderApi.updateStatus(id, status);
      if (!response.success) {
        throw new Error(response.message || "Failed to update order status");
      }
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["orders"] });
      queryClient.invalidateQueries({ queryKey: ["order-stats"] });
    },
  });
}
