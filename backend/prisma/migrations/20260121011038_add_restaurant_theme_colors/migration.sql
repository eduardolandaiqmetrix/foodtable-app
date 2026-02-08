-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "accentColor" TEXT NOT NULL DEFAULT '#059669',
ADD COLUMN     "primaryColor" TEXT NOT NULL DEFAULT '#2563eb',
ADD COLUMN     "secondaryColor" TEXT NOT NULL DEFAULT '#7c3aed';
