# Notification Permissions Integration

This document explains how the notification permission system works and how to use it.

## Overview

The system now supports permission-based notifications, allowing fine-grained control over which users receive different types of real-time notifications:

- **RECEIVE_STAFF_CALL_NOTIFICATIONS** - For staff call/help requests from customers
- **RECEIVE_PAYMENT_NOTIFICATIONS** - For payment completion alerts
- **RECEIVE_ORDER_NOTIFICATIONS** - For new orders and order updates
- **RECEIVE_KITCHEN_NOTIFICATIONS** - For kitchen status changes (preparing, ready, etc.)

## Architecture

### Backend Components

#### 1. NotificationService (`backend/src/order/notification.service.ts`)

Manages permission checking and user room assignment:

- `getUsersWithPermission()` - Gets all users with a specific permission
- `getPermissionBasedRooms()` - Returns socket room names for users with permission
- `userHasPermission()` - Checks if a user has a specific permission

#### 2. OrderGateway (`backend/src/order/order.gateway.ts`)

Enhanced WebSocket gateway with permission-based broadcasting:

- Supports user-specific rooms (`user:{userId}`)
- Each notification method checks permissions before emitting
- Methods:
  - `emitOrderCreated()` - RECEIVE_ORDER_NOTIFICATIONS
  - `emitOrderUpdated()` - RECEIVE_ORDER_NOTIFICATIONS
  - `emitStaffCalled()` - RECEIVE_STAFF_CALL_NOTIFICATIONS
  - `emitPaymentReceived()` - RECEIVE_PAYMENT_NOTIFICATIONS
  - `emitKitchenStatusChange()` - RECEIVE_KITCHEN_NOTIFICATIONS

#### 3. Payment Notifications

Updated `PaymentService` to emit notifications when:

- Single payment confirmed (`confirmPayment()`)
- Bulk payment confirmed (`confirmBulkPayment()`)
- Cash payment recorded (`markCashPayment()`)
- Bulk cash payment recorded (`markCashBulkPayment()`)

#### 4. Kitchen Notifications

Updated `OrderController` to emit kitchen notifications when order status changes to:

- `PREPARING` - Order is being prepared
- `READY` - Order is ready for serving

### Frontend Components

#### 1. useNotifications Hook (`frontend/src/hooks/useNotifications.ts`)

React hook that:

- Connects to WebSocket server
- Joins user-specific room for permission-based notifications
- Automatically subscribes to events based on user's permissions
- Provides handlers for different notification types

Usage:

```typescript
useNotifications({
  onOrderCreated: (order) => console.log("New order:", order),
  onStaffCalled: (data) => console.log("Staff called:", data),
  onPaymentReceived: (data) => console.log("Payment received:", data),
  onKitchenStatusChange: (data) => console.log("Kitchen update:", data),
});
```

#### 2. NotificationCenter Component (`frontend/src/components/NotificationCenter.tsx`)

Bell icon with dropdown showing:

- Real-time notifications
- Unread count badge
- Notification history
- Mark as read/clear functionality
- Different icons for notification types

The component is integrated into the admin layout's mobile header.

## How It Works

### Connection Flow

1. User logs in and receives permissions in JWT token
2. Frontend connects to WebSocket server (`/kitchen` namespace)
3. User joins their personal room via `joinUser` event
4. Backend checks user's permissions when emitting events
5. Only users with appropriate permissions receive notifications

### Notification Flow Example (Payment)

1. Customer completes payment
2. `PaymentService.confirmPayment()` is called
3. Order is marked as paid in database
4. `OrderGateway.emitPaymentReceived()` is called
5. `NotificationService` finds all users with `RECEIVE_PAYMENT_NOTIFICATIONS`
6. Notification is sent to each authorized user's room
7. Frontend hook receives event and triggers handler
8. UI updates with new notification

## Default Permissions by Role

### ADMIN

- ✅ All notification types (staff calls, payments, orders, kitchen)

### KITCHEN

- ✅ RECEIVE_KITCHEN_NOTIFICATIONS
- ❌ Others

### STAFF

- ✅ RECEIVE_STAFF_CALL_NOTIFICATIONS
- ✅ RECEIVE_PAYMENT_NOTIFICATIONS
- ❌ Orders and kitchen notifications

### SUPER_ADMIN

- ✅ All permissions (can manage restaurants)

## Managing Notification Permissions

Admins and Super Admins can manage notification permissions through:

- **Admin Dashboard**: `/admin/permissions`
- **Super Admin Dashboard**: `/super-admin/permissions`

In the permissions UI, notification permissions appear in the "Notifications" group.

## Testing Notifications

### 1. Test Staff Call Notification

```bash
# From customer QR page, click "Call Staff" button
# Users with RECEIVE_STAFF_CALL_NOTIFICATIONS will receive notification
```

### 2. Test Payment Notification

```bash
# Complete a payment (Stripe or cash)
# Users with RECEIVE_PAYMENT_NOTIFICATIONS will receive notification
```

### 3. Test Order Notification

```bash
# Place a new order from customer QR page
# Update order status
# Users with RECEIVE_ORDER_NOTIFICATIONS will receive notification
```

### 4. Test Kitchen Notification

```bash
# Update order status to PREPARING or READY
# Users with RECEIVE_KITCHEN_NOTIFICATIONS will receive notification
```

## WebSocket Events

### Client → Server

- `join` - Join restaurant room (legacy, for backward compatibility)
- `joinUser` - Join user-specific room for permission-based notifications

### Server → Client

- `order.created` - New order placed
- `order.updated` - Order status/items updated
- `order.closed` - Order completed
- `staff.called` - Customer requesting help
- `payment.received` - Payment completed
- `kitchen.status` - Kitchen status changed

## Environment Variables

```env
FRONTEND_URL=http://localhost:3000  # Frontend URL for CORS
NEXT_PUBLIC_API_URL=http://localhost:4000  # Backend API URL
```

## Database Schema

Permissions are stored in the `UserPermission` table:

```prisma
model UserPermission {
  id         String     @id @default(uuid())
  userId     String
  permission Permission
  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([userId, permission])
}

enum Permission {
  // ... other permissions
  RECEIVE_STAFF_CALL_NOTIFICATIONS
  RECEIVE_PAYMENT_NOTIFICATIONS
  RECEIVE_ORDER_NOTIFICATIONS
  RECEIVE_KITCHEN_NOTIFICATIONS
}
```

## Best Practices

1. **Always check permissions server-side** - The NotificationService handles this automatically
2. **Use user-specific rooms** - More secure than broadcasting to entire restaurant
3. **Handle reconnections** - The socket.io client handles this automatically
4. **Debounce notifications** - Avoid notification spam for rapid updates
5. **Provide user controls** - Allow users to mute or customize notification preferences

## Future Enhancements

- [ ] Notification preferences (mute, sound, desktop notifications)
- [ ] Notification history persistence (database)
- [ ] Email/SMS notifications for critical events
- [ ] Notification templates and customization
- [ ] Analytics on notification engagement
- [ ] Push notifications for mobile devices
