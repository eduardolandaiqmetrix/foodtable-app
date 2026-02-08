"use client";

import { useAuth } from "@/store/authStore";
import { Permission } from "@/lib/permissions";

export function usePermissions() {
  const user = useAuth((state) => state.user);

  const hasPermission = (permission: Permission): boolean => {
    if (!user) return false;

    // Super admins have all permissions
    if (user.role === "SUPER_ADMIN") return true;

    // Check if user has the specific permission
    return user.permissions?.includes(permission) || false;
  };

  const hasAnyPermission = (...permissions: Permission[]): boolean => {
    return permissions.some((permission) => hasPermission(permission));
  };

  const hasAllPermissions = (...permissions: Permission[]): boolean => {
    return permissions.every((permission) => hasPermission(permission));
  };

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    permissions: user?.permissions || [],
    role: user?.role,
  };
}
