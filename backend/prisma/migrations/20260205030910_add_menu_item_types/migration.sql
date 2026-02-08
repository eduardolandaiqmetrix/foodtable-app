-- CreateTable
CREATE TABLE "menu_item_types" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "icon" TEXT,
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_item_types_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_item_type_assignments" (
    "id" TEXT NOT NULL,
    "menuItemId" TEXT NOT NULL,
    "typeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "menu_item_type_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "menu_item_types_restaurantId_name_key" ON "menu_item_types"("restaurantId", "name");

-- CreateIndex
CREATE UNIQUE INDEX "menu_item_type_assignments_menuItemId_typeId_key" ON "menu_item_type_assignments"("menuItemId", "typeId");

-- AddForeignKey
ALTER TABLE "menu_item_types" ADD CONSTRAINT "menu_item_types_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item_type_assignments" ADD CONSTRAINT "menu_item_type_assignments_menuItemId_fkey" FOREIGN KEY ("menuItemId") REFERENCES "menu_items"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item_type_assignments" ADD CONSTRAINT "menu_item_type_assignments_typeId_fkey" FOREIGN KEY ("typeId") REFERENCES "menu_item_types"("id") ON DELETE CASCADE ON UPDATE CASCADE;
