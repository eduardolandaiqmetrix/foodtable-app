/*
  Warnings:

  - You are about to drop the column `activeOrderId` on the `tables` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "tables" DROP CONSTRAINT "tables_activeOrderId_fkey";

-- DropIndex
DROP INDEX "tables_activeOrderId_key";

-- AlterTable
ALTER TABLE "tables" DROP COLUMN "activeOrderId";
