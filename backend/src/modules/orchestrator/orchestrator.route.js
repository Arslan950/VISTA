import { Router } from "express";
import { verifyAccessToken } from "../../middleware/auth.middleware.js";
import { orchestrateBusiness } from "./orchestrator.controller.js";

const router = Router();
router.use(verifyAccessToken);

router.route("/run").get(orchestrateBusiness);

export default router;
