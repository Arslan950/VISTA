import mongoose, { Schema } from "mongoose";

const couponSchema = new Schema({
    code: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        uppercase: true
    },
    discountAmount: {
        type: Number,
        required: true,
        min: 1
    },
    customerEmail: {
        type: String,
        default: null, 
        lowercase: true,
        trim: true
    },
    expiresAt: {
        type: Date,
        required: true
    },
    isUsed: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

export const Coupon = mongoose.model("Coupon", couponSchema);