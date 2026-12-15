-- CreateTable
CREATE TABLE "EmployeeProfileDetails" (
    "id" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "middleName" TEXT,
    "displayName" TEXT,
    "maritalStatus" TEXT,
    "bloodGroup" TEXT,
    "physicallyHandicapped" BOOLEAN,
    "nationality" TEXT,
    "workNumber" TEXT,
    "residenceNumber" TEXT,
    "currentAddress" TEXT,
    "permanentAddress" TEXT,
    "professionalSummary" TEXT,
    "skills" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "education" JSONB,
    "familyMembers" JSONB,
    "previousExperience" JSONB,
    "jobDetails" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmployeeProfileDetails_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "EmployeeProfileDetails_employeeId_key" ON "EmployeeProfileDetails"("employeeId");

-- AddForeignKey
ALTER TABLE "EmployeeProfileDetails" ADD CONSTRAINT "EmployeeProfileDetails_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
