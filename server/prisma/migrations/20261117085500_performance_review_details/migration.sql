-- CreateEnum
CREATE TYPE "GoalScope" AS ENUM ('INDIVIDUAL', 'ORGANIZATION');

-- CreateEnum
CREATE TYPE "CompetencyCategory" AS ENUM ('CORE', 'FUNCTIONAL', 'LEADERSHIP', 'BEHAVIORAL');

-- AlterTable
ALTER TABLE "Competency" ADD COLUMN     "category" "CompetencyCategory" NOT NULL DEFAULT 'CORE';

-- AlterTable
ALTER TABLE "ManagerReview" ADD COLUMN     "areasForImprovement" TEXT,
ADD COLUMN     "overallComments" TEXT,
ADD COLUMN     "strengths" TEXT;

-- AlterTable
ALTER TABLE "PerformanceGoal" ADD COLUMN     "scope" "GoalScope" NOT NULL DEFAULT 'INDIVIDUAL',
ALTER COLUMN "employeeId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "ReviewCycle" ADD COLUMN     "managerReviewDeadline" DATE,
ADD COLUMN     "selfAssessmentDeadline" DATE;

-- AlterTable
ALTER TABLE "SelfAssessment" ADD COLUMN     "areasForImprovement" TEXT,
ADD COLUMN     "comments" TEXT,
ADD COLUMN     "rating" INTEGER,
ADD COLUMN     "skillsDeveloped" TEXT,
ADD COLUMN     "strengths" TEXT;

-- CreateTable
CREATE TABLE "CompetencyDesignation" (
    "id" TEXT NOT NULL,
    "competencyId" TEXT NOT NULL,
    "designationId" TEXT NOT NULL,

    CONSTRAINT "CompetencyDesignation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompetencyDesignation_designationId_competencyId_idx" ON "CompetencyDesignation"("designationId", "competencyId");

-- CreateIndex
CREATE UNIQUE INDEX "CompetencyDesignation_competencyId_designationId_key" ON "CompetencyDesignation"("competencyId", "designationId");

-- AddForeignKey
ALTER TABLE "CompetencyDesignation" ADD CONSTRAINT "CompetencyDesignation_competencyId_fkey" FOREIGN KEY ("competencyId") REFERENCES "Competency"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompetencyDesignation" ADD CONSTRAINT "CompetencyDesignation_designationId_fkey" FOREIGN KEY ("designationId") REFERENCES "Designation"("id") ON DELETE CASCADE ON UPDATE CASCADE;
