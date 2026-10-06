import { randomBytes } from "node:crypto";
import { auth } from "../config/firebase";
import logger from "../config/logger";

export async function ensureFirebaseUser(email: string): Promise<{ uid: string; created: boolean }> {
  try {
    const user = await auth.createUser({
      email,
      password: randomBytes(24).toString("base64url"), // nobody knows it; the employee sets their own
      emailVerified: false,
    });
    return { uid: user.uid, created: true };
    
  } catch (e) {
    if ((e as { code?: string }).code === "auth/email-already-exists") {
      const user = await auth.getUserByEmail(email);
      return { uid: user.uid, created: false };
    }
    throw e;
  }
}

export async function deleteFirebaseUser(uid: string) {
  // Log deletion failures while keeping Firebase cleanup best-effort.
  try {
    await auth.deleteUser(uid);
  } catch (error) {
    logger.error(error);
  }
}
export async function setFirebaseUserDisabled(uid: string, disabled: boolean) {
  // Log status-sync failures while keeping Firebase updates best-effort.
  try {
    await auth.updateUser(uid, { disabled });
  } catch (error) {
    logger.error(error);
  }
}