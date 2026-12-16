import { Router } from "express";
import { verifyAccessToken } from "../../middleware/auth.middleware.js";
import { runOperationsAgent } from "./operation.controller.js";

const router = Router();

router.use(verifyAccessToken);
router.route("/triage").get(runOperationsAgent);

export default router;