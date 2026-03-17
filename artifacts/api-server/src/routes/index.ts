import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import requestsRouter from "./requests";
import offersRouter from "./offers";
import missionsRouter from "./missions";
import providersRouter from "./providers";
import paymentsRouter from "./payments";
import notificationsRouter from "./notifications";
import adminRouter from "./admin";
import messagesRouter from "./messages";
import ratingsRouter from "./ratings";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/auth", authRouter);
router.use("/requests", requestsRouter);
router.use("/requests/:requestId/offers", offersRouter);
router.use("/missions", missionsRouter);
router.use("/missions/:missionId/messages", messagesRouter);
router.use("/missions", ratingsRouter);
router.use("/providers", providersRouter);
router.use("/payments", paymentsRouter);
router.use("/notifications", notificationsRouter);
router.use("/admin", adminRouter);

export default router;
