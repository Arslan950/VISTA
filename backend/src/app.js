import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import healthCheckRouter from "./modules/healthCheck/healthCheck.route.js";
import authRouter from "./modules/auth/auth.route.js";
import taskRouter from "./modules/tasks/task.route.js";
import mailRouter from "./modules/email/email.route.js";
import campaignRouter from "./modules/campaigns/campaigns.route.js";
import salesRouter from "./modules/sales/sale.route.js";
import inventoryRouter from "./modules/inventory/inventory.route.js";
import operationRouter from "./modules/operation/operation.route.js";
import orchestratorRouter from "./modules/orchestrator/orchestrator.route.js";
import { errorHandler } from "./middleware/errorHandler.middleware.js";
import { ApiError } from "./utils/api-error.js";
import { env } from "./config/env.js";


const app = express();

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));

app.use(cors({
    origin: env.cors,
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
}))

app.use(cookieParser());

app.use("/api/healthcheck", healthCheckRouter);
app.use("/api/auth", authRouter);
app.use("/api/task",taskRouter);
app.use("/api/mails",mailRouter);
app.use("/api/campaign",campaignRouter);
app.use("/api/sales",salesRouter);
app.use("/api/inventory",inventoryRouter);
app.use("/api/operations", operationRouter);
app.use("/api/orchestrator", orchestratorRouter);

app.get("/", (req, res) => {
    res.send("hello world")
});

app.use((req, res, next) => {
    next(new ApiError(404, `Resource not found: ${req.method} ${req.originalUrl}`));
});

app.use(errorHandler);

export default app;