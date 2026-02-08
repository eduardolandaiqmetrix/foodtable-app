-- CreateTable
CREATE TABLE "sub_menu_items" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "price" DECIMAL(10,2) NOT NULL,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sub_menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_item_sub_menu_items" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "subMenuItemId" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT false,
    "displayOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "menu_item_sub_menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_item_sub_menu_items" (
    "id" TEXT NOT NULL,
    "orderItemId" TEXT NOT NULL,
    "subMenuItemId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 1,
    "price" DECIMAL(10,2) NOT NULL,
    "subMenuItemName" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "order_item_sub_menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "menu_item_sub_menu_items_menuItemId_subMenuItemId_key" ON "menu_item_sub_menu_items"("menuItemId", "subMenuItemId");

-- AddForeignKey
ALTER TABLE "sub_menu_items" ADD CONSTRAINT "sub_menu_items_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item_sub_menu_items" ADD CONSTRAINT "menu_item_sub_menu_items_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item_sub_menu_items" ADD CONSTRAINT "menu_item_sub_menu_items_subMenuItemId_fkey" FOREIGN KEY ("subMenuItemId") REFERENCES "sub_menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_item_sub_menu_items" ADD CONSTRAINT "order_item_sub_menu_items_orderItemId_fkey" FOREIGN KEY ("orderItemId") REFERENCES "order_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_item_sub_menu_items" ADD CONSTRAINT "order_item_sub_menu_items_subMenuItemId_fkey" FOREIGN KEY ("subMenuItemId") REFERENCES "sub_menu_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
