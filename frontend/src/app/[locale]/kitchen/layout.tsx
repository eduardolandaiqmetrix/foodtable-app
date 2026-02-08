"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/authStore";
import { PermissionGate } from "@/components/PermissionGate";
import { Permission } from "@/lib/permissions";
import { usePermissions } from "@/hooks/usePermissions";
import AppLayout from "@/components/AppLayout";
import {
  NotificationCenter,
  StackedNotification,
} from "@/components/NotificationCenter";
import { Box, CircularProgress, Alert, Stack, Typography } from "@mui/material";
import {
  Restaurant as KitchenIcon,
  History as HistoryIcon,
} from "@mui/icons-material";

export default function KitchenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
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
      } else if (!hasPermission(Permission.VIEW_KITCHEN)) {
        router.push("/admin");
      }
    }
  }, [user, router, hasHydrated, hasPermission]);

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
  // Check permission
  if (!hasPermission(Permission.VIEW_KITCHEN)) {
    return (
      <Box
        sx={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          p: 3,
        }}
      >
        <Alert severity="error">
          You do not have permission to access the kitchen dashboard.
        </Alert>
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
      href: "/kitchen",
      label: "Kitchen Display",
      icon: <KitchenIcon />,
    },
    {
      href: "/kitchen/previous-orders",
      label: "Previous Orders",
      icon: <HistoryIcon />,
    },
  ];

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
    <Box>
      <AppLayout
        title={user.restaurant?.name || "Kitchen"}
        userName={[user.name, user.middleName, user.lastName]
          .filter(Boolean)
          .join(" ")}
        userRole={user.role}
        navLinks={navLinks}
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
              onClose={() =>
                setNotifications((prev) =>
                  prev.filter((n) => n.id !== notification.id),
                )
              }
              sx={{
                boxShadow: 3,
                "& .MuiAlert-message": { width: "100%" },
              }}
            >
              <Stack spacing={0.5}>
                <Typography
                  variant="subtitle2"
                  fontWeight="bold"
                >
                  {style.icon} {style.title}
                </Typography>
                <Typography variant="body2">{notification.message}</Typography>
                <Typography
                  variant="caption"
                  color="text.secondary"
                >
                  {new Date(notification.timestamp).toLocaleTimeString()}
                </Typography>
              </Stack>
            </Alert>
          );
        })}
      </Stack>
    </Box>
  );
}
