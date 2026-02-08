-- Migration script to convert role-based users to permission-based users
-- This assigns appropriate permissions to existing ADMIN, KITCHEN, and STAFF users

-- For ADMIN users, grant comprehensive permissions
INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT 
  gen_random_uuid(),
  u.id,
  unnest(ARRAY[
    'VIEW_RESTAURANT'::permission,
    'EDIT_RESTAURANT'::permission,
    'CREATE_USER'::permission,
    'EDIT_USER'::permission,
    'DELETE_USER'::permission,
    'VIEW_USERS'::permission,
    'MANAGE_PERMISSIONS'::permission,
    'CREATE_MENU_CATEGORY'::permission,
    'EDIT_MENU_CATEGORY'::permission,
    'DELETE_MENU_CATEGORY'::permission,
    'VIEW_MENU_CATEGORIES'::permission,
    'CREATE_MENU_ITEM'::permission,
    'EDIT_MENU_ITEM'::permission,
    'DELETE_MENU_ITEM'::permission,
    'VIEW_MENU_ITEMS'::permission,
    'CREATE_SUB_MENU_ITEM'::permission,
    'EDIT_SUB_MENU_ITEM'::permission,
    'DELETE_SUB_MENU_ITEM'::permission,
    'VIEW_SUB_MENU_ITEMS'::permission,
    'CREATE_TAX'::permission,
    'EDIT_TAX'::permission,
    'DELETE_TAX'::permission,
    'VIEW_TAXES'::permission,
    'CREATE_TABLE'::permission,
    'EDIT_TABLE'::permission,
    'DELETE_TABLE'::permission,
    'VIEW_TABLES'::permission,
    'VIEW_ORDERS'::permission,
    'EDIT_ORDER'::permission,
    'CANCEL_ORDER'::permission,
    'MANAGE_ORDER_STATUS'::permission,
    'VIEW_PAYMENTS'::permission,
    'PROCESS_PAYMENT'::permission,
    'VIEW_ANALYTICS'::permission,
    'EXPORT_REPORTS'::permission,
    'EDIT_THEME'::permission,
    'EDIT_SETTINGS'::permission,
    'RECEIVE_STAFF_CALL_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_CREATED_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_READY_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_CANCELLED_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_PAID_NOTIFICATIONS'::permission
  ]) as permission,
  now()
FROM users u
WHERE u.role = 'ADMIN'
ON CONFLICT ("userId", permission) DO NOTHING;

-- For KITCHEN users, grant kitchen-specific permissions
INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT 
  gen_random_uuid(),
  u.id,
  unnest(ARRAY[
    'VIEW_KITCHEN'::permission,
    'UPDATE_KITCHEN_STATUS'::permission,
    'VIEW_ORDERS'::permission,
    'MANAGE_ORDER_STATUS'::permission,
    'RECEIVE_ORDER_CREATED_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_READY_NOTIFICATIONS'::permission
  ]) as permission,
  now()
FROM users u
WHERE u.role = 'KITCHEN'
ON CONFLICT ("userId", permission) DO NOTHING;

-- For STAFF users, grant staff-specific permissions
INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT 
  gen_random_uuid(),
  u.id,
  unnest(ARRAY[
    'VIEW_ORDERS'::permission,
    'EDIT_ORDER'::permission,
    'VIEW_TABLES'::permission,
    'VIEW_PAYMENTS'::permission,
    'PROCESS_PAYMENT'::permission,
    'RECEIVE_STAFF_CALL_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_READY_NOTIFICATIONS'::permission,
    'RECEIVE_ORDER_PAID_NOTIFICATIONS'::permission
  ]) as permission,
  now()
FROM users u
WHERE u.role = 'STAFF'
ON CONFLICT ("userId", permission) DO NOTHING;

-- Update all ADMIN, KITCHEN, and STAFF users to USER role
UPDATE users
SET role = 'USER'
WHERE role IN ('ADMIN', 'KITCHEN', 'STAFF');
