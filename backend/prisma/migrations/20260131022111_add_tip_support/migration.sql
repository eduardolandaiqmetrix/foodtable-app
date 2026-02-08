-- AlterTable
ALTER TABLE "orders" ADD COLUMN     "tipAmount" DECIMAL(10,2) NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "tipsEnabled" BOOLEAN NOT NULL DEFAULT true;
