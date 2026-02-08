/*
  Warnings:

  - Made the column `layoutGridWidth` on table `restaurants` required. This step will fail if there are existing NULL values in that column.
  - Made the column `layoutGridHeight` on table `restaurants` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "restaurants" ALTER COLUMN "layoutGridWidth" SET NOT NULL,
ALTER COLUMN "layoutGridHeight" SET NOT NULL;
