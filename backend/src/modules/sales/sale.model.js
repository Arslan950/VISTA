import mongoose, { Schema } from "mongoose";

const saleSchema = new Schema(
    {
        owner: { type: Schema.Types.ObjectId, ref: "User", required: true },

        orderId: { type: String, required: true, trim: true },

        customer: {
            name: { type: String, required: true, trim: true },
            email: { type: String, required: true, trim: true, lowercase: true },
            phone: { type: String, trim: true },
        },

        items: [
            {
                productName: { type: String, required: true, trim: true }, 
                category: { type: String, required: true, trim: true },    
                size: { type: String, trim: true },                       
                color: { type: String, trim: true },
                quantity: { type: Number, required: true, min: [1, "Must sell at least 1 item"] },
                unitPrice: { type: Number, required: true, min: 0 },
                unitCost: { type: Number, default: 0, min: 0 },           
            },
        ],

        subtotal: { type: Number, required: true },
        discount: { type: Number, default: 0 },
        totalAmount: { type: Number, required: true }, 

        status: {
            type: String,
            enum: ["placed", "shipped", "delivered", "cancelled", "returned"],
            default: "placed",
        },

        orderDate: { type: Date, default: Date.now }, 
    },
    { timestamps: true }
);

saleSchema.index({ owner: 1, orderId: 1 }, { unique: true });
saleSchema.index({ owner: 1, orderDate: -1 });
saleSchema.index({ owner: 1, "customer.email": 1, orderDate: -1 });

export const Sale = mongoose.model("Sale", saleSchema);