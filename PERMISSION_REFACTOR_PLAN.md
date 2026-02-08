# Permission-Based System Refactoring Plan

## Overview

Migrate from a role-based system (SUPER_ADMIN, ADMIN, KITCHEN, STAFF) to a pure permission-based system where:

- Super Admin has all permissions by default
- All other users have custom permission sets
- Dashboard widgets show/hide based on permissions
- No role-based logic anywhere

## Current State

- UserRole enum with: SUPER_ADMIN, ADMIN, KITCHEN, STAFF
- Some features check `user.role`
- Some features check `user.permissions`
- Mixed approach causing confusion

## Target State

- Keep SUPER_ADMIN role as a special flag
- Remove role-based feature gating
- Everything permission-based
- Dashboard widgets controlled by permissions

## Changes Required

### 1. Database Schema (Prisma)

**File**: `/backend/prisma/schema.prisma`

**Changes**:

- Keep UserRole enum but simplify to: `SUPER_ADMIN`, `USER`
- Add `isSuperAdmin Boolean @default(false)` to User model (optional, can use role)
- Super admins automatically have all permissions

**Migration**: `prisma migrate dev --name simplify_user_roles`

### 2. Backend Permission Checking

**File**: `/backend/src/utils/permissions.ts` or middleware

**Changes**:

- Update permission check logic to:
  ```typescript
  if (user.role === "SUPER_ADMIN") return true;
  return user.permissions.includes(permission);
  ```

### 3. Frontend Dashboard Widgets

**File**: `/frontend/src/app/[locale]/admin/page.tsx`

**Current widgets to update**:

1. **Restaurant Info Widget** - Show if `VIEW_RESTAURANT`
2. **Quick Actions Widget** - Show if `CREATE_TABLE` or `CREATE_MENU_ITEM`
3. **Recent Orders Widget** - Show if `VIEW_ORDERS`
4. **Kitchen Dashboard Link** - Show if `VIEW_KITCHEN`
5. **Menu Management Widget** - Show if `VIEW_MENU_ITEMS`
6. **Table Management Widget** - Show if `VIEW_TABLES`
7. **User Management Widget** - Show if `VIEW_USERS`
8. **Analytics Widget** - Show if `VIEW_ANALYTICS`
9. **Theme Settings Widget** - Show if `EDIT_THEME`
10. **Settings Widget** - Show if `EDIT_SETTINGS`

### 4. Permission Mappings (for migration)

**Old ADMIN role → Permissions**:

- All restaurant management permissions
- All user management permissions
- All menu/table/order management
- EDIT_THEME
- EDIT_SETTINGS
- VIEW_ANALYTICS

**Old KITCHEN role → Permissions**:

- VIEW_KITCHEN
- UPDATE_KITCHEN_STATUS
- VIEW_ORDERS
- MANAGE_ORDER_STATUS
- RECEIVE_ORDER_CREATED_NOTIFICATIONS

**Old STAFF role → Permissions**:

- VIEW_ORDERS
- EDIT_ORDER
- VIEW_TABLES
- PROCESS_PAYMENT
- RECEIVE_STAFF_CALL_NOTIFICATIONS

### 5. Super Admin Setup

**Migration Script**: Create a super admin during restaurant setup

```typescript
async function ensureSuperAdmin(restaurantId: string) {
  const superAdmin = await prisma.user.findFirst({
    where: {
      restaurantId,
      role: "SUPER_ADMIN",
    },
  });

  if (!superAdmin) {
    // Create or promote user to super admin
    // Super admin automatically has all permissions
  }
}
```

### 6. Auth Store Updates

**File**: `/frontend/src/store/authStore.ts`

**Changes**:

- Keep `user.role` for super admin check
- Rely on `user.permissions` array for feature gating
- Helper: `isSuperAdmin()` check
- Helper: `hasPermission(permission)` check

### 7. Component Updates

**PermissionGate** - Already works with permissions ✅

**Sidebar Navigation** - Already uses permission checks ✅

**Dashboard Widgets** - Need to wrap each widget in PermissionGate

### 8. Migration Strategy

**Step 1**: Add new permissions to existing users

```sql
-- Script to migrate existing roles to permissions
INSERT INTO user_permissions (user_id, permission)
SELECT id, unnest(ARRAY[...permissions...])
FROM users
WHERE role = 'ADMIN';
```

**Step 2**: Update schema to simplify roles

**Step 3**: Deploy backend changes

**Step 4**: Deploy frontend changes

**Step 5**: Remove old role-based checks

## Implementation Order

1. ✅ Update Prisma schema (keep backward compatibility)
2. ✅ Create migration script for existing users
3. ✅ Update backend permission checking logic
4. ✅ Update dashboard to use PermissionGate for widgets
5. ✅ Update user management forms to use simplified roles
6. 🔄 Test with different permission sets
7. ⏳ Remove role-based checks from code
8. ⏳ Final migration to simplify UserRole enum

## Testing Checklist

- [ ] Super admin sees all widgets
- [ ] User with VIEW_KITCHEN permission sees kitchen widget
- [ ] User with VIEW_ORDERS permission sees orders widget
- [ ] User without permissions sees empty dashboard
- [ ] Permission management page works correctly
- [ ] Existing users maintain access after migration
- [ ] New users can be created with custom permissions
- [ ] Super admin bypass works for all permission checks
- [ ] User creation forms only show USER/SUPER_ADMIN roles

## Files to Modify

### Backend

1. `/backend/prisma/schema.prisma`
2. `/backend/src/auth/auth.service.ts`
3. `/backend/src/admin/admin.service.ts`
4. `/backend/src/utils/permissions.guard.ts`

### Frontend

1. `/frontend/src/app/[locale]/admin/page.tsx`
2. `/frontend/src/store/authStore.ts`
3. `/frontend/src/lib/permissions.ts`

### Migration

1. Create migration script: `/backend/prisma/migrations/.../migration.sql`
2. Create seed data update: `/backend/prisma/seed.ts`

## Benefits

- ✅ More flexible permission management
- ✅ Easier to add new permissions
- ✅ No need to create new roles for new feature combinations
- ✅ Cleaner codebase with single permission checking pattern
- ✅ Super admin still has special privileges
- ✅ Better scalability for multi-restaurant setups
