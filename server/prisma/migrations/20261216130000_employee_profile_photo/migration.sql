ALTER TABLE "Employee" ADD COLUMN "profilePhotoKey" TEXT;

CREATE TABLE "ProfilePhotoCleanup" (
    "objectKey" TEXT NOT NULL,
    "deleteAfter" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "uploadExpiresAt" TIMESTAMP(3),
    CONSTRAINT "ProfilePhotoCleanup_pkey" PRIMARY KEY ("objectKey")
);

CREATE INDEX "ProfilePhotoCleanup_deleteAfter_idx" ON "ProfilePhotoCleanup"("deleteAfter");
