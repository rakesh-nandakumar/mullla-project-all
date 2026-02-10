import {
  Package,
  FolderTree,
  ShoppingCart,
  DollarSign,
  Loader2,
} from "lucide-react";
import {
  useProducts,
  useOrders,
  useCategories,
  useOrderStats,
} from "@/hooks/useApi";

export default function AdminDashboard() {
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: orders = [], isLoading: ordersLoading } = useOrders();
  const { data: categories = [], isLoading: categoriesLoading } =
    useCategories();
  const { data: orderStats } = useOrderStats();

  const isLoading = productsLoading || ordersLoading || categoriesLoading;

  const totalRevenue =
    orderStats?.revenue ||
    orders.reduce((sum, order) => sum + (order.total || 0), 0);
  const pendingOrders =
    orderStats?.byStatus?.pending ||
    orders.filter((o) => o.status === "pending").length;
  const activeProducts = products.filter((p) => p.enabled).length;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(price);
  };

  const statsCards = [
    {
      label: "Total Revenue",
      value: formatPrice(totalRevenue),
      icon: DollarSign,
      color: "bg-status-approved/10 text-status-approved",
    },
    {
      label: "Pending Orders",
      value: pendingOrders,
      icon: ShoppingCart,
      color: "bg-status-pending/10 text-status-pending",
    },
    {
      label: "Active Products",
      value: activeProducts,
      icon: Package,
      color: "bg-status-dispatched/10 text-status-dispatched",
    },
    {
      label: "Categories",
      value: categories.length,
      icon: FolderTree,
      color: "bg-accent/10 text-accent",
    },
  ];

  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl md:text-3xl font-semibold">
          Dashboard
        </h1>
        <p className="text-muted-foreground mt-1">
          Welcome back! Here's what's happening.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className="bg-card rounded-lg p-4 md:p-6 shadow-soft animate-fade-up"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <div
                className={`w-10 h-10 rounded-lg ${stat.color} flex items-center justify-center mb-3`}
              >
                <Icon className="h-5 w-5" />
              </div>
              <p className="text-2xl md:text-3xl font-semibold">{stat.value}</p>
              <p className="text-sm text-muted-foreground">{stat.label}</p>
            </div>
          );
        })}
      </div>

      {/* Recent Orders */}
      <div className="bg-card rounded-lg shadow-soft">
        <div className="p-4 md:p-6 border-b border-border">
          <h2 className="font-display text-lg font-semibold">Recent Orders</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="text-left text-sm text-muted-foreground border-b border-border">
                <th className="px-4 md:px-6 py-3 font-medium">Order</th>
                <th className="px-4 md:px-6 py-3 font-medium">Customer</th>
                <th className="px-4 md:px-6 py-3 font-medium hidden md:table-cell">
                  Date
                </th>
                <th className="px-4 md:px-6 py-3 font-medium">Status</th>
                <th className="px-4 md:px-6 py-3 font-medium text-right">
                  Total
                </th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order) => (
                <tr
                  key={order.id}
                  className="border-b border-border last:border-0"
                >
                  <td className="px-4 md:px-6 py-4 font-medium">
                    {order.orderNumber}
                  </td>
                  <td className="px-4 md:px-6 py-4">{order.customer.name}</td>
                  <td className="px-4 md:px-6 py-4 text-muted-foreground hidden md:table-cell">
                    {new Date(order.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 md:px-6 py-4">
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-medium rounded-full capitalize ${
                        order.status === "pending"
                          ? "bg-status-pending/10 text-status-pending"
                          : order.status === "approved"
                            ? "bg-status-approved/10 text-status-approved"
                            : order.status === "dispatched"
                              ? "bg-status-dispatched/10 text-status-dispatched"
                              : order.status === "delivered"
                                ? "bg-status-delivered/10 text-status-delivered"
                                : "bg-status-cancelled/10 text-status-cancelled"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td className="px-4 md:px-6 py-4 text-right font-medium">
                    {formatPrice(order.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
