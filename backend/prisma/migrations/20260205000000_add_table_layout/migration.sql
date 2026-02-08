-- AlterTable
ALTER TABLE "tables" ADD COLUMN "gridX" INTEGER;
ALTER TABLE "tables" ADD COLUMN "gridY" INTEGER;

-- AlterTable Restaurant - add grid dimensions
ALTER TABLE "restaurants" ADD COLUMN "layoutGridWidth" INTEGER DEFAULT 10;
ALTER TABLE "restaurants" ADD COLUMN "layoutGridHeight" INTEGER DEFAULT 8;
