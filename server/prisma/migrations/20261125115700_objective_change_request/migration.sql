-- CreateEnum
CREATE TYPE "GoalChangeType" AS ENUM ('EDIT_GOAL', 'DELETE_GOAL', 'EDIT_KEY_RESULT', 'DELETE_KEY_RESULT');

-- CreateEnum
CREATE TYPE "GoalChangeStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'OBJECTIVE_APPROVAL_REQUESTED';
ALTER TYPE "NotificationType" ADD VALUE 'OBJECTIVE_CHANGE_REQUESTED';
ALTER TYPE "NotificationType" ADD VALUE 'OBJECTIVE_ASSIGNED';
ALTER TYPE "NotificationType" ADD VALUE 'OBJECTIVE_REVIEWED';

-- CreateTable
CREATE TABLE "GoalChangeRequest" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "keyResultId" TEXT,
    "type" "GoalChangeType" NOT NULL,
    "status" "GoalChangeStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB,
    "note" TEXT,
    "requestedById" TEXT NOT NULL,
    "reviewedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "GoalChangeRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GoalChangeRequest_goalId_status_idx" ON "GoalChangeRequest"("goalId", "status");

-- CreateIndex
CREATE INDEX "GoalChangeRequest_status_createdAt_idx" ON "GoalChangeRequest"("status", "createdAt");

-- AddForeignKey
ALTER TABLE "GoalChangeRequest" ADD CONSTRAINT "GoalChangeRequest_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "PerformanceGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
