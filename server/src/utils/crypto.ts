import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import config from "../config";

const ALGO = "aes-256-gcm";

function getKey(): Buffer {
  if (!config.bankEncryptionKey) {
    throw new Error("BANK_ENCRYPTION_KEY is not set");
  }
  const key = Buffer.from(config.bankEncryptionKey, "base64");
  if (key.length !== 32) {
    throw new Error("BANK_ENCRYPTION_KEY must decode to 32 bytes");
  }
  return key;
}

// Stored format: iv.authTag.ciphertext, each base64, so one string fits in one column.
export function encrypt(plaintext: string): string {
  const key = getKey();  //32 bit AES key
  const iv = randomBytes(12); // generates a 12-byte initialization vector.
  const cipher = createCipheriv(ALGO, key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return [iv, authTag, ciphertext].map((b) => b.toString("base64")).join(".");
}

export function decrypt(stored: string): string {
  const key = getKey();
  const [ivB64, tagB64, dataB64] = stored.split(".");
  if (!ivB64 || !tagB64 || !dataB64) throw new Error("Malformed ciphertext");
  const decipher = createDecipheriv(ALGO, key, Buffer.from(ivB64, "base64"));
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  return Buffer.concat([
    decipher.update(Buffer.from(dataB64, "base64")),
    decipher.final(),
  ]).toString("utf8");
}

export function last4(accountNumber: string): string {
  return accountNumber.slice(-4);
}