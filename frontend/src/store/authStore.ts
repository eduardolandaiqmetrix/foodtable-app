import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { Permission } from "@/lib/permissions";

interface User {
  id: string;
  email: string;
  name: string;
  middleName?: string;
  lastName?: string;
  role: string;
  restaurantId: string | null;
  permissions?: Permission[];
  restaurant?: {
    id: string;
    name: string;
    slug: string;
  };
}

interface AuthStore {
  user: User | null;
  token: string | null;
  _hasHydrated: boolean;
  setHasHydrated: (state: boolean) => void;
  setAuth: (user: User, token: string) => void;
  logout: () => void;
  isAuthenticated: () => boolean;
  isSuperAdmin: () => boolean;
  hasPermission: (permission: Permission) => boolean;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      _hasHydrated: false,

      setHasHydrated: (state) => {
        set({ _hasHydrated: state });
      },

      setAuth: (user, token) => {
        set({ user, token });
        if (typeof window !== "undefined") {
          localStorage.setItem("auth_token", token);
        }
      },

      logout: () => {
        set({ user: null, token: null });
        if (typeof window !== "undefined") {
          localStorage.removeItem("auth_token");
        }
      },

      isAuthenticated: () => {
        return !!get().token;
      },

      isSuperAdmin: () => {
        const user = get().user;
        return user?.role === "SUPER_ADMIN";
      },

      hasPermission: (permission: Permission) => {
        const user = get().user;
        // Super admins have all permissions
        if (user?.role === "SUPER_ADMIN") return true;
        // Check if user has the specific permission
        return user?.permissions?.includes(permission) || false;
      },
    }),
    {
      name: "auth-storage",
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        state?.setHasHydrated(true);
      },
    },
  ),
);

// Export as useAuth (convenient alias)
export const useAuth = useAuthStore;
