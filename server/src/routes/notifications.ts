import { Router } from "express";
import prisma from "../config/prisma";
import { getUserFromRequest } from "../middleware/auth";
import { subscribeToNotifications } from "../utils/notificationEvents";

const router = Router();

router.get("/notifications/events", async (req, res, next) => {
  try {
    const user = await getUserFromRequest(req);
    if (!user) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const employee = await prisma.employee.findUnique({
      where: { userId: user.id },
      select: { id: true },
    });
    if (!employee) {
      res.status(403).json({ error: "No employee profile is linked to this account" });
      return;
    }

    res.status(200).set({
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    });
    res.flushHeaders();
    res.write("retry: 3000\n\n");

    const unsubscribe = subscribeToNotifications(employee.id, res);
    res.on("close", unsubscribe);
  } catch (error) {
    next(error);
  }
});

export default router;
