import { Router } from "express";
import notificationRoutes from "./notifications";

const router = Router();

router.use(notificationRoutes);

export default router;