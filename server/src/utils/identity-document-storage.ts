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

let client: S3Client | undefined;

function storage() {
  const { bucket, region } = config.identityDocumentStorage;
  if (!bucket || !region) {
    throw new Error("Identity document S3 storage is not configured");
  }
  client ??= new S3Client({ region });
  return { client, bucket };
}

export function validateIdentityFile(contentType: string, fileSize: number) {
  if (!ALLOWED_CONTENT_TYPES.has(contentType)) {
    throw new Error("Only PDF, JPEG, and PNG identity files are supported");
  }
  if (!Number.isInteger(fileSize) || fileSize < 1 || fileSize > MAX_FILE_SIZE) {
    throw new Error("Identity files must be between 1 byte and 10 MB");
  }
}

export async function createIdentityUploadUrl(
  objectKey: string,
  contentType: string,
  fileSize: number,
) {
  validateIdentityFile(contentType, fileSize);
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

export async function inspectIdentityObject(objectKey: string) {
  const { client: s3, bucket } = storage();
  return s3.send(new HeadObjectCommand({ Bucket: bucket, Key: objectKey }));
}

export async function createIdentityDownloadUrl(objectKey: string, fileName: string) {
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
  const { client: s3, bucket } = storage();
  await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }));
}

export const identityDocumentFileRules = {
  maxFileSize: MAX_FILE_SIZE,
  allowedContentTypes: [...ALLOWED_CONTENT_TYPES],
};
