// import React, { createContext, useCallback, useContext, useState } from "react";
// import api from "../api/api";

// const AgentContext = createContext();

// export const AgentProvider = ({ children }) => {
//   const [agents, setAgents] = useState([]);
//   const [selectedAgent, setSelectedAgent] = useState("");
//   const [agentsLoading, setAgentsLoading] = useState(false);

//   // ==================== Agent APIs ====================

//   const fetchAgents = useCallback(async () => {
//     setAgentsLoading(true);
//     try {
//       const { data } = await api.get("/api/agent/all");
//       setAgents(Array.isArray(data) ? data : data?.agents || []);
//       return data;
//     } catch (error) {
//       console.error("Failed to fetch agents:", error);
//       return [];
//     } finally {
//       setAgentsLoading(false);
//     }
//   }, []);

//   const addAgent = async ({
//     name,
//     knowledgeBase,
//     instructions,
//     tools,
//     knowledgeDocIds,
//   }) => {
//     const { data } = await api.post("/api/agent", {
//       name,
//       knowledgeBase,
//       instructions,
//       tools,
//       knowledgeDocIds,
//     });
//     const created = data?.agent || data;
//     if (created?._id) {
//       setAgents((prev) => [created, ...prev]);
//     }
//     return data;
//   };

//   const getAgentById = async (id) => {
//     try {
//       const { data } = await api.get(`/api/agent/${id}`);
//       return data;
//     } catch (error) {
//       console.error("Failed to get agent:", error);
//       return null;
//     }
//   };

//   const removeAgent = async (id) => {
//     const { data } = await api.delete(`/api/agent/${id}`);
//     setAgents((prev) => prev.filter((a) => a?._id !== id));
//     if (selectedAgent === id) {
//       setSelectedAgent("");
//     }
//     return data;
//   };

//   // ==================== RAG / Knowledge Base APIs ====================

//   const fetchKnowledgeDocs = useCallback(async (agentId = "global") => {
//     try {
//       const { data } = await api.get("/api/rag", {
//         params: { agentId: agentId || "global" },
//       });
//       return Array.isArray(data) ? data : data?.documents || [];
//     } catch (error) {
//       console.error("Failed to fetch knowledge docs:", error);
//       return [];
//     }
//   }, []);

//   const uploadKnowledgeDoc = async (file, agentId = "global") => {
//     const formData = new FormData();
//     formData.append("file", file);
//     formData.append("agentId", agentId || "global");

//     const { data } = await api.post("/api/rag/upload", formData, {
//       headers: { "Content-Type": "multipart/form-data" },
//     });
//     return data;
//   };

//   const deleteKnowledgeDoc = async (docId) => {
//     const { data } = await api.delete(`/api/rag/${docId}`);
//     return data;
//   };

//   // ==================== Chat & History APIs ====================

//   const sendChat = async (message, threadId) => {
//     try {
//       const { data } = await api.post("/api/chat", { message, threadId });
//       return data;
//     } catch (error) {
//       console.error("Chat error:", error);
//       return error;
//     }
//   };

//   const sendAgentChat = async (message, agent, threadId) => {
//     try {
//       const { data } = await api.post("/api/chat/agent", {
//         message,
//         agent,
//         threadId,
//       });
//       return data;
//     } catch (error) {
//       console.error("Agent chat error:", error);
//       return error;
//     }
//   };

//   const resumeAgent = async ({ approved, agent, threadId }) => {
//     try {
//       const { data } = await api.post("/api/chat/agent/resume", {
//         agent,
//         approved,
//         threadId,
//       });
//       return data;
//     } catch (error) {
//       console.error("Agent resume error:", error);
//       return error;
//     }
//   };

//   const fetchChatHistory = useCallback(async (agentId = "global") => {
//     try {
//       const { data } = await api.get("/api/chat/history", {
//         params: { agentId },
//       });
//       return data?.sessions || [];
//     } catch (error) {
//       console.error("fetchChatHistory error:", error);
//       return [];
//     }
//   }, []);

//   const fetchChatSession = useCallback(async (threadId) => {
//     try {
//       const { data } = await api.get(
//         `/api/chat/session/${encodeURIComponent(threadId)}`
//       );
//       return data?.session || null;
//     } catch (error) {
//       console.error("fetchChatSession error:", error);
//       return null;
//     }
//   }, []);

//   const deleteChatSession = useCallback(async (threadId) => {
//     try {
//       await api.delete(`/api/chat/session/${encodeURIComponent(threadId)}`);
//       return true;
//     } catch (error) {
//       console.error("deleteChatSession error:", error);
//       return false;
//     }
//   }, []);

//   // ==================== Integration APIs ====================

//   const connectGoogle = async () => {
//     try {
//       const { data } = await api.get("/api/integrations/google/connect");
//       return data;
//     } catch (error) {
//       console.error("Connect Google error:", error);
//       return error;
//     }
//   };

//   const connectInstagram = async () => {
//     try {
//       const { data } = await api.get("/api/integrations/instagram/connect");
//       return data;
//     } catch (error) {
//       console.error("Connect Instagram error:", error);
//       return error;
//     }
//   };

//   const disconnectGoogle = async () => {
//     try {
//       const { data } = await api.get("/api/integrations/google/disconnect");
//       return data;
//     } catch (error) {
//       console.error("Disconnect Google error:", error);
//       return error;
//     }
//   };

//   const disconnectInstagram = async () => {
//     try {
//       const { data } = await api.get("/api/integrations/instagram/disconnect");
//       return data;
//     } catch (error) {
//       console.error("Disconnect Instagram error:", error);
//       return error;
//     }
//   };

//   const getAllIntegrations = async () => {
//     try {
//       const { data } = await api.get("/api/integrations/all");
//       return data;
//     } catch (error) {
//       console.error("Get all integrations error:", error);
//       return error;
//     }
//   };

//   return (
//     <AgentContext.Provider
//       value={{
//         agents,
//         setAgents,
//         selectedAgent,
//         setSelectedAgent,
//         agentsLoading,
//         fetchAgents,
//         addAgent,
//         getAgentById,
//         removeAgent,
//         sendChat,
//         sendAgentChat,
//         resumeAgent,
//         fetchChatHistory,
//         fetchChatSession,
//         deleteChatSession,
//         connectGoogle,
//         connectInstagram,
//         disconnectGoogle,
//         disconnectInstagram,
//         getAllIntegrations,
//         fetchKnowledgeDocs,
//         uploadKnowledgeDoc,
//         deleteKnowledgeDoc,
//       }}
//     >
//       {children}
//     </AgentContext.Provider>
//   );
// };

// export const useAgent = () => {
//   const context = useContext(AgentContext);
//   if (!context) {
//     throw new Error("useAgent must be used within an AgentProvider");
//   }
//   return context;
// };



import React, { createContext, useCallback, useContext, useState } from "react";
import api from "../api/api";

const AgentContext = createContext();

export const AgentProvider = ({ children }) => {
  const [agents, setAgents] = useState([]);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [agentsLoading, setAgentsLoading] = useState(false);

  // ==================== Agent APIs ====================

  const fetchAgents = useCallback(async () => {
    setAgentsLoading(true);
    try {
      const { data } = await api.get("/api/agent/all");
      setAgents(Array.isArray(data) ? data : data?.agents || []);
      return data;
    } catch (error) {
      console.error("Failed to fetch agents:", error);
      return [];
    } finally {
      setAgentsLoading(false);
    }
  }, []);

  const addAgent = async ({
    name,
    knowledgeBase,
    instructions,
    tools,
    knowledgeDocIds,
  }) => {
    const { data } = await api.post("/api/agent", {
      name,
      knowledgeBase,
      instructions,
      tools,
      knowledgeDocIds,
    });
    const created = data?.agent || data;
    if (created?._id) {
      setAgents((prev) => [created, ...prev]);
    }
    return data;
  };

  const getAgentById = async (id) => {
    try {
      const { data } = await api.get(`/api/agent/${id}`);
      return data;
    } catch (error) {
      console.error("Failed to get agent:", error);
      return null;
    }
  };

  const removeAgent = async (id) => {
    const { data } = await api.delete(`/api/agent/${id}`);
    setAgents((prev) => prev.filter((a) => a?._id !== id));
    if (selectedAgent === id) {
      setSelectedAgent("");
    }
    return data;
  };

  // ==================== RAG / Knowledge Base APIs ====================

  const fetchKnowledgeDocs = useCallback(async (agentId = "global") => {
    try {
      const { data } = await api.get("/api/rag", {
        params: { agentId: agentId || "global" },
      });
      return Array.isArray(data) ? data : data?.documents || [];
    } catch (error) {
      console.error("Failed to fetch knowledge docs:", error);
      return [];
    }
  }, []);

  const uploadKnowledgeDoc = async (file, agentId = "global") => {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("agentId", agentId || "global");

    const { data } = await api.post("/api/rag/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data;
  };

  const deleteKnowledgeDoc = async (docId) => {
    const { data } = await api.delete(`/api/rag/${docId}`);
    return data;
  };

  // ==================== Chat & History APIs ====================

  const sendChat = async (message, threadId, hasKnowledgeDocs = false) => {
    try {
      const { data } = await api.post("/api/chat", {
        message,
        threadId,
        hasKnowledgeDocs,
      });
      return data;
    } catch (error) {
      console.error("Chat error:", error);
      return error;
    }
  };

  const sendAgentChat = async (
    message,
    agent,
    threadId,
    hasKnowledgeDocs = false
  ) => {
    try {
      const { data } = await api.post("/api/chat/agent", {
        message,
        agent,
        threadId,
        hasKnowledgeDocs,
      });
      return data;
    } catch (error) {
      console.error("Agent chat error:", error);
      return error;
    }
  };

  const resumeAgent = async ({
    approved,
    agent,
    threadId,
    hasKnowledgeDocs = false,
  }) => {
    try {
      const { data } = await api.post("/api/chat/agent/resume", {
        agent,
        approved,
        threadId,
        hasKnowledgeDocs,
      });
      return data;
    } catch (error) {
      console.error("Agent resume error:", error);
      return error;
    }
  };

  const fetchChatHistory = useCallback(async (agentId = "global") => {
    try {
      const { data } = await api.get("/api/chat/history", {
        params: { agentId },
      });
      return data?.sessions || [];
    } catch (error) {
      console.error("fetchChatHistory error:", error);
      return [];
    }
  }, []);

  const fetchChatSession = useCallback(async (threadId) => {
    try {
      const { data } = await api.get(
        `/api/chat/session/${encodeURIComponent(threadId)}`
      );
      return data?.session || null;
    } catch (error) {
      console.error("fetchChatSession error:", error);
      return null;
    }
  }, []);

  const deleteChatSession = useCallback(async (threadId) => {
    try {
      await api.delete(`/api/chat/session/${encodeURIComponent(threadId)}`);
      return true;
    } catch (error) {
      console.error("deleteChatSession error:", error);
      return false;
    }
  }, []);

  // ==================== Integration APIs ====================

  const connectGoogle = async () => {
    try {
      const { data } = await api.get("/api/integrations/google/connect");
      return data;
    } catch (error) {
      console.error("Connect Google error:", error);
      return error;
    }
  };

  const connectInstagram = async () => {
    try {
      const { data } = await api.get("/api/integrations/instagram/connect");
      return data;
    } catch (error) {
      console.error("Connect Instagram error:", error);
      return error;
    }
  };

  const disconnectGoogle = async () => {
    try {
      const { data } = await api.get("/api/integrations/google/disconnect");
      return data;
    } catch (error) {
      console.error("Disconnect Google error:", error);
      return error;
    }
  };

  const disconnectInstagram = async () => {
    try {
      const { data } = await api.get("/api/integrations/instagram/disconnect");
      return data;
    } catch (error) {
      console.error("Disconnect Instagram error:", error);
      return error;
    }
  };

  const getAllIntegrations = async () => {
    try {
      const { data } = await api.get("/api/integrations/all");
      return data;
    } catch (error) {
      console.error("Get all integrations error:", error);
      return error;
    }
  };

  return (
    <AgentContext.Provider
      value={{
        agents,
        setAgents,
        selectedAgent,
        setSelectedAgent,
        agentsLoading,
        fetchAgents,
        addAgent,
        getAgentById,
        removeAgent,
        sendChat,
        sendAgentChat,
        resumeAgent,
        fetchChatHistory,
        fetchChatSession,
        deleteChatSession,
        connectGoogle,
        connectInstagram,
        disconnectGoogle,
        disconnectInstagram,
        getAllIntegrations,
        fetchKnowledgeDocs,
        uploadKnowledgeDoc,
        deleteKnowledgeDoc,
      }}
    >
      {children}
    </AgentContext.Provider>
  );
};

export const useAgent = () => {
  const context = useContext(AgentContext);
  if (!context) {
    throw new Error("useAgent must be used within an AgentProvider");
  }
  return context;
};