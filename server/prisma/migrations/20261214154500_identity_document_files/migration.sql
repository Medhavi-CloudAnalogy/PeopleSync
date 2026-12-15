ALTER TABLE "PayrollProfile"
  ADD COLUMN "pfNumberCipher" TEXT,
  ADD COLUMN "pfNumberLast4" TEXT,
  ADD COLUMN "uanCipher" TEXT,
  ADD COLUMN "uanLast4" TEXT,
  ADD COLUMN "esiNumberCipher" TEXT,
  ADD COLUMN "esiNumberLast4" TEXT;

CREATE TABLE "IdentityDocumentFile" (
    "id" TEXT NOT NULL,
    "identityDocumentId" TEXT NOT NULL,
    "objectKey" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "contentType" TEXT NOT NULL,
    "fileSize" INTEGER NOT NULL,
    "uploadedById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IdentityDocumentFile_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "IdentityDocumentFile_objectKey_key" ON "IdentityDocumentFile"("objectKey");
CREATE INDEX "IdentityDocumentFile_identityDocumentId_idx" ON "IdentityDocumentFile"("identityDocumentId");
CREATE INDEX "IdentityDocumentFile_uploadedById_idx" ON "IdentityDocumentFile"("uploadedById");

ALTER TABLE "IdentityDocumentFile" ADD CONSTRAINT "IdentityDocumentFile_identityDocumentId_fkey"
FOREIGN KEY ("identityDocumentId") REFERENCES "IdentityDocument"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "IdentityDocumentFile" ADD CONSTRAINT "IdentityDocumentFile_uploadedById_fkey"
FOREIGN KEY ("uploadedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
