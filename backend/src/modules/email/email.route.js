import {Router} from "express";
import {verifyAccessToken} from "../../middleware/auth.middleware.js";
import {buildDraft, getMails , uploadPdfFile , sendMailToUser} from "./email.controller.js";
import { uploadPdf } from "../../middleware/multer.middleware.js";

const router = Router();

router.route("/getMails").get(verifyAccessToken, getMails);
router.route("/getDraft").post(verifyAccessToken,buildDraft);
router.route("/upload-pdf").post(verifyAccessToken,uploadPdf.single("pdf"), uploadPdfFile);
router.route("/send-mail").post(verifyAccessToken,sendMailToUser);

export default router ;