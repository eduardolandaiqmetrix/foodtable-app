-- CreateEnum
CREATE TYPE "CellType" AS ENUM ('EMPTY', 'TABLE', 'WALL', 'DOOR');

-- CreateTable
CREATE TABLE "layout_cells" (
    "id" TEXT NOT NULL,
    "restaurantId" TEXT NOT NULL,
    "gridX" INTEGER NOT NULL,
    "gridY" INTEGER NOT NULL,
    "cellType" "CellType" NOT NULL DEFAULT 'EMPTY',
    "tableId" TEXT,
    "orientation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "layout_cells_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "layout_cells_restaurantId_gridX_gridY_key" ON "layout_cells"("restaurantId", "gridX", "gridY");

-- AddForeignKey
ALTER TABLE "layout_cells" ADD CONSTRAINT "layout_cells_restaurantId_fkey" FOREIGN KEY ("restaurantId") REFERENCES "restaurants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "layout_cells" ADD CONSTRAINT "layout_cells_tableId_fkey" FOREIGN KEY ("tableId") REFERENCES "tables"("id") ON DELETE SET NULL ON UPDATE CASCADE;
