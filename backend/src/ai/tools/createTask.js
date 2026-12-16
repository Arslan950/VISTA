import { tool } from "langchain";
import * as z from "zod";
import { task } from "../../modules/tasks/task.model.js";

export const createTaskTool = tool(
    async ({ title, description, dueDate, priority, status }, config) => {
        const userId = config?.configurable?.userId;
        if (!userId) {
            return "Error: no authenticated user in context. Cannot create task.";
        }

        const cleanTitle = title.trim();
        const escapedTitle = cleanTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

        try {
            const existingTask = await task.findOne({
                belongsTo: userId,
                title: { $regex: `^${escapedTitle}$`, $options: "i" },
                status: { $ne: "done" }
            });

            if (existingTask) {
                return `Task already exists (id: ${existingTask._id}). Skipped duplicate creation.`;
            }

            let parsedDate = new Date(dueDate);
            const tomorrowIST = new Date(Date.now() + 36 * 60 * 60 * 1000);
            if (isNaN(parsedDate.getTime()) || parsedDate <= new Date(Date.now() + 6 * 60 * 60 * 1000)) {
                parsedDate = tomorrowIST;
            }

            const createdTask = await task.create({
                title: cleanTitle,
                description: description,
                dueDate: parsedDate,
                priority: priority ?? "high",
                status: status ?? "todo",
                source: "agent",
                belongsTo: userId,
            });

            return JSON.stringify({
                success: true,
                id: createdTask._id,
                title: createdTask.title,
                dueDate: createdTask.dueDate,
                priority: createdTask.priority,
                status: createdTask.status,
            });
        } catch (err) {
            if (err.code === 11000) {
                return "A task with these exact details already exists. Skipped duplicate creation.";
            }
            return `Error creating task: ${err.message}`;
        }
    },
    {
        name: "create_task",
        description: "Create a new task for the current user. Call this ONCE per issue requiring a task. Requires title and dueDate.",
        schema: z.object({
            title: z.string().trim().min(1).describe("Short title of the task"),
            description: z.string().optional().describe("Optional details about the task. Defaults to empty."),
            dueDate: z.string().describe("Due date/time in ISO 8601 format"),
            priority: z.enum(["low", "medium", "high"]).optional().describe("Task priority. Defaults to medium."),
            status: z.enum(["todo", "in_progress", "done"]).optional().describe("Task status. Defaults to todo."),
        }),
    }
);