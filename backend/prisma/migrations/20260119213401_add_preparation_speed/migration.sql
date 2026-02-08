-- CreateEnum
CREATE TYPE "PreparationSpeed" AS ENUM ('FAST', 'MEDIUM', 'SLOW');

-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "preparationSpeed" "PreparationSpeed";
