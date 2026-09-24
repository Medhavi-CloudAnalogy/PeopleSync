import type { Request } from "express";
import { auth as firebaseAuth } from "../config/firebase";
import prisma from "../config/prisma";

export async function getUserFromRequest(req: Request) {
  const header = req.headers.authorization || "";
  if (!header.startsWith("Bearer ")) return null;

  try {
    const decoded = await firebaseAuth.verifyIdToken(header.slice(7));

    let user = await prisma.user.findUnique({
      where: { firebaseUid: decoded.uid },
    });

    // First login: link the Firebase account to the pre-created HR record by email
    if (!user && decoded.email && decoded.email_verified) {
      const byEmail = await prisma.user.findUnique({
        where: { email: decoded.email.toLowerCase() },
      });
      if (byEmail && !byEmail.firebaseUid) {
        user = await prisma.user.update({
          where: { id: byEmail.id },
          data: { firebaseUid: decoded.uid },
        });
      }
    }

    return user?.isActive ? user : null;
  } catch {
    return null;
  }
}