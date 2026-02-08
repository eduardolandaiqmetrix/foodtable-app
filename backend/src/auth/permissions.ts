export enum Permission {
  // Restaurant Management
  CREATE_RESTAURANT = "CREATE_RESTAURANT",
  EDIT_RESTAURANT = "EDIT_RESTAURANT",
  DELETE_RESTAURANT = "DELETE_RESTAURANT",
  VIEW_RESTAURANT = "VIEW_RESTAURANT",

  // User Management
  CREATE_USER = "CREATE_USER",
  EDIT_USER = "EDIT_USER",
  DELETE_USER = "DELETE_USER",
  VIEW_USERS = "VIEW_USERS",
  MANAGE_PERMISSIONS = "MANAGE_PERMISSIONS",

  // Menu Management
  CREATE_MENU_CATEGORY = "CREATE_MENU_CATEGORY",
  EDIT_MENU_CATEGORY = "EDIT_MENU_CATEGORY",
  DELETE_MENU_CATEGORY = "DELETE_MENU_CATEGORY",
  VIEW_MENU_CATEGORIES = "VIEW_MENU_CATEGORIES",

  CREATE_MENU_ITEM = "CREATE_MENU_ITEM",
  EDIT_MENU_ITEM = "EDIT_MENU_ITEM",
  DELETE_MENU_ITEM = "DELETE_MENU_ITEM",
  VIEW_MENU_ITEMS = "VIEW_MENU_ITEMS",

  CREATE_SUB_MENU_ITEM = "CREATE_SUB_MENU_ITEM",
  EDIT_SUB_MENU_ITEM = "EDIT_SUB_MENU_ITEM",
  DELETE_SUB_MENU_ITEM = "DELETE_SUB_MENU_ITEM",
  VIEW_SUB_MENU_ITEMS = "VIEW_SUB_MENU_ITEMS",

  // Tax Management
  CREATE_TAX = "CREATE_TAX",
  EDIT_TAX = "EDIT_TAX",
  DELETE_TAX = "DELETE_TAX",
  VIEW_TAXES = "VIEW_TAXES",

  // Table Management
  CREATE_TABLE = "CREATE_TABLE",
  EDIT_TABLE = "EDIT_TABLE",
  DELETE_TABLE = "DELETE_TABLE",
  VIEW_TABLES = "VIEW_TABLES",

  // Order Management
  VIEW_ORDERS = "VIEW_ORDERS",
  EDIT_ORDER = "EDIT_ORDER",
  CANCEL_ORDER = "CANCEL_ORDER",
  MANAGE_ORDER_STATUS = "MANAGE_ORDER_STATUS",

  // Kitchen
  VIEW_KITCHEN = "VIEW_KITCHEN",
  UPDATE_KITCHEN_STATUS = "UPDATE_KITCHEN_STATUS",

  // Payment Management
  VIEW_PAYMENTS = "VIEW_PAYMENTS",
  PROCESS_PAYMENT = "PROCESS_PAYMENT",
  REFUND_PAYMENT = "REFUND_PAYMENT",

  // Analytics & Reports
  VIEW_ANALYTICS = "VIEW_ANALYTICS",
  EXPORT_REPORTS = "EXPORT_REPORTS",

  // Settings
  EDIT_THEME = "EDIT_THEME",
  EDIT_SETTINGS = "EDIT_SETTINGS",

  // Notifications
  RECEIVE_STAFF_CALL_NOTIFICATIONS = "RECEIVE_STAFF_CALL_NOTIFICATIONS",

  // Granular Order Notifications
  RECEIVE_ORDER_CREATED_NOTIFICATIONS = "RECEIVE_ORDER_CREATED_NOTIFICATIONS",
  RECEIVE_ORDER_READY_NOTIFICATIONS = "RECEIVE_ORDER_READY_NOTIFICATIONS",
  RECEIVE_ORDER_CANCELLED_NOTIFICATIONS = "RECEIVE_ORDER_CANCELLED_NOTIFICATIONS",
  RECEIVE_ORDER_PAID_NOTIFICATIONS = "RECEIVE_ORDER_PAID_NOTIFICATIONS",
}

export const ROLE_DEFAULT_PERMISSIONS: Record<string, Permission[]> = {
  SUPER_ADMIN: Object.values(Permission), // Super admin gets all permissions

  ADMIN: [
    // Restaurant (view/edit only, no create/delete)
    Permission.VIEW_RESTAURANT,
    Permission.EDIT_RESTAURANT,

    // User Management (full including permissions)
    Permission.CREATE_USER,
    Permission.EDIT_USER,
    Permission.DELETE_USER,
    Permission.VIEW_USERS,
    Permission.MANAGE_PERMISSIONS,

    // Menu Management (full)
    Permission.CREATE_MENU_CATEGORY,
    Permission.EDIT_MENU_CATEGORY,
    Permission.DELETE_MENU_CATEGORY,
    Permission.VIEW_MENU_CATEGORIES,
    Permission.CREATE_MENU_ITEM,
    Permission.EDIT_MENU_ITEM,
    Permission.DELETE_MENU_ITEM,
    Permission.VIEW_MENU_ITEMS,
    Permission.CREATE_SUB_MENU_ITEM,
    Permission.EDIT_SUB_MENU_ITEM,
    Permission.DELETE_SUB_MENU_ITEM,
    Permission.VIEW_SUB_MENU_ITEMS,

    // Tax Management (full)
    Permission.CREATE_TAX,
    Permission.EDIT_TAX,
    Permission.DELETE_TAX,
    Permission.VIEW_TAXES,

    // Table Management (full)
    Permission.CREATE_TABLE,
    Permission.EDIT_TABLE,
    Permission.DELETE_TABLE,
    Permission.VIEW_TABLES,

    // Order Management (full)
    Permission.VIEW_ORDERS,
    Permission.EDIT_ORDER,
    Permission.CANCEL_ORDER,
    Permission.MANAGE_ORDER_STATUS,

    // Kitchen (view only)
    Permission.VIEW_KITCHEN,

    // Payment Management (full)
    Permission.VIEW_PAYMENTS,
    Permission.PROCESS_PAYMENT,
    Permission.REFUND_PAYMENT,

    // Analytics & Reports
    Permission.VIEW_ANALYTICS,
    Permission.EXPORT_REPORTS,

    // Settings (full)
    Permission.EDIT_THEME,
    Permission.EDIT_SETTINGS,

    // Notifications (all)
    Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
  ],

  KITCHEN: [
    // View only
    Permission.VIEW_MENU_ITEMS,
    Permission.VIEW_SUB_MENU_ITEMS,
    Permission.VIEW_ORDERS,

    // Kitchen specific
    Permission.VIEW_KITCHEN,
    Permission.UPDATE_KITCHEN_STATUS,
    Permission.MANAGE_ORDER_STATUS,
    Permission.CANCEL_ORDER,

    // Notifications (new orders only)
    Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
  ],

  STAFF: [
    // View only
    Permission.VIEW_RESTAURANT,
    Permission.VIEW_MENU_CATEGORIES,
    Permission.VIEW_MENU_ITEMS,
    Permission.VIEW_SUB_MENU_ITEMS,
    Permission.VIEW_TAXES,
    Permission.VIEW_TABLES,
    Permission.VIEW_ORDERS,

    // Limited order management
    Permission.MANAGE_ORDER_STATUS,
    Permission.CANCEL_ORDER,

    // Payment processing
    Permission.VIEW_PAYMENTS,
    Permission.PROCESS_PAYMENT,

    // Notifications (new orders, ready-to-serve, cancelled, and paid)
    Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
  ],
};
