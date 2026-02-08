# Permission System Guide

## Overview

The FoodTable application now includes a comprehensive role-based access control (RBAC) system with granular permissions. This system allows fine-grained control over what users can see and do within the application.

## User Roles

The system supports four distinct user roles:

### 1. **SUPER_ADMIN**

- Has access to ALL permissions automatically
- Can create new restaurants
- Can manage permissions for all users
- Cannot have permissions modified (always has full access)
- Not tied to a specific restaurant

### 2. **ADMIN**

- Can manage all aspects of their restaurant
- Can create and manage users (but not restaurants)
- Can create menu items, categories, sub-items
- Can manage taxes, tables, orders
- Can view analytics and reports
- Can configure restaurant settings and theme
- **Cannot** manage permissions (only Super Admin can)

### 3. **KITCHEN**

- View-only access to menu items
- Can view and update kitchen orders
- Can change order status (PREPARING, READY, SERVED)
- Limited to kitchen operations

### 4. **STAFF**

- View-only access to most resources
- Can manage order status
- Can process payments (cash/card)
- Cannot create or modify menu items, categories, or settings

## Permission Categories

Permissions are organized into 12 categories:

1. **Restaurant Management** - Create, edit, delete, view restaurants
2. **User Management** - Create, edit, delete users, manage permissions
3. **Menu Categories** - CRUD operations for menu categories
4. **Menu Items** - CRUD operations for menu items
5. **Sub Menu Items** - CRUD operations for sub-menu items
6. **Tax Management** - CRUD operations for taxes
7. **Table Management** - CRUD operations for tables
8. **Order Management** - View, edit, delete orders, manage status
9. **Kitchen** - Kitchen view and status updates
10. **Payments** - View, process, refund payments
11. **Analytics & Reports** - View analytics, export reports
12. **Settings** - Edit theme, general settings

## Managing Permissions

### Access the Permissions UI

1. Log in as a Super Admin
2. Navigate to **Admin Dashboard → Permissions**
3. Select a user from the left panel
4. Check/uncheck permissions for that user
5. Click "Save Permissions"

**Note:** Only users with the `MANAGE_PERMISSIONS` permission can access this page (Super Admins only by default).

### Permission UI Features

- **Group Selection**: Toggle all permissions in a category at once
- **Visual Feedback**: See which permissions are currently assigned
- **Role Indicator**: Shows the user's role (Super Admins cannot be modified)
- **Real-time Updates**: Changes are saved immediately and reflected in the user's next login

## Default Permissions by Role

### Super Admin

```
ALL PERMISSIONS (automatically granted)
```

### Admin

```
Restaurant: VIEW, EDIT (not CREATE or DELETE)
Users: CREATE, EDIT, DELETE, VIEW (not MANAGE_PERMISSIONS)
Menu Categories: ALL
Menu Items: ALL
Sub Menu Items: ALL
Taxes: ALL
Tables: ALL
Orders: ALL
Kitchen: VIEW (not UPDATE_KITCHEN_STATUS)
Payments: ALL
Analytics: ALL
Settings: ALL
```

### Kitchen

```
Menu Items: VIEW
Sub Menu Items: VIEW
Orders: VIEW
Kitchen: VIEW, UPDATE_KITCHEN_STATUS
Order Status: MANAGE
```

### Staff

```
Restaurant: VIEW
Menu Categories: VIEW
Menu Items: VIEW
Sub Menu Items: VIEW
Taxes: VIEW
Tables: VIEW
Orders: VIEW, MANAGE_ORDER_STATUS
Payments: VIEW, PROCESS_PAYMENT
```

## Frontend Integration

### Using Permissions in Components

#### 1. **PermissionGate Component**

Conditionally render components based on permissions:

```tsx
import { PermissionGate } from "@/components/PermissionGate";
import { Permission } from "@/lib/permissions";

// Single permission
<PermissionGate permission={Permission.CREATE_MENU_ITEM}>
  <button>Create Menu Item</button>
</PermissionGate>

// Any of multiple permissions
<PermissionGate anyPermissions={[Permission.EDIT_USER, Permission.DELETE_USER]}>
  <button>Manage Users</button>
</PermissionGate>

// All of multiple permissions required
<PermissionGate allPermissions={[Permission.VIEW_ANALYTICS, Permission.EXPORT_REPORTS]}>
  <button>Export Report</button>
</PermissionGate>

// With fallback
<PermissionGate
  permission={Permission.VIEW_ANALYTICS}
  fallback={<div>You don't have access to analytics</div>}
>
  <AnalyticsDashboard />
</PermissionGate>
```

#### 2. **usePermissions Hook**

Check permissions programmatically:

```tsx
import { usePermissions } from "@/hooks/usePermissions";
import { Permission } from "@/lib/permissions";

function MyComponent() {
  const { hasPermission, hasAnyPermission, hasAllPermissions } =
    usePermissions();

  if (hasPermission(Permission.CREATE_MENU_ITEM)) {
    // Show create button
  }

  const canManageUsers = hasAnyPermission(
    Permission.CREATE_USER,
    Permission.EDIT_USER,
    Permission.DELETE_USER,
  );

  const canExportReports = hasAllPermissions(
    Permission.VIEW_ANALYTICS,
    Permission.EXPORT_REPORTS,
  );
}
```

### Navigation

The admin dashboard navigation automatically hides menu items that users don't have permission to access. This is handled in the `layout.tsx` file.

## Backend Integration

### Protecting Routes with Permissions

Use the `@RequirePermissions()` decorator on controller methods:

```typescript
import { RequirePermissions } from "../auth/permissions.decorator";
import { Permission } from "../auth/permissions";

@Controller("admin")
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AdminController {
  @Post("menu-items")
  @RequirePermissions(Permission.CREATE_MENU_ITEM)
  async createMenuItem(@Body() body: any) {
    // Only users with CREATE_MENU_ITEM permission can access
  }

  @Delete("users/:id")
  @RequirePermissions(Permission.DELETE_USER, Permission.VIEW_USERS)
  async deleteUser(@Param("id") id: string) {
    // Requires BOTH permissions
  }
}
```

### API Endpoints

- `GET /admin/users/:id/permissions` - Get user's permissions
- `POST /admin/users/:id/permissions` - Update user's permissions
- `GET /admin/permissions/available` - Get all available permissions

## Testing

Use the provided test accounts to verify different permission levels:

```
Super Admin: superadmin@foodtable.com / password123
Admin: admin@restaurant.com / password123
Kitchen: kitchen@restaurant.com / password123
Staff: staff@restaurant.com / password123
```

## Notification Permissions

The system uses granular notification permissions to control which real-time notifications users receive:

### Available Notification Permissions

- **RECEIVE_STAFF_CALL_NOTIFICATIONS** - Receive notifications when customers call for staff
- **RECEIVE_ORDER_CREATED_NOTIFICATIONS** - Notified when new orders are created
- **RECEIVE_ORDER_READY_NOTIFICATIONS** - Notified when orders are ready to serve (READY status only, not PREPARING)
- **RECEIVE_ORDER_CANCELLED_NOTIFICATIONS** - Notified when orders are cancelled
- **RECEIVE_ORDER_PAID_NOTIFICATIONS** - Notified when orders are marked as paid (also includes payment.received events)

### Role-Based Notification Behavior

**Kitchen Staff:**

- ✅ New order notifications (RECEIVE_ORDER_CREATED_NOTIFICATIONS)
- ❌ Order ready notifications (they prepare them, don't need to be notified)
- ❌ Order cancelled/paid notifications

**Service Staff:**

- ✅ New order notifications (RECEIVE_ORDER_CREATED_NOTIFICATIONS)
- ✅ Order ready notifications (RECEIVE_ORDER_READY_NOTIFICATIONS)
- ✅ Order cancelled notifications (RECEIVE_ORDER_CANCELLED_NOTIFICATIONS)
- ✅ Order paid notifications (RECEIVE_ORDER_PAID_NOTIFICATIONS)
- ✅ Staff call notifications (RECEIVE_STAFF_CALL_NOTIFICATIONS)

**Admin:**

- ✅ All notification types

### Event to Permission Mapping

| Event              | Permission Required                   | Notes                                    |
| ------------------ | ------------------------------------- | ---------------------------------------- |
| `order.created`    | RECEIVE_ORDER_CREATED_NOTIFICATIONS   | New orders placed                        |
| `order.updated`    | Any order notification permission     | General order updates                    |
| `order.cancelled`  | RECEIVE_ORDER_CANCELLED_NOTIFICATIONS | Order cancelled                          |
| `order.paid`       | RECEIVE_ORDER_PAID_NOTIFICATIONS      | Order paid                               |
| `order.closed`     | RECEIVE_ORDER_PAID_NOTIFICATIONS      | Order closed (after payment)             |
| `payment.received` | RECEIVE_ORDER_PAID_NOTIFICATIONS      | Payment processed                        |
| `kitchen.status`   | RECEIVE_ORDER_READY_NOTIFICATIONS     | Only for READY status, not PREPARING     |
| `staff.called`     | RECEIVE_STAFF_CALL_NOTIFICATIONS      | Customer requests staff assistance       |

> **Note:** The PREPARING status does not trigger notifications. Only the READY status sends notifications to users with `RECEIVE_ORDER_READY_NOTIFICATIONS` permission.

### Customizing Notification Behavior

You can customize which roles receive which notifications by modifying `ROLE_DEFAULT_PERMISSIONS` in `/backend/src/auth/permissions.ts`:

```typescript
STAFF: [
  // ... other permissions
  Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
  Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
  // Add or remove notification permissions as needed
],
```

Or assign permissions individually to users through the Permissions Management UI.

## Security Notes

1. **Super Admins** always have all permissions - this cannot be changed
2. Permissions are validated on both frontend (UI) and backend (API)
3. The frontend hides UI elements, but the backend enforces the actual access control
4. Permissions are stored in the `user_permissions` table with a unique constraint on `(userId, permission)`
5. When a user logs in, their permissions are included in the JWT token for quick access checks

## Customizing Permissions

To add new permissions:

1. Add the permission to the `Permission` enum in `backend/src/auth/permissions.ts`
2. Add the permission to the `Permission` enum in `frontend/src/lib/permissions.ts`
3. Add a label in `PERMISSION_LABELS` object
4. Add to appropriate group in `PERMISSION_GROUPS`
5. Update `ROLE_DEFAULT_PERMISSIONS` if it should be default for certain roles
6. Run migration: `npx prisma migrate dev --name add_new_permission`
7. Update seed data if needed

## Troubleshooting

**User can't access a page after login:**

- Check their assigned permissions in the Permissions UI
- Verify the page requires the correct permission
- Check browser console for permission errors

**Permission changes not reflected:**

- User must log out and log back in for permission changes to take effect
- Permissions are cached in the JWT token

**Can't access Permission Management page:**

- Only Super Admins have `MANAGE_PERMISSIONS` by default
- Regular admins cannot manage permissions

## Future Enhancements

Potential future improvements:

- Role templates for easier permission assignment
- Permission inheritance
- Time-based permissions
- Audit log for permission changes
- Custom roles beyond the 4 default roles
