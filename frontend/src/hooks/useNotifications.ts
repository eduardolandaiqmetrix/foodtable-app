"use client";

import { useEffect, useRef } from "react";
import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/store/authStore";
import { Permission } from "@/lib/permissions";

interface NotificationHandlers {
  onOrderCreated?: (order: any) => void;
  onOrderUpdated?: (order: any) => void;
  onOrderClosed?: (order: any) => void;
  onOrderCancelled?: (order: any) => void;
  onOrderPaid?: (order: any) => void;
  onStaffCalled?: (data: {
    tableId: string;
    tableNumber: number | string;
    timestamp: Date;
  }) => void;
  onPaymentReceived?: (data: {
    orderId: string;
    orderIds?: string[];
    tableNumber: number | string;
    amount: number;
    timestamp: Date;
  }) => void;
  onKitchenStatusChange?: (data: {
    orderId: string;
    status: string;
    tableNumber: number | string;
    timestamp: Date;
  }) => void;
}

/**
 * Hook to manage real-time notifications based on user permissions
 * Automatically subscribes to notification events based on user's permissions
 */
export function useNotifications(handlers: NotificationHandlers) {
  const socketRef = useRef<Socket | null>(null);
  const user = useAuthStore((state) => state.user);
  const handlersRef = useRef(handlers);

  // Update handlers ref when they change
  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  useEffect(() => {
    console.log("[useNotifications] Effect running. User data:", {
      user,
      hasRestaurantId: !!user?.restaurantId,
      hasUserId: !!user?.id,
    });

    if (!user?.restaurantId || !user?.id) {
      console.log("[useNotifications] Exiting early - missing user data");
      return;
    }

    console.log("[useNotifications] Initializing for user:", {
      userId: user.id,
      restaurantId: user.restaurantId,
      permissions: user.permissions,
    });

    // Connect to WebSocket
    const socket = io(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}/kitchen`,
      {
        transports: ["websocket"],
        reconnection: true,
      },
    );

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("[useNotifications] Connected to notification service");
      console.log("[useNotifications] User permissions:", user.permissions);

      // Join user-specific room for permission-based notifications
      socket.emit("joinUser", user.id);
      console.log("[useNotifications] Joined user room: user:" + user.id);

      // Also join restaurant room for backward compatibility
      socket.emit("join", `restaurant:${user.restaurantId}`);
      console.log(
        "[useNotifications] Joined restaurant room: restaurant:" +
          user.restaurantId,
      );
    });

    // Set up event listeners based on user permissions
    const hasOrderCreatedPerm = user.permissions?.includes(
      Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
    );
    const hasOrderReadyPerm = user.permissions?.includes(
      Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
    );
    const hasOrderCancelledPerm = user.permissions?.includes(
      Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
    );
    const hasOrderPaidPerm = user.permissions?.includes(
      Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
    );
    const hasStaffCallPerm = user.permissions?.includes(
      Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS,
    );

    console.log("[useNotifications] Permission check:", {
      RECEIVE_ORDER_CREATED_NOTIFICATIONS: hasOrderCreatedPerm,
      RECEIVE_ORDER_READY_NOTIFICATIONS: hasOrderReadyPerm,
      RECEIVE_ORDER_CANCELLED_NOTIFICATIONS: hasOrderCancelledPerm,
      RECEIVE_ORDER_PAID_NOTIFICATIONS: hasOrderPaidPerm,
      RECEIVE_STAFF_CALL_NOTIFICATIONS: hasStaffCallPerm,
    });

    if (hasOrderCreatedPerm) {
      console.log("[useNotifications] Subscribing to order.created");
      socket.off("order.created");
      socket.on("order.created", (order: any) => {
        console.log("[useNotifications] Received order.created:", order);
        handlersRef.current.onOrderCreated?.(order);
      });
    }

    if (
      hasOrderCreatedPerm ||
      hasOrderReadyPerm ||
      hasOrderCancelledPerm ||
      hasOrderPaidPerm
    ) {
      console.log("[useNotifications] Subscribing to order.updated");
      socket.off("order.updated");
      socket.on("order.updated", (order: any) => {
        console.log("[useNotifications] Received order.updated:", order);
        handlersRef.current.onOrderUpdated?.(order);
      });
    }

    if (hasOrderCancelledPerm) {
      console.log("[useNotifications] Subscribing to order.cancelled");
      socket.off("order.cancelled");
      socket.on("order.cancelled", (order: any) => {
        console.log("[useNotifications] Received order.cancelled:", order);
        handlersRef.current.onOrderCancelled?.(order);
      });
    }

    if (hasOrderPaidPerm) {
      console.log("[useNotifications] Subscribing to order.paid");
      socket.off("order.paid");
      socket.on("order.paid", (order: any) => {
        console.log("[useNotifications] Received order.paid:", order);
        handlersRef.current.onOrderPaid?.(order);
      });
    }

    if (
      hasOrderCreatedPerm ||
      hasOrderReadyPerm ||
      hasOrderCancelledPerm ||
      hasOrderPaidPerm
    ) {
      console.log("[useNotifications] Subscribing to order.closed");
      socket.off("order.closed");
      socket.on("order.closed", (order: any) => {
        console.log("[useNotifications] Received order.closed:", order);
        handlersRef.current.onOrderClosed?.(order);
      });
    }

    if (hasStaffCallPerm) {
      console.log("[useNotifications] Subscribing to staff.called");
      socket.off("staff.called");
      socket.on("staff.called", (data: any) => {
        console.log("[useNotifications] Received staff.called:", data);
        handlersRef.current.onStaffCalled?.(data);
      });
    }

    if (hasOrderPaidPerm) {
      console.log("[useNotifications] Subscribing to payment.received");
      // Remove any existing listeners to prevent duplicates
      socket.off("payment.received");
      socket.on("payment.received", (data: any) => {
        console.log("[useNotifications] Received payment.received:", {
          data,
          socketId: socket.id,
          timestamp: new Date().toISOString(),
          callStack: new Error().stack,
        });
        handlersRef.current.onPaymentReceived?.(data);
      });
    }

    if (hasOrderReadyPerm) {
      console.log("[useNotifications] Subscribing to kitchen.status");
      socket.off("kitchen.status");
      socket.on("kitchen.status", (data: any) => {
        console.log("[useNotifications] Received kitchen.status:", data);
        handlersRef.current.onKitchenStatusChange?.(data);
      });
    }

    socket.on("disconnect", () => {
      console.log("Disconnected from notification service");
    });

    // Cleanup on unmount
    return () => {
      socket.disconnect();
    };
  }, [user?.restaurantId, user?.id, user?.permissions]);

  return socketRef.current;
}
