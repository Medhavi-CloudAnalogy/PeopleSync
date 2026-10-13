-- CreateEnum
CREATE TYPE "LeaveAccrual" AS ENUM ('UPFRONT', 'MONTHLY');

-- AlterTable
ALTER TABLE "LeaveRequest" ADD COLUMN     "cancelReason" TEXT,
ADD COLUMN     "cancelledAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "LeaveType" ADD COLUMN     "accrual" "LeaveAccrual" NOT NULL DEFAULT 'UPFRONT',
ADD COLUMN     "allowHalfDay" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "backdatedLimitDays" INTEGER DEFAULT 30,
ADD COLUMN     "description" TEXT,
ADD COLUMN     "isUnlimited" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxConsecutiveDays" INTEGER,
ADD COLUMN     "minNoticeDays" INTEGER NOT NULL DEFAULT 0;

-- CreateIndex
CREATE INDEX "LeaveRequest_status_fromDate_idx" ON "LeaveRequest"("status", "fromDate");
