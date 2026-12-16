import { ChatGroq } from "@langchain/groq";
import { createAgent } from "langchain";
import * as z from "zod";
import { env } from "../../config/env.js";
import { Inventory } from "../../modules/inventory/inventory.model.js";
import { Sale } from "../../modules/sales/sale.model.js";
import {
  createCoupon,
  searchPastCoupons,
} from "../tools/index.js";
import { vectorStore } from "../rag/vectorStore.js";

export const model = new ChatGroq({
  apiKey: env.groqKey,
  maxTokens: 8000,
  model: "openai/gpt-oss-120b",
  temperature: 0.5,
  maxRetries: 4,
});

const DraftSchema = z.object({
  subject: z.string().min(1),
  content: z.string().min(1),
});

export const createDraft = async (customer, userId) => {
  const agent = createAgent({
    model,
    tools: [createCoupon, searchPastCoupons],
  });

  const filter = userId
    ? { must: [{ key: "metadata.userId", match: { value: String(userId) } }] }
    : undefined;

  const results = await vectorStore.similaritySearch(
    "Company name contact number return policy",
    5,
    filter
  );
  const context = results.map((res) => res.pageContent).join("\n");

  const availableInventory = await Inventory.find({
    owner: userId,
    stockQuantity: { $gt: 5 },
  })
    .sort({ stockQuantity: -1 })
    .limit(11)
    .select("productName category sellingPrice -_id")
    .lean();
  const inventoryString = JSON.stringify(availableInventory);

  const orders = await Sale.find({
    owner: userId,
    "customer.email": customer.email.trim().toLowerCase(),
    status: { $nin: ["cancelled", "returned"] },
  })
    .sort({ orderDate: -1 })
    .limit(10)
    .select("orderId orderDate totalAmount items")
    .lean();

  let historySummary = { hasHistory: false, suggestedDiscount: 50 };
  if (orders.length > 0) {
    const items = orders.flatMap((o) => o.items);
    const spent = orders.reduce((s, o) => s + o.totalAmount, 0);
    const avgOrderValue = Math.round(spent / orders.length);

    const rate = customer.segment === "repeat" ? 0.1 : 0.05;
    const suggestedDiscount = Math.min(Math.max(Math.round(avgOrderValue * rate), 50), 200);

    const categoryCounts = {};
    for (const i of items) {
      if (i.category) {
        categoryCounts[i.category] = (categoryCounts[i.category] || 0) + i.quantity;
      }
    }
    const topCategories = Object.entries(categoryCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([k]) => k);

    historySummary = {
      hasHistory: true,
      ordersConsidered: orders.length,
      avgOrderValue,
      suggestedDiscount,
      topCategories,
      lastOrders: orders
        .slice(0, 2)
        .map(
          (o) =>
            `#${o.orderId}: ${o.items
              .map((i) => `${i.quantity}x ${i.productName}`)
              .join(", ")}`
        ),
    };
  }

  const historyString = JSON.stringify(historySummary);
  const customersString = JSON.stringify(customer);

  const systemPrompt = `You are a senior retention marketing copywriter. Your job is to write a highly personalized, conversion-focused win-back email for an inactive customer.

Customer profile:
${customersString}

Customer Purchase History:
${historyString}

Business context:
${context}

Available In-Stock Inventory to recommend:
${inventoryString}

MANDATORY WORKFLOW (Execute these steps in order before writing the email):
1. Call search_past_coupons to check if the customer already has an unused, unexpired coupon.
2. If search_past_coupons returns found: false, call create_coupon_code with discountAmount set to the exact "suggestedDiscount" from Customer Purchase History and validDays: 14. If found: true, use that existing coupon code, discountAmount, and expiry date instead.

EMAIL STRUCTURE & QUALITY RULES:
- Subject Line: Must include the customer's first name, the exact discount amount, and their preferred category (from their Purchase History) or product type.
- Opening: Greet the customer by first name, mention how long it has been since their last order (using daysInactive), and explicitly name a product from their lastOrders if available.
- Privacy Rule: NEVER mention how much money the customer has spent (do not state totalSpent or avgOrderValue in the email).
- Offer Section: Clearly present the coupon code and its formatted expiration date (e.g., "26 Nov 2026") wrapped in <strong> tags.
- Product Recommendations: Suggest 2 to 3 products from the "Available In-Stock Inventory" list provided above that match their topCategories from their Purchase History. Never invent product names.
- Support & Sign-off: Briefly mention the return policy and support contact details (email/phone) ONLY if present in the Business context above—never invent contact info or policies. End with a warm sign-off.
- Formatting: Write clean HTML using only <p>, <strong>, <ul>, <li>, and <br/> tags on a single line (no \\n line breaks, no inline CSS styles, and no markdown).

Currency to use is INR (symbol: ₹). Never use USD or $.

FINAL OUTPUT INSTRUCTIONS:
After completing the tool steps above, DO NOT trigger any more tools. Respond with a plain text message containing ONLY this exact raw structure (no markdown code fences, no extra text):

{"subject": "Your subject line here", "content": "<html><body>Your clean HTML email body here</body></html>"}`;

  const messages = [
    { role: "system", content: systemPrompt },
    {
      role: "user",
      content: `Generate a personalized win-back email draft with a valid coupon and product recommendations for ${customer.name} (${customer.email}).`,
    },
  ];

  try {
    const response = await agent.invoke(
      { messages },
      { configurable: { userId, customerEmail: customer.email } }
    );

    const lastMessage = response?.messages?.[response.messages.length - 1];
    const rawText =
      typeof lastMessage?.content === "string"
        ? lastMessage.content
        : JSON.stringify(lastMessage?.content ?? "");

    const cleanedText = rawText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    const parsed = DraftSchema.parse(JSON.parse(cleanedText));
    return parsed;
  } catch (error) {
    console.error("Failed to generate marketing draft:", error);

    return {
      subject: `We miss you, ${customer.name}!`,
      content: `<html><body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
        <p>Hi ${customer.name},</p>
        <p>It's been a little while since your last visit, and we wanted to let you know we're thinking of you! We'd love to welcome you back to explore our latest additions.</p>
        <p>If you need any help finding the perfect item, just reply to this email. We are always here to help.</p>
        <p>Warm regards,<br/>The Support Team</p>
      </body></html>`,
    };
  }
};