-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "warningThreshold1" INTEGER NOT NULL DEFAULT 5,
ADD COLUMN     "warningThreshold2" INTEGER NOT NULL DEFAULT 10,
ADD COLUMN     "warningThreshold3" INTEGER NOT NULL DEFAULT 15;
