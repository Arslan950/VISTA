import mongoose, { Schema } from "mongoose";

const taskSchema = new Schema({
    title: {
        type: String,
        required: true,
    },
    description: {
        type: String,
        default: ''
    },
    dueDate: {
        type: Date,
        required: true
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    status: {
        type: String,
        enum: ['todo', 'in_progress', 'done'],
        default: 'todo'
    },
    source: {
        type: String,
        enum: ['manual', 'agent', 'goal'],
        default: 'manual'
    },
    belongsTo: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    }
}, { timestamps: true });

taskSchema.index(
    { 
        belongsTo: 1, 
        title: 1, 
        description: 1, 
        dueDate: 1 
    },
    { 
        unique: true, 
        message: "A task with these exact details already exists." 
    }
);

export const task = mongoose.model("Tasks", taskSchema);