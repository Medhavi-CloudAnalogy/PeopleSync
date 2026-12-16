import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import config from "../config";
import logger from "../config/logger";

export const PROFILE_PHOTO_MAX_BYTES = 2 * 1024 * 1024;
export const PROFILE_PHOTO_TYPES = ["image/jpeg", "image/png"] as const;
export const PROFILE_PHOTO_UPLOAD_TTL_SECONDS = 5 * 60;
export const PROFILE_PHOTO_CLEANUP_DELAY_MS = 60 * 60_000;

const PNG_HEADER = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
let client: S3Client | undefined;

function storage() {
  const { bucket, region } = config.documentStorage;
  if (!bucket || !region) throw new Error("Profile photo S3 storage is not configured");
  client ??= new S3Client({ region, requestChecksumCalculation: "WHEN_REQUIRED" });
  return { client, bucket };
}

function isProfilePhoto(body: Buffer, contentType: string) {
  if (contentType === "image/png") {
    return body.length >= 45 && body.subarray(0, 8).equals(PNG_HEADER)
      && body.readUInt32BE(8) === 13 && body.toString("ascii", 12, 16) === "IHDR"
      && body.readUInt32BE(body.length - 12) === 0
      && body.toString("ascii", body.length - 8, body.length - 4) === "IEND";
  }
  return contentType === "image/jpeg" && body.length >= 5
    && body[0] === 0xff && body[1] === 0xd8 && body[2] === 0xff
    && body[body.length - 2] === 0xff && body[body.length - 1] === 0xd9;
}

export async function signProfilePhotoUpload(objectKey: string, contentType: string, fileSize: number, signingDate: Date) {
  const { client, bucket } = storage();
  return getSignedUrl(client, new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: contentType,
    ContentLength: fileSize,
    IfNoneMatch: "*",
    ServerSideEncryption: "AES256",
  }), {
    signingDate,
    expiresIn: PROFILE_PHOTO_UPLOAD_TTL_SECONDS,
    signableHeaders: new Set(["content-type", "content-length", "if-none-match"]),
    unhoistableHeaders: new Set(["x-amz-server-side-encryption"]),
  });
}

export async function verifyProfilePhoto(objectKey: string) {
  const { client, bucket } = storage();
  const uploaded = await client.send(new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    Range: `bytes=0-${PROFILE_PHOTO_MAX_BYTES}`,
  }), { abortSignal: AbortSignal.timeout(30_000) });
  if (!uploaded.Body) return false;

  // The requested range bounds this read to one byte above the upload limit.
  const body = Buffer.from(await uploaded.Body.transformToByteArray());
  return body.length <= PROFILE_PHOTO_MAX_BYTES && isProfilePhoto(body, uploaded.ContentType ?? "");
}

export async function deleteProfilePhoto(objectKey: string) {
  const { client, bucket } = storage();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }), {
    abortSignal: AbortSignal.timeout(30_000),
  });
}

export async function profilePhotoUrl(objectKey: string | null | undefined) {
  if (!objectKey) return null;
  try {
    const { client, bucket } = storage();
    return await getSignedUrl(client, new GetObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      ResponseCacheControl: "private, max-age=300",
    }), { expiresIn: 15 * 60 });
  } catch (err) {
    logger.warn({ err }, "Could not sign profile photo URL");
    return null;
  }
}
