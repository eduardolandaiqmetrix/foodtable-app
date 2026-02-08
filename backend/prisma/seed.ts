import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { encrypt } from "../src/utils/encryption.util";
import { ROLE_DEFAULT_PERMISSIONS } from "../src/auth/permissions";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Starting database seeding...");

  // Clear existing data
  await prisma.orderItemTax.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.layoutCell.deleteMany();
  await prisma.menuItemTax.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.menuCategory.deleteMany();
  await prisma.tax.deleteMany();
  await prisma.table.deleteMany();
  await prisma.user.deleteMany();
  await prisma.restaurant.deleteMany();

  console.log("✓ Cleared existing data");

  // Create Super Admin User (no restaurant affiliation)
  const hashedPassword = await bcrypt.hash("password123", 10);

  const superAdmin = await prisma.user.create({
    data: {
      email: "superadmin@foodtable.com",
      password: hashedPassword,
      role: UserRole.SUPER_ADMIN,
      name: "Alexander",
      middleName: "James",
      lastName: "Thompson",
      phoneNumber: "+1 (555) 100-0001",
      address: "1 Tech Plaza, San Francisco, CA 94105, USA",
      addressLine1: "1 Tech Plaza",
      city: "San Francisco",
      state: "California",
      country: "United States",
      postalCode: "94105",
      latitude: 37.7749,
      longitude: -122.4194,
      profileImage: "https://i.pravatar.cc/150?img=12",
      restaurantId: null,
    },
  });

  console.log("✓ Created super admin user");
  console.log("  Email: superadmin@foodtable.com | Password: password123");

  // Encrypt Stripe keys for the restaurant
  const stripePublishableKey = encrypt(
    process.env.STRIPE_PUBLISHABLE_KEY || "pk_test_REPLACE_WITH_YOUR_KEY",
  );
  const stripeSecretKey = encrypt(
    process.env.STRIPE_SECRET_KEY || "sk_test_REPLACE_WITH_YOUR_KEY",
  );

  // Create Restaurant
  const restaurant = await prisma.restaurant.create({
    data: {
      name: "Sakura Sushi & Ramen",
      slug: "sakura-sushi-ramen",
      stripeAccountId: null,
      stripePublishableKey,
      stripeSecretKey,
      layoutGridWidth: 10,
      layoutGridHeight: 8,
    },
  });

  console.log("✓ Created restaurant:", restaurant.name);
  console.log("  Stripe keys configured (test mode)");
  console.log("  Layout grid: 10x8");

  // Create Users (with hashed passwords)
  const admin = await prisma.user.create({
    data: {
      restaurantId: restaurant.id,
      email: "admin@restaurant.com",
      password: hashedPassword,
      role: UserRole.USER,
      name: "Sofia",
      middleName: "Maria",
      lastName: "Rodriguez",
      phoneNumber: "+1 (555) 200-0001",
      address: "456 Main Street, Suite 200, New York, NY 10001, USA",
      addressLine1: "456 Main Street",
      addressLine2: "Suite 200",
      city: "New York",
      state: "New York",
      country: "United States",
      postalCode: "10001",
      latitude: 40.7128,
      longitude: -74.006,
      profileImage: "https://i.pravatar.cc/150?img=47",
    },
  });

  // Assign default permissions to admin
  const adminPermissions = ROLE_DEFAULT_PERMISSIONS.ADMIN;
  await prisma.userPermission.createMany({
    data: adminPermissions.map((permission) => ({
      userId: admin.id,
      permission: permission as any,
    })),
  });

  const kitchen = await prisma.user.create({
    data: {
      restaurantId: restaurant.id,
      email: "kitchen@restaurant.com",
      password: hashedPassword,
      role: UserRole.USER,
      name: "Marcus",
      middleName: "Lee",
      lastName: "Chen",
      phoneNumber: "+1 (555) 300-0001",
      address: "789 Oak Avenue, Apt 5B, Chicago, IL 60601, USA",
      addressLine1: "789 Oak Avenue",
      addressLine2: "Apt 5B",
      city: "Chicago",
      state: "Illinois",
      country: "United States",
      postalCode: "60601",
      latitude: 41.8781,
      longitude: -87.6298,
      profileImage: "https://i.pravatar.cc/150?img=33",
    },
  });

  // Assign default permissions to kitchen
  const kitchenPermissions = ROLE_DEFAULT_PERMISSIONS.KITCHEN;
  await prisma.userPermission.createMany({
    data: kitchenPermissions.map((permission) => ({
      userId: kitchen.id,
      permission: permission as any,
    })),
  });

  const staff = await prisma.user.create({
    data: {
      restaurantId: restaurant.id,
      email: "staff@restaurant.com",
      password: hashedPassword,
      role: UserRole.USER,
      name: "Emma",
      middleName: "Grace",
      lastName: "Williams",
      phoneNumber: "+1 (555) 400-0001",
      address: "321 Pine Street, Los Angeles, CA 90001, USA",
      addressLine1: "321 Pine Street",
      city: "Los Angeles",
      state: "California",
      country: "United States",
      postalCode: "90001",
      latitude: 34.0522,
      longitude: -118.2437,
      profileImage: "https://i.pravatar.cc/150?img=48",
    },
  });

  // Assign default permissions to staff
  const staffPermissions = ROLE_DEFAULT_PERMISSIONS.STAFF;
  await prisma.userPermission.createMany({
    data: staffPermissions.map((permission) => ({
      userId: staff.id,
      permission: permission as any,
    })),
  });

  console.log(
    "✓ Created users with role-specific permissions (admin-level, kitchen-level, staff-level)",
  );
  console.log(
    "  Email: admin@restaurant.com | Password: password123 (Admin permissions)",
  );
  console.log(
    "  Email: kitchen@restaurant.com | Password: password123 (Kitchen permissions)",
  );
  console.log(
    "  Email: staff@restaurant.com | Password: password123 (Staff permissions)",
  );

  // Create Tables with QR tokens
  const tables = await Promise.all(
    Array.from({ length: 10 }, (_, i) => {
      const tableNum = (i + 1).toString();
      return prisma.table.create({
        data: {
          restaurantId: restaurant.id,
          tableNumber: tableNum,
          qrToken: `qr-${restaurant.slug}-table-${tableNum}-${Date.now()}${i}`,
        },
      });
    }),
  );

  console.log("✓ Created 10 tables with QR codes");

  // Create Restaurant Layout with walls, doors, and table positions
  const layoutCells = [];

  // Top wall (horizontal)
  for (let x = 0; x < 10; x++) {
    layoutCells.push({
      restaurantId: restaurant.id,
      gridX: x,
      gridY: 0,
      cellType: "WALL",
      orientation: "horizontal",
    });
  }

  // Bottom wall (horizontal)
  for (let x = 0; x < 10; x++) {
    layoutCells.push({
      restaurantId: restaurant.id,
      gridX: x,
      gridY: 7,
      cellType: "WALL",
      orientation: "horizontal",
    });
  }

  // Left wall (vertical) - skip position for door
  for (let y = 1; y < 7; y++) {
    if (y !== 3) {
      // Skip y=3 for the entrance door
      layoutCells.push({
        restaurantId: restaurant.id,
        gridX: 0,
        gridY: y,
        cellType: "WALL",
        orientation: "vertical",
      });
    }
  }

  // Right wall (vertical) - skip position for door
  for (let y = 1; y < 7; y++) {
    if (y !== 2) {
      // Skip y=2 for the kitchen door
      layoutCells.push({
        restaurantId: restaurant.id,
        gridX: 9,
        gridY: y,
        cellType: "WALL",
        orientation: "vertical",
      });
    }
  }

  // Entrance door (left side, middle)
  layoutCells.push({
    restaurantId: restaurant.id,
    gridX: 0,
    gridY: 3,
    cellType: "DOOR",
    orientation: "vertical",
  });

  // Kitchen door (right side, top)
  layoutCells.push({
    restaurantId: restaurant.id,
    gridX: 9,
    gridY: 2,
    cellType: "DOOR",
    orientation: "vertical",
  });

  // Interior wall (vertical divider in middle)
  for (let y = 2; y < 6; y++) {
    layoutCells.push({
      restaurantId: restaurant.id,
      gridX: 5,
      gridY: y,
      cellType: "WALL",
      orientation: "vertical",
    });
  }

  // Place tables in the layout
  // Left section tables (tables 1-5)
  const tablePositions = [
    { tableIndex: 0, x: 2, y: 2 }, // Table 1
    { tableIndex: 1, x: 4, y: 2 }, // Table 2
    { tableIndex: 2, x: 2, y: 4 }, // Table 3
    { tableIndex: 3, x: 4, y: 4 }, // Table 4
    { tableIndex: 4, x: 2, y: 6 }, // Table 5
    // Right section tables (tables 6-10)
    { tableIndex: 5, x: 6, y: 2 }, // Table 6
    { tableIndex: 6, x: 8, y: 2 }, // Table 7
    { tableIndex: 7, x: 6, y: 4 }, // Table 8
    { tableIndex: 8, x: 8, y: 4 }, // Table 9
    { tableIndex: 9, x: 7, y: 6 }, // Table 10
  ];

  for (const pos of tablePositions) {
    layoutCells.push({
      restaurantId: restaurant.id,
      gridX: pos.x,
      gridY: pos.y,
      cellType: "TABLE",
      tableId: tables[pos.tableIndex].id,
      orientation: null,
    });
  }

  // Create all layout cells
  await prisma.layoutCell.createMany({
    data: layoutCells,
  });

  console.log(
    "✓ Created restaurant layout with walls, doors, and table positions",
  );
  console.log(
    `  - ${layoutCells.filter((c) => c.cellType === "WALL").length} wall cells`,
  );
  console.log(
    `  - ${layoutCells.filter((c) => c.cellType === "DOOR").length} door cells`,
  );
  console.log(
    `  - ${layoutCells.filter((c) => c.cellType === "TABLE").length} table cells`,
  );

  // Create Taxes
  const salesTax = await prisma.tax.create({
    data: {
      restaurantId: restaurant.id,
      name: "Sales Tax",
      rate: 8.5,
      isInclusive: false,
    },
  });

  const serviceTax = await prisma.tax.create({
    data: {
      restaurantId: restaurant.id,
      name: "Service Charge",
      rate: 5.0,
      isInclusive: false,
    },
  });

  console.log("✓ Created taxes");

  // Create Menu Categories
  const sushi = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Sushi & Sashimi",
      description: "Fresh fish and traditional Japanese sushi",
      displayOrder: 1,
    },
  });

  const ramen = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Ramen",
      description: "Authentic Japanese noodle soups",
      displayOrder: 2,
    },
  });

  const appetizers = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Appetizers",
      description: "Traditional Japanese starters",
      displayOrder: 3,
    },
  });

  const beverages = await prisma.menuCategory.create({
    data: {
      restaurantId: restaurant.id,
      name: "Beverages",
      description: "Japanese drinks and beverages",
      displayOrder: 4,
    },
  });

  console.log("✓ Created menu categories");

  // Create Menu Items
  const salmonNigiri = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: sushi.id,
      name: "Salmon Nigiri",
      description: "Fresh Atlantic salmon over pressed sushi rice (2 pieces)",
      price: 6.99,
      imageUrl:
        "https://images.unsplash.com/photo-1534482421-64566f976cfa?w=800&q=80",
      stockQuantity: 50,
      isAvailable: true,
      isFeatured: true,
      preparationSpeed: "FAST",
    },
  });

  const tunaNigiri = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: sushi.id,
      name: "Tuna Nigiri",
      description: "Premium bluefin tuna over pressed sushi rice (2 pieces)",
      price: 8.99,
      imageUrl:
        "https://images.unsplash.com/photo-1563612116625-3012372fccce?w=800&q=80",
      stockQuantity: 40,
      isAvailable: true,
      isFeatured: true,
      preparationSpeed: "FAST",
    },
  });

  const californiaRoll = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: sushi.id,
      name: "California Roll",
      description:
        "Crab, avocado, cucumber wrapped in rice and nori (8 pieces)",
      price: 12.99,
      imageUrl:
        "https://images.unsplash.com/photo-1579584425555-c3ce17fd4351?w=800&auto=format&fit=crop",
      stockQuantity: 45,
      isAvailable: true,
      preparationSpeed: "MEDIUM",
    },
  });

  const spicyTunaRoll = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: sushi.id,
      name: "Spicy Tuna Roll",
      description: "Tuna with spicy mayo and cucumber (8 pieces)",
      price: 14.99,
      imageUrl:
        "https://images.unsplash.com/photo-1611143669185-af224c5e3252?w=800&auto=format&fit=crop",
      stockQuantity: 35,
      isAvailable: true,
      isFeatured: true,
      preparationSpeed: "MEDIUM",
    },
  });

  const tonkotsuRamen = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: ramen.id,
      name: "Tonkotsu Ramen",
      description:
        "Rich pork bone broth with chashu pork, soft-boiled egg, and noodles",
      price: 16.99,
      imageUrl:
        "https://images.unsplash.com/photo-1557872943-16a5ac26437e?w=800&auto=format&fit=crop",
      stockQuantity: 30,
      isAvailable: true,
      isFeatured: true,
      preparationSpeed: "MEDIUM",
    },
  });

  const misoRamen = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: ramen.id,
      name: "Miso Ramen",
      description: "Savory miso broth with vegetables, corn, and butter",
      price: 15.99,
      imageUrl:
        "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?w=800&auto=format&fit=crop",
      stockQuantity: 30,
      isAvailable: true,
      preparationSpeed: "MEDIUM",
    },
  });

  const veganRamen = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: ramen.id,
      name: "Vegetable Ramen",
      description: "Light vegetable broth with seasonal vegetables and tofu",
      price: 14.99,
      imageUrl:
        "https://images.unsplash.com/photo-1617093727343-374698b1b08d?w=800&auto=format&fit=crop",
      stockQuantity: 25,
      isAvailable: true,
      preparationSpeed: "MEDIUM",
    },
  });

  const edamame = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: appetizers.id,
      name: "Edamame",
      description: "Steamed young soybeans with sea salt",
      price: 5.99,
      imageUrl:
        "https://images.unsplash.com/photo-1609501676725-7186f017a4b7?w=800&auto=format&fit=crop",
      stockQuantity: 60,
      isAvailable: true,
      preparationSpeed: "FAST",
    },
  });

  const gyoza = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: appetizers.id,
      name: "Gyoza",
      description: "Pan-fried pork dumplings (6 pieces)",
      price: 8.99,
      imageUrl:
        "https://images.unsplash.com/photo-1496116218417-1a781b1c416c?w=800&auto=format&fit=crop",
      stockQuantity: 40,
      isAvailable: true,
      isFeatured: true,
      preparationSpeed: "FAST",
    },
  });

  const greenTea = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: beverages.id,
      name: "Green Tea",
      description: "Traditional Japanese green tea",
      price: 3.5,
      imageUrl:
        "https://images.unsplash.com/photo-1564890369478-c89ca6d9cde9?w=800&auto=format&fit=crop",
      stockQuantity: 100,
      isAvailable: true,
      preparationSpeed: "FAST",
    },
  });

  const sake = await prisma.menuItem.create({
    data: {
      restaurantId: restaurant.id,
      categoryId: beverages.id,
      name: "House Sake",
      description: "Premium Japanese rice wine (hot or cold)",
      price: 9.99,
      imageUrl:
        "https://images.unsplash.com/photo-1545569341-9eb8b30979d9?w=800&auto=format&fit=crop",
      stockQuantity: 50,
      isAvailable: true,
      preparationSpeed: "FAST",
    },
  });

  console.log("✓ Created menu items");

  // Create sub-menu items (add-ons/modifiers)
  const extraSalmon = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Salmon",
      price: 4.0,
      isAvailable: true,
    },
  });

  const extraTuna = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Tuna",
      price: 5.0,
      isAvailable: true,
    },
  });

  const extraAvocado = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Avocado",
      price: 2.5,
      isAvailable: true,
    },
  });

  const spicyMayo = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Spicy Mayo",
      price: 1.0,
      isAvailable: true,
    },
  });

  const eelSauce = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Eel Sauce",
      price: 1.0,
      isAvailable: true,
    },
  });

  const extraEgg = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Soft-Boiled Egg",
      price: 2.0,
      isAvailable: true,
    },
  });

  const extraChashu = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Chashu Pork",
      price: 4.0,
      isAvailable: true,
    },
  });

  const extraNoodles = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Noodles",
      price: 2.5,
      isAvailable: true,
    },
  });

  const bambooShoots = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Bamboo Shoots",
      price: 1.5,
      isAvailable: true,
    },
  });

  const nori = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Nori (Seaweed)",
      price: 1.0,
      isAvailable: true,
    },
  });

  const cornButter = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Corn & Butter",
      price: 2.0,
      isAvailable: true,
    },
  });

  const greenOnion = await prisma.subMenuItem.create({
    data: {
      restaurantId: restaurant.id,
      name: "Extra Green Onion",
      price: 1.0,
      isAvailable: true,
    },
  });

  console.log("✓ Created sub-menu items");

  // Create menu item types (tags)
  const veganType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "vegan",
      label: "Vegan",
      color: "#10b981",
    },
  });

  const vegetarianType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "vegetarian",
      label: "Vegetarian",
      color: "#22c55e",
    },
  });

  const alcoholicType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "alcoholic",
      label: "Alcoholic",
      color: "#ef4444",
    },
  });

  const nonAlcoholicType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "non-alcoholic",
      label: "Non-Alcoholic",
      color: "#3b82f6",
    },
  });

  const glutenFreeType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "gluten-free",
      label: "Gluten-Free",
      color: "#f59e0b",
    },
  });

  const spicyType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "spicy",
      label: "Spicy",
      color: "#dc2626",
    },
  });

  const seafoodType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "seafood",
      label: "Seafood",
      color: "#0ea5e9",
    },
  });

  const porkType = await prisma.menuItemType.create({
    data: {
      restaurantId: restaurant.id,
      name: "pork",
      label: "Contains Pork",
      color: "#ec4899",
    },
  });

  console.log("✓ Created menu item types");

  // Assign types to menu items
  await prisma.menuItemTypeAssignment.createMany({
    data: [
      // Salmon Nigiri - Seafood, Gluten-Free
      { menuItemId: salmonNigiri.id, typeId: seafoodType.id },
      { menuItemId: salmonNigiri.id, typeId: glutenFreeType.id },

      // Tuna Nigiri - Seafood, Gluten-Free
      { menuItemId: tunaNigiri.id, typeId: seafoodType.id },
      { menuItemId: tunaNigiri.id, typeId: glutenFreeType.id },

      // California Roll - Seafood
      { menuItemId: californiaRoll.id, typeId: seafoodType.id },

      // Spicy Tuna Roll - Seafood, Spicy
      { menuItemId: spicyTunaRoll.id, typeId: seafoodType.id },
      { menuItemId: spicyTunaRoll.id, typeId: spicyType.id },

      // Tonkotsu Ramen - Contains Pork
      { menuItemId: tonkotsuRamen.id, typeId: porkType.id },

      // Vegetable Ramen - Vegan, Vegetarian
      { menuItemId: veganRamen.id, typeId: veganType.id },
      { menuItemId: veganRamen.id, typeId: vegetarianType.id },

      // Edamame - Vegan, Vegetarian, Gluten-Free
      { menuItemId: edamame.id, typeId: veganType.id },
      { menuItemId: edamame.id, typeId: vegetarianType.id },
      { menuItemId: edamame.id, typeId: glutenFreeType.id },

      // Gyoza - Contains Pork
      { menuItemId: gyoza.id, typeId: porkType.id },

      // Green Tea - Vegan, Vegetarian, Non-Alcoholic, Gluten-Free
      { menuItemId: greenTea.id, typeId: veganType.id },
      { menuItemId: greenTea.id, typeId: vegetarianType.id },
      { menuItemId: greenTea.id, typeId: nonAlcoholicType.id },
      { menuItemId: greenTea.id, typeId: glutenFreeType.id },

      // Sake - Alcoholic, Gluten-Free
      { menuItemId: sake.id, typeId: alcoholicType.id },
      { menuItemId: sake.id, typeId: glutenFreeType.id },
    ],
  });

  console.log("✓ Assigned types to menu items");

  // Attach taxes to sub-menu items
  await prisma.subMenuItemTax.createMany({
    data: [
      // Apply sales tax to most sub-items
      { subMenuItemId: extraSalmon.id, taxId: salesTax.id },
      { subMenuItemId: extraTuna.id, taxId: salesTax.id },
      { subMenuItemId: extraAvocado.id, taxId: salesTax.id },
      { subMenuItemId: spicyMayo.id, taxId: salesTax.id },
      { subMenuItemId: eelSauce.id, taxId: salesTax.id },
      { subMenuItemId: extraEgg.id, taxId: salesTax.id },
      { subMenuItemId: extraChashu.id, taxId: salesTax.id },
      { subMenuItemId: extraNoodles.id, taxId: salesTax.id },
      { subMenuItemId: bambooShoots.id, taxId: salesTax.id },
      { subMenuItemId: nori.id, taxId: salesTax.id },
      { subMenuItemId: cornButter.id, taxId: salesTax.id },
      { subMenuItemId: greenOnion.id, taxId: salesTax.id },
    ],
  });

  console.log("✓ Attached taxes to sub-menu items");

  // Attach sub-items to menu items
  // Salmon Nigiri (Sushi) - can add spicy mayo, eel sauce
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: salmonNigiri.id,
        subMenuItemId: spicyMayo.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: salmonNigiri.id,
        subMenuItemId: eelSauce.id,
        displayOrder: 2,
        isRequired: false,
      },
    ],
  });

  // Tuna Nigiri (Sushi) - can add spicy mayo, eel sauce
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: tunaNigiri.id,
        subMenuItemId: spicyMayo.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: tunaNigiri.id,
        subMenuItemId: eelSauce.id,
        displayOrder: 2,
        isRequired: false,
      },
    ],
  });

  // California Roll (Sushi) - can add extra avocado, spicy mayo, eel sauce
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: californiaRoll.id,
        subMenuItemId: extraAvocado.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: californiaRoll.id,
        subMenuItemId: spicyMayo.id,
        displayOrder: 2,
        isRequired: false,
      },
      {
        menuItemId: californiaRoll.id,
        subMenuItemId: eelSauce.id,
        displayOrder: 3,
        isRequired: false,
      },
    ],
  });

  // Spicy Tuna Roll (Sushi) - can add extra tuna, extra avocado, spicy mayo
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: spicyTunaRoll.id,
        subMenuItemId: extraTuna.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: spicyTunaRoll.id,
        subMenuItemId: extraAvocado.id,
        displayOrder: 2,
        isRequired: false,
      },
      {
        menuItemId: spicyTunaRoll.id,
        subMenuItemId: spicyMayo.id,
        displayOrder: 3,
        isRequired: false,
      },
    ],
  });

  // Tonkotsu Ramen (Ramen) - can add extra chashu, extra egg, extra noodles, bamboo shoots, nori
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: extraChashu.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: extraEgg.id,
        displayOrder: 2,
        isRequired: false,
      },
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: extraNoodles.id,
        displayOrder: 3,
        isRequired: false,
      },
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: bambooShoots.id,
        displayOrder: 4,
        isRequired: false,
      },
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: nori.id,
        displayOrder: 5,
        isRequired: false,
      },
      {
        menuItemId: tonkotsuRamen.id,
        subMenuItemId: greenOnion.id,
        displayOrder: 6,
        isRequired: false,
      },
    ],
  });

  // Miso Ramen (Ramen) - can add extra egg, extra noodles, corn & butter, bamboo shoots, nori
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: misoRamen.id,
        subMenuItemId: extraEgg.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: misoRamen.id,
        subMenuItemId: extraNoodles.id,
        displayOrder: 2,
        isRequired: false,
      },
      {
        menuItemId: misoRamen.id,
        subMenuItemId: cornButter.id,
        displayOrder: 3,
        isRequired: false,
      },
      {
        menuItemId: misoRamen.id,
        subMenuItemId: bambooShoots.id,
        displayOrder: 4,
        isRequired: false,
      },
      {
        menuItemId: misoRamen.id,
        subMenuItemId: nori.id,
        displayOrder: 5,
        isRequired: false,
      },
      {
        menuItemId: misoRamen.id,
        subMenuItemId: greenOnion.id,
        displayOrder: 6,
        isRequired: false,
      },
    ],
  });

  // Vegetable Ramen (Vegan) - can add extra noodles, vegetables
  await prisma.menuItemSubMenuItem.createMany({
    data: [
      {
        menuItemId: veganRamen.id,
        subMenuItemId: extraNoodles.id,
        displayOrder: 1,
        isRequired: false,
      },
      {
        menuItemId: veganRamen.id,
        subMenuItemId: bambooShoots.id,
        displayOrder: 2,
        isRequired: false,
      },
      {
        menuItemId: veganRamen.id,
        subMenuItemId: nori.id,
        displayOrder: 3,
        isRequired: false,
      },
      {
        menuItemId: veganRamen.id,
        subMenuItemId: greenOnion.id,
        displayOrder: 4,
        isRequired: false,
      },
      {
        menuItemId: veganRamen.id,
        subMenuItemId: cornButter.id,
        displayOrder: 5,
        isRequired: false,
      },
    ],
  });

  // Gyoza (Appetizer) - can add spicy mayo
  await prisma.menuItemSubMenuItem.create({
    data: {
      menuItemId: gyoza.id,
      subMenuItemId: spicyMayo.id,
      displayOrder: 1,
      isRequired: false,
    },
  });

  console.log("✓ Attached sub-items to menu items");

  // Associate taxes with menu items
  await prisma.menuItemTax.createMany({
    data: [
      { menuItemId: salmonNigiri.id, taxId: salesTax.id },
      { menuItemId: tunaNigiri.id, taxId: salesTax.id },
      { menuItemId: californiaRoll.id, taxId: salesTax.id },
      { menuItemId: spicyTunaRoll.id, taxId: salesTax.id },
      { menuItemId: tonkotsuRamen.id, taxId: salesTax.id },
      { menuItemId: misoRamen.id, taxId: salesTax.id },
      { menuItemId: veganRamen.id, taxId: salesTax.id },
      { menuItemId: edamame.id, taxId: salesTax.id },
      { menuItemId: gyoza.id, taxId: salesTax.id },
      { menuItemId: greenTea.id, taxId: salesTax.id },
      { menuItemId: sake.id, taxId: salesTax.id },
    ],
  });

  console.log("✓ Associated taxes with menu items");

  // Create a sample order for table 1
  const sampleOrder = await prisma.order.create({
    data: {
      restaurantId: restaurant.id,
      tableId: tables[0].id,
      status: "PENDING",
      subtotal: 0,
      taxTotal: 0,
      total: 0,
    },
  });

  // Add items to sample order
  const item1Price = 16.99;
  const item1Tax = (item1Price * 8.5) / 100;
  const item1Total = item1Price + item1Tax;

  const orderItem1 = await prisma.orderItem.create({
    data: {
      orderId: sampleOrder.id,
      menuItemId: tonkotsuRamen.id,
      quantity: 1,
      itemPrice: item1Price,
      notes: "Extra chashu please",
      subtotal: item1Price,
      taxTotal: item1Tax,
      total: item1Total,
    },
  });

  await prisma.orderItemTax.create({
    data: {
      orderItemId: orderItem1.id,
      taxId: salesTax.id,
      taxName: salesTax.name,
      taxRate: salesTax.rate,
      isInclusive: salesTax.isInclusive,
      taxAmount: item1Tax,
    },
  });

  const item2Price = 14.99;
  const item2Tax = (item2Price * 8.5) / 100;
  const item2Total = item2Price + item2Tax;

  const orderItem2 = await prisma.orderItem.create({
    data: {
      orderId: sampleOrder.id,
      menuItemId: spicyTunaRoll.id,
      quantity: 1,
      itemPrice: item2Price,
      allergies: "No sesame",
      subtotal: item2Price,
      taxTotal: item2Tax,
      total: item2Total,
    },
  });

  await prisma.orderItemTax.create({
    data: {
      orderItemId: orderItem2.id,
      taxId: salesTax.id,
      taxName: salesTax.name,
      taxRate: salesTax.rate,
      isInclusive: salesTax.isInclusive,
      taxAmount: item2Tax,
    },
  });

  // Update order totals
  const orderSubtotal = item1Price + item2Price;
  const orderTaxTotal = item1Tax + item2Tax;
  const orderTotal = orderSubtotal + orderTaxTotal;

  await prisma.order.update({
    where: { id: sampleOrder.id },
    data: {
      subtotal: orderSubtotal,
      taxTotal: orderTaxTotal,
      total: orderTotal,
    },
  });

  console.log("✓ Created sample order for Table 1");
  console.log("\n🎉 Database seeding completed successfully!");
  console.log("\n📋 Summary:");
  console.log(`   Restaurant: ${restaurant.name}`);
  console.log(`   Tables: ${tables.length}`);
  console.log(`   Menu Categories: 4`);
  console.log(`   Menu Items: 11`);
  console.log(`   Sub-Menu Items: 12 (with taxes configured)`);
  console.log(`   Menu Item Types: 8`);
  console.log(`   Taxes: 2`);
  console.log(`   Users: 4`);
  console.log("\n🔑 Test Login Credentials:");
  console.log("   Super Admin: superadmin@foodtable.com / password123");
  console.log("   Admin: admin@restaurant.com / password123");
  console.log("   Kitchen: kitchen@restaurant.com / password123");
  console.log("   Staff: staff@restaurant.com / password123");
  console.log(`\n📱 Test QR Code URL (Table 1):`);
  console.log(`   /r/${restaurant.id}/t/${tables[0].qrToken}`);
}

main()
  .catch((e) => {
    console.error("❌ Error during seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
