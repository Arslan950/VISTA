import { tool } from "langchain";
import * as z from "zod";
import crypto from "node:crypto";
import { Coupon } from "../../modules/campaigns/coupon.model.js";

const MAX_AMOUNT = 200; 

export const createCoupon = tool(
  async ({ discountAmount, validDays = 14 }, config) => {
    const email = config?.configurable?.customerEmail?.trim().toLowerCase();
    if (!email) return JSON.stringify({ success: false });

    const open = await Coupon.findOne({ customerEmail: email, isUsed: false, expiresAt: { $gt: new Date() } }).lean();
    if (open) return JSON.stringify({ success: true, code: open.code, discountAmount: open.discountAmount, expiresAt: open.expiresAt });

    const amount = Math.min(Math.max(Math.round(discountAmount), 1), MAX_AMOUNT);
    const days = Math.min(Math.max(validDays, 1), 30);
    const code = `FLAT${crypto.randomBytes(3).toString("hex").toUpperCase()}`; 
    const expiresAt = new Date(Date.now() + days * 86400000);
    await Coupon.create({ code, discountAmount: amount, customerEmail: email, expiresAt });
    return JSON.stringify({ success: true, code, discountAmount: amount, expiresAt });
  },
  {
    name: "create_coupon_code",
    description: "Create a single-use fixed-amount coupon for the customer being emailed. Only if search_past_coupons found nothing.",
    schema: z.object({
      discountAmount: z.number().int().min(1).max(MAX_AMOUNT),
      validDays: z.number().int().min(1).max(30).optional(),
    }),
  }
);