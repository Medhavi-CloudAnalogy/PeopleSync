import { randomBytes } from "node:crypto";
import { auth } from "../config/firebase";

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
  await auth.deleteUser(uid).catch(() => undefined);
}
export async function setFirebaseUserDisabled(uid: string, disabled: boolean) {
  await auth.updateUser(uid, { disabled }).catch(() => undefined);
}