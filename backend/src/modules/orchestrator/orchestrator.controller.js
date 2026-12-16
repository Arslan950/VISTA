import { asyncHandler } from "../../utils/async-handler.js";
import { ApiResponse } from "../../utils/api-response.js";
import { Email } from "../email/email.model.js";
import { task } from "../tasks/task.model.js";
import { Inventory } from "../inventory/inventory.model.js";
import { Sale } from "../sales/sale.model.js";
import { evaluateOperationsUrgency } from "../../ai/agents/operation.agent.js";
import { runMultiAgentOrchestrator } from "../../ai/agents/orchestrator.agent.js";

const DAY_MS = 86400000;

export const orchestrateBusiness = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const now = new Date();
    const inactiveCutoff = new Date(Date.now() - 30 * DAY_MS);

    const [
        urgentEmails,
        overdueTasks,
        outOfStockItems,
        lowStockItems,
        inactiveCustomersAgg
    ] = await Promise.all([
        Email.find({ belongsTo: userId, isReplied: false })
            .sort({ urgencyScore: -1 })
            .limit(5)
            .select("from subject urgencyScore -_id")
            .lean(),
        task.find({ belongsTo: userId, dueDate: { $lt: now }, status: { $ne: "done" } })
            .sort({ dueDate: 1 })
            .limit(5)
            .select("title description dueDate priority -_id")
            .lean(),
        Inventory.find({ owner: userId, stockQuantity: { $lte: 0 } })
            .sort({ profitPercentage: -1 })
            .limit(5)
            .select("productName category profitPercentage -_id")
            .lean(),
        Inventory.find({ owner: userId, stockQuantity: { $gt: 0, $lte: 5 } })
            .sort({ stockQuantity: 1 })
            .limit(5)
            .select("productName stockQuantity profitPercentage -_id")
            .lean(),
        Sale.aggregate([
            { $match: { owner: userId, status: { $nin: ["cancelled", "returned"] } } },
            { $sort: { orderDate: -1 } },
            {
                $group: {
                    _id: "$customer.email",
                    name: { $first: "$customer.name" },
                    lastOrderDate: { $first: "$orderDate" },
                    totalSpent: { $sum: "$totalAmount" }
                }
            },
            { $match: { lastOrderDate: { $lt: inactiveCutoff } } },
            { $sort: { totalSpent: -1 } },
            { $limit: 5 }
        ])
    ]);

    const operationsTriage = await evaluateOperationsUrgency(overdueTasks, outOfStockItems, userId);

    const marketingTargets = inactiveCustomersAgg.map((c) => {
        const emailLower = String(c._id ?? "").toLowerCase();
        const matchingMail = urgentEmails.find((mail) =>
            String(mail.from ?? "").toLowerCase().includes(emailLower)
        );
        return {
            email: c._id,
            name: c.name,
            totalSpent: Math.round(c.totalSpent),
            hasOpenSupportTicket: Boolean(matchingMail),
            openTicketSubject: matchingMail?.subject ?? null
        };
    });

    const businessState = {
        communications: urgentEmails,
        overdueTasks,
        outOfStockItems,
        lowStockItems,
        operationsReport: operationsTriage.slice(0, 5),
        marketing: marketingTargets
    };

    const orchestration = await runMultiAgentOrchestrator(businessState, userId);

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                orchestration,
                metrics: {
                    unrepliedEmailsCount: urgentEmails.length,
                    overdueTasksCount: overdueTasks.length,
                    outOfStockCount: outOfStockItems.length,
                    lowStockCount: lowStockItems.length,
                    inactiveCustomersCount: marketingTargets.length,
                    blockedCampaignsCount: orchestration.blockedCampaignEmails.length
                }
            },
            "Executive orchestration and tool execution completed"
        )
    );
});