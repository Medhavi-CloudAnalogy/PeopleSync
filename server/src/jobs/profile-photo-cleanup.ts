import logger from "../config/logger";
import prisma from "../config/prisma";
import { deleteProfilePhoto } from "../utils/profile-photo-storage";

async function cleanUpProfilePhotos() {
  const due = await prisma.profilePhotoCleanup.findMany({
    where: { deleteAfter: { lte: new Date() } },
    orderBy: { deleteAfter: "asc" },
    take: 20,
  });

  const retryAt = new Date(Date.now() + 5 * 60_000);
  await Promise.all(due.map(async ({ objectKey, deleteAfter }) => {
    try {
      // Claim the deletion before touching S3 so an expired upload cannot be published.
      const claim = await prisma.profilePhotoCleanup.updateMany({
        where: { objectKey, deleteAfter },
        data: { deleteAfter: retryAt },
      });
      if (!claim.count) return;
      await deleteProfilePhoto(objectKey);
      await prisma.profilePhotoCleanup.deleteMany({ where: { objectKey, deleteAfter: retryAt } });
    } catch (err) {
      logger.warn({ err }, "Profile photo cleanup will retry");
    }
  }));
}

export function startProfilePhotoCleanup() {
  let running: Promise<void> | undefined;
  const timer = setInterval(() => {
    running ??= cleanUpProfilePhotos()
      .catch((err) => logger.error({ err }, "Could not run profile photo cleanup"))
      .finally(() => { running = undefined; });
  }, 60_000);
  timer.unref();

  return async () => {
    clearInterval(timer);
    await running;
  };
}
