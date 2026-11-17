DROP INDEX IF EXISTS "PerformanceGoal_employeeId_cycleId_status_idx";
DROP INDEX IF EXISTS "PerformanceFeedback_cycleId_recipientId_idx";

ALTER TABLE IF EXISTS "PerformanceGoal" DROP COLUMN IF EXISTS "cycleId";
ALTER TABLE IF EXISTS "PerformanceFeedback" DROP COLUMN IF EXISTS "cycleId";

DROP TABLE IF EXISTS "CompetencyRating";
DROP TABLE IF EXISTS "CompetencyDesignation";
DROP TABLE IF EXISTS "Competency";
DROP TABLE IF EXISTS "ManagerReview";
DROP TABLE IF EXISTS "SelfAssessment";
DROP TABLE IF EXISTS "ReviewCycleParticipant";
DROP TABLE IF EXISTS "ReviewCycle";

DROP TYPE IF EXISTS "CompetencyCategory";
DROP TYPE IF EXISTS "PerformanceSubmissionStatus";
DROP TYPE IF EXISTS "ReviewCycleStatus";

CREATE INDEX IF NOT EXISTS "PerformanceGoal_employeeId_status_idx"
  ON "PerformanceGoal"("employeeId", "status");
