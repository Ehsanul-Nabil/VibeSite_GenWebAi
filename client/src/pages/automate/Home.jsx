// import React, { useEffect, useRef, useState } from "react";
// import { History, MessageSquare, Plus, Trash2, Workflow, X } from "lucide-react";

// import { useAppContext } from "../../context/AppContext";
// import { useAgent } from "../../context/AgentContext";

// import AutomateHeader from "../../components/automateAi/home/AutomateHeader";
// import EmptyState from "../../components/automateAi/home/EmptyState";
// import MessageBubble from "../../components/automateAi/home/MessageBubble";
// import ApprovalCard from "../../components/automateAi/home/ApprovalCard";
// import PromptComposer from "../../components/automateAi/home/PromptComposer";

// const STORAGE_KEY_PREFIX = "automate_thread_";

// function Home() {
//   const [logoutLoading, setLogoutLoading] = useState(false);
//   const [messages, setMessages] = useState([]);
//   const [message, setMessage] = useState("");
//   const [aiLoading, setAiLoading] = useState(false);
//   const [selectedImage, setSelectedImage] = useState(null);
//   const [imagePreview, setImagePreview] = useState("");
//   const [uploadedImage, setUploadedImage] = useState(null);
//   const [imageUploading, setImageUploading] = useState(false);
//   const [knowledgeDocs, setKnowledgeDocs] = useState([]);

//   const [pendingApproval, setPendingApproval] = useState(null);
//   const [approvalLoading, setApprovalLoading] = useState(false);

//   // Chat History State
//   const [threadId, setThreadId] = useState("");
//   const [chatHistory, setChatHistory] = useState([]);
//   const [historyOpen, setHistoryOpen] = useState(false);
//   const [historyLoading, setHistoryLoading] = useState(false);

//   const messagesEndRef = useRef(null);

//   const { user, logout } = useAppContext();
//   const {
//     agents,
//     selectedAgent,
//     setSelectedAgent,
//     fetchAgents,
//     sendChat,
//     sendAgentChat,
//     resumeAgent,
//     fetchKnowledgeDocs,
//     fetchChatHistory,
//     fetchChatSession,
//     deleteChatSession,
//   } = useAgent();

//   const activeAgentKey = selectedAgent || "global";

//   useEffect(() => {
//     fetchAgents();
//   }, [fetchAgents]);

//   useEffect(() => {
//     let active = true;
//     fetchKnowledgeDocs(activeAgentKey).then((docs) => {
//       if (active) setKnowledgeDocs(docs);
//     });
//     return () => {
//       active = false;
//     };
//   }, [activeAgentKey, fetchKnowledgeDocs]);

//   // Load saved thread + history list whenever user switches between Default Chat & Agents
//   useEffect(() => {
//     let active = true;
//     const storageKey = `${STORAGE_KEY_PREFIX}${activeAgentKey}`;
//     const savedThreadId = localStorage.getItem(storageKey);

//     setPendingApproval(null);
//     setHistoryLoading(true);

//     Promise.all([
//       fetchChatHistory(activeAgentKey),
//       savedThreadId ? fetchChatSession(savedThreadId) : Promise.resolve(null),
//     ])
//       .then(([sessions, session]) => {
//         if (!active) return;
//         setChatHistory(sessions);

//         if (session?.messages?.length) {
//           setThreadId(session.threadId);
//           setMessages(session.messages);
//         } else {
//           const freshThread =
//             savedThreadId || `${activeAgentKey}_${Date.now()}`;
//           localStorage.setItem(storageKey, freshThread);
//           setThreadId(freshThread);
//           setMessages([]);
//         }
//       })
//       .finally(() => {
//         if (active) setHistoryLoading(false);
//       });

//     return () => {
//       active = false;
//     };
//   }, [activeAgentKey, fetchChatHistory, fetchChatSession]);

//   useEffect(() => {
//     messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
//   }, [messages, pendingApproval, aiLoading]);

//   const refreshHistoryList = async () => {
//     const sessions = await fetchChatHistory(activeAgentKey);
//     setChatHistory(sessions);
//   };

//   const handleSelectSession = async (targetThreadId) => {
//     if (aiLoading || approvalLoading || targetThreadId === threadId) {
//       setHistoryOpen(false);
//       return;
//     }
//     const session = await fetchChatSession(targetThreadId);
//     if (session) {
//       setThreadId(session.threadId);
//       localStorage.setItem(
//         `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
//         session.threadId
//       );
//       setMessages(session.messages || []);
//       setPendingApproval(null);
//     }
//     setHistoryOpen(false);
//   };

//   const handleDeleteSession = async (e, targetThreadId) => {
//     e.stopPropagation();
//     const ok = await deleteChatSession(targetThreadId);
//     if (!ok) return;

//     setChatHistory((prev) =>
//       prev.filter((item) => item.threadId !== targetThreadId)
//     );

//     if (targetThreadId === threadId) {
//       handleNewChat();
//     }
//   };

//   const handleLogout = async () => {
//     try {
//       setLogoutLoading(true);
//       await logout();
//     } catch (error) {
//       console.error(error);
//     } finally {
//       setLogoutLoading(false);
//     }
//   };

//   const clearSelectedImage = () => {
//     if (imagePreview) {
//       URL.revokeObjectURL(imagePreview);
//     }
//     setSelectedImage(null);
//     setImagePreview("");
//     setUploadedImage(null);
//   };

//   const handleImageChange = (e) => {
//     const file = e.target.files?.[0];
//     if (!file) return;
//     if (imagePreview) {
//       URL.revokeObjectURL(imagePreview);
//     }
//     setSelectedImage(file);
//     setImagePreview(URL.createObjectURL(file));
//     setUploadedImage(null);
//   };

//   const uploadToCloudinary = async () => {
//     if (!selectedImage) return null;
//     try {
//       const formData = new FormData();
//       formData.append("file", selectedImage);
//       formData.append(
//         "upload_preset",
//         import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
//       );

//       const response = await fetch(
//         `https://api.cloudinary.com/v1_1/${
//           import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
//         }/image/upload`,
//         {
//           method: "POST",
//           body: formData,
//         }
//       );

//       const data = await response.json();
//       setUploadedImage(data);
//       return data;
//     } catch (error) {
//       console.error(error);
//       return null;
//     }
//   };

//   const createPendingApproval = (res) => {
//     if (!res?.interrupted) return false;

//     const interruptItem =
//       res?.interrupts?.[0]?.value || res?.interrupts?.[0] || res;

//     if (interruptItem?.approvalType === "email" || interruptItem?.email) {
//       setPendingApproval({
//         type: "email",
//         email: interruptItem.email || interruptItem.payload || {},
//       });
//       return true;
//     }

//     if (
//       interruptItem?.approvalType === "calender" ||
//       interruptItem?.approvalType === "calendar" ||
//       interruptItem?.event
//     ) {
//       setPendingApproval({
//         type: "calender",
//         event: interruptItem.event || interruptItem.payload || {},
//       });
//       return true;
//     }

//     if (
//       interruptItem?.approvalType === "instagram" ||
//       interruptItem?.caption !== undefined ||
//       interruptItem?.imageUrl
//     ) {
//       setPendingApproval({
//         type: "instagram",
//         imageUrl:
//           interruptItem.imageUrl || interruptItem.payload?.imageUrl || "",
//         caption: interruptItem.caption || interruptItem.payload?.caption || "",
//       });
//       return true;
//     }

//     if (interruptItem?.type === "google_doc_approval" || interruptItem?.doc) {
//       setPendingApproval({
//         type: "google_doc",
//         doc: interruptItem.doc || interruptItem.payload || {},
//       });
//       return true;
//     }

//     if (
//       interruptItem?.type === "spreadsheet_approval" ||
//       interruptItem?.spreadsheet
//     ) {
//       setPendingApproval({
//         type: "spreadsheet",
//         spreadsheet: interruptItem.spreadsheet || interruptItem.payload || {},
//       });
//       return true;
//     }

//     if (interruptItem?.type === "task_approval" || interruptItem?.task) {
//       setPendingApproval({
//         type: "task",
//         task: interruptItem.task || interruptItem.payload || {},
//       });
//       return true;
//     }

//     return false;
//   };

//   const handleSubmit = async (e, overridePrompt = null) => {
//     if (e) e.preventDefault();
//     const activeText = overridePrompt !== null ? overridePrompt : message;

//     if (
//       (!activeText.trim() && !selectedImage) ||
//       pendingApproval ||
//       approvalLoading ||
//       aiLoading
//     ) {
//       return;
//     }

//     const activeThreadId = threadId || `${activeAgentKey}_${Date.now()}`;
//     if (!threadId) {
//       setThreadId(activeThreadId);
//       localStorage.setItem(
//         `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
//         activeThreadId
//       );
//     }

//     try {
//       setAiLoading(true);
//       let image = uploadedImage;

//       if (selectedImage && !image?.secure_url) {
//         setImageUploading(true);
//         image = await uploadToCloudinary();
//         setImageUploading(false);
//       }

//       let finalMessage = activeText;
//       if (image?.secure_url) {
//         finalMessage += `\n\nImage URL: ${image.secure_url}`;
//         finalMessage += `\nImage public ID: ${image.public_id || ""}`;
//       }

//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "user",
//           content: activeText,
//           image_url: image?.secure_url,
//         },
//       ]);

//       setMessage("");

//       if (!selectedAgent) {
//         const res = await sendChat(activeText, activeThreadId);
//         if (res?.threadId) {
//           setThreadId(res.threadId);
//           localStorage.setItem(
//             `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
//             res.threadId
//           );
//         }
//         setMessages((prev) => [
//           ...prev,
//           {
//             role: "assistant",
//             content:
//               res?.aiResponse ||
//               res?.response?.data?.message ||
//               "Something went wrong",
//           },
//         ]);
//         clearSelectedImage();
//         refreshHistoryList();
//         return;
//       } else {
//         const res = await sendAgentChat(
//           finalMessage,
//           selectedAgent,
//           activeThreadId
//         );
//         if (res?.threadId) {
//           setThreadId(res.threadId);
//           localStorage.setItem(
//             `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
//             res.threadId
//           );
//         }
//         refreshHistoryList();

//         if (res?.interrupted && createPendingApproval(res)) {
//           clearSelectedImage();
//           return;
//         }

//         setMessages((prev) => [
//           ...prev,
//           {
//             role: "assistant",
//             content:
//               res?.aiResponse ||
//               res?.response?.data?.message ||
//               "Something went wrong",
//           },
//         ]);
//         clearSelectedImage();
//       }
//     } catch (error) {
//       console.error(error);
//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content: "Something went wrong while processing your request.",
//         },
//       ]);
//     } finally {
//       setImageUploading(false);
//       setAiLoading(false);
//     }
//   };

//   const handleApproval = async (approved) => {
//     try {
//       if (!pendingApproval || approvalLoading) return;
//       setApprovalLoading(true);
//       const res = await resumeAgent({
//         approved,
//         agent: selectedAgent,
//         threadId,
//       });

//       if (res?.interrupted && createPendingApproval(res)) {
//         clearSelectedImage();
//         return;
//       }

//       setMessage("");

//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content:
//             res?.aiResponse ||
//             (approved
//               ? pendingApproval.type === "instagram"
//                 ? "Instagram publish workflow resumed. Verify the publish result above."
//                 : "Approval process complete. Verify the action status."
//               : "Action rejected."),
//         },
//       ]);

//       setPendingApproval(null);
//       refreshHistoryList();
//     } catch (error) {
//       console.error(error);
//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content: "Failed to process approval.",
//         },
//       ]);
//     } finally {
//       setApprovalLoading(false);
//     }
//   };

//   const handleNewChat = () => {
//     if (aiLoading || imageUploading || approvalLoading) return;
//     const freshThreadId = `${activeAgentKey}_${Date.now()}`;
//     setThreadId(freshThreadId);
//     localStorage.setItem(
//       `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
//       freshThreadId
//     );
//     setMessages([]);
//     setMessage("");
//     clearSelectedImage();
//     setPendingApproval(null);
//     setHistoryOpen(false);
//   };

//   const selectedAgentObj = agents?.find((a) => a._id === selectedAgent);

//   return (
//     <div className="relative flex h-dvh flex-col overflow-hidden bg-[#040404] text-white">
//       {/* VibeSite Studio Ambient Glow */}
//       <div
//         aria-hidden
//         className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)]"
//       />
//       <div
//         aria-hidden
//         className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-3xl"
//       />

//       {/* Slide-out Chat History Drawer */}
//       {historyOpen && (
//         <div className="fixed inset-0 z-50 flex">
//           <div
//             onClick={() => setHistoryOpen(false)}
//             className="fixed inset-0 bg-black/60 backdrop-blur-xs"
//           />
//           <aside className="relative z-10 flex w-72 flex-col border-r border-white/10 bg-[#0b0b0f] p-4 shadow-2xl">
//             <div className="mb-4 flex items-center justify-between">
//               <div className="flex items-center gap-2 text-sm font-medium text-white/90">
//                 <History size={16} className="text-indigo-400" />
//                 <span>Chat History</span>
//               </div>
//               <button
//                 onClick={() => setHistoryOpen(false)}
//                 className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
//               >
//                 <X size={16} />
//               </button>
//             </div>

//             <button
//               onClick={handleNewChat}
//               className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/25"
//             >
//               <Plus size={14} />
//               New Chat
//             </button>

//             <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
//               {historyLoading ? (
//                 <p className="py-6 text-center text-xs text-white/40">
//                   Loading history...
//                 </p>
//               ) : chatHistory.length === 0 ? (
//                 <p className="py-6 text-center text-xs text-white/40">
//                   No saved chats yet.
//                 </p>
//               ) : (
//                 chatHistory.map((item) => {
//                   const isCurrent = item.threadId === threadId;
//                   return (
//                     <div
//                       key={item.threadId}
//                       onClick={() => handleSelectSession(item.threadId)}
//                       className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition ${
//                         isCurrent
//                           ? "border border-indigo-500/30 bg-indigo-500/15 text-white"
//                           : "text-white/65 hover:bg-white/[0.06] hover:text-white"
//                       }`}
//                     >
//                       <div className="flex min-w-0 items-center gap-2">
//                         <MessageSquare
//                           size={13}
//                           className="shrink-0 text-white/40"
//                         />
//                         <span className="truncate">{item.title}</span>
//                       </div>
//                       <button
//                         onClick={(e) => handleDeleteSession(e, item.threadId)}
//                         title="Delete chat"
//                         className="opacity-0 transition group-hover:opacity-100 text-white/40 hover:text-red-400"
//                       >
//                         <Trash2 size={13} />
//                       </button>
//                     </div>
//                   );
//                 })
//               )}
//             </div>
//           </aside>
//         </div>
//       )}

//       <div className="relative z-10 flex min-h-0 flex-1 flex-col">
//         <AutomateHeader
//           user={user}
//           agents={agents}
//           selectedAgent={selectedAgent}
//           setSelectedAgent={setSelectedAgent}
//           selectedAgentObj={selectedAgentObj}
//           logoutLoading={logoutLoading}
//           onLogout={handleLogout}
//         />

//         <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-3 sm:px-6">
//           {/* Subtle History Toggle Bar */}
//           <div className="flex items-center justify-between pt-2">
//             <button
//               type="button"
//               onClick={() => setHistoryOpen(true)}
//               className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/70 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
//             >
//               <History size={13} className="text-indigo-400" />
//               <span>History</span>
//               {chatHistory.length > 0 && (
//                 <span className="rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] text-white/70">
//                   {chatHistory.length}
//                 </span>
//               )}
//             </button>
//           </div>

//           <div className="flex-1 space-y-6 overflow-y-auto py-4">
//             {messages.length === 0 && !pendingApproval && !aiLoading ? (
//               <EmptyState
//                 selectedAgentObj={selectedAgentObj}
//                 onSelectPrompt={(prompt) => handleSubmit(null, prompt)}
//               />
//             ) : (
//               messages.map((msg, index) => (
//                 <MessageBubble key={index} msg={msg} />
//               ))
//             )}

//             <ApprovalCard
//               pendingApproval={pendingApproval}
//               approvalLoading={approvalLoading}
//               onApprove={handleApproval}
//             />

//             {aiLoading && (
//               <div className="flex items-center gap-3">
//                 <div className="grid size-8 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
//                   <Workflow size={15} className="animate-spin" />
//                 </div>
//                 <div className="text-sm text-white/60">
//                   {imageUploading
//                     ? "Uploading image to Cloudinary..."
//                     : "Automate AI is thinking..."}
//                 </div>
//               </div>
//             )}

//             <div ref={messagesEndRef} />
//           </div>

//           <PromptComposer
//             message={message}
//             setMessage={setMessage}
//             selectedAgent={selectedAgent}
//             selectedAgentObj={selectedAgentObj}
//             knowledgeDocs={knowledgeDocs}
//             setKnowledgeDocs={setKnowledgeDocs}
//             imagePreview={imagePreview}
//             selectedImage={selectedImage}
//             aiLoading={aiLoading}
//             approvalLoading={approvalLoading}
//             imageUploading={imageUploading}
//             pendingApproval={pendingApproval}
//             onImageChange={handleImageChange}
//             onClearImage={clearSelectedImage}
//             onNewChat={handleNewChat}
//             onSubmit={handleSubmit}
//           />
//         </section>
//       </div>
//     </div>
//   );
// }

// export default Home;




import React, { useEffect, useRef, useState } from "react";
import { History, MessageSquare, Plus, Trash2, Workflow, X } from "lucide-react";

import { useAppContext } from "../../context/AppContext";
import { useAgent } from "../../context/AgentContext";

import AutomateHeader from "../../components/automateAi/home/AutomateHeader";
import EmptyState from "../../components/automateAi/home/EmptyState";
import MessageBubble from "../../components/automateAi/home/MessageBubble";
import ApprovalCard from "../../components/automateAi/home/ApprovalCard";
import PromptComposer from "../../components/automateAi/home/PromptComposer";

const STORAGE_KEY_PREFIX = "automate_thread_";

function Home() {
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [knowledgeDocs, setKnowledgeDocs] = useState([]);

  const [pendingApproval, setPendingApproval] = useState(null);
  const [approvalLoading, setApprovalLoading] = useState(false);

  // Chat History State
  const [threadId, setThreadId] = useState("");
  const [chatHistory, setChatHistory] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const messagesEndRef = useRef(null);

  const { user, logout } = useAppContext();
  const {
    agents,
    selectedAgent,
    setSelectedAgent,
    fetchAgents,
    sendChat,
    sendAgentChat,
    resumeAgent,
    fetchKnowledgeDocs,
    fetchChatHistory,
    fetchChatSession,
    deleteChatSession,
  } = useAgent();

  const activeAgentKey = selectedAgent || "global";
  const hasKnowledgeDocs =
    Array.isArray(knowledgeDocs) && knowledgeDocs.length > 0;

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  useEffect(() => {
    let active = true;
    fetchKnowledgeDocs(activeAgentKey).then((docs) => {
      if (active) setKnowledgeDocs(docs);
    });
    return () => {
      active = false;
    };
  }, [activeAgentKey, fetchKnowledgeDocs]);

  // Load saved thread + history list whenever user switches between Default Chat & Agents
  useEffect(() => {
    let active = true;
    const storageKey = `${STORAGE_KEY_PREFIX}${activeAgentKey}`;
    const savedThreadId = localStorage.getItem(storageKey);

    setPendingApproval(null);
    setHistoryLoading(true);

    Promise.all([
      fetchChatHistory(activeAgentKey),
      savedThreadId ? fetchChatSession(savedThreadId) : Promise.resolve(null),
    ])
      .then(([sessions, session]) => {
        if (!active) return;
        setChatHistory(sessions);

        if (session?.messages?.length) {
          setThreadId(session.threadId);
          setMessages(session.messages);
        } else {
          const freshThread =
            savedThreadId || `${activeAgentKey}_${Date.now()}`;
          localStorage.setItem(storageKey, freshThread);
          setThreadId(freshThread);
          setMessages([]);
        }
      })
      .finally(() => {
        if (active) setHistoryLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeAgentKey, fetchChatHistory, fetchChatSession]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingApproval, aiLoading]);

  const refreshHistoryList = async () => {
    const sessions = await fetchChatHistory(activeAgentKey);
    setChatHistory(sessions);
  };

  const handleSelectSession = async (targetThreadId) => {
    if (aiLoading || approvalLoading || targetThreadId === threadId) {
      setHistoryOpen(false);
      return;
    }
    const session = await fetchChatSession(targetThreadId);
    if (session) {
      setThreadId(session.threadId);
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
        session.threadId
      );
      setMessages(session.messages || []);
      setPendingApproval(null);
    }
    setHistoryOpen(false);
  };

  const handleDeleteSession = async (e, targetThreadId) => {
    e.stopPropagation();
    const ok = await deleteChatSession(targetThreadId);
    if (!ok) return;

    setChatHistory((prev) =>
      prev.filter((item) => item.threadId !== targetThreadId)
    );

    if (targetThreadId === threadId) {
      handleNewChat();
    }
  };

  const handleLogout = async () => {
    try {
      setLogoutLoading(true);
      await logout();
    } catch (error) {
      console.error(error);
    } finally {
      setLogoutLoading(false);
    }
  };

  const clearSelectedImage = () => {
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setSelectedImage(null);
    setImagePreview("");
    setUploadedImage(null);
  };

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (imagePreview) {
      URL.revokeObjectURL(imagePreview);
    }
    setSelectedImage(file);
    setImagePreview(URL.createObjectURL(file));
    setUploadedImage(null);
  };

  const uploadToCloudinary = async () => {
    if (!selectedImage) return null;
    try {
      const formData = new FormData();
      formData.append("file", selectedImage);
      formData.append(
        "upload_preset",
        import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET
      );

      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${
          import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
        }/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();
      setUploadedImage(data);
      return data;
    } catch (error) {
      console.error(error);
      return null;
    }
  };

  const createPendingApproval = (res) => {
    if (!res?.interrupted) return false;

    const interruptItem =
      res?.interrupts?.[0]?.value || res?.interrupts?.[0] || res;

    if (interruptItem?.approvalType === "email" || interruptItem?.email) {
      setPendingApproval({
        type: "email",
        email: interruptItem.email || interruptItem.payload || {},
      });
      return true;
    }

    if (
      interruptItem?.approvalType === "calender" ||
      interruptItem?.approvalType === "calendar" ||
      interruptItem?.event
    ) {
      setPendingApproval({
        type: "calender",
        event: interruptItem.event || interruptItem.payload || {},
      });
      return true;
    }

    if (
      interruptItem?.approvalType === "instagram" ||
      interruptItem?.caption !== undefined ||
      interruptItem?.imageUrl
    ) {
      setPendingApproval({
        type: "instagram",
        imageUrl:
          interruptItem.imageUrl || interruptItem.payload?.imageUrl || "",
        caption: interruptItem.caption || interruptItem.payload?.caption || "",
      });
      return true;
    }

    if (interruptItem?.type === "google_doc_approval" || interruptItem?.doc) {
      setPendingApproval({
        type: "google_doc",
        doc: interruptItem.doc || interruptItem.payload || {},
      });
      return true;
    }

    if (
      interruptItem?.type === "spreadsheet_approval" ||
      interruptItem?.spreadsheet
    ) {
      setPendingApproval({
        type: "spreadsheet",
        spreadsheet: interruptItem.spreadsheet || interruptItem.payload || {},
      });
      return true;
    }

    if (interruptItem?.type === "task_approval" || interruptItem?.task) {
      setPendingApproval({
        type: "task",
        task: interruptItem.task || interruptItem.payload || {},
      });
      return true;
    }

    return false;
  };

  const handleSubmit = async (e, overridePrompt = null) => {
    if (e) e.preventDefault();
    const activeText = overridePrompt !== null ? overridePrompt : message;

    if (
      (!activeText.trim() && !selectedImage) ||
      pendingApproval ||
      approvalLoading ||
      aiLoading
    ) {
      return;
    }

    const activeThreadId = threadId || `${activeAgentKey}_${Date.now()}`;
    if (!threadId) {
      setThreadId(activeThreadId);
      localStorage.setItem(
        `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
        activeThreadId
      );
    }

    try {
      setAiLoading(true);
      let image = uploadedImage;

      if (selectedImage && !image?.secure_url) {
        setImageUploading(true);
        image = await uploadToCloudinary();
        setImageUploading(false);
      }

      let finalMessage = activeText;
      if (image?.secure_url) {
        finalMessage += `\n\nImage URL: ${image.secure_url}`;
        finalMessage += `\nImage public ID: ${image.public_id || ""}`;
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "user",
          content: activeText,
          image_url: image?.secure_url,
        },
      ]);

      setMessage("");

      if (!selectedAgent) {
        const res = await sendChat(activeText, activeThreadId, hasKnowledgeDocs);
        if (res?.threadId) {
          setThreadId(res.threadId);
          localStorage.setItem(
            `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
            res.threadId
          );
        }
        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              res?.aiResponse ||
              res?.response?.data?.message ||
              "Something went wrong",
          },
        ]);
        clearSelectedImage();
        refreshHistoryList();
        return;
      } else {
        const res = await sendAgentChat(
          finalMessage,
          selectedAgent,
          activeThreadId,
          hasKnowledgeDocs
        );
        if (res?.threadId) {
          setThreadId(res.threadId);
          localStorage.setItem(
            `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
            res.threadId
          );
        }
        refreshHistoryList();

        if (res?.interrupted && createPendingApproval(res)) {
          clearSelectedImage();
          return;
        }

        setMessages((prev) => [
          ...prev,
          {
            role: "assistant",
            content:
              res?.aiResponse ||
              res?.response?.data?.message ||
              "Something went wrong",
          },
        ]);
        clearSelectedImage();
      }
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Something went wrong while processing your request.",
        },
      ]);
    } finally {
      setImageUploading(false);
      setAiLoading(false);
    }
  };

  const handleApproval = async (approved) => {
    try {
      if (!pendingApproval || approvalLoading) return;
      setApprovalLoading(true);
      const res = await resumeAgent({
        approved,
        agent: selectedAgent,
        threadId,
        hasKnowledgeDocs,
      });

      if (res?.interrupted && createPendingApproval(res)) {
        clearSelectedImage();
        return;
      }

      setMessage("");

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content:
            res?.aiResponse ||
            (approved
              ? pendingApproval.type === "instagram"
                ? "Instagram publish workflow resumed. Verify the publish result above."
                : "Approval process complete. Verify the action status."
              : "Action rejected."),
        },
      ]);

      setPendingApproval(null);
      refreshHistoryList();
    } catch (error) {
      console.error(error);
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: "Failed to process approval.",
        },
      ]);
    } finally {
      setApprovalLoading(false);
    }
  };

  const handleNewChat = () => {
    if (aiLoading || imageUploading || approvalLoading) return;
    const freshThreadId = `${activeAgentKey}_${Date.now()}`;
    setThreadId(freshThreadId);
    localStorage.setItem(
      `${STORAGE_KEY_PREFIX}${activeAgentKey}`,
      freshThreadId
    );
    setMessages([]);
    setMessage("");
    clearSelectedImage();
    setPendingApproval(null);
    setHistoryOpen(false);
  };

  const selectedAgentObj = agents?.find((a) => a._id === selectedAgent);

  return (
    <div className="relative flex h-dvh flex-col overflow-hidden bg-[#040404] text-white">
      {/* VibeSite Studio Ambient Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-3xl"
      />

      {/* Slide-out Chat History Drawer */}
      {historyOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div
            onClick={() => setHistoryOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
          />
          <aside className="relative z-10 flex w-72 flex-col border-r border-white/10 bg-[#0b0b0f] p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-white/90">
                <History size={16} className="text-indigo-400" />
                <span>Chat History</span>
              </div>
              <button
                onClick={() => setHistoryOpen(false)}
                className="rounded-lg p-1 text-white/50 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <button
              onClick={handleNewChat}
              className="mb-3 flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-500/30 bg-indigo-500/15 px-3 py-2 text-xs font-medium text-indigo-300 transition hover:bg-indigo-500/25"
            >
              <Plus size={14} />
              New Chat
            </button>

            <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
              {historyLoading ? (
                <p className="py-6 text-center text-xs text-white/40">
                  Loading history...
                </p>
              ) : chatHistory.length === 0 ? (
                <p className="py-6 text-center text-xs text-white/40">
                  No saved chats yet.
                </p>
              ) : (
                chatHistory.map((item) => {
                  const isCurrent = item.threadId === threadId;
                  return (
                    <div
                      key={item.threadId}
                      onClick={() => handleSelectSession(item.threadId)}
                      className={`group flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-xs transition ${
                        isCurrent
                          ? "border border-indigo-500/30 bg-indigo-500/15 text-white"
                          : "text-white/65 hover:bg-white/[0.06] hover:text-white"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <MessageSquare
                          size={13}
                          className="shrink-0 text-white/40"
                        />
                        <span className="truncate">{item.title}</span>
                      </div>
                      <button
                        onClick={(e) => handleDeleteSession(e, item.threadId)}
                        title="Delete chat"
                        className="opacity-0 transition group-hover:opacity-100 text-white/40 hover:text-red-400"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </div>
      )}

      <div className="relative z-10 flex min-h-0 flex-1 flex-col">
        <AutomateHeader
          user={user}
          agents={agents}
          selectedAgent={selectedAgent}
          setSelectedAgent={setSelectedAgent}
          selectedAgentObj={selectedAgentObj}
          logoutLoading={logoutLoading}
          onLogout={handleLogout}
        />

        <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-3 sm:px-6">
          {/* Subtle History Toggle Bar */}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-white/70 transition hover:border-white/20 hover:bg-white/[0.08] hover:text-white"
            >
              <History size={13} className="text-indigo-400" />
              <span>History</span>
              {chatHistory.length > 0 && (
                <span className="rounded-full bg-white/10 px-1.5 py-0.2 text-[10px] text-white/70">
                  {chatHistory.length}
                </span>
              )}
            </button>
          </div>

          <div className="flex-1 space-y-6 overflow-y-auto py-4">
            {messages.length === 0 && !pendingApproval && !aiLoading ? (
              <EmptyState
                selectedAgentObj={selectedAgentObj}
                onSelectPrompt={(prompt) => handleSubmit(null, prompt)}
              />
            ) : (
              messages.map((msg, index) => (
                <MessageBubble key={index} msg={msg} />
              ))
            )}

            <ApprovalCard
              pendingApproval={pendingApproval}
              approvalLoading={approvalLoading}
              onApprove={handleApproval}
            />

            {aiLoading && (
              <div className="flex items-center gap-3">
                <div className="grid size-8 place-items-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-400">
                  <Workflow size={15} className="animate-spin" />
                </div>
                <div className="text-sm text-white/60">
                  {imageUploading
                    ? "Uploading image to Cloudinary..."
                    : "Automate AI is thinking..."}
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <PromptComposer
            message={message}
            setMessage={setMessage}
            selectedAgent={selectedAgent}
            selectedAgentObj={selectedAgentObj}
            knowledgeDocs={knowledgeDocs}
            setKnowledgeDocs={setKnowledgeDocs}
            imagePreview={imagePreview}
            selectedImage={selectedImage}
            aiLoading={aiLoading}
            approvalLoading={approvalLoading}
            imageUploading={imageUploading}
            pendingApproval={pendingApproval}
            onImageChange={handleImageChange}
            onClearImage={clearSelectedImage}
            onNewChat={handleNewChat}
            onSubmit={handleSubmit}
          />
        </section>
      </div>
    </div>
  );
}

export default Home;