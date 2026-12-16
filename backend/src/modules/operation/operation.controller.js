import { task } from "../tasks/task.model.js";
import { Inventory } from "../inventory/inventory.model.js";
import { evaluateOperationsUrgency } from "../../ai/agents/operation.agent.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { ApiResponse } from "../../utils/api-response.js";

const runOperationsAgent = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const currentDate = new Date();

    const overdueTasks = await task.find({
        belongsTo: userId,
        dueDate: { $lt: currentDate },
        status: { $ne: "done" }
    })
    .select("title dueDate priority")
    .lean();

    const outOfStockItems = await Inventory.find({
        owner: userId,
        stockQuantity: { $lte: 0 }
    })
    .select("productName category profitPercentage")
    .lean();

    const triageResult = await evaluateOperationsUrgency(overdueTasks, outOfStockItems, userId);

    return res.status(200).json(
        new ApiResponse(200, {
            triage: triageResult,
            metrics: {
                overdueTasksCount: overdueTasks.length,
                outOfStockCount: outOfStockItems.length,
                totalIssues: overdueTasks.length + outOfStockItems.length
            }
        }, "Operations triage completed successfully")
    );
});

export { runOperationsAgent };