import { ChatGroq } from "@langchain/groq";
import * as z from "zod";
import { env } from "../../config/env.js";
import { vectorStore } from "../rag/vectorStore.js";

export const model = new ChatGroq({
    apiKey: env.groqKey,
    maxTokens: 2048,
    model: "openai/gpt-oss-120b",
    temperature: 0,
    maxRetries: 4
});

const OrchestrationResultSchema = z.object({
    executiveSummary: z.string(),
    conflictsResolved: z.array(
        z.object({
            agentsInvolved: z.array(z.string()),
            issue: z.string(),
            resolution: z.string()
        })
    ),
    actionPlan: z.array(
        z.object({
            rank: z.number().int().min(1),
            department: z.string(),
            action: z.string(),
            reason: z.string(),
            priority: z.string().optional()
        })
    ),
    blockedCampaignEmails: z.array(z.string())
});

const normalizeText = (str = "") =>
    String(str)
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();

const deduplicateActionPlan = (items = []) => {
    const seen = [];

    const filtered = items.filter((item) => {
        const normAction = normalizeText(item.action);
        const tokens = new Set(normAction.split(" ").filter((t) => t.length > 3));

        const isDuplicate = seen.some((prev) => {
            if (prev.normAction === normAction) return true;
            if (prev.normAction.includes(normAction) || normAction.includes(prev.normAction)) {
                return true;
            }
            const prevTokens = prev.tokens;
            if (tokens.size === 0 || prevTokens.size === 0) return false;
            const overlap = [...tokens].filter((t) => prevTokens.has(t)).length;
            const similarity = overlap / Math.min(tokens.size, prevTokens.size);
            return similarity >= 0.75;
        });

        if (isDuplicate) return false;
        seen.push({ normAction, tokens });
        return true;
    });

    return filtered.map((item, idx) => ({
        ...item,
        rank: idx + 1
    }));
};

const deduplicateConflicts = (conflicts = []) => {
    const map = new Map();
    for (const c of conflicts) {
        const key = `${[...(c.agentsInvolved || [])].sort().join("|")}::${normalizeText(c.issue)}`;
        if (!map.has(key)) {
            map.set(key, c);
        }
    }
    return [...map.values()];
};

export const runMultiAgentOrchestrator = async (businessState, userId) => {
    let companyPolicies =
        "Resolve customer complaints before sending marketing promos. Never promote out-of-stock or low-stock items.";
    try {
        const filter = userId
            ? { must: [{ key: "metadata.userId", match: { value: String(userId) } }] }
            : undefined;

        const ragResults = await vectorStore.similaritySearch(
            "operational policy open complaints out-of-stock low-stock marketing block",
            2,
            filter
        );
        
        if (ragResults.length > 0) {
            companyPolicies = ragResults
                .map((res) => res.pageContent)
                .join("\n")
                .slice(0, 1400);
        }
    } catch (ragErr) {
        console.warn("RAG lookup skipped:", ragErr.message);
    }

    const systemPrompt = `You are the Executive Orchestrator Agent for VISTA.
Company Policy (RAG): ${companyPolicies}

You receive business state from multiple agents:
- communications: Unreplied customer emails sorted by urgency.
- overdueTasks: Overdue tasks in the task list (some may have been auto-created from emails or restock alerts).
- outOfStockItems: Out-of-stock inventory products (sorted by profit margin).
- lowStockItems: Low-stock inventory products.
- operationsReport: Triaged operational concerns.
- marketing: Inactive customers targeted for win-back promos (with 'hasOpenSupportTicket' flag).

YOUR PRIMARY GOAL IS CONFLICT RESOLUTION & DEDUPLICATION:
1. CONFLICTS ('conflictsResolved' & 'blockedCampaignEmails'):
   - For EVERY customer in 'marketing' with 'hasOpenSupportTicket: true', include their email in 'blockedCampaignEmails' and record a ["Marketing", "Communication"] conflict explaining which unreplied email blocks their promo.
   - If 'outOfStockItems' or 'lowStockItems' is non-empty, record a ["Marketing", "Operations"] conflict explaining that affected products are blocked from win-back recommendations.
   - Deduplicate conflicts that describe the exact same underlying conflict.

2. NON-DUPLICATIVE PRIORITIZED ACTION PLAN ('actionPlan' - 1 to 5 distinct items):
   - Every item in 'actionPlan' MUST be a distinct, non-overlapping action. NEVER list two actions that solve the same customer issue or repeat the same restock work.
   - MERGE RELATED WORK:
     * If an unreplied email and an overdue task refer to the SAME customer/order/complaint (for example, replying about a poor-quality/damaged-shirt issue and a task to call that customer), combine them into ONE action (e.g., reply to the customer and complete the follow-up call/task together) rather than two separate plan steps.
     * If an overdue restock task (such as "Urgent Restock Required: Out of Stock Inventory Items") and 'outOfStockItems' refer to the SAME restock work, combine them into ONE restock action prioritizing higher-margin items.
   - Order actions logically: urgent customer/complaint resolution first, remaining distinct overdue tasks & high-margin restocks next, and win-back campaigns only for eligible customers (where 'hasOpenSupportTicket' is false and email is not in 'blockedCampaignEmails').

Return ONLY valid JSON matching this structure (no markdown):
{
  "executiveSummary": "Clear 2-3 sentence summary stating how many unreplied emails, overdue tasks, out-of-stock items, and blocked campaigns were found, deduplicated, and prioritized.",
  "conflictsResolved": [
    {
      "agentsInvolved": ["Marketing", "Communication"],
      "issue": "string",
      "resolution": "string"
    }
  ],
  "actionPlan": [
    {
      "rank": 1,
      "department": "Communication",
      "action": "string",
      "reason": "string",
      "priority": "High"
    }
  ],
  "blockedCampaignEmails": ["email@example.com"]
}`;

    const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(businessState) }
    ];

    try {
        const response = await model.invoke(messages, {
            response_format: { type: "json_object" }
        });

        const rawText =
            typeof response?.content === "string"
                ? response.content
                : JSON.stringify(response?.content ?? "");

        const cleanedText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
        const parsed = OrchestrationResultSchema.parse(JSON.parse(cleanedText));

        const blockedEmails = [...new Set((parsed.blockedCampaignEmails || []).map((e) => e.trim().toLowerCase()))];

        return {
            ...parsed,
            blockedCampaignEmails: blockedEmails,
            conflictsResolved: deduplicateConflicts(parsed.conflictsResolved),
            actionPlan: deduplicateActionPlan(parsed.actionPlan)
        };
    } catch (error) {
        console.error("Orchestrator AI Evaluation failed, using fallback:", error.message);

        const blocked = [
            ...new Set(
                (businessState.marketing || [])
                    .filter((c) => c.hasOpenSupportTicket)
                    .map((c) => String(c.email).trim().toLowerCase())
            )
        ];

        const conflicts = deduplicateConflicts(
            (businessState.marketing || [])
                .filter((c) => c.hasOpenSupportTicket)
                .map((c) => ({
                    agentsInvolved: ["Marketing", "Communication"],
                    issue: `${c.name} (${c.email}) is due for a win-back promo but has an unreplied email: "${c.openTicketSubject}".`,
                    resolution: `Blocked win-back campaign for ${c.email} until support replies.`
                }))
        );

        return {
            executiveSummary: `Synthesized ${businessState.communications?.length || 0} unreplied emails, ${businessState.overdueTasks?.length || 0} overdue tasks, ${businessState.outOfStockItems?.length || 0} out-of-stock items, and ${businessState.marketing?.length || 0} inactive customers.`,
            conflictsResolved: conflicts,
            actionPlan: [],
            blockedCampaignEmails: blocked
        };
    }
};