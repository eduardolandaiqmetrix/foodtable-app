/*
  Warnings:

  - The values [RECEIVE_PAYMENT_NOTIFICATIONS,RECEIVE_ORDER_NOTIFICATIONS,RECEIVE_KITCHEN_NOTIFICATIONS] on the enum `Permission` will be removed. If these variants are still used in the database, this will fail.

*/

-- First, migrate existing permissions to new granular ones
INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT gen_random_uuid(), up."userId", 'RECEIVE_ORDER_CREATED_NOTIFICATIONS'::"Permission", NOW()
FROM user_permissions up
WHERE up.permission = 'RECEIVE_ORDER_NOTIFICATIONS'::"Permission"
ON CONFLICT ("userId", permission) DO NOTHING;

INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT gen_random_uuid(), up."userId", 'RECEIVE_ORDER_READY_NOTIFICATIONS'::"Permission", NOW()
FROM user_permissions up
WHERE up.permission = 'RECEIVE_KITCHEN_NOTIFICATIONS'::"Permission"
ON CONFLICT ("userId", permission) DO NOTHING;

INSERT INTO user_permissions (id, "userId", permission, "createdAt")
SELECT gen_random_uuid(), up."userId", 'RECEIVE_ORDER_PAID_NOTIFICATIONS'::"Permission", NOW()
FROM user_permissions up
WHERE up.permission = 'RECEIVE_PAYMENT_NOTIFICATIONS'::"Permission"
ON CONFLICT ("userId", permission) DO NOTHING;

-- Delete the deprecated permissions
DELETE FROM user_permissions WHERE permission IN (
  'RECEIVE_ORDER_NOTIFICATIONS'::"Permission",
  'RECEIVE_KITCHEN_NOTIFICATIONS'::"Permission",
  'RECEIVE_PAYMENT_NOTIFICATIONS'::"Permission"
);

-- AlterEnum
BEGIN;
CREATE TYPE "Permission_new" AS ENUM ('CREATE_RESTAURANT', 'EDIT_RESTAURANT', 'DELETE_RESTAURANT', 'VIEW_RESTAURANT', 'CREATE_USER', 'EDIT_USER', 'DELETE_USER', 'VIEW_USERS', 'MANAGE_PERMISSIONS', 'CREATE_MENU_CATEGORY', 'EDIT_MENU_CATEGORY', 'DELETE_MENU_CATEGORY', 'VIEW_MENU_CATEGORIES', 'CREATE_MENU_ITEM', 'EDIT_MENU_ITEM', 'DELETE_MENU_ITEM', 'VIEW_MENU_ITEMS', 'CREATE_SUB_MENU_ITEM', 'EDIT_SUB_MENU_ITEM', 'DELETE_SUB_MENU_ITEM', 'VIEW_SUB_MENU_ITEMS', 'CREATE_TAX', 'EDIT_TAX', 'DELETE_TAX', 'VIEW_TAXES', 'CREATE_TABLE', 'EDIT_TABLE', 'DELETE_TABLE', 'VIEW_TABLES', 'VIEW_ORDERS', 'EDIT_ORDER', 'DELETE_ORDER', 'MANAGE_ORDER_STATUS', 'VIEW_KITCHEN', 'UPDATE_KITCHEN_STATUS', 'VIEW_PAYMENTS', 'PROCESS_PAYMENT', 'REFUND_PAYMENT', 'VIEW_ANALYTICS', 'EXPORT_REPORTS', 'EDIT_THEME', 'EDIT_SETTINGS', 'RECEIVE_STAFF_CALL_NOTIFICATIONS', 'RECEIVE_ORDER_CREATED_NOTIFICATIONS', 'RECEIVE_ORDER_READY_NOTIFICATIONS', 'RECEIVE_ORDER_CANCELLED_NOTIFICATIONS', 'RECEIVE_ORDER_PAID_NOTIFICATIONS');
ALTER TABLE "user_permissions" ALTER COLUMN "permission" TYPE "Permission_new" USING ("permission"::text::"Permission_new");
ALTER TYPE "Permission" RENAME TO "Permission_old";
ALTER TYPE "Permission_new" RENAME TO "Permission";
DROP TYPE "Permission_old";
COMMIT;
