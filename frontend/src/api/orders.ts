import { apiClient } from "./client";
import type {
  Order,
  OrderStatus,
  Customer,
  Address,
  OrderItem,
} from "../types";

interface CreateOrderData {
  customer: Customer;
  shippingAddress: Address;
  billingAddress: Address;
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: string;
}

interface OrderStats {
  total: number;
  today: number;
  revenue: number;
  byStatus: Record<string, number>;
}

export const orderApi = {
  /**
   * Get all orders (admin only)
   */
  async getOrders(filters?: {
    status?: OrderStatus;
    email?: string;
    limit?: number;
  }) {
    const params = new URLSearchParams();

    if (filters?.status) params.append("status", filters.status);
    if (filters?.email) params.append("email", filters.email);
    if (filters?.limit) params.append("limit", String(filters.limit));

    const queryString = params.toString();
    const endpoint = `/api/orders${queryString ? `?${queryString}` : ""}`;

    return apiClient.get<Order[]>(endpoint);
  },

  /**
   * Get order statistics (admin only)
   */
  async getStats() {
    return apiClient.get<OrderStats>("/api/orders/stats");
  },

  /**
   * Get an order by ID (admin only)
   */
  async getOrder(id: string) {
    return apiClient.get<Order>(`/api/orders/${id}`);
  },

  /**
   * Get an order by order number (public - for order tracking)
   */
  async getOrderByNumber(orderNumber: string) {
    return apiClient.get<Order>(`/api/orders/number/${orderNumber}`);
  },

  /**
   * Create a new order (public - guest checkout)
   */
  async createOrder(orderData: CreateOrderData) {
    return apiClient.post<Order>("/api/orders", orderData);
  },

  /**
   * Update order status (admin only)
   */
  async updateStatus(id: string, status: OrderStatus) {
    return apiClient.patch<Order>(`/api/orders/${id}/status`, { status });
  },

  /**
   * Get order events/history (admin only)
   */
  async getOrderEvents(id: string) {
    return apiClient.get<
      Array<{
        id: number;
        event_type: string;
        old_status: string | null;
        new_status: string;
        created_at: string;
      }>
    >(`/api/orders/${id}/events`);
  },
};
