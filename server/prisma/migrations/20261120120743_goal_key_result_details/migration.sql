-- AlterTable
ALTER TABLE "GoalKeyResult" ADD COLUMN     "autoUpdate" BOOLEAN,
ADD COLUMN     "dataSource" "GoalDataSource",
ADD COLUMN     "description" TEXT,
ADD COLUMN     "direction" "GoalProgressDirection",
ADD COLUMN     "dueAt" DATE,
ADD COLUMN     "endValue" DOUBLE PRECISION,
ADD COLUMN     "metricName" TEXT,
ADD COLUMN     "priority" "GoalPriority",
ADD COLUMN     "progressType" "GoalProgressType",
ADD COLUMN     "scope" "GoalScope",
ADD COLUMN     "startValue" DOUBLE PRECISION,
ADD COLUMN     "startsAt" DATE;
