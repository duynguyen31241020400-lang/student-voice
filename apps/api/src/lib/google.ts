import { google } from "googleapis";
import type { SessionData } from "@/lib/session";
import { getApiBaseUrl } from "@/lib/base-url";

const SCOPES = [
  "openid",
  "email",
  "profile",
  "https://www.googleapis.com/auth/documents",
];

export function getOAuth2Client() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ??
    `${getApiBaseUrl()}/api/auth/google/callback`;
  if (!clientId || !clientSecret) {
    throw new Error("GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET required");
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

export function getAuthUrl(state?: string): string {
  const oauth2 = getOAuth2Client();
  return oauth2.generateAuthUrl({
    access_type: "offline",
    scope: SCOPES,
    prompt: "consent",
    state,
  });
}

export async function exchangeCode(code: string): Promise<SessionData> {
  const oauth2 = getOAuth2Client();
  const { tokens } = await oauth2.getToken(code);
  oauth2.setCredentials(tokens);
  const oauth2api = google.oauth2({ version: "v2", auth: oauth2 });
  const me = await oauth2api.userinfo.get();
  return {
    accessToken: tokens.access_token!,
    refreshToken: tokens.refresh_token ?? undefined,
    email: me.data.email ?? undefined,
    expiry: tokens.expiry_date ?? undefined,
  };
}

export function docsClient(session: SessionData) {
  const oauth2 = getOAuth2Client();
  oauth2.setCredentials({
    access_token: session.accessToken,
    refresh_token: session.refreshToken,
  });
  return google.docs({ version: "v1", auth: oauth2 });
}

export interface DocTextRange {
  text: string;
  startIndex: number;
  endIndex: number;
}

export function extractFullText(
  body: { content?: unknown[] },
): { fullText: string; segments: { start: number; end: number; text: string }[] } {
  let fullText = "";
  const segments: { start: number; end: number; text: string }[] = [];
  for (const el of body.content ?? []) {
    const block = el as {
      paragraph?: {
        elements?: { textRun?: { content?: string | null } }[];
      };
    };
    const para = block.paragraph;
    if (!para?.elements) continue;
    for (const pe of para.elements) {
      const t = pe.textRun?.content ?? "";
      if (!t) continue;
      const start = fullText.length + 1;
      fullText += t;
      const end = fullText.length + 1;
      segments.push({ start, end, text: t });
    }
  }
  return { fullText, segments };
}

/** Parse doc and return full text; selection indices from extension optional */
export async function getDocumentText(
  session: SessionData,
  documentId: string,
  selection?: { startIndex: number; endIndex: number },
): Promise<DocTextRange> {
  const docs = docsClient(session);
  const doc = await docs.documents.get({ documentId });
  const { fullText } = extractFullText(doc.data.body ?? {});

  if (selection && selection.endIndex > selection.startIndex) {
    const text = fullText.slice(
      Math.max(0, selection.startIndex - 1),
      Math.max(0, selection.endIndex - 1),
    );
    return {
      text: text.trim() || fullText.trim(),
      startIndex: selection.startIndex,
      endIndex: selection.endIndex,
    };
  }

  return {
    text: fullText.trim(),
    startIndex: 1,
    endIndex: fullText.length + 1,
  };
}

export async function replaceDocumentRange(
  session: SessionData,
  documentId: string,
  startIndex: number,
  endIndex: number,
  newText: string,
): Promise<void> {
  const docs = docsClient(session);
  await docs.documents.batchUpdate({
    documentId,
    requestBody: {
      requests: [
        { deleteContentRange: { range: { startIndex, endIndex } } },
        {
          insertText: {
            location: { index: startIndex },
            text: newText,
          },
        },
      ],
    },
  });
}
