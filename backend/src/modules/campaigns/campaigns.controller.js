import { ApiError } from "../../utils/api-error.js";
import { ApiResponse } from "../../utils/api-response.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { google } from "googleapis";
import { env } from "../../config/env.js";
import { User } from "../auth/user.model.js";
import { Email } from "../email/email.model.js";
import { createDraft } from "../../ai/agents/marketing.agent.js";

const winBackCampaign = asyncHandler(async (req, res) => {
    const { name, email, daysInactive, totalSpent, segment } = req.body;

    const customerName = String(name ?? "").trim();
    const customerEmail = String(email ?? "").trim().toLowerCase();

    if (!customerName || !customerEmail) {
        throw new ApiError(400, "Customer name and email are required.");
    }

    const escapedEmail = customerEmail.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const openSupportEmail = await Email.findOne({
        belongsTo: req.user._id,
        isReplied: false,
        from: { $regex: escapedEmail, $options: "i" }
    })
        .select("subject")
        .lean();

    if (openSupportEmail) {
        throw new ApiError(
            409,
            `Campaign blocked by Orchestrator: ${customerName} has an unresolved email ("${openSupportEmail.subject}"). Reply to their inquiry before sending a promotion.`
        );
    }

    const customer = {
        name: customerName,
        email: customerEmail,
        daysInactive: daysInactive || 30,
        totalSpent: totalSpent || 0,
        segment: segment
    };

    const draft = await createDraft(customer, req.user._id);

    return res.status(200).json(
        new ApiResponse(200, { draft: draft }, "Win-back draft generated successfully")
    );
});

const sendWinBackCampaign = asyncHandler(async (req, res) => {
    const to = String(req.body.to ?? "").trim().toLowerCase();
    const subject = String(req.body.subject ?? "").trim();
    const content = String(req.body.content ?? "").trim();

    if (!subject) throw new ApiError(400, "A valid email subject is required.");
    if (!content) throw new ApiError(400, "Email content is required.");

    const user = await User.findById(req.user._id).select("googleAccessToken googleRefreshToken");
    if (!user?.googleAccessToken) {
        throw new ApiError(401, "Google access token is missing. Please authenticate via Google.");
    }
    
    const oauth2Client = new google.auth.OAuth2(env.googleClientId, env.googleClientSecret);
    oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken,
    });

    const gmail = google.gmail({ version: "v1", auth: oauth2Client });
    const encodedSubject = `=?utf-8?B?${Buffer.from(subject).toString("base64")}?=`;
    const html = `<html><body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">${content}</body></html>`;
    const rawEmail = [
        `To: ${to}`,
        "Content-type: text/html; charset=utf-8",
        "MIME-Version: 1.0",
        `Subject: ${encodedSubject}`,
        "",
        html,
    ].join("\r\n");
    const raw = Buffer.from(rawEmail).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

    try {
        await gmail.users.messages.send({ userId: "me", requestBody: { raw } });
    } catch (error) {
        throw new ApiError(500, `Failed to send win-back email via Gmail: ${error.message}`);
    }

    return res.status(200).json(new ApiResponse(200, null, "Win-back email sent successfully via Gmail"));
});

export { winBackCampaign, sendWinBackCampaign };
