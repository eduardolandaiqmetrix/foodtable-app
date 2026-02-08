"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useTranslations } from "next-intl";
import AppLayout from "@/components/AppLayout";
import { Box, CircularProgress } from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Business as BusinessIcon,
  People as PeopleIcon,
  Lock as LockIcon,
} from "@mui/icons-material";

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("superAdmin");
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    if (hasHydrated) {
      setIsChecking(false);
      if (!user || user.role !== "SUPER_ADMIN") {
        router.push("/login");
      }
    }
  }, [user, router, hasHydrated]);

  if (isChecking || !hasHydrated) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!user || user.role !== "SUPER_ADMIN") {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const navLinks = [
    {
      href: "/super-admin",
      label: t("dashboard"),
      icon: <DashboardIcon />,
    },
    {
      href: "/super-admin/restaurants",
      label: t("restaurants"),
      icon: <BusinessIcon />,
    },
    {
      href: "/super-admin/users",
      label: t("users"),
      icon: <PeopleIcon />,
    },
    {
      href: "/super-admin/permissions",
      label: t("permissions"),
      icon: <LockIcon />,
    },
  ];

  return (
    <AppLayout
      title="🌟 Super Admin"
      userName={[user.name, user.middleName, user.lastName]
        .filter(Boolean)
        .join(" ")}
      userRole={user.role}
      navLinks={navLinks}
      onLogout={handleLogout}
    >
      {children}
    </AppLayout>
  );
}
