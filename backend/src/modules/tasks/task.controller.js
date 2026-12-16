import { asyncHandler } from "../../utils/async-handler.js";
import { ApiResponse } from "../../utils/api-response.js";
import { ApiError } from "../../utils/api-error.js";
import { task } from "./task.model.js";

const createTask = asyncHandler(async (req, res) => {
    const { title, description, dueDate, priority, status, source } = req.body;

    if (!title || !dueDate) {
        throw new ApiError(400, "title and dueDate are required");
    }

    const existingTask = await task.findOne({
        belongsTo: req.user._id,
        title: title,
        description: description,
        dueDate: new Date(dueDate)
    });

    if (existingTask) {
        throw new ApiError(409, "A task with these exact details already exists.")
    }

    const createdTask = await task.create({
        title: title,
        description: description,
        dueDate: dueDate,
        priority: priority,
        status: status,
        source: source,
        belongsTo: req.user._id
    });

    if (!createdTask) {
        throw new ApiError(400, "Unable to create a task");
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, createdTask, "Task created successfully")
        )
});

const getTask = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const tasks = await task
        .find({ belongsTo: userId })
        .sort({ dueDate: 1 })
        .select("-createdAt -updatedAt -__v");

    if (!tasks) {
        throw new ApiError(400, "unable to find any tasks");
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, tasks, "fetched users task succesfully")
        )
});

const updateTask = asyncHandler(async (req, res) => {
    const { taskId } = req.params;
    const userId = req.user._id;

    const { title, description, dueDate, priority, status } = req.body;

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (dueDate !== undefined) updateData.dueDate = dueDate;
    if (priority !== undefined) updateData.priority = priority;
    if (status !== undefined) updateData.status = status;

    if (Object.keys(updateData).length === 0) {
        throw new ApiError(400, "Please provide at least one valid field to update.");
    }

    try {
        const updatedTask = await task.findOneAndUpdate(
            { _id: taskId, belongsTo: userId },
            { $set: updateData },
            {
                returnDocument: "after",
                runValidators: true,
            }
        ).select("-__v");

        if (!updatedTask) {
            throw new ApiError(404, "Task not found or you do not have permission to update it");
        }

        return res
            .status(200)
            .json(new ApiResponse(200, updatedTask, "Task updated successfully"));

    } catch (error) {
        if (error.code === 11000) {
            throw new ApiError(400, "Update failed: You already have another task with this exact title, description, and due date.");
        }

        throw error;
    }
});

const deleteTask = asyncHandler(async (req, res) => {
    const taskId = req.params.taskId;
    const userId = req.user._id;

    const deletedTask = await task.findOneAndDelete(
        {
            _id: taskId,
            belongsTo: userId,
        }
    );

    if (!deletedTask) {
        throw new ApiError(404, "Task not found or unauthorized")
    }

    return res
        .status(200)
        .json(
            new ApiResponse(200, {}, "Task deleted successfully")
        )
});

export {
    createTask,
    getTask,
    updateTask,
    deleteTask
}