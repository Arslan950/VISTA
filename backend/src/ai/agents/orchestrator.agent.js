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

export const runMultiAgentOrchestrator = async (businessState) => {
    let companyPolicies = "Resolve customer complaints before sending marketing promos. Never promote out-of-stock or low-stock items.";
    try {
        const ragResults = await vectorStore.similaritySearch(
            "operational policy open complaints out-of-stock low-stock marketing block",
            2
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

You receive reports from 3 agents:
- communications: Unreplied customer emails sorted by urgency.
- operationsReport: Overdue tasks and out-of-stock items triaged by the Operations Agent.
- marketing: Inactive customers targeted for win-back promos (with 'hasOpenSupportTicket' flag).

YOUR JOB:
1. CONFLICTS ('conflictsResolved'):
   - For EVERY customer in 'marketing' with 'hasOpenSupportTicket: true', add their email to 'blockedCampaignEmails' and create a ["Marketing", "Communication"] conflict explaining which unreplied email blocked their promo.
   - If 'operationsReport' has out-of-stock items or 'lowStockItems' is non-empty, create a ["Marketing", "Operations"] conflict explaining that those products are blocked from win-back recommendations.

2. PRIORITIZED ACTION PLAN ('actionPlan' - MUST contain 3 to 5 items):
   - Rank 1 (Communication): Tell the owner which top urgent unreplied email(s) to reply to first so blocked customers are resolved.
   - Rank 2 (Operations): Tell the owner which overdue tasks to finish.
   - Rank 3 (Operations): Tell the owner which out-of-stock products to restock based on profit margin.
   - Rank 4 (Marketing): Tell the owner which eligible inactive customers (where hasOpenSupportTicket is false) are safe to send win-back campaigns to.

Return ONLY valid JSON matching this structure (no markdown):
{
  "executiveSummary": "Clear 2-3 sentence summary stating how many unreplied emails, overdue tasks, out-of-stock items, and blocked campaigns were found and prioritized.",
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

        const rawText = typeof response?.content === "string"
            ? response.content
            : JSON.stringify(response?.content ?? "");

        const cleanedText = rawText.replace(/```json/gi, "").replace(/```/g, "").trim();
        return OrchestrationResultSchema.parse(JSON.parse(cleanedText));
    } catch (error) {
        console.error("Orchestrator AI Evaluation failed, using fallback:", error.message);

        const blocked = businessState.marketing
            .filter((c) => c.hasOpenSupportTicket)
            .map((c) => c.email);

        const conflicts = businessState.marketing
            .filter((c) => c.hasOpenSupportTicket)
            .map((c) => ({
                agentsInvolved: ["Marketing", "Communication"],
                issue: `${c.name} (${c.email}) is due for a win-back promo but has an unreplied email: "${c.openTicketSubject}".`,
                resolution: `Blocked win-back campaign for ${c.email} until support replies.`
            }));

        return {
            executiveSummary: `Synthesized ${businessState.communications?.length || 0} unreplied emails, ${businessState.operationsReport?.length || 0} operational concerns, and ${businessState.marketing?.length || 0} inactive customers.`,
            conflictsResolved: conflicts,
            actionPlan: [],
            blockedCampaignEmails: blocked
        };
    }
};