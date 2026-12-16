CREATE TYPE "StoredDocumentScope" AS ENUM ('COMPANY', 'DEPARTMENT', 'BUSINESS_UNIT', 'EMPLOYEE');

CREATE TABLE "StoredDocument" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "scope" "StoredDocumentScope" NOT NULL,
    "employeeId" TEXT,
    "departmentId" TEXT,
    "businessUnitId" TEXT,
    "objectKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoredDocument_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "StoredDocument_scope_target_check" CHECK (
        ("scope" = 'COMPANY' AND "employeeId" IS NULL AND "departmentId" IS NULL AND "businessUnitId" IS NULL) OR
        ("scope" = 'EMPLOYEE' AND "employeeId" IS NOT NULL AND "departmentId" IS NULL AND "businessUnitId" IS NULL) OR
        ("scope" = 'DEPARTMENT' AND "employeeId" IS NULL AND "departmentId" IS NOT NULL AND "businessUnitId" IS NULL) OR
        ("scope" = 'BUSINESS_UNIT' AND "employeeId" IS NULL AND "departmentId" IS NULL AND "businessUnitId" IS NOT NULL)
    )
);

CREATE UNIQUE INDEX "StoredDocument_objectKey_key" ON "StoredDocument"("objectKey");
CREATE INDEX "StoredDocument_companyId_scope_createdAt_idx" ON "StoredDocument"("companyId", "scope", "createdAt");
CREATE INDEX "StoredDocument_employeeId_createdAt_idx" ON "StoredDocument"("employeeId", "createdAt");
CREATE INDEX "StoredDocument_departmentId_createdAt_idx" ON "StoredDocument"("departmentId", "createdAt");
CREATE INDEX "StoredDocument_businessUnitId_createdAt_idx" ON "StoredDocument"("businessUnitId", "createdAt");
CREATE INDEX "StoredDocument_uploadedById_idx" ON "StoredDocument"("uploadedById");

ALTER TABLE "StoredDocument" ADD CONSTRAINT "StoredDocument_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoredDocument" ADD CONSTRAINT "StoredDocument_employeeId_fkey"
FOREIGN KEY ("employeeId") REFERENCES "Employee"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoredDocument" ADD CONSTRAINT "StoredDocument_departmentId_fkey"
FOREIGN KEY ("departmentId") REFERENCES "Department"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoredDocument" ADD CONSTRAINT "StoredDocument_businessUnitId_fkey"
FOREIGN KEY ("businessUnitId") REFERENCES "BusinessUnit"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoredDocument" ADD CONSTRAINT "StoredDocument_uploadedById_fkey"
FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
