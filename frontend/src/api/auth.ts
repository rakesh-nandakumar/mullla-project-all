import { apiClient } from "./client";

interface LoginResponse {
  token: string;
  user: {
    id: number;
    email: string;
    name: string;
    role: string;
  };
}

interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: string;
}

export const authApi = {
  /**
   * Login admin user
   */
  async login(email: string, password: string) {
    const response = await apiClient.post<LoginResponse>("/api/auth/login", {
      email,
      password,
    });

    if (response.success && response.data) {
      localStorage.setItem("adminToken", response.data.token);
      localStorage.setItem("adminUser", JSON.stringify(response.data.user));
    }

    return response;
  },

  /**
   * Logout admin user
   */
  logout() {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
  },

  /**
   * Get current admin profile
   */
  async getProfile() {
    return apiClient.get<AdminUser>("/api/auth/me");
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!localStorage.getItem("adminToken");
  },

  /**
   * Get stored user
   */
  getStoredUser(): AdminUser | null {
    const stored = localStorage.getItem("adminUser");
    return stored ? JSON.parse(stored) : null;
  },

  /**
   * Change password
   */
  async changePassword(currentPassword: string, newPassword: string) {
    return apiClient.post("/api/auth/change-password", {
      currentPassword,
      newPassword,
    });
  },
};
