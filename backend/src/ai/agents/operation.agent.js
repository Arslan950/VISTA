import { ChatGroq } from "@langchain/groq";
import { createAgent } from "langchain";
import * as z from "zod";
import { env } from "../../config/env.js";
import { createTaskTool } from "../tools/index.js";

export const model = new ChatGroq({
    apiKey: env.groqKey,
    maxTokens: 8000,
    model: "openai/gpt-oss-120b",
    temperature: 0
});

const OperationsTriageSchema = z.array(
    z.object({
        concern: z.string().describe("Specific description of the individual overdue task or out-of-stock product"),
        urgencyScore: z.number().int().min(1).describe("Urgency score (1 to N for tasks, based on profit margin for out-of-stock items)"),
        isTaskCreated: z.boolean().describe("False for overdue tasks, true for out-of-stock items since a single consolidated task is created")
    })
);

export const evaluateOperationsUrgency = async (overdueTasks, outOfStockItems, userId) => {
    const agent = createAgent({
        model: model,
        tools: [createTaskTool]
    });

    const currentDate = new Date().toISOString();
    const totalIssues = overdueTasks.length + outOfStockItems.length;

    if (totalIssues === 0) {
        return [];
    }

    const tokenOptimizedData = {
        overdueTasks: overdueTasks.map(t => ({ 
            title: t.title, 
            dueDate: t.dueDate,
            priority : t.priority,
        })),
        outOfStockItems: outOfStockItems.map(i => ({ 
            productName: i.productName, 
            category: i.category,
            profitPercentage: i.profitPercentage ?? 0 
        }))
    };

    const systemPrompt = `You are a strict Operations & Inventory Automation Agent. 
You will receive a JSON payload containing individual 'overdueTasks' and 'outOfStockItems'.
Total number of issues (N) = ${totalIssues}.

YOUR OBJECTIVES:
1. INDIVIDUAL ITEM ARRAY OUTPUT:
   - Return a flat JSON array where **EVERY INDIVIDUAL item** (each overdue task and each out-of-stock product) has its own separate object. Never group them into general categories.
   - For each overdue task, set 'concern' to name the task (e.g., "Task '[title]' is overdue"), assign an 'urgencyScore' (1 to ${totalIssues}), based upon the due date , priority and set 'isTaskCreated' to false.
   - For each out-of-stock item, set 'concern' to name the product (e.g., "Product '[productName]' is out of stock"), assign an 'urgencyScore' strictly defined by its profit margin ('profitPercentage' - higher profit margin items must get higher urgency scores), and set 'isTaskCreated' to true.

2. TOOL EXECUTION RULE (ONE CONSOLIDATED RESTOCK TASK):
   - DO NOT create any tasks for overdue tasks.
   - If and ONLY IF there is at least one out-of-stock item, you MUST call the 'create_task' tool EXACTLY ONCE to create a single consolidated task containing all out-of-stock items in the description.
   - If outOfStockItems is empty, DO NOT call the tool at all.

3. TOOL ARGUMENTS (if out-of-stock items exist):
   - title: "Urgent Restock Required: Out of Stock Inventory Items"
   - description: List all out-of-stock product names and categories.
   - dueDate: "${currentDate}"
   - priority: high or low or medium you decide
   - status: "todo"

OUTPUT FORMAT:
DO NOT call a tool named "json" OR "JSON".
No 2 concerns can have same urgency score , it can be only from 1 to ${totalIssues}
Return your final answer as a plain text message containing ONLY a valid JSON array matching this exact format (no markdown blocks):
[
    {
        "concern": "Task '...' is overdue",
        "urgencyScore": integer,
        "isTaskCreated": false
    },
    {
        "concern": "Product '...' is out of stock",
        "urgencyScore": integer (scaled from profitPercentage),
        "isTaskCreated": true
    }
]`;

    const messages = [
        { role: "system", content: systemPrompt },
        { role: "user", content: JSON.stringify(tokenOptimizedData) }
    ];

    try {
        const response = await agent.invoke(
            { messages }, 
            { configurable: { userId } }
        );

        let outputText = "";
        if (typeof response === "string") {
            outputText = response;
        } else if (response?.output && typeof response.output === "string") {
            outputText = response.output;
        } else if (response?.content && typeof response.content === "string") {
            outputText = response.content;
        } else if (Array.isArray(response?.messages) && response.messages.length > 0) {
            const lastMessage = response.messages[response.messages.length - 1];
            outputText = typeof lastMessage.content === "string" ? lastMessage.content : JSON.stringify(lastMessage.content);
        } else {
            outputText = JSON.stringify(response);
        }

        const cleanedText = outputText.replace(/```json/gi, '').replace(/```/g, '').trim();
        const parsedJson = JSON.parse(cleanedText);
        
        return OperationsTriageSchema.parse(parsedJson);

    } catch (error) {
        console.error("Operations AI Evaluation failed or parsing error:", error);
        
        const fallbackTasks = overdueTasks.map((t, idx) => ({
            concern: `Task '${t.title}' is overdue`,
            urgencyScore: idx + 1,
            isTaskCreated: false
        }));

        const fallbackInventory = outOfStockItems.map((i) => ({
            concern: `Product '${i.productName}' is out of stock`,
            urgencyScore: Math.round(i.profitPercentage || 1),
            isTaskCreated: true
        }));

        return [...fallbackTasks, ...fallbackInventory];
    }
};