import { useState, useEffect, useCallback } from "react";
import { orderApi } from "../api";
import type { Order, OrderStatus } from "../types";

// Fallback to local data if API is unavailable
import ordersData from "../data/orders.json";

/**
 * Hook to fetch orders from API (admin only)
 */
export function useOrders(filters?: { status?: OrderStatus }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const response = await orderApi.getOrders(filters);

      if (response.success && response.data) {
        setOrders(response.data);
      } else {
        // Fallback to local data
        console.warn("API unavailable, using local data");
        let localOrders = ordersData as Order[];

        if (filters?.status) {
          localOrders = localOrders.filter((o) => o.status === filters.status);
        }

        setOrders(localOrders);
      }
    } catch (err) {
      console.error("Error fetching orders:", err);
      setOrders(ordersData as Order[]);
      setError("Using offline data");
    } finally {
      setLoading(false);
    }
  }, [filters?.status]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  return { orders, loading, error, refetch: fetchOrders };
}

/**
 * Hook to fetch order statistics (admin only)
 */
export function useOrderStats() {
  const [stats, setStats] = useState<{
    total: number;
    today: number;
    revenue: number;
    byStatus: Record<string, number>;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      setError(null);

      try {
        const response = await orderApi.getStats();

        if (response.success && response.data) {
          setStats(response.data);
        } else {
          // Calculate from local data
          const localOrders = ordersData as Order[];
          const byStatus: Record<string, number> = {};

          localOrders.forEach((order) => {
            byStatus[order.status] = (byStatus[order.status] || 0) + 1;
          });

          setStats({
            total: localOrders.length,
            today: 0,
            revenue: localOrders.reduce((sum, o) => sum + o.total, 0),
            byStatus,
          });
        }
      } catch (err) {
        console.error("Error fetching stats:", err);
        setError("Failed to load statistics");
      } finally {
        setLoading(false);
      }
    }

    fetchStats();
  }, []);

  return { stats, loading, error };
}

/**
 * Hook to update order status
 */
export function useUpdateOrderStatus() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      setLoading(true);
      setError(null);

      try {
        const response = await orderApi.updateStatus(orderId, status);

        if (!response.success) {
          throw new Error(response.message || "Failed to update status");
        }

        return response.data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to update status";
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { updateStatus, loading, error };
}

/**
 * Hook to create an order
 */
export function useCreateOrder() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createOrder = useCallback(
    async (orderData: Parameters<typeof orderApi.createOrder>[0]) => {
      setLoading(true);
      setError(null);

      try {
        const response = await orderApi.createOrder(orderData);

        if (!response.success) {
          throw new Error(response.message || "Failed to create order");
        }

        return response.data;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : "Failed to create order";
        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { createOrder, loading, error };
}
