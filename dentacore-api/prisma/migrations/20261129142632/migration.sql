/*
  Warnings:

  - You are about to drop the `Email` table. If the table is not empty, all the data it contains will be lost.
  - A unique constraint covering the columns `[primaryEmail]` on the table `Employee` will be added. If there are existing duplicate values, this will fail.

*/
-- DropForeignKey
ALTER TABLE "Email" DROP CONSTRAINT "Email_employeeId_fkey";

-- AlterTable
ALTER TABLE "Employee" ALTER COLUMN "primaryEmail" DROP NOT NULL;

-- DropTable
DROP TABLE "Email";

-- CreateIndex
CREATE UNIQUE INDEX "Employee_primaryEmail_key" ON "Employee"("primaryEmail");
