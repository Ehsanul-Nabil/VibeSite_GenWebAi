import api from "../api/api";

export async function sendMarketplaceRagMessage({
  message,
  filters = {},
  topK = 5,
  signal,
}) {
  try {
    const response = await api.post(
      "/api/marketplace/rag/chat",
      {
        message,
        topK,
        filters,
      },
      { signal }
    );

    const data = response?.data || {};

    if (data?.ok === false) {
      throw new Error(data?.error || "Marketplace RAG request failed.");
    }

    return data;
  } catch (err) {
    if (err?.name === "CanceledError" || err?.code === "ERR_CANCELED") {
      const abortErr = new Error("Request cancelled");
      abortErr.name = "AbortError";
      throw abortErr;
    }

    const messageText =
      err?.response?.data?.error?.message ||
      err?.response?.data?.error ||
      err?.response?.data?.message ||
      err?.message ||
      "Unable to reach Marketplace RAG service.";

    throw new Error(messageText);
  }
}

export const askMarketplaceRag = sendMarketplaceRagMessage;