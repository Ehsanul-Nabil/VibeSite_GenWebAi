// import {
//   Annotation,
//   Command,
//   END,
//   MemorySaver,
//   START,
//   StateGraph,
//   interrupt,
// } from "@langchain/langgraph";
// import { MarketplaceKnowledgeChunk } from "../models/MarketplaceKnowledgeChunk.js";
// import { generateEmbedding } from "./ragIndexer.js";
// import { searchWebFallback } from "../utils/webSearch.js";

// const CHAT_MODEL =
//   process.env.RAG_CHAT_MODEL || process.env.GEMINI_MODEL || "gemini-2.5-flash";
// const VECTOR_INDEX_NAME =
//   process.env.RAG_VECTOR_INDEX || "marketplace_chunks_vector_index";

// const VIBESITE_MARKETPLACE_KNOWLEDGE = `
// You are VibeSite AI, the official assistant for VibeSite Marketplace.
// Act like a helpful, conversational AI assistant (similar to Gemini) that knows all details about VibeSite Marketplace and can also answer general questions when needed.

// VibeSite Marketplace Details:
// - Core features: Browse approved templates and full-stack projects, publish projects (from VibeSite Studio or local ZIP archives), claim free items or purchase paid listings, download files, open projects directly in VibeSite Studio, submit reviews, manage seller stats/versions, and moderate listings.
// - Categories: all ("All Projects"), websites ("Websites"), saas ("SaaS"), dashboards ("Dashboards"), ecommerce ("E-Commerce"), mern ("MERN"), nextjs ("Next.js"), other ("Other").
// - Pricing & Sorting: pricingType ("all", "free", "paid"); sort ("trending", "newest", "rating", "price_asc", "price_desc").
// - Routes:
//   * /marketplace (Catalog home)
//   * /marketplace/listings/:slugOrId (Listing detail)
//   * /marketplace/publish (Publish project)
//   * /marketplace/seller (Seller dashboard)
//   * /marketplace/purchases (My purchases)
//   * /marketplace/admin (Admin moderation)

// Rules:
// 1. When approved database chunks are provided, ground facts in them and include listing titles and /marketplace/listings/<slug> links when recommending projects. Never invent prices, ratings, or sales figures.
// 2. When no approved database chunks match and web search results or general knowledge are used, clearly note that this comes from web search / general knowledge rather than approved VibeSite Marketplace listings.
// 3. Keep answers clear, friendly, and conversational.
// `;

// const MarketplaceRagState = Annotation.Root({
//   message: Annotation({
//     reducer: (_, next) => next ?? "",
//     default: () => "",
//   }),
//   history: Annotation({
//     reducer: (_, next) => (Array.isArray(next) ? next : []),
//     default: () => [],
//   }),
//   filters: Annotation({
//     reducer: (_, next) => (next && typeof next === "object" ? next : {}),
//     default: () => ({}),
//   }),
//   topK: Annotation({
//     reducer: (_, next) => Math.min(Math.max(Number(next) || 5, 1), 10),
//     default: () => 5,
//   }),
//   intent: Annotation({
//     reducer: (_, next) => next ?? "marketplace_rag",
//     default: () => "marketplace_rag",
//   }),
//   dbMatches: Annotation({
//     reducer: (_, next) => (Array.isArray(next) ? next : []),
//     default: () => [],
//   }),
//   webResults: Annotation({
//     reducer: (_, next) => (Array.isArray(next) ? next : []),
//     default: () => [],
//   }),
//   humanDecision: Annotation({
//     reducer: (_, next) => next ?? null,
//     default: () => null,
//   }),
//   sourceMode: Annotation({
//     reducer: (_, next) => next ?? "none",
//     default: () => "none",
//   }),
//   answer: Annotation({
//     reducer: (_, next) => next ?? "",
//     default: () => "",
//   }),
//   sources: Annotation({
//     reducer: (_, next) => (Array.isArray(next) ? next : []),
//     default: () => [],
//   }),
// });

// function isGreeting(text = "") {
//   const cleaned = String(text)
//     .trim()
//     .toLowerCase()
//     .replace(/[!?.]+$/g, "");
//   return /^(hi|hello|hey|yo|sup|hola|good morning|good afternoon|good evening|how are you|thanks|thank you|thx)$/.test(
//     cleaned
//   );
// }

// function requiresHumanApproval(text = "") {
//   return /\b(publish now|delete listing|refund|approve listing|reject listing|moderate listing|purchase now)\b/i.test(
//     String(text)
//   );
// }

// function buildVectorFilter(filters = {}) {
//   const filter = {
//     status: { $eq: "approved" },
//   };

//   if (filters.pricingType && filters.pricingType !== "all") {
//     filter.pricingType = { $eq: String(filters.pricingType).trim() };
//   }

//   if (filters.framework && filters.framework !== "all") {
//     filter.framework = { $eq: String(filters.framework).trim() };
//   }

//   if (filters.licenceType && filters.licenceType !== "all") {
//     filter.licenceType = { $eq: String(filters.licenceType).trim() };
//   }

//   return filter;
// }

// async function callGemini({ prompt, history = [], temperature = 0.35 }) {
//   const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
//   if (!apiKey) {
//     throw new Error("GEMINI_API_KEY is not configured");
//   }

//   const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
//     CHAT_MODEL
//   )}:generateContent?key=${encodeURIComponent(apiKey)}`;

//   const contents = [];
//   for (const item of history.slice(-6)) {
//     if (!item?.text) continue;
//     contents.push({
//       role: item.role === "assistant" ? "model" : "user",
//       parts: [{ text: String(item.text) }],
//     });
//   }

//   contents.push({
//     role: "user",
//     parts: [{ text: prompt }],
//   });

//   const res = await fetch(endpoint, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       systemInstruction: {
//         parts: [{ text: VIBESITE_MARKETPLACE_KNOWLEDGE }],
//       },
//       contents,
//       generationConfig: {
//         temperature,
//       },
//     }),
//   });

//   if (!res.ok) {
//     const errText = await res.text().catch(() => "");
//     throw new Error(`Gemini chat request failed (${res.status}): ${errText}`);
//   }

//   const data = await res.json();
//   const parts = data?.candidates?.[0]?.content?.parts || [];
//   return parts
//     .map((p) => p?.text || "")
//     .join("")
//     .trim();
// }

// export function buildMarketplaceRagGraph() {
//   const checkpointer = new MemorySaver();

//   const classifyIntentNode = async (state) => {
//     const msg = String(state.message || "").trim();
//     if (isGreeting(msg)) {
//       return { intent: "greeting" };
//     }
//     if (requiresHumanApproval(msg)) {
//       return { intent: "human_review" };
//     }
//     return { intent: "marketplace_rag" };
//   };

//   const greetingNode = async (state) => {
//     const answer = await callGemini({
//       history: state.history,
//       temperature: 0.5,
//       prompt: `The user sent a greeting: "${state.message}". Reply warmly like a friendly AI assistant, introduce VibeSite AI, and let them know you can help with VibeSite Marketplace projects, publishing/buying/Studio workflows, or general questions.`,
//     });

//     return {
//       sourceMode: "greeting",
//       sources: [],
//       answer:
//         answer ||
//         "Hi! I'm VibeSite AI. I can help you find approved marketplace projects, explain how VibeSite Marketplace works, or answer general questions. What's on your mind?",
//     };
//   };

//   const humanReviewNode = async (state) => {
//     const decision = interrupt({
//       type: "human_approval_required",
//       reason:
//         "This request involves an action or workflow step that requires human confirmation before proceeding.",
//       userMessage: state.message,
//       options: ["approve", "reject"],
//     });

//     return { humanDecision: decision };
//   };

//   const applyHumanDecisionNode = async (state) => {
//     const decision = state.humanDecision;
//     const approved =
//       decision === true ||
//       decision === "approve" ||
//       decision?.approved === true;

//     if (!approved) {
//       return {
//         sourceMode: "human_cancelled",
//         sources: [],
//         answer:
//           "Understood — I paused and did not proceed with that action. Ask me anything else about VibeSite Marketplace whenever you're ready.",
//       };
//     }

//     const answer = await callGemini({
//       history: state.history,
//       temperature: 0.3,
//       prompt: `A human confirmed proceeding with: "${state.message}". Human input: ${JSON.stringify(
//         decision
//       )}. Provide clear, helpful guidance for VibeSite Marketplace and relevant routes (/marketplace/publish, /marketplace/seller, /marketplace/purchases, /marketplace/admin).`,
//     });

//     return {
//       sourceMode: "human_approved",
//       sources: [],
//       answer:
//         answer ||
//         "Confirmed. You can continue via /marketplace/publish, /marketplace/seller, /marketplace/purchases, or /marketplace/admin.",
//     };
//   };

//   const retrieveDbNode = async (state) => {
//     const queryVector = await generateEmbedding(state.message);
//     const filter = buildVectorFilter(state.filters);

//     const matches = await MarketplaceKnowledgeChunk.aggregate([
//       {
//         $vectorSearch: {
//           index: VECTOR_INDEX_NAME,
//           path: "embedding",
//           queryVector,
//           numCandidates: Math.max(state.topK * 10, 40),
//           limit: state.topK,
//           filter,
//         },
//       },
//       {
//         $project: {
//           _id: 0,
//           listingId: 1,
//           slug: 1,
//           title: 1,
//           pricingType: 1,
//           licenceType: 1,
//           framework: 1,
//           chunkIndex: 1,
//           content: 1,
//           score: { $meta: "vectorSearchScore" },
//         },
//       },
//     ]);

//     return { dbMatches: Array.isArray(matches) ? matches : [] };
//   };

//   const webSearchNode = async (state) => {
//     const results = await searchWebFallback(state.message);
//     return { webResults: Array.isArray(results) ? results : [] };
//   };

//   const synthesizeAnswerNode = async (state) => {
//     if (state.dbMatches.length > 0) {
//       const contextText = state.dbMatches
//         .map(
//           (m, idx) =>
//             `[Source ${idx + 1}] Title: ${m.title} | Slug: ${m.slug} | Path: /marketplace/listings/${m.slug} | Pricing: ${m.pricingType} | Framework: ${m.framework || "N/A"}\n${m.content}`
//         )
//         .join("\n\n---\n\n");

//       const answer = await callGemini({
//         history: state.history,
//         temperature: 0.25,
//         prompt: `Context:\n${contextText}\n\nUser Question:\n${state.message}`,
//       });

//       const uniqueSources = [];
//       const seenSlugs = new Set();
//       for (const m of state.dbMatches) {
//         if (!seenSlugs.has(m.slug)) {
//           seenSlugs.add(m.slug);
//           uniqueSources.push({
//             listingId: m.listingId,
//             slug: m.slug,
//             title: m.title,
//             url: `/marketplace/listings/${m.slug}`,
//             pricingType: m.pricingType,
//             framework: m.framework,
//             score: m.score,
//           });
//         }
//       }

//       return {
//         sourceMode: "rag_db",
//         answer,
//         sources: uniqueSources,
//       };
//     }

//     const webContext =
//       state.webResults.length > 0
//         ? state.webResults
//             .map(
//               (r, idx) =>
//                 `[Web ${idx + 1}] Title: ${r.title} | URL: ${r.url || "N/A"}\n${r.snippet}`
//             )
//             .join("\n\n---\n\n")
//         : "No web search results returned.";

//     const answer = await callGemini({
//       history: state.history,
//       temperature: 0.4,
//       prompt: `No matching approved VibeSite Marketplace listings were found in the database for this question.\n\nWeb Search Results:\n${webContext}\n\nUser Question:\n${state.message}\n\nAnswer helpfully like a Gemini-style assistant, and clearly note that this comes from web search / general knowledge rather than approved VibeSite Marketplace listings.`,
//     });

//     const webSources = state.webResults.filter((r) => r.url).slice(0, 3);

//     return {
//       sourceMode: "web_fallback",
//       answer,
//       sources: webSources,
//     };
//   };

//   const graph = new StateGraph(MarketplaceRagState)
//     .addNode("classify_intent", classifyIntentNode)
//     .addNode("greeting_node", greetingNode)
//     .addNode("human_review_node", humanReviewNode)
//     .addNode("apply_human_decision_node", applyHumanDecisionNode)
//     .addNode("retrieve_db_node", retrieveDbNode)
//     .addNode("web_search_node", webSearchNode)
//     .addNode("synthesize_answer_node", synthesizeAnswerNode)
//     .addEdge(START, "classify_intent")
//     .addConditionalEdges("classify_intent", (state) => state.intent, {
//       greeting: "greeting_node",
//       human_review: "human_review_node",
//       marketplace_rag: "retrieve_db_node",
//     })
//     .addEdge("greeting_node", END)
//     .addEdge("human_review_node", "apply_human_decision_node")
//     .addEdge("apply_human_decision_node", END)
//     .addConditionalEdges(
//       "retrieve_db_node",
//       (state) => (state.dbMatches.length > 0 ? "has_db" : "no_db"),
//       {
//         has_db: "synthesize_answer_node",
//         no_db: "web_search_node",
//       }
//     )
//     .addEdge("web_search_node", "synthesize_answer_node")
//     .addEdge("synthesize_answer_node", END);

//   return graph.compile({ checkpointer });
// }

// export { Command };


import {
  Annotation,
  Command,
  END,
  MemorySaver,
  START,
  StateGraph,
  interrupt,
} from "@langchain/langgraph";
import { MarketplaceKnowledgeChunk } from "../models/MarketplaceKnowledgeChunk.js";
import { generateEmbedding } from "./ragIndexer.js";
import { searchWebFallback } from "../utils/webSearch.js";

const GROQ_CHAT_URL = "https://api.groq.com/openai/v1/chat/completions";
const PRIMARY_GROQ_MODEL =
  process.env.GROQ_CHAT_MODEL ||
  process.env.RAG_CHAT_MODEL ||
  "llama-3.3-70b-versatile";

const FALLBACK_GROQ_MODELS = [
  PRIMARY_GROQ_MODEL,
  "llama-3.1-8b-instant",
  "openai/gpt-oss-120b",
].filter((model, idx, arr) => Boolean(model) && arr.indexOf(model) === idx);

const VECTOR_INDEX_NAME =
  process.env.RAG_VECTOR_INDEX || "marketplace_chunks_vector_index";

const VIBESITE_MARKETPLACE_KNOWLEDGE = `
You are BoT, the official AI assistant for VibeSite Marketplace.
Act like a helpful, clear, conversational AI assistant (similar to Gemini) that knows all details about VibeSite Marketplace and can also answer general questions when needed.

VibeSite Marketplace Details:
- Core features: Browse approved templates and full-stack projects, publish projects (from VibeSite Studio or local ZIP archives), claim free items or purchase paid listings, download files, open projects directly in VibeSite Studio, submit reviews, manage seller stats/versions, and moderate listings.
- Categories: all ("All Projects"), websites ("Websites"), saas ("SaaS"), dashboards ("Dashboards"), ecommerce ("E-Commerce"), mern ("MERN"), nextjs ("Next.js"), other ("Other").
- Pricing & Sorting: pricingType ("all", "free", "paid"); sort ("trending", "newest", "rating", "price_asc", "price_desc").
- Routes:
  * /marketplace (Catalog home)
  * /marketplace/listings/:slugOrId (Listing detail)
  * /marketplace/publish (Publish project)
  * /marketplace/seller (Seller dashboard)
  * /marketplace/purchases (My purchases)
  * /marketplace/admin (Admin moderation)

Rules:
1. When approved database chunks are provided, ground facts in them and include listing titles and /marketplace/listings/<slug> links when recommending projects. Never invent prices, ratings, or sales figures.
2. When no approved database chunks match and web search results or general knowledge are used, clearly note that this comes from web search / general knowledge rather than approved VibeSite Marketplace listings.
3. Keep answers clear, friendly, and conversational.
`;

const MarketplaceRagState = Annotation.Root({
  message: Annotation({
    reducer: (_, next) => next ?? "",
    default: () => "",
  }),
  history: Annotation({
    reducer: (_, next) => (Array.isArray(next) ? next : []),
    default: () => [],
  }),
  filters: Annotation({
    reducer: (_, next) => (next && typeof next === "object" ? next : {}),
    default: () => ({}),
  }),
  topK: Annotation({
    reducer: (_, next) => Math.min(Math.max(Number(next) || 5, 1), 10),
    default: () => 5,
  }),
  intent: Annotation({
    reducer: (_, next) => next ?? "marketplace_rag",
    default: () => "marketplace_rag",
  }),
  dbMatches: Annotation({
    reducer: (_, next) => (Array.isArray(next) ? next : []),
    default: () => [],
  }),
  webResults: Annotation({
    reducer: (_, next) => (Array.isArray(next) ? next : []),
    default: () => [],
  }),
  humanDecision: Annotation({
    reducer: (_, next) => next ?? null,
    default: () => null,
  }),
  sourceMode: Annotation({
    reducer: (_, next) => next ?? "none",
    default: () => "none",
  }),
  answer: Annotation({
    reducer: (_, next) => next ?? "",
    default: () => "",
  }),
  sources: Annotation({
    reducer: (_, next) => (Array.isArray(next) ? next : []),
    default: () => [],
  }),
});

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isGreeting(text = "") {
  const cleaned = String(text)
    .trim()
    .toLowerCase()
    .replace(/[!?.]+$/g, "");
  return /^(hi|hello|hey|yo|sup|hola|good morning|good afternoon|good evening|how are you|thanks|thank you|thx)$/.test(
    cleaned
  );
}

function requiresHumanApproval(text = "") {
  return /\b(publish now|delete listing|refund|approve listing|reject listing|moderate listing|purchase now)\b/i.test(
    String(text)
  );
}

function buildVectorFilter(filters = {}) {
  const filter = {
    status: { $eq: "approved" },
  };

  if (filters.pricingType && filters.pricingType !== "all") {
    filter.pricingType = { $eq: String(filters.pricingType).trim() };
  }

  if (filters.framework && filters.framework !== "all") {
    filter.framework = { $eq: String(filters.framework).trim() };
  }

  if (filters.licenceType && filters.licenceType !== "all") {
    filter.licenceType = { $eq: String(filters.licenceType).trim() };
  }

  return filter;
}

function buildGroqMessages(history = [], prompt = "") {
  const messages = [
    {
      role: "system",
      content: VIBESITE_MARKETPLACE_KNOWLEDGE,
    },
  ];

  for (const item of history.slice(-6)) {
    if (!item?.text) continue;
    messages.push({
      role: item.role === "assistant" ? "assistant" : "user",
      content: String(item.text),
    });
  }

  messages.push({
    role: "user",
    content: prompt,
  });

  return messages;
}

async function callGroq({ prompt, history = [], temperature = 0.35 }) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const messages = buildGroqMessages(history, prompt);
  let lastError = null;

  for (const model of FALLBACK_GROQ_MODELS) {
    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const res = await fetch(GROQ_CHAT_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model,
          messages,
          temperature,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const text = String(data?.choices?.[0]?.message?.content || "").trim();
        if (text) return text;
        lastError = new Error(`Groq returned empty content on model ${model}`);
        break;
      }

      const errText = await res.text().catch(() => "");
      lastError = new Error(
        `Groq chat request failed (${res.status}) on ${model}: ${errText}`
      );

      const isTransient =
        res.status === 429 || res.status === 503 || res.status >= 500;
      if (!isTransient) {
        throw lastError;
      }

      if (attempt < maxAttempts) {
        const jitter = Math.floor(Math.random() * 200);
        await sleep(attempt * 500 + jitter);
      }
    }
  }

  throw lastError || new Error("All Groq models failed");
}

export function buildMarketplaceRagGraph() {
  const checkpointer = new MemorySaver();

  const classifyIntentNode = async (state) => {
    const msg = String(state.message || "").trim();
    if (isGreeting(msg)) {
      return { intent: "greeting" };
    }
    if (requiresHumanApproval(msg)) {
      return { intent: "human_review" };
    }
    return { intent: "marketplace_rag" };
  };

  const greetingNode = async (state) => {
    let answer = "";
    try {
      answer = await callGroq({
        history: state.history,
        temperature: 0.5,
        prompt: `The user sent a greeting: "${state.message}". Reply warmly like a friendly AI assistant, introduce BoT (VibeSite AI), and let them know you can help with VibeSite Marketplace projects, publishing/buying/Studio workflows, or general questions.`,
      });
    } catch (err) {
      console.warn("[RAG Greeting Fallback]:", err?.message || err);
    }

    return {
      sourceMode: "greeting",
      sources: [],
      answer:
        answer ||
        "Hi! I'm BoT, your VibeSite Marketplace AI assistant. Ask me about approved projects, tech stacks, publishing, buying, or any general question!",
    };
  };

  const humanReviewNode = async (state) => {
    const decision = interrupt({
      type: "human_approval_required",
      reason:
        "This request involves an action or workflow step that requires human confirmation before proceeding.",
      userMessage: state.message,
      options: ["approve", "reject"],
    });

    return { humanDecision: decision };
  };

  const applyHumanDecisionNode = async (state) => {
    const decision = state.humanDecision;
    const approved =
      decision === true ||
      decision === "approve" ||
      decision?.approved === true;

    if (!approved) {
      return {
        sourceMode: "human_cancelled",
        sources: [],
        answer:
          "Understood — I paused and did not proceed with that action. Ask me anything else about VibeSite Marketplace whenever you're ready.",
      };
    }

    const answer = await callGroq({
      history: state.history,
      temperature: 0.3,
      prompt: `A human confirmed proceeding with: "${state.message}". Human input: ${JSON.stringify(
        decision
      )}. Provide clear, helpful guidance for VibeSite Marketplace and relevant routes (/marketplace/publish, /marketplace/seller, /marketplace/purchases, /marketplace/admin).`,
    });

    return {
      sourceMode: "human_approved",
      sources: [],
      answer:
        answer ||
        "Confirmed. You can continue via /marketplace/publish, /marketplace/seller, /marketplace/purchases, or /marketplace/admin.",
    };
  };

  const retrieveDbNode = async (state) => {
    const queryVector = await generateEmbedding(state.message);
    const filter = buildVectorFilter(state.filters);

    const matches = await MarketplaceKnowledgeChunk.aggregate([
      {
        $vectorSearch: {
          index: VECTOR_INDEX_NAME,
          path: "embedding",
          queryVector,
          numCandidates: Math.max(state.topK * 10, 40),
          limit: state.topK,
          filter,
        },
      },
      {
        $project: {
          _id: 0,
          listingId: 1,
          slug: 1,
          title: 1,
          pricingType: 1,
          licenceType: 1,
          framework: 1,
          chunkIndex: 1,
          content: 1,
          score: { $meta: "vectorSearchScore" },
        },
      },
    ]);

    return { dbMatches: Array.isArray(matches) ? matches : [] };
  };

  const webSearchNode = async (state) => {
    const results = await searchWebFallback(state.message);
    return { webResults: Array.isArray(results) ? results : [] };
  };

  const synthesizeAnswerNode = async (state) => {
    if (state.dbMatches.length > 0) {
      const contextText = state.dbMatches
        .map(
          (m, idx) =>
            `[Source ${idx + 1}] Title: ${m.title} | Slug: ${m.slug} | Path: /marketplace/listings/${m.slug} | Pricing: ${m.pricingType} | Framework: ${m.framework || "N/A"}\n${m.content}`
        )
        .join("\n\n---\n\n");

      const answer = await callGroq({
        history: state.history,
        temperature: 0.25,
        prompt: `Context:\n${contextText}\n\nUser Question:\n${state.message}`,
      });

      const uniqueSources = [];
      const seenSlugs = new Set();
      for (const m of state.dbMatches) {
        if (!seenSlugs.has(m.slug)) {
          seenSlugs.add(m.slug);
          uniqueSources.push({
            listingId: m.listingId,
            slug: m.slug,
            title: m.title,
            url: `/marketplace/listings/${m.slug}`,
            pricingType: m.pricingType,
            framework: m.framework,
            score: m.score,
          });
        }
      }

      return {
        sourceMode: "rag_db",
        answer,
        sources: uniqueSources,
      };
    }

    const webContext =
      state.webResults.length > 0
        ? state.webResults
            .map(
              (r, idx) =>
                `[Web ${idx + 1}] Title: ${r.title} | URL: ${r.url || "N/A"}\n${r.snippet}`
            )
            .join("\n\n---\n\n")
        : "No web search results returned.";

    const answer = await callGroq({
      history: state.history,
      temperature: 0.4,
      prompt: `No matching approved VibeSite Marketplace listings were found in the database for this question.\n\nWeb Search Results:\n${webContext}\n\nUser Question:\n${state.message}\n\nAnswer helpfully like a Gemini-style assistant, and clearly note that this comes from web search / general knowledge rather than approved VibeSite Marketplace listings.`,
    });

    const webSources = state.webResults.filter((r) => r.url).slice(0, 3);

    return {
      sourceMode: "web_fallback",
      answer,
      sources: webSources,
    };
  };

  const graph = new StateGraph(MarketplaceRagState)
    .addNode("classify_intent", classifyIntentNode)
    .addNode("greeting_node", greetingNode)
    .addNode("human_review_node", humanReviewNode)
    .addNode("apply_human_decision_node", applyHumanDecisionNode)
    .addNode("retrieve_db_node", retrieveDbNode)
    .addNode("web_search_node", webSearchNode)
    .addNode("synthesize_answer_node", synthesizeAnswerNode)
    .addEdge(START, "classify_intent")
    .addConditionalEdges("classify_intent", (state) => state.intent, {
      greeting: "greeting_node",
      human_review: "human_review_node",
      marketplace_rag: "retrieve_db_node",
    })
    .addEdge("greeting_node", END)
    .addEdge("human_review_node", "apply_human_decision_node")
    .addEdge("apply_human_decision_node", END)
    .addConditionalEdges(
      "retrieve_db_node",
      (state) => (state.dbMatches.length > 0 ? "has_db" : "no_db"),
      {
        has_db: "synthesize_answer_node",
        no_db: "web_search_node",
      }
    )
    .addEdge("web_search_node", "synthesize_answer_node")
    .addEdge("synthesize_answer_node", END);

  return graph.compile({ checkpointer });
}

export { Command };