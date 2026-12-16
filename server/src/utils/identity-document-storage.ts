import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import config from "../config";

const UPLOAD_URL_TTL_SECONDS = 300;
const DOWNLOAD_URL_TTL_SECONDS = 300;
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_CONTENT_TYPES = new Set(["application/pdf", "image/jpeg", "image/png"]);
const ALLOWED_STORED_DOCUMENT_TYPES = new Set([
  "application/pdf",
  "image/jpeg",
  "image/png",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "text/plain",
]);

let client: S3Client | undefined;

function storage() {
  const { bucket, region } = config.documentStorage;
  if (!bucket || !region) {
    throw new Error("Document S3 storage is not configured");
  }
  client ??= new S3Client({ region });
  return { client, bucket };
}

function validateFile(contentType: string, fileSize: number, allowedTypes: Set<string>, label: string) {
  if (!allowedTypes.has(contentType)) {
    throw new Error(label === "Identity"
      ? "Only PDF, JPEG, and PNG identity files are supported"
      : "Unsupported document file type");
  }
  if (!Number.isInteger(fileSize) || fileSize < 1 || fileSize > MAX_FILE_SIZE) {
    throw new Error(label === "Identity"
      ? "Identity files must be between 1 byte and 10 MB"
      : "Document files must be between 1 byte and 10 MB");
  }
}

function signUploadUrl(objectKey: string, contentType: string, fileSize: number) {
  const { client: s3, bucket } = storage();
  return getSignedUrl(
    s3,
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ContentType: contentType,
      ContentLength: fileSize,
      ServerSideEncryption: "AES256",
    }),
    { expiresIn: UPLOAD_URL_TTL_SECONDS },
  );
}

export function validateIdentityFile(contentType: string, fileSize: number) {
  validateFile(contentType, fileSize, ALLOWED_CONTENT_TYPES, "Identity");
}

export async function createIdentityUploadUrl(
  objectKey: string,
  contentType: string,
  fileSize: number,
) {
  validateIdentityFile(contentType, fileSize);
  return signUploadUrl(objectKey, contentType, fileSize);
}

export function validateStoredDocumentFile(contentType: string, fileSize: number) {
  validateFile(contentType, fileSize, ALLOWED_STORED_DOCUMENT_TYPES, "Document");
}

export async function createStoredDocumentUploadUrl(
  objectKey: string,
  contentType: string,
  fileSize: number,
) {
  validateStoredDocumentFile(contentType, fileSize);
  return signUploadUrl(objectKey, contentType, fileSize);
}

export async function inspectIdentityObject(objectKey: string) {
  return inspectStoredDocumentObject(objectKey);
}

export async function inspectStoredDocumentObject(objectKey: string) {
  const { client: s3, bucket } = storage();
  return s3.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
}

export async function createIdentityDownloadUrl(objectKey: string, fileName: string) {
  return createStoredDocumentDownloadUrl(objectKey, fileName);
}

export async function createStoredDocumentDownloadUrl(objectKey: string, fileName: string) {
  const { client: s3, bucket } = storage();
  return getSignedUrl(
    s3,
    new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ResponseContentDisposition: `attachment; filename="${fileName.replace(/["\\\r\n]/g, "_")}"`,
    }),
    { expiresIn: DOWNLOAD_URL_TTL_SECONDS },
  );
}

export async function deleteIdentityObject(objectKey: string) {
  return deleteStoredDocumentObject(objectKey);
}

export async function deleteStoredDocumentObject(objectKey: string) {
  const { client: s3, bucket } = storage();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }));
}

export const identityDocumentFileRules = {
  maxFileSize: MAX_FILE_SIZE,
  allowedContentTypes: [...ALLOWED_CONTENT_TYPES],
};

export const storedDocumentFileRules = {
  maxFileSize: MAX_FILE_SIZE,
  allowedContentTypes: [...ALLOWED_STORED_DOCUMENT_TYPES],
};
