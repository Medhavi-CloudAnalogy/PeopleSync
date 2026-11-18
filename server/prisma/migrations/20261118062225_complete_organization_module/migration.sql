-- AlterTable
ALTER TABLE "Department" ADD COLUMN     "headId" TEXT;

-- AlterTable
ALTER TABLE "Designation" ADD COLUMN     "grade" TEXT;

-- AlterTable
ALTER TABLE "Employee" ADD COLUMN     "businessUnitId" TEXT,
ADD COLUMN     "costCentreId" TEXT,
ADD COLUMN     "secondaryManagerId" TEXT;

-- AlterTable
ALTER TABLE "Team" ADD COLUMN     "leadId" TEXT;

-- CreateTable
CREATE TABLE "CostCentre" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CostCentre_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessUnit" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessUnit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmployeeOrganizationHistory" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "oldValue" TEXT,
    "newValue" TEXT,
    "effectiveAt" DATE NOT NULL,
    "reason" TEXT,
    "changedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EmployeeOrganizationHistory_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CostCentre_name_key" ON "CostCentre"("name");

-- CreateIndex
CREATE UNIQUE INDEX "CostCentre_code_key" ON "CostCentre"("code");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessUnit_name_key" ON "BusinessUnit"("name");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessUnit_code_key" ON "BusinessUnit"("code");

-- CreateIndex
CREATE INDEX "EmployeeOrganizationHistory_employeeId_effectiveAt_idx" ON "EmployeeOrganizationHistory"("employeeId", "effectiveAt");

-- CreateIndex
CREATE INDEX "EmployeeOrganizationHistory_changedById_idx" ON "EmployeeOrganizationHistory"("changedById");

-- CreateIndex
CREATE INDEX "EmployeeOrganizationHistory_field_idx" ON "EmployeeOrganizationHistory"("field");

-- CreateIndex
CREATE INDEX "Employee_secondaryManagerId_idx" ON "Employee"("secondaryManagerId");

-- CreateIndex
CREATE INDEX "Employee_costCentreId_idx" ON "Employee"("costCentreId");

-- CreateIndex
CREATE INDEX "Employee_businessUnitId_idx" ON "Employee"("businessUnitId");

-- AddForeignKey
ALTER TABLE "Department" ADD CONSTRAINT "Department_headId_fkey" FOREIGN KEY ("headId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Team" ADD CONSTRAINT "Team_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_costCentreId_fkey" FOREIGN KEY ("costCentreId") REFERENCES "CostCentre"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_businessUnitId_fkey" FOREIGN KEY ("businessUnitId") REFERENCES "BusinessUnit"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employee" ADD CONSTRAINT "Employee_secondaryManagerId_fkey" FOREIGN KEY ("secondaryManagerId") REFERENCES "Employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeOrganizationHistory" ADD CONSTRAINT "EmployeeOrganizationHistory_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmployeeOrganizationHistory" ADD CONSTRAINT "EmployeeOrganizationHistory_changedById_fkey" FOREIGN KEY ("changedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
