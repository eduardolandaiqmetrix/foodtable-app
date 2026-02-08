"use client";

import { useNotifications } from "@/hooks/useNotifications";
import { useEffect, useRef, useCallback } from "react";

export interface StackedNotification {
  id: string;
  type: "staff" | "payment" | "order" | "kitchen" | "cancelled";
  message: string;
  timestamp: Date;
  tableNumber?: number;
  orderNumber?: string;
  orderId?: string;
}

interface NotificationCenterProps {
  onNotification: (notification: StackedNotification) => void;
}

export function NotificationCenter({
  onNotification,
}: NotificationCenterProps) {
  const audioContextRef = useRef<AudioContext | null>(null);
  const notificationPermissionRef = useRef<NotificationPermission>("default");

  // Function to play notification sound
  const playNotificationSound = useCallback(() => {
    try {
      const AudioContext =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!audioContextRef.current) {
        audioContextRef.current = new AudioContext();
      }

      const ctx = audioContextRef.current;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      oscillator.frequency.value = 800;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);

      oscillator.start(ctx.currentTime);
      oscillator.stop(ctx.currentTime + 0.5);

      setTimeout(() => {
        const oscillator2 = ctx.createOscillator();
        const gainNode2 = ctx.createGain();

        oscillator2.connect(gainNode2);
        gainNode2.connect(ctx.destination);

        oscillator2.frequency.value = 600;
        oscillator2.type = "sine";

        gainNode2.gain.setValueAtTime(0.3, ctx.currentTime);
        gainNode2.gain.exponentialRampToValueAtTime(
          0.01,
          ctx.currentTime + 0.5,
        );

        oscillator2.start(ctx.currentTime);
        oscillator2.stop(ctx.currentTime + 0.5);
      }, 100);
    } catch (error) {
      console.error("Error playing notification sound:", error);
    }
  }, []);

  // Function to show browser notification
  const showBrowserNotification = useCallback(
    (notification: StackedNotification) => {
      if (notificationPermissionRef.current !== "granted") return;

      const typeLabels = {
        staff: "🔔 Staff Called",
        payment: "💳 Payment Received",
        order: "🍽️ New Order",
        kitchen: "👨‍🍳 Kitchen Update",
        cancelled: "❌ Order Cancelled",
      };

      try {
        new Notification(typeLabels[notification.type], {
          body: notification.message,
          icon: "/icon.png",
          badge: "/badge.png",
          tag: notification.id,
        });
      } catch (error) {
        console.error("Error showing browser notification:", error);
      }
    },
    [],
  );

  // Request notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission().then((permission) => {
        notificationPermissionRef.current = permission;
      });
    } else if ("Notification" in window) {
      notificationPermissionRef.current = Notification.permission;
    }
  }, []);

  // Handle staff called event
  const handleStaffCalled = useCallback(
    (data: {
      tableId: string;
      tableNumber: number | string;
      timestamp: Date;
    }) => {
      const notification: StackedNotification = {
        id: `staff-${data.tableId}-${Date.now()}`,
        type: "staff",
        message: `Table ${data.tableNumber} needs assistance`,
        timestamp: data.timestamp,
        tableNumber:
          typeof data.tableNumber === "string"
            ? parseInt(data.tableNumber)
            : data.tableNumber,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle payment received event
  const handlePaymentReceived = useCallback(
    (data: {
      orderId: string;
      orderIds?: string[];
      tableNumber: number | string;
      amount: number;
      timestamp: Date;
    }) => {
      const notification: StackedNotification = {
        id: `payment-${data.orderId}-${Date.now()}`,
        type: "payment",
        message: `Payment received - $${data.amount.toFixed(2)} (Table ${data.tableNumber})`,
        timestamp: data.timestamp,
        tableNumber:
          typeof data.tableNumber === "string"
            ? parseInt(data.tableNumber)
            : data.tableNumber,
        orderId: data.orderId,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle order created event
  const handleOrderCreated = useCallback(
    (data: any) => {
      const notification: StackedNotification = {
        id: `order-${data.id}-${Date.now()}`,
        type: "order",
        message: `New order #${data.id} from Table ${data.table?.tableNumber || "undefined"}`,
        timestamp: new Date(data.createdAt || Date.now()),
        tableNumber: data.table?.tableNumber,
        orderNumber: data.id,
        orderId: data.id,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle order updated event
  const handleOrderUpdated = useCallback(
    (data: any) => {
      const notification: StackedNotification = {
        id: `order-update-${data.id}-${Date.now()}`,
        type: "order",
        message: `Order #${data.id} updated (Table ${data.table?.tableNumber || "undefined"})`,
        timestamp: new Date(data.updatedAt || Date.now()),
        tableNumber: data.table?.tableNumber,
        orderNumber: data.id,
        orderId: data.id,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle kitchen status change event
  const handleKitchenStatusChange = useCallback(
    (data: {
      orderId: string;
      status: string;
      tableNumber: number | string;
      timestamp: Date;
    }) => {
      const statusMessages = {
        PENDING: "is pending",
        PREPARING: "is being prepared",
        READY: "is ready for pickup",
        DELIVERED: "has been delivered",
        PAID: "has been paid",
      };

      const notification: StackedNotification = {
        id: `kitchen-${data.orderId}-${Date.now()}`,
        type: "kitchen",
        message: `Order from Table ${data.tableNumber} ${statusMessages[data.status as keyof typeof statusMessages] || "status updated"}`,
        timestamp: data.timestamp,
        tableNumber:
          typeof data.tableNumber === "string"
            ? parseInt(data.tableNumber)
            : data.tableNumber,
        orderId: data.orderId,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle order cancelled event
  const handleOrderCancelled = useCallback(
    (data: any) => {
      const notification: StackedNotification = {
        id: `order-cancelled-${data.id}-${Date.now()}`,
        type: "cancelled",
        message: `Order #${data.id} cancelled (Table ${data.table?.tableNumber || "undefined"})`,
        timestamp: new Date(data.updatedAt || Date.now()),
        tableNumber: data.table?.tableNumber,
        orderNumber: data.id,
        orderId: data.id,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Handle order paid event
  const handleOrderPaid = useCallback(
    (data: any) => {
      const notification: StackedNotification = {
        id: `order-paid-${data.id}-${Date.now()}`,
        type: "payment",
        message: `Order #${data.id} paid (Table ${data.table?.tableNumber || "undefined"})`,
        timestamp: new Date(data.updatedAt || Date.now()),
        tableNumber: data.table?.tableNumber,
        orderNumber: data.id,
        orderId: data.id,
      };

      playNotificationSound();
      showBrowserNotification(notification);
      onNotification(notification);
    },
    [onNotification, playNotificationSound, showBrowserNotification],
  );

  // Subscribe to notification events using the useNotifications hook
  useNotifications({
    onStaffCalled: handleStaffCalled,
    onPaymentReceived: handlePaymentReceived,
    onOrderCreated: handleOrderCreated,
    onOrderUpdated: handleOrderUpdated,
    onOrderCancelled: handleOrderCancelled,
    onOrderPaid: handleOrderPaid,
    onKitchenStatusChange: handleKitchenStatusChange,
  });

  return null;
}
