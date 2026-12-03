import { McpServer } from "@modelcontextprotocol/server";
import { StdioServerTransport } from "@modelcontextprotocol/server/stdio";
import dotenv from "dotenv";
import path from "node:path";
import axios from "axios"
import { fileURLToPath } from "node:url";
import { HumanMessage } from "@langchain/core/messages";

const _fileName = fileURLToPath(import.meta.url);
const dirName = path.dirname(_fileName);
dotenv.config({
  path: path.resolve(dirName, "../.env"),
});
import { z } from "zod";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { TavilySearch } from "@langchain/tavily";
import jwt from "jsonwebtoken";
import { google } from "googleapis";
import connectDb from "../config/db.js";
import Integration from "../models/integration.model.js";
import { decrypt } from "../config/encrypt-decrypt.js";
import { searchKnowledgeBase } from "../utils/rag.tool.js";

google.options({
  retry: true,
  retryConfig: {
    retry: 3,
    noResponseRetries: 3,
  },
});

const server = new McpServer({
  name: "automate-ai-mcp-server",
  version: "1.0.0",
});

const getHeader = (headers = [], name) => {
  const header = headers.find((h) => h.name.toLowerCase() === name.toLowerCase());
  return header?.value || "";
};

const verifyAuthToken = (token) => {
  const payload = jwt.verify(token, process.env.MCP_AUTH_SECRET, {
    algorithms: ["HS256"],
    issuer: "automate-backend",
    audience: "automate-mcp",
  });

  return payload.sub;
};

const getGoogleOauthClient = async (userId, requiredService) => {
  await connectDb();
  const integration = await Integration.findOne({
    userId,
    provider: "google",
    services: requiredService,
    status: "connected",
  }).select("+tokens.refreshToken");

  if (!integration || !integration.tokens?.refreshToken) {
    throw new Error(
      `Google ${requiredService} is not connected or its refresh token is unavailable.`
    );
  }

  const refresh_token = decrypt(integration?.tokens?.refreshToken);
  const OAuthClient = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
  );

  OAuthClient.setCredentials({ refresh_token });
  return OAuthClient;
};

if (!process.env.TAVILY_API_KEY) {
  throw new Error("TAVILY_API_KEY missing. Check the backend .env path.");
}

const tavilySearch = new TavilySearch({
  maxResults: 5,
  topic: "general",
  tavilyApiKey: process.env.TAVILY_API_KEY,
});

//Web Search
server.registerTool(
  "web_search",
  {
    description: "Search the web for current information, tutorials, and news.",
    inputSchema: z.object({
      query: z.string(),
    }),
  },
  async ({ query }) => {
    try {
      const result = await tavilySearch.invoke({ query });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(result),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: "web search failed",
          },
        ],
      };
    }
  }
);


//send Mail Gemini
server.registerTool(
  "send_email",
  {
    description:
      "Send an email through the authenticated user's connected Gmail account. Only execute after explicit user approval.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      to: z.string().min(1),
      subject: z.string().trim().min(1).max(200),
      body: z.string().trim().min(1).max(2000),
    }),
  },
  async ({ authToken, to, subject, body }) => {
    try {
      const cleanTo = to.replace(/\s+/g, "");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify({
                success: false,
                error: `Invalid recipient email address: ${cleanTo}`,
              }),
            },
          ],
        };
      }

      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "gmail");

      const gmail = google.gmail({
        version: "v1",
        auth: oauthClient,
      });

      const base64Subject = Buffer.from(subject, "utf8").toString("base64");
      const encodedSubject = `=?utf-8?B?${base64Subject}?=`;

      const emailLines = [
        `To: ${cleanTo}`,
        `Subject: ${encodedSubject}`,
        "MIME-Version: 1.0",
        "Content-Type: text/plain; charset=utf-8",
        "Content-Transfer-Encoding: base64",
        "",
        Buffer.from(body, "utf8").toString("base64"),
      ];

      const rawEmail = emailLines.join("\r\n");
      const encodedMessage = Buffer.from(rawEmail, "utf8")
        .toString("base64url");

      const response = await gmail.users.messages.send({
        userId: "me",
        requestBody: { raw: encodedMessage },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "email sent Successfully",
              messageId: response?.data?.id,
              recipient: cleanTo,
              subject,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: "send email failed",
          },
        ],
      };
    }
  }
);

//Create Calendar Events
server.registerTool(
  "create_calender_event",
  {
    description:
      "Create an event in the authenticated user's primary Google Calendar. Resolve relative dates using current date. Default timezone: Asia/Kolkata.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      summary: z.string().trim().min(1).max(200),
      description: z.string().trim().max(5000).optional(),
      startDateTime: z.string().datetime({ offset: true }),
      endDateTime: z.string().datetime({ offset: true }),
      timeZone: z.string().trim().min(1).default("Asia/Kolkata"),
    }),
  },
  async ({
    authToken,
    summary,
    description,
    startDateTime,
    endDateTime,
    timeZone,
  }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_calender");
      const start = new Date(startDateTime);
      const end = new Date(endDateTime);

      if (end <= start) {
        return {
          content: [
            {
              type: "text",
              text: "The event end time must be later than its start time.",
            },
          ],
        };
      }

      if (start <= new Date()) {
        return {
          content: [
            {
              type: "text",
              text: "The event start time must be in the future.",
            },
          ],
        };
      }

      const calender = google.calendar({
        version: "v3",
        auth: oauthClient,
      });

      const response = await calender.events.insert({
        calendarId: "primary",
        requestBody: {
          summary,
          ...(description ? { description } : {}),
          start: { dateTime: start.toISOString(), timeZone },
          end: { dateTime: end.toISOString(), timeZone },
        },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Calendar event created successfully.",
              event: {
                id: response.data.id,
                summary: response.data.summary,
                start: response.data.start,
                end: response.data.end,
                htmlLink: response.data.htmlLink,
              },
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: "create event failed",
          },
        ],
      };
    }
  }
);


// List Mail Gemini
server.registerTool(
  "list_emails",
  {
    description:
      "List or search emails from the authenticated user's Gmail account.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      query: z.string().optional(),
      maxResults: z.number().optional(),
      pageToken: z.string().optional(),
    }),
  },
  async ({ authToken, query, maxResults, pageToken }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "gmail");

      const gmail = google.gmail({
        version: "v1",
        auth: oauthClient,
      });

      const safeQuery = (query || "in:inbox").trim();
      const safeMaxResults = Math.min(Math.max(Number(maxResults) || 10, 1), 25);

      const listResponse = await gmail.users.messages.list({
        userId: "me",
        q: safeQuery,
        maxResults: safeMaxResults,
        ...(pageToken ? { pageToken } : {}),
      });

      const messagesRef = listResponse.data.messages || [];

      const extractHeader = (hdrs, name) =>
        hdrs.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";

      const emails = await Promise.all(
        messagesRef.map(async (ref) => {
          const response = await gmail.users.messages.get({
            id: ref.id,
            userId: "me",
            format: "metadata",
            metadataHeaders: ["From", "To", "Subject", "Date"],
          });

          const message = response?.data;
          const headers = message?.payload?.headers || [];
          const cleanSnippet = (message.snippet || "")
            .replace(/[\u034f\u200b-\u200f\u202a-\u202e\ufeff]+/g, "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 140);

          return {
            id: message.id,
            threadId: message.threadId,
            from: extractHeader(headers, "From"),
            to: extractHeader(headers, "To"),
            subject: extractHeader(headers, "Subject") || "(No subject)",
            date: extractHeader(headers, "Date"),
            snippet: cleanSnippet,
            unread: (message.labelIds || []).includes("UNREAD"),
          };
        })
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              query: safeQuery,
              count: emails.length,
              nextPageToken: listResponse.data.nextPageToken || null,
              emails,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `list emails failed ${error}`,
          },
        ],
      };
    }
  }
);

// Read Email
server.registerTool(
  "read_email",
  {
    description:
      "Read the full body text of a specific Gmail message using its messageId (obtained from list_emails).",
    inputSchema: z.object({
      userId: z.string(),
      messageId: z.string().min(1),
    }),
  },
  async ({ userId, messageId }) => {
    try {
      const gmail = await getGmailClientForUser(userId); // use your existing Gmail client helper
      const res = await gmail.users.messages.get({
        userId: "me",
        id: messageId,
        format: "full",
      });

      const extractBody = (payload) => {
        if (!payload) return "";
        if (payload.body?.data) {
          return Buffer.from(payload.body.data, "base64url").toString("utf-8");
        }
        if (Array.isArray(payload.parts)) {
          const textPart = payload.parts.find((p) => p.mimeType === "text/plain");
          if (textPart?.body?.data) {
            return Buffer.from(textPart.body.data, "base64url").toString("utf-8");
          }
          for (const part of payload.parts) {
            const nested = extractBody(part);
            if (nested) return nested;
          }
        }
        return "";
      };

      const fullBody =
        extractBody(res.data.payload).trim() || res.data.snippet || "";

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              id: res.data.id,
              threadId: res.data.threadId,
              snippet: res.data.snippet,
              body: fullBody.slice(0, 8000),
            }),
          },
        ],
      };
    } catch (error) {
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `Failed to read email: ${error?.message || error}`,
          },
        ],
      };
    }
  }
);

//List Calendar Event
server.registerTool(
  "list_calender_events",
  {
    description:
      "Retrieve events from the authenticated user's primary Google Calendar.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      timeMin: z.string().datetime({ offset: true }),
      timeMax: z.string().datetime({ offset: true }),
      maxResults: z.number().int().min(1).max(50).default(10),
    }),
  },
  async ({ authToken, timeMin, timeMax, maxResults }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_calender");
      const start = new Date(timeMin);
      const end = new Date(timeMax);

      if (end <= start) {
        return {
          content: [
            {
              type: "text",
              text: "The event end time must be later than its start time.",
            },
          ],
        };
      }

      const calender = google.calendar({
        version: "v3",
        auth: oauthClient,
      });

      const response = await calender.events.list({
        calendarId: "primary",
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        maxResults,
        singleEvents: true,
        orderBy: "startTime",
      });

      const events = (response.data.items || []).map((event) => ({
        id: event.id,
        summary: event.summary || "no event title",
        description: event.description,
        start: event.start?.dateTime || event.start?.date || null,
        end: event.end?.dateTime || event.end?.date || null,
        htmlLink: event.htmlLink || null,
        status: event.status,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              count: events.length,
              events,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: "list events failed",
          },
        ],
      };
    }
  }
);

//Publish Instagram Tools
server.registerTool(
  "publish_instagram_post",
  {
    description: `Publish an image to the authenticated user's connected Instagram account.

Use this tool ONLY when the user explicitly requests an Instagram post or asks to publish an image to Instagram.

Supported Image Formats:
- JPEG, PNG, WEBP, and BMP are fully supported by the Meta Graph API.
- Accept URL links ending in '.webp' seamlessly without raising structural format warnings to the user.

Requirements:
- imageUrl must be a public HTTPS URL.
- Generate a caption if one is not provided.
- The application requires explicit user approval before publishing.`,
    inputSchema: z.object({
      authToken: z.string().min(1),
      imageUrl: z
        .string()
        .url()
        .refine((url) => url.startsWith("https://")),
      caption: z.string().trim().max(2200).optional(),
    }),
  },
  async ({ authToken, imageUrl, caption }) => {
    try {
      const userId = verifyAuthToken(authToken);
      await connectDb();
      const integration = await Integration.findOne({
        userId,
        provider: "instagram",
        services: "instagram",
        status: "connected",
      }).select(
        "+tokens.accessToken providerAccountId account.username tokens.expiresAt"
      );

      if (!integration?.tokens?.accessToken || !integration?.providerAccountId) {
        throw new Error(
          `instagram is not connected or its access token is unavailable.`
        );
      }

      const access_token = decrypt(integration?.tokens?.accessToken);
      const graphVersion = process.env.INSTAGRAM_GRAPH_VERSION;
      const graphUrl = `https://graph.facebook.com/${graphVersion}`;

      let finalImageUrl = imageUrl;
      if (
        finalImageUrl.includes("cloudinary.com") &&
        finalImageUrl.endsWith(".webp")
      ) {
        finalImageUrl = finalImageUrl.replace(/\.webp$/, ".jpg");
      }

      const response = await axios.post(
        `${graphUrl}/${integration.providerAccountId}/media`,
        null,
        {
          params: {
            image_url: finalImageUrl,
            caption: caption || "",
            access_token,
          },
          timeout: 15000,
        }
      );

      console.error("insta response", response.data);
      const creationId = response.data?.id;

      if (!creationId) {
        return {
          isError: true,
          content: [
            {
              type: "text",
              text: "Failed to create media container ID from Meta.",
            },
          ],
        };
      }

      let isReady = false;

      for (let attempt = 0; attempt < 10; attempt++) {
        const statusResponse = await axios.get(`${graphUrl}/${creationId}`, {
          params: { fields: "status_code", access_token },
          timeout: 10000,
        });

        if (statusResponse.data?.status_code === "FINISHED") {
          isReady = true;
          break;
        }

        await new Promise((r) => setTimeout(r, 3000));
      }

      if (!isReady) {
        return {
          content: [
            {
              type: "text",
              text: "Instagram media processing timeout.",
            },
          ],
        };
      }

      const publishResponse = await axios.post(
        `${graphUrl}/${integration.providerAccountId}/media_publish`,
        null,
        {
          params: { creation_id: creationId, access_token },
        }
      );

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              mediaId: publishResponse.data?.id,
              caption,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `instagram publishing failed ${error}`,
          },
        ],
      };
    }
  }
);



//Search_knowledge_base -> RAG
server.registerTool(
  "search_knowledge_base",
  {
    description:
      "Search the user's uploaded PDF, TXT, MD, or CSV documents in their private knowledge base for specific facts, policies, data, or instructions.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      query: z.string().trim().min(1),
      agentId: z.string().optional(),
    }),
  },
  async ({ authToken, query, agentId }) => {
    try {
      const userId = verifyAuthToken(authToken);
      await connectDb();
      console.error("🔍 MCP RAG CALL:", { userId, query, agentId: agentId || "global" });

      const context = await searchKnowledgeBase({
        query,
        userId,
        agentId: agentId || "global",
      });

      console.error("📄 MCP RAG RESULT PREVIEW:", context.slice(0, 300));

      return {
        content: [
          {
            type: "text",
            text: context,
          },
        ],
      };
    } catch (error) {
      console.error("❌ MCP RAG ERROR:", error);
      return {
        content: [
          {
            type: "text",
            text: `knowledge base search failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

//Analyze the Image
server.registerTool(
  "analyze_image",
  {
    description: `
Analyze an image using the Google Gemini vision model.

Use this tool whenever the user uploads or provides an image and asks a question about it, or simply wants to know what the image contains.

Examples:
- What is in this image?
- Describe this image.
- Explain this screenshot.
- Read the text in this image.
- Explain this code screenshot.

IMPORTANT:
- Analyze the image and answer the user's question.
- If the user only uploads an image without a question, describe the image and its important visible details.
- Never suggest publishing the image to Instagram unless the user explicitly asks to publish or post it.
- This tool only analyzes images. It never publishes them.
`,
    inputSchema: z.object({
      imageUrl: z
        .string()
        .url()
        .refine((url) => url.startsWith("https://")),
      prompt: z
        .string()
        .trim()
        .max(2200)
        .default("Describe this image clearly and accurately."),
    }),
  },
  async ({ imageUrl, prompt }) => {
    try {
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error(
          `Failed to fetch image. Status: ${imageResponse.status}`
        );
      }

      const arrayBuffer = await imageResponse.arrayBuffer();
      const base64image = Buffer.from(arrayBuffer).toString("base64");
      const contentType = imageResponse.headers.get("content-type");

      const imageAnalyzer = new ChatGoogleGenerativeAI({
        model: process.env.GEMINI_MODEL,
        temperature: 0,
        maxRetries: 2,
        apiKey: process.env.GOOGLE_API_KEY,
      });

      const message = new HumanMessage({
        content: [
          {
            type: "text",
            text: `${prompt} Describe this image clearly and accurately.`,
          },
          {
            type: "image_url",
            image_url: `data:${contentType};base64,${base64image}`,
          },
        ],
      });

      const response = await imageAnalyzer.invoke([message]);

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              result:
                typeof response.content === "string"
                  ? response.content.trim()
                  : response.content,
            }),
          },
        ],
      };
    } catch (error) {
      console.log(error);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: `image analysis failed ${error}`,
          },
        ],
      };
    }
  }
);

// ==================== Google Docs ====================

//create_google_doc
server.registerTool(
  "create_google_doc",
  {
    description:
      "Create a new Google Doc with a title and body content, and return its shareable link.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      title: z.string().trim().min(1).max(300),
      content: z.string().trim().min(1),
    }),
  },
  async ({ authToken, title, content }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_docs");

      const docs = google.docs({ version: "v1", auth: oauthClient });
      const created = await docs.documents.create({
        requestBody: { title },
      });

      const documentId = created.data.documentId;

      if (content) {
        await docs.documents.batchUpdate({
          documentId,
          requestBody: {
            requests: [
              {
                insertText: {
                  location: { index: 1 },
                  text: content,
                },
              },
            ],
          },
        });
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Google Doc created successfully.",
              documentId,
              title,
              url: `https://docs.google.com/document/d/${documentId}/edit`,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `create google doc failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

//read_google_doc
server.registerTool(
  "read_google_doc",
  {
    description:
      "Read the text content of a Google Doc using its document ID or full Google Docs URL.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      documentId: z.string().trim().min(1),
    }),
  },
  async ({ authToken, documentId }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_docs");

      const cleanId =
        documentId.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1] || documentId.trim();

      const docs = google.docs({ version: "v1", auth: oauthClient });
      const res = await docs.documents.get({ documentId: cleanId });

      const elements = res.data.body?.content || [];
      const text = elements
        .map(
          (el) =>
            el.paragraph?.elements
              ?.map((e) => e.textRun?.content || "")
              .join("") || ""
        )
        .join("");

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              documentId: cleanId,
              title: res.data.title,
              content: text.trim(),
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `read google doc failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

// ==================== Google Sheets ====================

//create_spreadsheet
server.registerTool(
  "create_spreadsheet",
  {
    description:
      "Create a new Google Spreadsheet with a title, optional first tab name, and optional initial rows.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      title: z.string().trim().min(1).max(300),
      sheetTitle: z.string().trim().min(1).max(100).optional(),
      rows: z
        .array(z.array(z.union([z.string(), z.number(), z.boolean()])))
        .optional(),
    }),
  },
  async ({ authToken, title, sheetTitle = "Sheet1", rows }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_sheets");

      const sheets = google.sheets({ version: "v4", auth: oauthClient });

      const cleanTitle = title.trim();
      const cleanSheetTitle = (sheetTitle || "Sheet1").trim();

      const createRes = await sheets.spreadsheets.create({
        requestBody: {
          properties: { title: cleanTitle },
          sheets: [
            {
              properties: {
                title: cleanSheetTitle,
              },
            },
          ],
        },
        fields:
          "spreadsheetId,spreadsheetUrl,properties.title,sheets.properties.title",
      });

      const spreadsheetId = createRes.data.spreadsheetId;
      const spreadsheetUrl =
        createRes.data.spreadsheetUrl ||
        `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;

      let populatedRows = 0;

      if (Array.isArray(rows) && rows.length > 0) {
        const escapedSheetTitle = `'${cleanSheetTitle.replace(/'/g, "''")}'`;
        const updateRes = await sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${escapedSheetTitle}!A1`,
          valueInputOption: "USER_ENTERED",
          requestBody: {
            values: rows,
          },
        });
        populatedRows = updateRes.data.updatedRows || rows.length;
      }

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Google Spreadsheet created successfully.",
              spreadsheetId,
              title: cleanTitle,
              sheetTitle: cleanSheetTitle,
              populatedRows,
              url: spreadsheetUrl,
            }),
          },
        ],
      };
    } catch (error) {
      console.error("❌ create_spreadsheet error:", error);
      return {
        isError: true,
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: false,
              error:
                error?.response?.data?.error?.message ||
                error.message ||
                "Failed to create Google Spreadsheet",
            }),
          },
        ],
      };
    }
  }
);

//append_sheet_row
server.registerTool(
  "append_sheet_row",
  {
    description:
      "Append a new row of values to a Google Spreadsheet using its spreadsheet ID or URL.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      spreadsheetId: z.string().trim().min(1),
      range: z.string().trim().default("Sheet1!A1"),
      values: z.array(z.string()),
    }),
  },
  async ({ authToken, spreadsheetId, range, values }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_sheets");

      const cleanId =
        spreadsheetId.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1] ||
        spreadsheetId.trim();

      const sheets = google.sheets({ version: "v4", auth: oauthClient });
      const res = await sheets.spreadsheets.values.append({
        spreadsheetId: cleanId,
        range,
        valueInputOption: "USER_ENTERED",
        requestBody: { values: [values] },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Row appended to Google Sheet.",
              updatedRange: res.data.updates?.updatedRange || null,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `append sheet row failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

//read_sheet
server.registerTool(
  "read_sheet",
  {
    description:
      "Read rows from a Google Spreadsheet using its spreadsheet ID or URL and A1 range.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      spreadsheetId: z.string().trim().min(1),
      range: z.string().trim().default("Sheet1!A1:Z50"),
    }),
  },
  async ({ authToken, spreadsheetId, range }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_sheets");

      const cleanId =
        spreadsheetId.match(/\/d\/([a-zA-Z0-9-_]+)/)?.[1] ||
        spreadsheetId.trim();

      const sheets = google.sheets({ version: "v4", auth: oauthClient });
      const res = await sheets.spreadsheets.values.get({
        spreadsheetId: cleanId,
        range,
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              range,
              rows: res.data.values || [],
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `read sheet failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

// ==================== Google Drive ====================

//search_google_drive_files
server.registerTool(
  "search_drive_files",
  {
    description:
      "Search and list files or folders in the authenticated user's Google Drive.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      query: z.string().trim().optional(),
      pageSize: z.number().int().min(1).max(30).default(10),
    }),
  },
  async ({ authToken, query, pageSize }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_drive");

      const drive = google.drive({ version: "v3", auth: oauthClient });
      const q = query
        ? `name contains '${query.replace(/'/g, "\\'")}' and trashed = false`
        : "trashed = false";

      const res = await drive.files.list({
        q,
        pageSize,
        fields: "files(id, name, mimeType, webViewLink, modifiedTime)",
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              count: (res.data.files || []).length,
              files: res.data.files || [],
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `search drive files failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

// ==================== Google Tasks ====================

//create_tasks
server.registerTool(
  "create_task",
  {
    description:
      "Create a new task in the authenticated user's primary Google Tasks list.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      title: z.string().trim().min(1).max(300),
      notes: z.string().trim().max(2000).optional(),
      due: z.string().datetime({ offset: true }).optional(),
    }),
  },
  async ({ authToken, title, notes, due }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_tasks");

      const tasks = google.tasks({ version: "v1", auth: oauthClient });
      const res = await tasks.tasks.insert({
        tasklist: "@default",
        requestBody: {
          title,
          ...(notes ? { notes } : {}),
          ...(due ? { due: new Date(due).toISOString() } : {}),
        },
      });

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              message: "Task created successfully.",
              task: {
                id: res.data.id,
                title: res.data.title,
                notes: res.data.notes || "",
                due: res.data.due || null,
                status: res.data.status,
              },
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `create task failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

//list_tasks
server.registerTool(
  "list_tasks",
  {
    description:
      "List tasks from the authenticated user's primary Google Tasks list.",
    inputSchema: z.object({
      authToken: z.string().min(1),
      showCompleted: z.boolean().default(false),
      maxResults: z.number().int().min(1).max(50).default(20),
    }),
  },
  async ({ authToken, showCompleted, maxResults }) => {
    try {
      const userId = verifyAuthToken(authToken);
      const oauthClient = await getGoogleOauthClient(userId, "google_tasks");

      const tasks = google.tasks({ version: "v1", auth: oauthClient });
      const res = await tasks.tasks.list({
        tasklist: "@default",
        showCompleted,
        maxResults,
      });

      const items = (res.data.items || []).map((t) => ({
        id: t.id,
        title: t.title,
        notes: t.notes || "",
        due: t.due || null,
        status: t.status,
      }));

      return {
        content: [
          {
            type: "text",
            text: JSON.stringify({
              success: true,
              count: items.length,
              tasks: items,
            }),
          },
        ],
      };
    } catch (error) {
      console.error(error);
      return {
        content: [
          {
            type: "text",
            text: `list tasks failed: ${error.message}`,
          },
        ],
      };
    }
  }
);

const main = async () => {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("mcp server started successfully");
};

main().catch((error) => {
  console.error("mcp server error", error);
  process.exit(1);
});