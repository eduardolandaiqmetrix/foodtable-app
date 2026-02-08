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

export const PERMISSION_LABELS: Record<Permission, string> = {
  [Permission.CREATE_RESTAURANT]: "Create Restaurant",
  [Permission.EDIT_RESTAURANT]: "Edit Restaurant",
  [Permission.DELETE_RESTAURANT]: "Delete Restaurant",
  [Permission.VIEW_RESTAURANT]: "View Restaurant",

  [Permission.CREATE_USER]: "Create User",
  [Permission.EDIT_USER]: "Edit User",
  [Permission.DELETE_USER]: "Delete User",
  [Permission.VIEW_USERS]: "View Users",
  [Permission.MANAGE_PERMISSIONS]: "Manage Permissions",

  [Permission.CREATE_MENU_CATEGORY]: "Create Menu Category",
  [Permission.EDIT_MENU_CATEGORY]: "Edit Menu Category",
  [Permission.DELETE_MENU_CATEGORY]: "Delete Menu Category",
  [Permission.VIEW_MENU_CATEGORIES]: "View Menu Categories",

  [Permission.CREATE_MENU_ITEM]: "Create Menu Item",
  [Permission.EDIT_MENU_ITEM]: "Edit Menu Item",
  [Permission.DELETE_MENU_ITEM]: "Delete Menu Item",
  [Permission.VIEW_MENU_ITEMS]: "View Menu Items",

  [Permission.CREATE_SUB_MENU_ITEM]: "Create Sub Menu Item",
  [Permission.EDIT_SUB_MENU_ITEM]: "Edit Sub Menu Item",
  [Permission.DELETE_SUB_MENU_ITEM]: "Delete Sub Menu Item",
  [Permission.VIEW_SUB_MENU_ITEMS]: "View Sub Menu Items",

  [Permission.CREATE_TAX]: "Create Tax",
  [Permission.EDIT_TAX]: "Edit Tax",
  [Permission.DELETE_TAX]: "Delete Tax",
  [Permission.VIEW_TAXES]: "View Taxes",

  [Permission.CREATE_TABLE]: "Create Table",
  [Permission.EDIT_TABLE]: "Edit Table",
  [Permission.DELETE_TABLE]: "Delete Table",
  [Permission.VIEW_TABLES]: "View Tables",

  [Permission.VIEW_ORDERS]: "View Orders",
  [Permission.EDIT_ORDER]: "Edit Order",
  [Permission.CANCEL_ORDER]: "Cancel Order",
  [Permission.MANAGE_ORDER_STATUS]: "Manage Order Status",

  [Permission.VIEW_KITCHEN]: "View Kitchen",
  [Permission.UPDATE_KITCHEN_STATUS]: "Update Kitchen Status",

  [Permission.VIEW_PAYMENTS]: "View Payments",
  [Permission.PROCESS_PAYMENT]: "Process Payment",
  [Permission.REFUND_PAYMENT]: "Refund Payment",

  [Permission.VIEW_ANALYTICS]: "View Analytics",
  [Permission.EXPORT_REPORTS]: "Export Reports",

  [Permission.EDIT_THEME]: "Edit Theme",
  [Permission.EDIT_SETTINGS]: "Edit Settings",

  [Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS]:
    "Receive Staff Call Notifications",
  [Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS]:
    "Receive Order Created Notifications",
  [Permission.RECEIVE_ORDER_READY_NOTIFICATIONS]:
    "Receive Order Ready Notifications",
  [Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS]:
    "Receive Order Cancelled Notifications",
  [Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS]:
    "Receive Order Paid Notifications",
};

export const PERMISSION_GROUPS = {
  "Restaurant Management": [
    Permission.CREATE_RESTAURANT,
    Permission.EDIT_RESTAURANT,
    Permission.DELETE_RESTAURANT,
    Permission.VIEW_RESTAURANT,
  ],
  "User Management": [
    Permission.CREATE_USER,
    Permission.EDIT_USER,
    Permission.DELETE_USER,
    Permission.VIEW_USERS,
    Permission.MANAGE_PERMISSIONS,
  ],
  "Menu Categories": [
    Permission.CREATE_MENU_CATEGORY,
    Permission.EDIT_MENU_CATEGORY,
    Permission.DELETE_MENU_CATEGORY,
    Permission.VIEW_MENU_CATEGORIES,
  ],
  "Menu Items": [
    Permission.CREATE_MENU_ITEM,
    Permission.EDIT_MENU_ITEM,
    Permission.DELETE_MENU_ITEM,
    Permission.VIEW_MENU_ITEMS,
  ],
  "Sub Menu Items": [
    Permission.CREATE_SUB_MENU_ITEM,
    Permission.EDIT_SUB_MENU_ITEM,
    Permission.DELETE_SUB_MENU_ITEM,
    Permission.VIEW_SUB_MENU_ITEMS,
  ],
  "Tax Management": [
    Permission.CREATE_TAX,
    Permission.EDIT_TAX,
    Permission.DELETE_TAX,
    Permission.VIEW_TAXES,
  ],
  "Table Management": [
    Permission.CREATE_TABLE,
    Permission.EDIT_TABLE,
    Permission.DELETE_TABLE,
    Permission.VIEW_TABLES,
  ],
  "Order Management": [
    Permission.VIEW_ORDERS,
    Permission.EDIT_ORDER,
    Permission.CANCEL_ORDER,
    Permission.MANAGE_ORDER_STATUS,
  ],
  Kitchen: [Permission.VIEW_KITCHEN, Permission.UPDATE_KITCHEN_STATUS],
  Payments: [
    Permission.VIEW_PAYMENTS,
    Permission.PROCESS_PAYMENT,
    Permission.REFUND_PAYMENT,
  ],
  "Analytics & Reports": [Permission.VIEW_ANALYTICS, Permission.EXPORT_REPORTS],
  Settings: [Permission.EDIT_THEME, Permission.EDIT_SETTINGS],
  Notifications: [
    Permission.RECEIVE_STAFF_CALL_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CREATED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_READY_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_CANCELLED_NOTIFICATIONS,
    Permission.RECEIVE_ORDER_PAID_NOTIFICATIONS,
  ],
};
