import { Router } from "express";
import { createTask, getTask , updateTask ,deleteTask } from "./task.controller.js";
import { verifyAccessToken } from "../../middleware/auth.middleware.js"
const router = Router();

router.use(verifyAccessToken);

router.route("/createTask").post(createTask);
router.route("/getTask").get(getTask);
router.route("/updateTask/:taskId").patch(updateTask)
router.route("/deleteTask/:taskId").delete(deleteTask);

export default router;