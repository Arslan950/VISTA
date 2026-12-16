import { tool } from "langchain";
import * as z from "zod";
import { Coupon } from "../../modules/campaigns/coupon.model.js";

export const searchPastCoupons = tool(
  async (_input, config) => {
    const email = config?.configurable?.customerEmail?.trim().toLowerCase();
    if (!email) return JSON.stringify({ found: false });
    const c = await Coupon.findOne({ customerEmail: email, isUsed: false, expiresAt: { $gt: new Date() } })
      .sort({ createdAt: -1 }).select("code discountAmount expiresAt -_id").lean();
    return JSON.stringify(c ? { found: true, ...c } : { found: false });
  },
  {
    name: "search_past_coupons",
    description: "Check whether this customer already has an unused, unexpired coupon. Call before create_coupon_code.",
    schema: z.object({}),
  }
);