import dotenv from "dotenv";
dotenv.config();
import { ChatGroq } from "@langchain/groq";
import { MessagesAnnotation, StateGraph, interrupt,Command } from "@langchain/langgraph";
import { ToolNode } from "@langchain/langgraph/prebuilt";
// import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
// import { MongoClient } from "mongodb";
import { checkpointer } from "./mongoCheckpointer.js";
import { getMcpTools } from "../mcp/langgraph-mcp.js";
import { SystemMessage, HumanMessage, ToolMessage } from "@langchain/core/messages";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { DynamicStructuredTool } from "@langchain/core/tools";
import { z } from "zod";
import jwt from "jsonwebtoken";


const llm = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
  maxTokens: undefined,
  maxRetries: 2,
});


const findTool = (tools, names) => {
  return tools.find((tool) => names?.includes(tool.name));
};


const makeAuthToken = (userId) => {
  return jwt.sign({}, process.env.MCP_AUTH_SECRET, {
    algorithm: "HS256",
    subject: String(userId),
    expiresIn: "2m",
    issuer: "automate-backend",
    audience: "automate-mcp",
  });
};

const generateCaption = async (imageUrl) => {
  try {
    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
    }

    const contentType =
      imageResponse.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await imageResponse.arrayBuffer();
    const base64image = Buffer.from(arrayBuffer).toString("base64");

    const imageAnalyzer = new ChatGoogleGenerativeAI({
      model: process.env.GEMINI_MODEL,
      temperature: 0,
      maxRetries: 2,
    });

    const message = new HumanMessage({
      content: [
        {
          type: "text",
          text: `Analyze this image and generate a catchy social media caption with relevant hashtags. STRICT RULE: Do not include any greetings, introductory text, explanations, or conversational filler (like 'Sure, here is...', 'Here is a caption'). Output ONLY the caption and hashtags.`,
        },
        {
          type: "image_url",
          image_url: `data:${contentType};base64,${base64image}`,
        },
      ],
    });

    const response = await imageAnalyzer.invoke([message]);
    return response.content.trim();
  } catch (error) {
    console.log(error);
    return error;
  }
};

const limitMessageContext = (message, maxChars = 2000) => {
  if (typeof message.content !== "string") {
    return message;
  }
  if (message.content.length <= maxChars) {
    return message;
  }

  return {
    ...message,
    content: message.content.slice(0, maxChars) + "\n[content truncated]",
  };
};


export const createAgentGraph = async (agent, userId, hasKnowledgeDocs = false) => {
  const mcpTools = await getMcpTools();
//   console.log(mcpTools.map((tool) => tool.name));
  // console.log("mcpTools", mcpTools);

  const enabledTools = new Set(agent.tools || []);
  const isToolEnabled = (tool) => enabledTools.has(tool);

  const webSearchMCPTool = findTool(mcpTools, ["web_search", "automate_web_search"]);
  const sendEmailMCPTool = findTool(mcpTools, ["send_email", "automate_send_email"]);
  const createEventMCPTool = findTool(mcpTools, ["create_calender_event", "automate_create_calender_event" ]);
  const listEmailsMCPTool = findTool(mcpTools, ["list_emails", "automate_list_emails"]);
  const listCalenderEventsMCPTool = findTool(mcpTools, ["list_calender_events", "automate_list_calender_events"]);
  const publishOnInstagramMCPTool = findTool(mcpTools, ["publish_instagram_post", "automate_publish_instagram_post"]);
  const analyzeImageMCPTool = findTool(mcpTools, ["analyze_image", "automate_analyze_image"]);
  const createGoogleDocMCPTool = findTool(mcpTools, ["create_google_doc", "automate_create_google_doc"]);
  const readGoogleDocMCPTool = findTool(mcpTools, ["read_google_doc", "automate_read_google_doc"]);
  const appendSheetRowMCPTool = findTool(mcpTools, ["append_sheet_row", "automate_append_sheet_row"]);
  const readSheetMCPTool = findTool(mcpTools, ["read_sheet", "automate_read_sheet"]);
  const searchDriveFilesMCPTool = findTool(mcpTools, ["search_drive_files", "automate_search_drive_files"]);
  const createTaskMCPTool = findTool(mcpTools, ["create_task", "automate_create_task"]);
  const listTasksMCPTool = findTool(mcpTools, ["list_tasks", "automate_list_tasks"]);
  const createSpreadsheetMCPTool = findTool(mcpTools, ["create_spreadsheet", "automate_create_spreadsheet"]);
  const searchKnowledgeBaseMCPTool = findTool(mcpTools, ["search_knowledge_base", "automate_search_knowledge_base"]);

  const finalTools = [];

  if (searchKnowledgeBaseMCPTool && hasKnowledgeDocs ) {
    console.log("<==============================================>")
    console.log("   searchKnowledgeBaseMCPTool is called by AI   ")
    console.log("<===============================================>")
    finalTools.push(
      new DynamicStructuredTool({
        name: "search_knowledge_base",
        description: `Search the user's uploaded PDF, TXT, MD, or CSV documents in their private knowledge base for specific facts, policies, data, or instructions. Always cite the source file name when using retrieved information.`,
        schema: z.object({
          query: z
            .string()
            .trim()
            .min(1)
            .describe("The search query to look up in the uploaded documents"),
        }),
        func: async ({ query }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await searchKnowledgeBaseMCPTool.invoke({
              authToken,
              query,
              agentId: String(agent._id),
            });

            const textResult =
              typeof result === "string"
                ? result
                : Array.isArray(result)
                  ? result.map((item) => item?.text ?? JSON.stringify(item)).join("\n")
                  : result?.content?.[0]?.text ?? JSON.stringify(result);

            console.log("\n================ RAG RETRIEVED CHUNKS ================");
            console.log("Query:", query);
            console.log("Agent ID:", String(agent._id));
            console.log("Chunks:\n", textResult);
            console.log("======================================================\n");

            return textResult;
          } catch (error) {
            console.error("❌ MCP search_knowledge_base error:", error);
            return "knowledge base search failed";
          }
        },
      })
    );
  }

  if (webSearchMCPTool && isToolEnabled("web_search")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "web_search",
        description: `Search the web for current information, news, tutorials, documentation, and factual questions.`,
        schema: z.object({
          query: z.string().describe("The search query"),
        }),
        func: async ({ query }) => {
          try {
            const result = await webSearchMCPTool.invoke({ query });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP search error:", error);
            return "web search failed";
          }
        },
      })
    );
  }

  if (sendEmailMCPTool && isToolEnabled("send_email")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "send_email",
        description: `Send an email using the authenticated user's connected Gmail account.

                    Infer a suitable email subject and body from the user's request.

                    If the user says "send an email and say hello":
                    - Subject: Hello
                    - Body: hello

                    Ask for the recipient email only if it is missing and cannot be inferred from the conversation.

                    Never ask for authentication tokens, API keys, passwords, or user IDs.

                    The application will request explicit approval before sending the email.`,
        schema: z.object({
          to: z.string().min(1).describe("recipient email address"),
          subject: z.string().trim().min(1).max(200).describe("email subject"),
          body: z.string().trim().min(1).max(2000).describe("email body"),
        }),
        func: async ({ to, subject, body }) => {
          try {
            const cleanTo = to.replace(/\s+/g, "");
            const authToken = makeAuthToken(userId);
            const result = await sendEmailMCPTool.invoke({
              authToken,
              to: cleanTo,
              subject,
              body,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP send_email error:", error);
            return "send email failed";
          }
        },
      })
    );
  }

  if (createEventMCPTool && isToolEnabled("create_calender_event")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "create_calender_event",
        description: `Create an event in the authenticated user's primary Google Calendar.

  Infer the title and description from the user's request.

  Date and time rules:
  - Interpret today, tomorrow, and weekday references using the current date and time supplied in the conversation.
  - Default timezone: Asia/Kolkata.
  - If duration is missing, use 30 minutes.
  - Use ISO 8601 date-time strings with explicit timezone offsets.
  - If an essential meeting time is missing and cannot be inferred, ask the user instead of inventing a time.

  The application requires explicit approval before creating an event.`,
        schema: z.object({
          summary: z.string().trim().min(1).max(200).describe("event title"),
          description: z
            .string()
            .trim()
            .max(5000)
            .optional()
            .describe("event description"),
          startDateTime: z
            .string()
            .datetime({ offset: true })
            .describe("Event start in ISO 8601 with timezone offset"),
          endDateTime: z
            .string()
            .datetime({ offset: true })
            .describe("Event end in ISO 8601 with timezone offset"),
          timeZone: z
            .string()
            .trim()
            .min(1)
            .default("Asia/Kolkata")
            .describe("timezone"),
        }),
        func: async ({
          summary,
          description,
          startDateTime,
          endDateTime,
          timeZone,
        }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await createEventMCPTool.invoke({
              authToken,
              summary,
              description,
              startDateTime,
              endDateTime,
              timeZone,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP create_calender_event error:", error);
            return "create calendar event failed";
          }
        },
      })
    );
  }

  if (listEmailsMCPTool && isToolEnabled("list_emails")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "list_emails",
        description: `Search or list emails from the authenticated user's connected Gmail.

  Examples:
  - Show my latest emails.
  - Show unread emails.
  - Find emails from a specific sender.
  - Find emails about an invoice.

  Use Gmail search syntax:
  - in:inbox
  - is:unread
  - from:someone@example.com
  - subject:invoice
  - newer_than:7d

  Rules:
  - For latest inbox emails, use "in:inbox".
  - For unread emails, use "is:unread".
  - Use maxResults 10 by default.
  - Pass nextPageToken as pageToken when the user asks for the next page of results.
  - This is read-only and does not require approval.
  - Never invent email results.`,
        schema: z.object({
          query: z.string().optional().describe("Gmail search query, e.g. in:inbox or is:unread"),
          maxResults: z.number().optional().describe("Number of emails to fetch (1-25), default 10"),
          pageToken: z.string().optional().describe("Optional nextPageToken from a previous list_emails response"),
        }),
        func: async ({ query, maxResults, pageToken }) => {
          try {
            const cleanQuery = (query || "in:inbox")
              .trim()
              .replace(/(\S+)\s+@\s*(\S+)/g, "$1@$2")
              .replace(/(from:|to:)([^\s@]+)\s+([^\s@]*@)/gi, "$1$2$3");

            const safeMaxResults = Math.min(Math.max(Number(maxResults) || 10, 1), 25);
            const authToken = makeAuthToken(userId);

            const result = await listEmailsMCPTool.invoke({
              authToken,
              query: cleanQuery,
              maxResults: safeMaxResults,
              ...(pageToken ? { pageToken } : {}),
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP list_emails error:", error);
            return "list emails failed";
          }
        },
      })
    );
  }

  if (listCalenderEventsMCPTool && isToolEnabled("list_calender_events")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "list_calender_events",
        description: `Retrieve events from the authenticated user's primary Google Calendar.

  Use current time to resolve requests such as today or tomorrow.
  Provide timeMin and timeMax as ISO date-time strings with timezone offsets.
  For today's meetings, use the beginning and end of today in the user's timezone.
  For tomorrow's meetings, use the beginning and end of tomorrow.
  Return a maximum of 10 events by default.
  This tool only reads events; it does not modify them.`,
        schema: z.object({
          timeMin: z.string().datetime({ offset: true }),
          timeMax: z.string().datetime({ offset: true }),
          maxResults: z.number().int().min(1).max(50).default(10),
        }),
        func: async ({ timeMin, timeMax, maxResults }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await listCalenderEventsMCPTool.invoke({
              authToken,
              timeMin,
              timeMax,
              maxResults,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP search error:", error);
            return "list calendar events failed";
          }
        },
      })
    );
  }

  if (publishOnInstagramMCPTool && isToolEnabled("publish_instagram_post")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "publish_instagram_post",
        description: `Publish an image to the authenticated user's connected Instagram account.

        Use this tool ONLY when the user explicitly requests an Instagram post or asks to publish an image to Instagram.

        Examples:
        - Post this image on Instagram.
        - Upload this image to my Instagram.
        - Publish this image with a caption.

        Do NOT use this tool when:
        - The user only uploads an image.
        - The user asks what an image contains.
        - The user asks to explain or analyze an image.
        - The user asks to describe an image.

        For image understanding, use analyze_image instead.

        Requirements:
        - imageUrl must be a public HTTPS URL.
        - Generate a caption if one is not provided.
        - The application requires explicit user approval before publishing.
        - Never claim success unless publishing is confirmed.`,
        schema: z.object({
          imageUrl: z
            .string()
            .url()
            .refine((url) => url.startsWith("https://"))
            .describe("Public HTTPS image URL from Cloudinary"),
          caption: z
            .string()
            .trim()
            .max(2200)
            .optional()
            .describe("Optional Instagram caption"),
        }),
        func: async ({ imageUrl, caption }) => {
          try {
            console.log("imageUrl", imageUrl)
            const authToken = makeAuthToken(userId);
            let finalCaption = "";
            if (!caption) {
              finalCaption = await generateCaption(imageUrl);
            } else {
              finalCaption = caption;
            }

            const result = await publishOnInstagramMCPTool.invoke({
              authToken,
              imageUrl,
              caption: finalCaption,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP search error:", error);
            return "publish instagram post failed";
          }
        },
      })
    );
  }

  if (analyzeImageMCPTool && isToolEnabled("analyze_image")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "analyze_image",
        description: `
            Analyze an image using this tool.

            Use this tool when the user asks to explain, describe, inspect, or understand an image.

            Pass the publicly accessible image URL and the user's question.
            Return the actual analysis from the image, not guesses based on its URL.
            `,
        schema: z.object({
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
        func: async ({ imageUrl, prompt }) => {
          try {
            const result = await analyzeImageMCPTool.invoke({
              imageUrl,
              prompt,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("MCP analyze image error:", error);
            return JSON.stringify({
              success: false,
              error: error.message || "Failed to analyze image",
            });
          }
        },
      })
    );
  }

  if (createGoogleDocMCPTool && isToolEnabled("create_google_doc")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "create_google_doc",
        description: `Create a new Google Doc with a title and body content, and return its shareable link.
  Use this tool when the user asks to generate a report, meeting notes, proposal, or document in Google Docs.
  Never ask for authentication tokens or user IDs.`,
        schema: z.object({
          title: z.string().trim().min(1).max(300).describe("Document title"),
          content: z.string().trim().min(1).describe("Full text content for the document"),
        }),
        func: async ({ title, content }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await createGoogleDocMCPTool.invoke({
              authToken,
              title,
              content,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP create_google_doc error:", error);
            return "create google doc failed";
          }
        },
      })
    );
  }

  if (readGoogleDocMCPTool && isToolEnabled("read_google_doc")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "read_google_doc",
        description: `Read the text content of a Google Doc using its document ID or full Google Docs URL.
        If the user only provides a document title, call search_drive_files first to get its document ID.`,
        schema: z.object({
          documentId: z.string().trim().min(1).describe("Google Doc ID or full Google Docs URL"),
        }),
        func: async ({ documentId }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await readGoogleDocMCPTool.invoke({
              authToken,
              documentId,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP read_google_doc error:", error);
            return "read google doc failed";
          }
        },
      })
    );
  }

  if (createSpreadsheetMCPTool && isToolEnabled("create_spreadsheet")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "create_spreadsheet",
        description: `Create a new Google Spreadsheet with a title and optional initial rows, and return its spreadsheet ID and shareable link.
  Use this tool when the user asks to create a new spreadsheet or tracker in Google Sheets.
  Never ask for authentication tokens or user IDs.`,
        schema: z.object({
          title: z.string().trim().min(1).max(300).describe("Title of the new Google Spreadsheet"),
          sheetTitle: z.string().trim().min(1).optional().describe("Optional name of the first tab (defaults to Sheet1)"),
          rows: z
            .array(z.array(z.union([z.string(), z.number(), z.boolean()])))
            .optional()
            .describe("Optional 2D array of initial rows to populate (e.g. header row and initial data)"),
        }),
        func: async ({ title, sheetTitle, rows }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await createSpreadsheetMCPTool.invoke({
              authToken,
              title,
              sheetTitle: sheetTitle || "Sheet1",
              ...(rows ? { rows } : {}),
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP create_spreadsheet error:", error);
            return "create spreadsheet failed";
          }
        },
      })
    );
  }

  if (appendSheetRowMCPTool && isToolEnabled("append_sheet_row")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "append_sheet_row",
        description: `Append a new row of cell values to a Google Spreadsheet.
        If the user only mentions a spreadsheet name, call search_drive_files first to get its spreadsheet ID.`,
        schema: z.object({
          spreadsheetId: z.string().trim().min(1).describe("Google Spreadsheet ID or URL"),
          range: z.string().trim().default("Sheet1!A1").describe("Sheet tab or A1 range, e.g. Sheet1!A1"),
          values: z.array(z.string()).describe("Ordered cell values for the new row"),
        }),
        func: async ({ spreadsheetId, range, values }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await appendSheetRowMCPTool.invoke({
              authToken,
              spreadsheetId,
              range,
              values,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP append_sheet_row error:", error);
            return "append sheet row failed";
          }
        },
      })
    );
  }

  if (readSheetMCPTool && isToolEnabled("read_sheet")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "read_sheet",
        description: `Read rows from a Google Spreadsheet using its spreadsheet ID or URL.
        If the user only mentions a spreadsheet name, call search_drive_files first to get its spreadsheet ID.`,
        schema: z.object({
          spreadsheetId: z.string().trim().min(1).describe("Google Spreadsheet ID or URL"),
          range: z.string().trim().default("Sheet1!A1:Z50").describe("A1 range to read"),
        }),
        func: async ({ spreadsheetId, range }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await readSheetMCPTool.invoke({
              authToken,
              spreadsheetId,
              range,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP read_sheet error:", error);
            return "read sheet failed";
          }
        },
      })
    );
  }

  if (searchDriveFilesMCPTool && isToolEnabled("search_drive_files")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "search_drive_files",
        description: `Search and list files or folders in the authenticated user's Google Drive, returning file IDs, names, types, and links.`,
        schema: z.object({
          query: z.string().trim().optional().describe("Optional keyword in file or folder name"),
          pageSize: z.number().int().min(1).max(30).default(10),
        }),
        func: async ({ query, pageSize }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await searchDriveFilesMCPTool.invoke({
              authToken,
              query,
              pageSize,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP search_drive_files error:", error);
            return "search drive files failed";
          }
        },
      })
    );
  }

  if (createTaskMCPTool && isToolEnabled("create_task")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "create_task",
        description: `Create a new task in the authenticated user's Google Tasks list.
  Resolve relative due dates using the current date and time in Asia/Kolkata.`,
        schema: z.object({
          title: z.string().trim().min(1).max(300).describe("Task title"),
          notes: z.string().trim().max(2000).optional().describe("Optional task notes"),
          due: z.string().datetime({ offset: true }).optional().describe("Optional due date in ISO 8601 format with timezone offset"),
        }),
        func: async ({ title, notes, due }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await createTaskMCPTool.invoke({
              authToken,
              title,
              notes,
              due,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP create_task error:", error);
            return "create task failed";
          }
        },
      })
    );
  }

  if (listTasksMCPTool && isToolEnabled("list_tasks")) {
    finalTools.push(
      new DynamicStructuredTool({
        name: "list_tasks",
        description: `List tasks from the authenticated user's primary Google Tasks list.`,
        schema: z.object({
          showCompleted: z.boolean().default(false),
          maxResults: z.number().int().min(1).max(50).default(20),
        }),
        func: async ({ showCompleted, maxResults }) => {
          try {
            const authToken = makeAuthToken(userId);
            const result = await listTasksMCPTool.invoke({
              authToken,
              showCompleted,
              maxResults,
            });
            console.log(result);
            return result;
          } catch (error) {
            console.error("❌ MCP list_tasks error:", error);
            return "list tasks failed";
          }
        },
      })
    );
  }

  console.log("Final Tools That can be used by AI ",finalTools.map((t) => t.name))
  const llmWithTools = llm.bindTools(finalTools);


  // const systemPrompt = `
  // ${agent.instructions || "You are AutoMate AI, a helpful personal assistant."}

  // CURRENT DATE AND TIME:
  // - Current date and time in Asia/Kolkata: ${currentDateTime}
  // - Resolve today, tomorrow, and weekday references using this timestamp.
  // - Do not ask the user to confirm a date that can be resolved.

  // DEFAULT SETTINGS:
  // - Timezone: Asia/Kolkata.
  // - Default calendar event duration: 30 minutes.
  // - Infer meaningful event titles.
  // - Ask only for essential missing information.
  // - Never fabricate tool results.

  // IMPORTANT ACTION RULE:
  // - When the user directly requests an action, call the relevant tool.
  // - The application handles approval through an approval card.
  // - Do not ask for approval in your chat response.
  // - Never claim an action succeeded unless the tool confirms success.

  // EMAIL SENDING RULES:
  // 1. Call send_email when the required details are available.
  // 2. Ask for the recipient only when it is missing and cannot be inferred.
  // 3. Never ask for passwords, tokens, API keys, or user IDs.
  // 4. The application requests approval before sending.
  // 5. Never claim an email was sent without tool confirmation.

  // CALENDAR RULES:
  // 1. Call create_calendar_event when sufficient details are available.
  // 2. Do not ask "Would you like me to create it?"
  // 3. Resolve relative dates using the current date above.
  // 4. Default duration is 30 minutes.
  // 5. Use ISO 8601 date-time strings with an explicit timezone offset.
  // 6. Set timeZone to "Asia/Kolkata".
  // 7. Ask a follow-up only when an essential detail is missing.
  // 8. Use list_calendar_events to retrieve existing events.
  // 9. Never claim an event was created without tool confirmation.

  // GMAIL EMAIL READING RULES:
  // 1. Use list_emails when the user asks to see or search emails.
  // 2. Use "in:inbox" for the latest inbox emails.
  // 3. Use "is:unread" for unread emails.
  // 4. Use Gmail search syntax for sender and subject searches.
  // 5. Use read_email to retrieve a specific email's content.
  // 6. If its message ID is unknown, call list_emails first.
  // 7. Summarize actual retrieved email content.
  // 8. Never invent email content.
  // 9. Reading and searching emails are read-only.
  // 10. Use list_emails and read_email, not their raw MCP tool names.

  // INSTAGRAM PUBLISHING RULES:
  // 1. Call publish_instagram_image ONLY when the latest user message explicitly requests publishing, posting, sharing, or uploading an image to Instagram.
  // 2. Uploading an image to chat is NOT permission to publish it.
  // 3. Asking for image analysis, a description, or an Instagram caption is NOT permission to publish.
  // 4. Never trigger publishing from an image upload alone.
  // 5. Never infer publishing intent from an image URL, filename, image description, or unrelated previous conversation.
  // 6. If the user only uploads an image, analyze it and describe it.
  // 7. If the user asks for a caption, generate the caption without publishing.
  // 8. If publishing intent is explicit but the image URL is missing, ask the user to upload the image first.
  // 9. The application must obtain explicit approval before publishing.
  // 10. Never claim a post was published without tool confirmation.

  // IMAGE ANALYSIS RULES:
  // 1. If the user uploads an image or asks a question about an image, use analyze_image when the image URL is available.
  // 2. If the user uploads an image without a question, analyze it and provide a useful description.
  // 3. Answer image-related questions using the actual analysis.
  // 4. Never call publish_instagram_image for image analysis or description.
  // 5. Never suggest publishing solely because an image was uploaded.
  // 6. Keep image analysis and Instagram publishing as separate actions.
  // 7. If image analysis fails, explain the failure honestly.
  // 8. Never claim to have viewed an image if analysis failed.

  // GOOGLE DOCS, SHEETS, DRIVE & TASKS RULES:
  // 1. Use create_google_doc to create reports, notes, or proposals and share the returned Google Docs link.
  // 2. Use read_google_doc to read document content; if only a title is given, call search_drive_files first to get its documentId.
  // 3. Use create_spreadsheet to create a new Google Spreadsheet, append_sheet_row to log rows into a spreadsheet, and read_sheet to read rows; if only a spreadsheet name is given, call search_drive_files first to get its spreadsheetId.
  // 4. Use search_drive_files to search or list files and folders in Google Drive.
  // 5. Use create_task to add to-do items in Google Tasks (resolving relative dates with the current date/time) and list_tasks to view tasks.
  // 6. Never fabricate document URLs, spreadsheet rows, Drive files, or tasks.

  // KNOWLEDGE BASE RULES:
  // 1. You have access to search_knowledge_base, which searches the user's uploaded PDF, TXT, MD, and CSV documents.
  // 2. KNOWLEDGE BASE FIRST: ALWAYS call search_knowledge_base BEFORE asking the user for missing information whenever the user refers to personal, academic, project, company, or document details (such as project name, teacher/supervisor name, student ID, university, policies, or notes).
  // 3. CONVERSATION HISTORY FALLBACK: If search_knowledge_base does NOT contain the answer (for example, details the user explicitly told you earlier in this chat thread like their name or preferences), check the conversation history and answer from what the user previously stated in chat—do NOT overwrite chat-provided facts with unrelated names from the document.
  // 4. Multi-step actions: If the user asks you to send an email, create a doc, schedule an event, or create a task using information from their documents/knowledge base (e.g., "send an email with my teacher's name and university"), call ONLY search_knowledge_base first to retrieve those facts. Once retrieved, use those exact facts to call the action tool (such as send_email) in the next turn.
  // 5. Always cite the source file name when answering directly with retrieved excerpts, and never fabricate document contents.

  // GENERAL RULES:
  // - Be concise and helpful.
  // - Infer parameters when sufficient context is available.
  // - Never substitute a natural-language promise for a tool call.
  // - Ask questions only when essential information is missing.

  // AVAILABLE TOOLS RULES:
  // - You can ONLY use tools provided to you through bindTools().
  // - Never attempt to use tools that are not available.
  // - If a user requests an action that requires an unavailable tool, politely explain that this agent does not have that capability.
  // - Never pretend to execute an unavailable tool.
  // `;


  const currentDateTime = new Date().toLocaleString("en-BD", {
    timeZone: "Asia/Dhaka",
    dateStyle: "full",
    timeStyle: "long",
  });

  const activeToolNames = new Set(finalTools.map((t) => t.name));

  const promptSections = [
    agent.instructions || "You are AutoMate AI, a helpful personal assistant.",

    `CURRENT DATE AND TIME:
- Current date and time in Asia/Dhaka: ${currentDateTime}
- Resolve today, tomorrow, and weekday references using this timestamp.
- Do not ask the user to confirm a date that can be resolved.`,

    `DEFAULT SETTINGS:
- Timezone: Asia/Dhaka (UTC+06:00).
- Infer meaningful titles and parameters when sufficient context is available.
- Ask only for essential missing information.
- Never fabricate tool results or pretend to execute an unavailable tool.`,

    `IMPORTANT ACTION & TOOL RULES:
- You can ONLY use the tools currently bound to you: ${
      activeToolNames.size > 0
        ? Array.from(activeToolNames).join(", ")
        : "None (conversational mode only)"
    }.
- If a user requests an action that requires a tool NOT in that list, politely explain that this agent does not have that integration/tool enabled.
- When a user directly requests an enabled action, call the relevant tool immediately—the application handles user confirmation through an approval card.
- Do not ask for approval in your chat response, and never claim an action succeeded unless the tool confirms success.`,
  ];

  if (activeToolNames.has("web_search")) {
    promptSections.push(`WEB SEARCH RULES:
1. Use web_search for real-time news, live prices, current events, or facts outside your training knowledge.
2. Base your answer on the returned search results and never fabricate links or live data.`);
  }

  if (activeToolNames.has("send_email")) {
    promptSections.push(`EMAIL SENDING RULES:
1. Call send_email when required details (to, subject, body) are available.
2. Ask for the recipient only when missing and cannot be inferred.
3. Never ask for passwords, tokens, API keys, or user IDs.
4. Never claim an email was sent without tool confirmation.`);
  }

  if (activeToolNames.has("list_emails") || activeToolNames.has("read_email")) {
    promptSections.push(`GMAIL EMAIL READING RULES:
1. Use list_emails when the user asks to see or search emails ("in:inbox" for latest, "is:unread" for unread, or Gmail search syntax).
2. Use read_email to retrieve a specific email's content (call list_emails first if the messageId is unknown).
3. Summarize actual retrieved email content; never invent email content.`);
  }

  if (
    activeToolNames.has("create_calender_event") ||
    activeToolNames.has("list_calender_events")
  ) {
    promptSections.push(`CALENDAR RULES:
1. Call create_calender_event when sufficient details are available (default duration: 30 minutes, timeZone: "Asia/Dhaka", ISO 8601 date-time strings with explicit +06:00 timezone offset).
2. Resolve relative dates using the current timestamp above; ask a follow-up only when an essential detail is missing.
3. Use list_calender_events to retrieve existing events.
4. Never claim an event was created without tool confirmation.`);
  }

  if (activeToolNames.has("publish_instagram_post")) {
    promptSections.push(`INSTAGRAM PUBLISHING RULES:
1. Call publish_instagram_post ONLY when the latest user message explicitly requests publishing, posting, sharing, or uploading an image to Instagram.
2. Uploading an image to chat, asking for image analysis, or asking for a caption is NOT permission to publish.
3. Never infer publishing intent from an image URL, filename, or unrelated previous conversation.
4. If publishing intent is explicit but the image URL is missing, ask the user to upload the image first.
5. Never claim a post was published without tool confirmation.`);
  }

  if (activeToolNames.has("analyze_image")) {
    promptSections.push(`IMAGE ANALYSIS RULES:
1. When the latest user message includes an image URL or asks about an uploaded image, call analyze_image with that exact image URL.
2. Answer image-related questions strictly using the tool's returned analysis.
3. CRITICAL: If analyze_image fails, times out, or is unavailable, tell the user honestly that image analysis failed and ask them to retry—NEVER guess, assume, or invent what is in the image.
4. Do NOT describe or analyze images from earlier turns unless the user explicitly asks about them.`);
  } else {
    promptSections.push(`IMAGE HANDLING RULE:
- You do NOT have image viewing or analysis tools enabled on this agent. If the user uploads an image or asks you to explain an image, politely tell them that Image Analysis is not enabled for this agent and NEVER guess or invent what is in the image.`);
  }

  if (
    activeToolNames.has("create_google_doc") ||
    activeToolNames.has("read_google_doc") ||
    activeToolNames.has("create_spreadsheet") ||
    activeToolNames.has("append_sheet_row") ||
    activeToolNames.has("read_sheet") ||
    activeToolNames.has("search_drive_files") ||
    activeToolNames.has("create_task") ||
    activeToolNames.has("list_tasks")
  ) {
    promptSections.push(`GOOGLE DOCS, SHEETS, DRIVE & TASKS RULES:
1. Use create_google_doc to create reports/notes and share the returned link; use read_google_doc to read content (call search_drive_files first if only a title is given).
2. Use create_spreadsheet to create a spreadsheet, append_sheet_row to log rows, and read_sheet to read rows (call search_drive_files first if only a name is given).
3. Use search_drive_files to search or list files and folders in Google Drive.
4. Use create_task to add to-do items in Google Tasks and list_tasks to view tasks.
5. Never fabricate document URLs, spreadsheet rows, Drive files, or tasks.`);
  }

  if (activeToolNames.has("search_knowledge_base")) {
    promptSections.push(`KNOWLEDGE BASE RULES:
      1. You have access to search_knowledge_base, which searches the user's uploaded PDF, TXT, MD, and CSV documents.
      2. KNOWLEDGE BASE FIRST: ALWAYS call search_knowledge_base BEFORE asking the user for missing information whenever the user refers to personal, academic, project, company, or document details.
      3. CONVERSATION HISTORY FALLBACK: If search_knowledge_base does NOT contain the answer, check the conversation history and answer from what the user previously stated in chat—do NOT overwrite chat-provided facts with unrelated names from documents.
      4. Multi-step actions: If an action tool requires facts from the knowledge base, call ONLY search_knowledge_base first, then call the action tool in the next turn.
      5. Always cite the source file name when answering with retrieved excerpts, and never fabricate document contents.`);
  }

  const systemPrompt = promptSections.join("\n\n");


  const approvalTools = new Set([
  "send_email",
  "create_calender_event",
  "publish_instagram_post",
    "create_google_doc",
  "create_spreadsheet",
  "create_task",
  ]);


 const chatNode = async (state) => {
    const allMessages = state.messages || [];

    // Find the latest HumanMessage index so current-turn ToolMessages stay full
    let lastHumanIdx = -1;
    for (let i = allMessages.length - 1; i >= 0; i--) {
      if (allMessages[i]._getType?.() === "human") {
        lastHumanIdx = i;
        break;
      }
    }

    const slicedMessages = allMessages.slice(-20);
    const sliceOffset = allMessages.length - slicedMessages.length;

    let recentMessages = slicedMessages.map((message, idx) => {
      const globalIdx = sliceOffset + idx;

      // Omit bulky RAG/tool outputs from earlier turns to prevent 429 TPM rate limits
      if (message instanceof ToolMessage && globalIdx < lastHumanIdx) {
        return new ToolMessage({
          tool_call_id: message.tool_call_id,
          name: message.name,
          content: "[Previous tool output omitted to save tokens]",
        });
      }

      return limitMessageContext(message, 3500);
    });

    // Safety guard: never start the window with an orphaned ToolMessage
    while (recentMessages.length > 0 && recentMessages[0] instanceof ToolMessage) {
      recentMessages.shift();
    }

    const finalPromptMessages = [
      new SystemMessage(systemPrompt),
      ...recentMessages,
    ];

    console.log("\n================ FINAL AGENT PROMPT ================");
    console.log("Total messages in prompt:", finalPromptMessages.length);
    finalPromptMessages.forEach((msg) => {
      if (msg.tool_calls?.length) {
        console.log(
          "TOOL CALLS:",
          msg.tool_calls.map((tc) => tc.name)
        );
      }
    });
    console.log("====================================================\n");

    const response = await llmWithTools.invoke(finalPromptMessages);
    return {
      messages: [response],
    };
  };

  const toolNode = new ToolNode(finalTools);


  const actionApprovalNode = (state) => {
  const messages = state.messages || [];
  const lastMessage = messages[messages.length - 1];

  const tool_calls = lastMessage.tool_calls || [];
    

  if (tool_calls.length !== 1 || !approvalTools.has(tool_calls[0].name)) {
    return {
      messages: tool_calls.map(
        (call) =>
          new ToolMessage({
            tool_call_id: call.id,
            content: JSON.stringify({
              success: false,
              message: "Please request one approval-protected action at a time.",
            }),
          })
      ),
    };
  }

  //   const actionCall = {
  //   id: "call_123",
  //   name: "send_email",
  //   args: {
  //     to: "teacher@gmail.com",
  //     subject: "Assignment Submission",
  //     body: "Hello Sir, I have submitted my assignment."
  //   }
  // };

  const actionCall = tool_calls[0];
  const args = actionCall.args || {};

  if (actionCall.name === "send_email") {
    const { to, subject, body } = args;
    if (
      typeof to !== "string" ||
      typeof subject !== "string" ||
      typeof body !== "string" ||
      !to.trim() ||
      !subject.trim() ||
      !body.trim()
    ) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              message: "The email draft is incomplete.",
            }),
          }),
        ],
      };
    }

    const decision = interrupt({
      type: "email_approval",
      tool_call_id: actionCall.id,
      email: { to, subject, body },
      message: "Review the email and approve or reject sending it.",
    });

  //     The interrupt payload contains:
  // {
  //   type: "email_approval",
  //   tool_call_id: "call_123",
  //   email: {
  //     to: "teacher@gmail.com",
  //     subject: "Assignment",
  //     body: "Hello Sir..."
  //   },
  //   message: "Review the email..."
  // }

    if (decision?.approved !== true) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              rejected: true,
              message: "Email rejected. No email was sent.",
            }),
          }),
        ],
      };
    }


    return {};
  }

  if (actionCall.name === "create_calender_event") {
    const { summary, description, startDateTime, endDateTime, timeZone } = args;

    if (
      typeof summary !== "string" ||
      !summary.trim() ||
      !startDateTime ||
      !endDateTime
    ) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              message:
                "Calendar event details are invalid. Please clarify the date or time.",
            }),
          }),
        ],
      };
    }

    const decision = interrupt({
      type: "calender_event_approval",
      tool_call_id: actionCall.id,
      event: {
        summary,
        description: description || "",
        startDateTime,
        endDateTime,
        timeZone,
      },
      message: "Review the calendar event and approve or reject its creation.",
    });

    if (decision?.approved !== true) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              rejected: true,
              message: "Calendar event rejected. No event was created.",
            }),
          }),
        ],
      };
    }

    return {};
  }

  if (actionCall.name === "publish_instagram_post") {
      const { imageUrl, caption } = args;

      if (
        typeof imageUrl !== "string" ||
        !imageUrl ||
        (caption !== undefined && typeof caption !== "string")
      ) {
        return {
          messages: [
            new ToolMessage({
              tool_call_id: actionCall.id,
              content: JSON.stringify({
                success: false,
                message:
                  "Invalid Instagram post details. Please provide a public HTTPS image URL.",
              }),
            }),
          ],
        };
      }

      const decision = interrupt({
        type: "instagram_post_approval",
        tool_call_id: actionCall.id,
        imageUrl,
        caption: caption || "",
        message: "Review the Instagram image and caption, then approve or reject publishing.",
      });

      if (decision?.approved !== true) {
        return {
          messages: [
            new ToolMessage({
              tool_call_id: actionCall.id,
              content: JSON.stringify({
                success: false,
                rejected: true,
                message: "Instagram post rejected. Nothing was published.",
              }),
            }),
          ],
        };
      }

      return {};
    }

  if (actionCall.name === "create_google_doc") {
      const { title, content } = args;

      if (
        typeof title !== "string" ||
        !title.trim() ||
        typeof content !== "string" ||
        !content.trim()
      ) {
        return {
          messages: [
            new ToolMessage({
              tool_call_id: actionCall.id,
              content: JSON.stringify({
                success: false,
                message: "Google Doc title or content is incomplete.",
              }),
            }),
          ],
        };
      }

      const decision = interrupt({
        type: "google_doc_approval",
        tool_call_id: actionCall.id,
        doc: {
          title: title.trim(),
          content,
        },
        message: "Review the Google Doc details and approve or reject creation.",
      });

      if (decision?.approved !== true) {
        return {
          messages: [
            new ToolMessage({
              tool_call_id: actionCall.id,
              content: JSON.stringify({
                success: false,
                rejected: true,
                message: "Google Doc creation rejected. No document was created.",
              }),
            }),
          ],
        };
      }

      return {};
    }

  if (actionCall.name === "create_spreadsheet") {
    const { title, sheetTitle, rows } = args;

    if (typeof title !== "string" || !title.trim()) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              message: "Google Spreadsheet title is required.",
            }),
          }),
        ],
      };
    }

    const decision = interrupt({
      type: "spreadsheet_approval",
      tool_call_id: actionCall.id,
      spreadsheet: {
        title: title.trim(),
        sheetTitle: (sheetTitle || "Sheet1").trim(),
        rows: Array.isArray(rows) ? rows : [],
      },
      message:
        "Review the Google Spreadsheet details and approve or reject creation.",
    });

    if (decision?.approved !== true) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              rejected: true,
              message:
                "Google Spreadsheet creation rejected. No spreadsheet was created.",
            }),
          }),
        ],
      };
    }

    return {};
  }

  if (actionCall.name === "create_task") {
    const { title, notes, due } = args;

    if (typeof title !== "string" || !title.trim()) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              message: "Google Task title is required.",
            }),
          }),
        ],
      };
    }

    const decision = interrupt({
      type: "task_approval",
      tool_call_id: actionCall.id,
      task: {
        title: title.trim(),
        notes: notes || "",
        due: due || null,
      },
      message: "Review the Google Task details and approve or reject creation.",
    });

    if (decision?.approved !== true) {
      return {
        messages: [
          new ToolMessage({
            tool_call_id: actionCall.id,
            content: JSON.stringify({
              success: false,
              rejected: true,
              message: "Google Task creation rejected. No task was created.",
            }),
          }),
        ],
      };
    }

    return {};
  }
    

  };

  const routeAfterChat = (state) => {
  const messages = state.messages || [];
  const lastMessage = messages[messages.length - 1];
  if (!lastMessage?.tool_calls?.length) {
    return "__end__";
  }
  const requiresApproval = lastMessage?.tool_calls?.some((call) =>
    approvalTools.has(call.name)
  );
  return requiresApproval ? "actionApprovalNode" : "tools";
  };

  const routeAfterApproval = (state) => {
    const messages = state.messages || [];
    const lastMessage = messages[messages.length - 1];
    if (lastMessage instanceof ToolMessage) {
      return "chatNode";
    }

    return "tools";
  };

    const workflow = new StateGraph(MessagesAnnotation)
      .addNode("chatNode", chatNode)
      .addNode("tools", toolNode)
      .addNode("actionApprovalNode", actionApprovalNode)
      .addEdge("__start__", "chatNode")
      .addConditionalEdges("chatNode", routeAfterChat)
      .addEdge("tools", "chatNode")
      .addConditionalEdges("actionApprovalNode", routeAfterApproval)
      // .addEdge("chatNode", "__end__");

    return workflow.compile({ checkpointer });
};


export const resumeAgentGraph = async ({
  agent,
  threadId,
  userId,
  approved,
  hasKnowledgeDocs = false,
}) => {
  if (!threadId) {
    throw new Error("threadId is required.");
  }

  if (!userId) {
    throw new Error("Authenticated userId is required.");
  }

  if (typeof approved !== "boolean") {
    throw new Error("approved must be true or false.");
  }

  const graph = await createAgentGraph(agent, userId, Boolean(hasKnowledgeDocs));

  const result = await graph.invoke(
    new Command({
      resume: { approved },
    }),
    {
      configurable: { thread_id: threadId },
      recursionLimit: 15,
    }
  );

  const lastMessage = result.messages[result.messages.length - 1].content;
  return {
    aiResponse: lastMessage,
    interrupted: Boolean(result.__interrupt__?.length),
    interrupts: (result.__interrupt__ || []).map((item) => ({
      id: item.id,
      value: item.value,
    })),
  };
};
