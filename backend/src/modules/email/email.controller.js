import { google } from 'googleapis';
import { ApiError } from "../../utils/api-error.js";
import { ApiResponse } from "../../utils/api-response.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { env } from "../../config/env.js";
import { User } from "../auth/user.model.js";
import { Email } from './email.model.js';
import { extractEmailBody, sanitizeForLLM } from './email.service.js';
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { aiUrgencyScore, constructDraft } from "../../ai/agents/communication.agent.js";
import { vectorStore } from "../../ai/rag/vectorStore.js";

const MAX_TRIAGE_BODY_CHARS = 500;
const MAX_DRAFT_BODY_CHARS = 3000;

const getMails = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const user = await User.findById(userId).select("googleAccessToken googleRefreshToken");

    if (!user || !user.googleAccessToken) {
        throw new ApiError(401, "Google access token is missing. Please authenticate via Google.");
    }

    const oauth2Client = new google.auth.OAuth2(
        env.googleClientId,
        env.googleClientSecret
    );

    oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken
    });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    try {
        const listResponse = await gmail.users.messages.list({
            userId: 'me',
            maxResults: 10,
            q: 'in:inbox -from:me'
        });

        const messages = listResponse.data.messages || [];

        if (messages.length === 0) {
            return res.status(200).json(new ApiResponse(200, [], "No emails found"));
        }

        const gmailIds = messages.map(m => m.id);

        const existingEmails = await Email.find({
            belongsTo: userId,
            gmailMessageId: { $in: gmailIds }
        });

        const existingIdSet = new Set(existingEmails.map(e => e.gmailMessageId));
        const newGmailIds = gmailIds.filter(id => !existingIdSet.has(id));

        if (newGmailIds.length > 0) {
            const fullNewMailsMap = new Map();
            const rawNewMailsForTriage = [];

            for (const messageId of newGmailIds) {
                const mailData = await gmail.users.messages.get({
                    userId: 'me',
                    id: messageId,
                    format: 'full'
                });

                const payload = mailData.data.payload;
                const headers = payload.headers;

                const getHeader = (headerName) => {
                    const header = headers.find(h => h.name.toLowerCase() === headerName.toLowerCase());
                    return header ? header.value : "";
                };

                const from = getHeader('From');
                const date = getHeader('Date');
                const subject = getHeader('Subject');
                const emailBody = extractEmailBody(payload);
                const fullCleanBody = sanitizeForLLM(emailBody);

                const triageBody = fullCleanBody.length > MAX_TRIAGE_BODY_CHARS
                    ? `${fullCleanBody.slice(0, MAX_TRIAGE_BODY_CHARS)}...`
                    : fullCleanBody;

                fullNewMailsMap.set(messageId, {
                    id: messageId,
                    from,
                    date,
                    subject,
                    fullBody: fullCleanBody
                });

                rawNewMailsForTriage.push({
                    id: messageId,
                    from,
                    date,
                    subject,
                    body: triageBody
                });
            }

            const triagedNewMails = await aiUrgencyScore(rawNewMailsForTriage, userId);

            const dbDocs = triagedNewMails.map(mail => {
                const fullMail = fullNewMailsMap.get(mail.id);
                return {
                    belongsTo: userId,
                    gmailMessageId: mail.id,
                    from: mail.from,
                    date: mail.date,
                    subject: mail.subject,
                    body: fullMail?.fullBody ?? "",
                    urgencyScore: mail.urgency_score,
                    isTaskCreate: mail.isTaskCreate,
                    isDraftNeeded: mail.isDraftNeeded
                };
            });

            await Email.insertMany(dbDocs);
        }

        const finalEmails = await Email.find({
            belongsTo: userId,
            gmailMessageId: { $in: gmailIds }
        }).sort({ urgencyScore: -1 });

        return res.status(200).json(
            new ApiResponse(200, finalEmails, "Mails retrieved and triaged successfully")
        );

    } catch (error) {
        throw new ApiError(500, `Failed to process emails: ${error.message}`);
    }
});

const clearQdrantCollection = async () => {
    const collectionName = vectorStore.collectionName || "VISTA";
    let nextOffset = undefined;

    do {
        const scrollResult = await vectorStore.client.scroll(collectionName, {
            limit: 100,
            offset: nextOffset,
            with_payload: false,
            with_vector: false,
        });

        const ids = (scrollResult.points || []).map((p) => p.id);
        if (ids.length > 0) {
            await vectorStore.client.delete(collectionName, {
                wait: true,
                points: ids,
            });
        }

        nextOffset = scrollResult.next_page_offset;
    } while (nextOffset !== null && nextOffset !== undefined);
};

const uploadPdfFile = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw new ApiError(400, "PDF file is required");
    }

    const filePath = req.file.path;
    const loader = new PDFLoader(filePath, {
        splitPages: false,
    });

    const rawDocs = await loader.load();
    const splitter = new RecursiveCharacterTextSplitter({
        chunkSize: 800,
        chunkOverlap: 150,
    });

    const splitDocs = await splitter.splitDocuments(rawDocs);
    const validDocs = splitDocs
        .map((doc) => ({
            ...doc,
            pageContent: doc.pageContent.replace(/[ \t]+\n/g, "\n").trim(),
            metadata: {
                source: req.file.originalname,
                uploadedAt: new Date().toISOString(),
            },
        }))
        .filter((doc) => doc.pageContent.length > 0);

    if (validDocs.length === 0) {
        throw new ApiError(400, "Uploaded PDF contains no extractable text");
    }

    await clearQdrantCollection();
    await vectorStore.addDocuments(validDocs);

    const fileData = {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        size: req.file.size,
        totalChunksCreated: validDocs.length,
    };

    return res
        .status(200)
        .json(new ApiResponse(200, fileData, "Old vectors cleared and PDF embedded successfully"));
});

const buildDraft = asyncHandler(async (req, res) => {
    const { id } = req.body;

    if (!id) {
        throw new ApiError(400, "Provide a mail id");
    }

    const email = await Email.findOne({ gmailMessageId: id, belongsTo: req.user._id });

    if (!email) {
        throw new ApiError(404, "Email draft not found");
    }

    const rawBody = String(email.body ?? "");
    const draftBody = rawBody.length > MAX_DRAFT_BODY_CHARS
        ? `${rawBody.slice(0, MAX_DRAFT_BODY_CHARS)}...`
        : rawBody;

    const llmContext = {
        from: email.from,
        date: email.date,
        subject: email.subject,
        body: draftBody
    };

    const draft = await constructDraft(llmContext);

    return res
        .status(200)
        .json(
            new ApiResponse(200, draft, "Success")
        );
});

const sendMailToUser = asyncHandler(async (req, res) => {
    const { id, to, subject, content } = req.body;

    if (!id || !to || !subject || !content) {
        throw new ApiError(400, "Missing required fields: to, subject, or content");
    }

    const userId = req.user._id;
    const user = await User.findById(userId).select("googleAccessToken googleRefreshToken");

    if (!user || !user.googleAccessToken) {
        throw new ApiError(401, "Google access token is missing. Please authenticate via Google.");
    }

    const oauth2Client = new google.auth.OAuth2(
        env.googleClientId,
        env.googleClientSecret
    );

    oauth2Client.setCredentials({
        access_token: user.googleAccessToken,
        refresh_token: user.googleRefreshToken
    });

    const gmail = google.gmail({ version: 'v1', auth: oauth2Client });

    const encodedSubject = `=?utf-8?B?${Buffer.from(subject).toString('base64')}?=`;

    const formattedHtmlBody = `
        <html>
            <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                ${content}
            </body>
        </html>
    `;

    const emailLines = [
        `To: ${to}`,
        'Content-type: text/html; charset=utf-8',
        'MIME-Version: 1.0',
        `Subject: ${encodedSubject}`,
        '',
        formattedHtmlBody
    ];

    const rawEmail = emailLines.join('\r\n');

    const encodedMessage = Buffer.from(rawEmail)
        .toString('base64')
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');

    try {
        await gmail.users.messages.send({
            userId: 'me',
            requestBody: {
                raw: encodedMessage,
            },
        });

        await Email.findOneAndUpdate(
            { gmailMessageId: id, belongsTo: userId },
            { $set: { isReplied: true } }
        );

        return res
            .status(200)
            .json(new ApiResponse(200, null, "Reply sent successfully via Gmail"));

    } catch (error) {
        throw new ApiError(500, `Failed to send email via Gmail: ${error.message}`);
    }
});

export {
    getMails,
    buildDraft,
    uploadPdfFile,
    sendMailToUser
};