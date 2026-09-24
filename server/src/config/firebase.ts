import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import config from "./index";
import logger from "./logger";

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: config.firebase.projectId,
      clientEmail: config.firebase.clientEmail,
      privateKey: config.firebase.privateKey,
    }),
  });

  logger.info("Firebase Admin initialized successfully");
}

export const auth = getAuth();