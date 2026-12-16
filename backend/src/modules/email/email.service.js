const extractEmailBody = (payload) => {
    let bodyData = "";

    const findTextOrHtmlPart = (part) => {
        if (part.mimeType === 'text/html' && part.body && part.body.data) {
            return part.body.data;
        }

        if (part.mimeType === 'text/plain' && part.body && part.body.data) {
            return part.body.data;
        }

        if (part.parts) {
            for (let subPart of part.parts) {
                const found = findTextOrHtmlPart(subPart);
                if (found) return found;
            }
        }
        return null;
    };

    if (payload.parts) {
        bodyData = findTextOrHtmlPart(payload) || "";
    }
    else if (payload.body && payload.body.data) {
        if (payload.mimeType === 'text/html' || payload.mimeType === 'text/plain') {
            bodyData = payload.body.data;
        }
    }

    if (bodyData) {
        const sanitizedBase64 = bodyData.replace(/-/g, '+').replace(/_/g, '/');
        return Buffer.from(sanitizedBase64, 'base64').toString('utf-8');
    }

    return "No readable text/html body found (May be a calendar invite, image, or attachment)";
};

const sanitizeForLLM = (text) => {
    if (!text) return "";

    let sanitized = text;

    const urlRegex = /(https?:\/\/[^\s]+)|(www\.[^\s]+)/gi;
    sanitized = sanitized.replace(urlRegex, '[link]');

    const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/gi;
    sanitized = sanitized.replace(emailRegex, '[email]');

    const htmlEntityRegex = /&[a-z]+;/gi;
    sanitized = sanitized.replace(htmlEntityRegex, ' ');

    sanitized = sanitized.replace(/\r/g, '');

    sanitized = sanitized.replace(/\s+/g, ' ');

    return sanitized.trim();
};

export {
    extractEmailBody,
    sanitizeForLLM
};