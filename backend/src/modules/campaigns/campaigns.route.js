import {Router} from "express";
import {verifyAccessToken} from "../../middleware/auth.middleware.js";
import { sendWinBackCampaign, winBackCampaign } from "./campaigns.controller.js";

const router = Router();

router.use(verifyAccessToken);
router.route("/win-back").post(winBackCampaign);
router.route("/win-back/send").post(sendWinBackCampaign);

export default router ;
