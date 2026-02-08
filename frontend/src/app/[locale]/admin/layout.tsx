"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { useTranslations } from "next-intl";
import { usePermissions } from "@/hooks/usePermissions";
import { Permission } from "@/lib/permissions";
import {
  NotificationCenter,
  StackedNotification,
} from "@/components/NotificationCenter";
import AppLayout from "@/components/AppLayout";
import {
  Box,
  CircularProgress,
  Stack,
  Alert,
  Snackbar,
  Typography,
} from "@mui/material";
import {
  Dashboard as DashboardIcon,
  Category as CategoryIcon,
  Restaurant as RestaurantIcon,
  List as ListIcon,
  AttachMoney as MoneyIcon,
  TableRestaurant as TableIcon,
  People as PeopleIcon,
  Lock as LockIcon,
  Settings as SettingsIcon,
  History as HistoryIcon,
  Assessment as AssessmentIcon,
  Label as LabelIcon,
  GridOn as GridOnIcon,
  Palette as PaletteIcon,
} from "@mui/icons-material";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const hasHydrated = useAuthStore((state) => state._hasHydrated);
  const { hasPermission } = usePermissions();
  const [isChecking, setIsChecking] = useState(true);
  const [notifications, setNotifications] = useState<StackedNotification[]>([]);

  useEffect(() => {
    // Wait for hydration before checking auth
    if (hasHydrated) {
      setIsChecking(false);
      if (!user) {
        router.push("/login");
      }
    }
  }, [user, router, hasHydrated]);

  // Show loading while waiting for hydration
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

  if (!user) {
    return null;
  }

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const navLinks = [
    {
      href: "/admin",
      label: t("dashboard"),
      permission: Permission.VIEW_RESTAURANT,
      icon: <DashboardIcon />,
    },
    {
      href: "/admin/categories",
      label: t("categories"),
      permission: Permission.VIEW_MENU_CATEGORIES,
      icon: <CategoryIcon />,
    },
    {
      href: "/admin/menu",
      label: t("menuItems"),
      permission: Permission.VIEW_MENU_ITEMS,
      icon: <RestaurantIcon />,
    },
    {
      href: "/admin/sub-items",
      label: "Sub-Items",
      permission: Permission.VIEW_SUB_MENU_ITEMS,
      icon: <ListIcon />,
    },
    {
      href: "/admin/menu-types",
      label: "Menu Types",
      permission: Permission.VIEW_MENU_ITEMS,
      icon: <LabelIcon />,
    },
    {
      href: "/admin/taxes",
      label: "Taxes",
      permission: Permission.VIEW_TAXES,
      icon: <MoneyIcon />,
    },
    {
      href: "/admin/fees",
      label: "Fees",
      permission: Permission.VIEW_TAXES,
      icon: <MoneyIcon />,
    },
    {
      href: "/admin/tables",
      label: t("tables"),
      permission: Permission.VIEW_TABLES,
      icon: <TableIcon />,
    },
    {
      href: "/admin/table-layout",
      label: "Table Layout",
      permission: Permission.EDIT_TABLE,
      icon: <GridOnIcon />,
    },
    {
      href: "/admin/users",
      label: t("users"),
      permission: Permission.VIEW_USERS,
      icon: <PeopleIcon />,
    },
    {
      href: "/admin/kitchen",
      label: "Kitchen",
      permission: Permission.VIEW_KITCHEN,
      icon: <RestaurantIcon />,
    },
    {
      href: "/admin/kitchen/previous-orders",
      label: "Kitchen History",
      permission: Permission.VIEW_KITCHEN,
      icon: <HistoryIcon />,
    },
    {
      href: "/admin/permissions",
      label: "Permissions",
      permission: Permission.MANAGE_PERMISSIONS,
      icon: <LockIcon />,
    },
    {
      href: "/admin/settings",
      label: t("settings"),
      permission: Permission.EDIT_SETTINGS,
      icon: <SettingsIcon />,
    },
    {
      href: "/admin/theme-settings",
      label: "Theme Settings",
      permission: Permission.EDIT_THEME,
      icon: <PaletteIcon />,
    },
    {
      href: "/admin/previous-orders",
      label: "Previous Orders",
      permission: Permission.VIEW_ORDERS,
      icon: <HistoryIcon />,
    },
    {
      href: "/admin/reports",
      label: "Reports",
      permission: Permission.VIEW_ANALYTICS,
      icon: <AssessmentIcon />,
    },
  ];

  // Filter navigation links based on user permissions
  const visibleNavLinks = navLinks.filter((link) => {
    if (!link.permission) return true;
    return hasPermission(link.permission);
  });

  const getNotificationStyle = (type: string) => {
    switch (type) {
      case "staff":
        return {
          severity: "info" as const,
          icon: "🔔",
          title: "Staff Called",
        };
      case "payment":
        return {
          severity: "success" as const,
          icon: "💳",
          title: "Payment Received",
        };
      case "order":
        return {
          severity: "info" as const,
          icon: "🍽️",
          title: "New Order",
        };
      case "cancelled":
        return {
          severity: "error" as const,
          icon: "❌",
          title: "Order Cancelled",
        };
      case "kitchen":
        return {
          severity: "warning" as const,
          icon: "👨‍🍳",
          title: "Kitchen Update",
        };
      default:
        return {
          severity: "info" as const,
          icon: "📢",
          title: "Notification",
        };
    }
  };

  return (
    <>
      <AppLayout
        title={user.restaurant?.name || "Admin"}
        userName={[user.name, user.middleName, user.lastName]
          .filter(Boolean)
          .join(" ")}
        userRole={user.role}
        navLinks={visibleNavLinks}
        onLogout={handleLogout}
      >
        {children}
      </AppLayout>

      {/* Hidden NotificationCenter */}
      <NotificationCenter
        onNotification={(notification) =>
          setNotifications((prev) => [...prev, notification])
        }
      />

      {/* Notification Snackbars */}
      <Stack
        spacing={2}
        sx={{
          position: "fixed",
          top: 16,
          right: 16,
          zIndex: 9999,
          maxWidth: 400,
        }}
      >
        {notifications.map((notification) => {
          const style = getNotificationStyle(notification.type);
          return (
            <Alert
              key={notification.id}
              severity={style.severity}
              variant="filled"
              onClose={() =>
                setNotifications((prev) =>
                  prev.filter((n) => n.id !== notification.id),
                )
              }
              sx={{
                boxShadow: 4,
                "& .MuiAlert-message": { width: "100%" },
              }}
            >
              <Stack spacing={0.5}>
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                  sx={{ color: "inherit" }}
                >
                  {style.icon} {style.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ color: "inherit" }}
                >
                  {notification.message}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ color: "rgba(255, 255, 255, 0.8)" }}
                >
                  {new Date(notification.timestamp).toLocaleTimeString()}
                </Typography>
              </Stack>
            </Alert>
          );
        })}
      </Stack>
    </>
  );
}
