-- CreateEnum
CREATE TYPE "GoalProgressType" AS ENUM ('PERCENTAGE', 'NUMBER', 'CURRENCY');

-- CreateEnum
CREATE TYPE "GoalProgressDirection" AS ENUM ('INCREASE_FROM', 'DECREASE_FROM');

-- CreateEnum
CREATE TYPE "GoalDataSource" AS ENUM ('JIRA', 'SALESFORCE', 'GITHUB');

-- CreateTable
CREATE TABLE "SuccessMetric" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "progressType" "GoalProgressType" NOT NULL,
    "startValue" DOUBLE PRECISION NOT NULL,
    "endValue" DOUBLE PRECISION NOT NULL,
    "direction" "GoalProgressDirection" NOT NULL,
    "metricName" TEXT,
    "autoUpdate" BOOLEAN NOT NULL DEFAULT false,
    "dataSource" "GoalDataSource",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SuccessMetric_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "GoalKeyResult" (
    "id" TEXT NOT NULL,
    "goalId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "GoalKeyResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "SuccessMetric_goalId_key" ON "SuccessMetric"("goalId");

-- CreateIndex
CREATE INDEX "GoalKeyResult_goalId_position_idx" ON "GoalKeyResult"("goalId", "position");

-- AddForeignKey
ALTER TABLE "SuccessMetric" ADD CONSTRAINT "SuccessMetric_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "PerformanceGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "GoalKeyResult" ADD CONSTRAINT "GoalKeyResult_goalId_fkey" FOREIGN KEY ("goalId") REFERENCES "PerformanceGoal"("id") ON DELETE CASCADE ON UPDATE CASCADE;
