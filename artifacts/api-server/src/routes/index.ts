import { Router, type IRouter } from "express";
import healthRouter from "./health";
import propertiesRouter from "./properties";
import profileRouter from "./profile";
import kycRouter from "./kyc";
import subscriptionsRouter from "./subscriptions";
import favoritesRouter from "./favorites";
import reviewsRouter from "./reviews";
import analyticsRouter from "./analytics";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(propertiesRouter);
router.use(profileRouter);
router.use(kycRouter);
router.use(subscriptionsRouter);
router.use(favoritesRouter);
router.use(reviewsRouter);
router.use(analyticsRouter);
router.use(adminRouter);

export default router;
