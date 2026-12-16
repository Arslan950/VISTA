import mongoose, { Schema } from "mongoose";

const emailSchema = new Schema(
    {
        belongsTo: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        gmailMessageId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },
        from: { type: String, required: true },
        date: { type: String, required: true },
        subject: { type: String, required: true },
        body: { type: String },
        urgencyScore: { type: Number, default: 1 },
        isTaskCreate: { type: Boolean, default: false },
        isDraftNeeded: { type: Boolean, default: false },
        isReplied: { type: Boolean, default: false }
    },
    { timestamps: true }
);

export const Email = mongoose.model("Email", emailSchema);