-- CreateEnum
CREATE TYPE "LeaveCalendarGroup" AS ENUM ('TRAINEE', 'PERMANENT');

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "leaveCalendarGroup" "LeaveCalendarGroup" NOT NULL DEFAULT 'PERMANENT';

-- CreateTable
CREATE TABLE "LeaveCalendarDay" (
    "id" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "date" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "group" "LeaveCalendarGroup" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LeaveCalendarDay_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LeaveCalendarDay_group_year_date_idx" ON "LeaveCalendarDay"("group", "year", "date");

-- CreateIndex
CREATE UNIQUE INDEX "LeaveCalendarDay_year_group_date_key" ON "LeaveCalendarDay"("year", "group", "date");
