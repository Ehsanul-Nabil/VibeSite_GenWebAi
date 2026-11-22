// import React, { useEffect, useRef, useState } from "react";
// import { Link } from "react-router-dom";
// import {
//   ArrowUpIcon,
//   Bot,
//   Calendar,
//   Check,
//   CheckSquare,
//   ChevronDown,
//   Clock,
//   Coins,
//   FileText,
//   ImagePlus,
//   LayoutDashboard,
//   LogOut,
//   Mail,
//   Plus,
//   Settings2,
//   Table,
//   Workflow,
//   X,
// } from "lucide-react";
// import { FaInstagram } from "react-icons/fa";

// import { useAppContext } from "../../context/AppContext";
// import { useAgent } from "../../context/AgentContext";

// const darkPanel =
//   "border border-white/[0.08] bg-[#16161c]/90 backdrop-blur-xl shadow-2xl";
// const whiteBtn =
//   "rounded-xl bg-white text-zinc-950 font-medium hover:bg-zinc-200 transition";
// const menuSeparator = "my-1 h-px bg-white/[0.08]";

// function Home() {
//   const [logoutLoading, setLogoutLoading] = useState(false);
//   const [messages, setMessages] = useState([]);
//   const [message, setMessage] = useState("");
//   const [aiLoading, setAiLoading] = useState(false);
//   const [selectedImage, setSelectedImage] = useState(null);
//   const [imagePreview, setImagePreview] = useState("");
//   const [uploadedImage, setUploadedImage] = useState(null);
//   const [imageUploading, setImageUploading] = useState(false);

//   const [pendingApproval, setPendingApproval] = useState(null);
//   const [approvalLoading, setApprovalLoading] = useState(false);

//   const [agentMenuOpen, setAgentMenuOpen] = useState(false);
//   const [profileMenuOpen, setProfileMenuOpen] = useState(false);

//   const fileInputRef = useRef(null);
//   const agentMenuRef = useRef(null);
//   const profileMenuRef = useRef(null);

//   const { user, logout } = useAppContext();
//   const {
//     agents,
//     selectedAgent,
//     setSelectedAgent,
//     fetchAgents,
//     sendChat,
//     sendAgentChat,
//     resumeAgent,
//   } = useAgent();

//   useEffect(() => {
//     fetchAgents();
//   }, [fetchAgents]);

//   useEffect(() => {
//     const handleClickOutside = (e) => {
//       if (agentMenuRef.current && !agentMenuRef.current.contains(e.target)) {
//         setAgentMenuOpen(false);
//       }
//       if (
//         profileMenuRef.current &&
//         !profileMenuRef.current.contains(e.target)
//       ) {
//         setProfileMenuOpen(false);
//       }
//     };
//     document.addEventListener("mousedown", handleClickOutside);
//     return () => document.removeEventListener("mousedown", handleClickOutside);
//   }, []);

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
//     if (fileInputRef.current) {
//       fileInputRef.current.value = "";
//     }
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

//   // const createPendingApproval = (res) => {
//   //   if (!res?.interrupted) return false;

//   //   const interruptItem =
//   //     res?.interrupts?.[0]?.value || res?.interrupts?.[0] || res;

//   //   if (interruptItem?.approvalType === "email" || interruptItem?.email) {
//   //     setPendingApproval({
//   //       type: "email",
//   //       email: interruptItem.email || interruptItem.payload || {},
//   //     });
//   //     return true;
//   //   }

//   //   if (
//   //     interruptItem?.approvalType === "calender" ||
//   //     interruptItem?.approvalType === "calendar" ||
//   //     interruptItem?.event
//   //   ) {
//   //     setPendingApproval({
//   //       type: "calender",
//   //       event: interruptItem.event || interruptItem.payload || {},
//   //     });
//   //     return true;
//   //   }

//   //   if (
//   //     interruptItem?.approvalType === "instagram" ||
//   //     interruptItem?.caption !== undefined ||
//   //     interruptItem?.imageUrl
//   //   ) {
//   //     setPendingApproval({
//   //       type: "instagram",
//   //       imageUrl:
//   //         interruptItem.imageUrl || interruptItem.payload?.imageUrl || "",
//   //       caption: interruptItem.caption || interruptItem.payload?.caption || "",
//   //     });
//   //     return true;
//   //   }

//   //   return false;
//   // };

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

//   const handleSubmit = async (e) => {
//     e.preventDefault();
//     if (
//       (!message.trim() && !selectedImage) ||
//       pendingApproval ||
//       approvalLoading
//     ) {
//       return;
//     }

//     try {
//       setAiLoading(true);
//       let image = uploadedImage;

//       if (selectedImage && !image?.secure_url) {
//         setImageUploading(true);
//         image = await uploadToCloudinary();
//         setImageUploading(false);
//       }

//       let finalMessage = message;
//       if (image?.secure_url) {
//         finalMessage += `\n\nImage URL: ${image.secure_url}`;
//         finalMessage += `\nImage public ID: ${image.public_id || ""}`;
//       }

//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "user",
//           content: finalMessage,
//           image_url: image?.secure_url,
//         },
//       ]);

//       setMessage("");

//       if (!selectedAgent) {
//         const res = await sendChat(message);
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
//         return;
//       } else {
//         const res = await sendAgentChat(finalMessage, selectedAgent);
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

//   const renderApprovalDetails = () => {
//     if (!pendingApproval) return null;

//     if (pendingApproval?.type === "email") {
//       return (
//         <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">To</p>
//             <p className="break-all text-sm">
//               {pendingApproval?.email?.to || "Not provided"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Subject</p>
//             <p className="text-sm">
//               {pendingApproval?.email?.subject || "Not provided"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Body</p>
//             <p className="whitespace-pre-wrap break-words text-sm text-zinc-300">
//               {pendingApproval?.email?.body || "Not provided"}
//             </p>
//           </div>
//         </div>
//       );
//     }

//     if (pendingApproval?.type === "calender") {
//       return (
//         <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Title</p>
//             <p className="break-all text-sm">
//               {pendingApproval?.event?.summary || "Not provided"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Description</p>
//             <p className="text-sm">
//               {pendingApproval?.event?.description || "Not provided"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Start</p>
//             <p className="flex items-center gap-2 text-sm">
//               <Calendar size={15} />
//               {pendingApproval?.event?.startDateTime
//                 ? new Date(pendingApproval.event.startDateTime).toLocaleString(
//                     "en-IN",
//                     {
//                       dateStyle: "medium",
//                       timeStyle: "short",
//                       timeZone: pendingApproval.event.timeZone,
//                     }
//                   )
//                 : "Not provided"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">End</p>
//             <p className="flex items-center gap-2 text-sm">
//               <Clock size={15} />
//               {pendingApproval?.event?.endDateTime
//                 ? new Date(pendingApproval.event.endDateTime).toLocaleString(
//                     "en-IN",
//                     {
//                       dateStyle: "medium",
//                       timeStyle: "short",
//                       timeZone: pendingApproval.event.timeZone,
//                     }
//                   )
//                 : "Not provided"}
//             </p>
//             <p className="text-xs text-zinc-500">
//               Timezone: {pendingApproval?.event?.timeZone}
//             </p>
//           </div>
//         </div>
//       );
//     }

//     if (pendingApproval?.type === "google_doc") {
//       return (
//         <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Document Title</p>
//             <p className="break-words text-sm font-medium text-white">
//               {pendingApproval?.doc?.title || "Untitled Document"}
//             </p>
//           </div>
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Content Preview</p>
//             <p className="max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-sm text-zinc-300">
//               {pendingApproval?.doc?.content || "No content provided"}
//             </p>
//           </div>
//         </div>
//       );
//     }

//     if (pendingApproval?.type === "spreadsheet") {
//       const rows = pendingApproval?.spreadsheet?.rows || [];
//       return (
//         <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//           <div className="flex flex-wrap gap-6">
//             <div>
//               <p className="mb-1 text-xs text-zinc-500">Spreadsheet Title</p>
//               <p className="text-sm font-medium text-white">
//                 {pendingApproval?.spreadsheet?.title || "Untitled Spreadsheet"}
//               </p>
//             </div>
//             <div>
//               <p className="mb-1 text-xs text-zinc-500">First Tab</p>
//               <p className="text-sm text-zinc-300">
//                 {pendingApproval?.spreadsheet?.sheetTitle || "Sheet1"}
//               </p>
//             </div>
//           </div>

//           {rows.length > 0 && (
//             <div>
//               <p className="mb-1.5 text-xs text-zinc-500">
//                 Initial Rows ({rows.length})
//               </p>
//               <div className="max-h-40 overflow-auto rounded-lg border border-white/[0.06] bg-black/30 p-2 text-xs text-zinc-300">
//                 {rows.map((row, idx) => (
//                   <div
//                     key={idx}
//                     className={`truncate py-1 ${
//                       idx === 0
//                         ? "border-b border-white/[0.08] font-medium text-white"
//                         : ""
//                     }`}
//                   >
//                     {Array.isArray(row) ? row.join("  |  ") : String(row)}
//                   </div>
//                 ))}
//               </div>
//             </div>
//           )}
//         </div>
//       );
//     }

//     if (pendingApproval?.type === "task") {
//       return (
//         <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//           <div>
//             <p className="mb-1 text-xs text-zinc-500">Task Title</p>
//             <p className="break-words text-sm font-medium text-white">
//               {pendingApproval?.task?.title || "Untitled Task"}
//             </p>
//           </div>
//           {pendingApproval?.task?.notes && (
//             <div>
//               <p className="mb-1 text-xs text-zinc-500">Notes</p>
//               <p className="whitespace-pre-wrap break-words text-sm text-zinc-300">
//                 {pendingApproval.task.notes}
//               </p>
//             </div>
//           )}
//           {pendingApproval?.task?.due && (
//             <div>
//               <p className="mb-1 text-xs text-zinc-500">Due Date</p>
//               <p className="flex items-center gap-2 text-sm text-zinc-200">
//                 <Clock size={15} />
//                 {new Date(pendingApproval.task.due).toLocaleString("en-IN", {
//                   dateStyle: "medium",
//                   timeStyle: "short",
//                 })}
//               </p>
//             </div>
//           )}
//         </div>
//       );
//     }

//     return (
//       <div className="space-y-3 rounded-xl border border-white/[0.06] bg-black/20 p-3.5">
//         {pendingApproval.imageUrl && (
//           <img
//             src={pendingApproval.imageUrl}
//             alt="Instagram post preview"
//             className="max-h-72 w-full rounded-lg object-contain"
//           />
//         )}

//         <div>
//           <p className="mb-1 text-xs text-zinc-500">Caption</p>
//           <p className="whitespace-pre-wrap break-words text-sm text-zinc-200">
//             {pendingApproval.caption || "No caption provided"}
//           </p>
//         </div>
//       </div>
//     );
//   };

//   const handleApproval = async (approved) => {
//     try {
//       if (!pendingApproval || approvalLoading) return;
//       setApprovalLoading(true);
//       const res = await resumeAgent({ approved, agent: selectedAgent });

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
//     setMessages([]);
//     setMessage("");
//     clearSelectedImage();
//     setPendingApproval(null);
//   };

//   const selectedAgentObj = agents?.find((a) => a._id === selectedAgent);

//   return (
//     <div className="relative flex h-dvh flex-col overflow-hidden bg-[radial-gradient(ellipse_80%_60%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
//       <div
//         aria-hidden
//         className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
//       />

//       <div className="relative z-10 flex min-h-0 flex-1 flex-col">
//         {/* Header */}
//         <header className="z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
//           <Link to="/automate" className="flex items-center gap-2.5">
//             <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
//               <Workflow size={17} />
//             </span>
//             <span className="text-sm font-semibold tracking-tight">
//               Automate AI
//             </span>
//           </Link>

//           <div className="flex items-center gap-2">
//             {/* Agent & Navigation Selector */}
//             <div className="relative" ref={agentMenuRef}>
//               <button
//                 type="button"
//                 onClick={() => setAgentMenuOpen((prev) => !prev)}
//                 className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 text-xs text-zinc-200 transition hover:bg-white/[0.08] hover:text-white"
//               >
//                 <span>
//                   {selectedAgentObj ? selectedAgentObj.name : "Default Chat"}
//                 </span>
//                 <ChevronDown size={14} className="text-zinc-400" />
//               </button>

//               {agentMenuOpen && (
//                 <div className="absolute right-0 mt-2 w-56 rounded-xl border border-white/10 bg-[#18181f] p-1 text-xs text-zinc-200 shadow-2xl">
//                   <div className="flex items-center gap-2.5 px-3 py-2.5 text-zinc-300">
//                     <Coins size={15} className="text-yellow-400" />
//                     <span>{user?.credits ?? 0} Credits</span>
//                   </div>
//                   <div className={menuSeparator} />

//                   <button
//                     type="button"
//                     onClick={() => {
//                       setSelectedAgent("");
//                       setAgentMenuOpen(false);
//                     }}
//                     className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition hover:bg-white/10 ${
//                       !selectedAgent ? "bg-white/[0.06] text-white" : ""
//                     }`}
//                   >
//                     <span>Default Chat</span>
//                     {!selectedAgent && <Check size={13} />}
//                   </button>

//                   {agents?.map((agent) => (
//                     <button
//                       type="button"
//                       key={agent._id}
//                       onClick={() => {
//                         setSelectedAgent(agent._id);
//                         setAgentMenuOpen(false);
//                       }}
//                       className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left transition hover:bg-white/10 ${
//                         selectedAgent === agent._id
//                           ? "bg-white/[0.06] text-white"
//                           : ""
//                       }`}
//                     >
//                       <span className="truncate">{agent.name}</span>
//                       {selectedAgent === agent._id && <Check size={13} />}
//                     </button>
//                   ))}

//                   <div className={menuSeparator} />
//                   <Link
//                     to="/automate/agents"
//                     onClick={() => setAgentMenuOpen(false)}
//                     className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-white/10"
//                   >
//                     <Bot size={15} />
//                     <span>My Agents</span>
//                   </Link>

//                   <Link
//                     to="/automate/agents/new"
//                     onClick={() => setAgentMenuOpen(false)}
//                     className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-white/10"
//                   >
//                     <Plus size={15} />
//                     <span>Create New Agent</span>
//                   </Link>

//                   <Link
//                     to="/automate/integrations"
//                     onClick={() => setAgentMenuOpen(false)}
//                     className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-white/10"
//                   >
//                     <Settings2 size={15} />
//                     <span>Integration</span>
//                   </Link>

//                   <div className={menuSeparator} />
//                   <Link
//                     to="/pricing"
//                     onClick={() => setAgentMenuOpen(false)}
//                     className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-white/10"
//                   >
//                     <Coins size={15} />
//                     <span>Pricing</span>
//                   </Link>

//                   <Link
//                     to="/dashboard"
//                     onClick={() => setAgentMenuOpen(false)}
//                     className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 transition hover:bg-white/10"
//                   >
//                     <LayoutDashboard size={15} />
//                     <span>VibeSite Studio</span>
//                   </Link>
//                 </div>
//               )}
//             </div>

//             {/* Profile Menu */}
//             <div className="relative" ref={profileMenuRef}>
//               <button
//                 type="button"
//                 onClick={() => setProfileMenuOpen((prev) => !prev)}
//                 aria-label="Open profile menu"
//                 className="flex size-9 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.05] transition hover:border-white/25"
//               >
//                 {user?.profilePicture ? (
//                   <img
//                     src={user.profilePicture}
//                     alt={user?.name || "Profile"}
//                     className="size-full object-cover"
//                   />
//                 ) : (
//                   <span className="text-xs font-medium">
//                     {user?.name?.[0]?.toUpperCase() || "U"}
//                   </span>
//                 )}
//               </button>

//               {profileMenuOpen && (
//                 <div className="absolute right-0 mt-2 w-52 rounded-xl border border-white/10 bg-[#18181f] p-1 text-zinc-200 shadow-2xl">
//                   <div className="px-3 py-2">
//                     <p className="truncate text-sm font-medium text-white">
//                       {user?.name}
//                     </p>
//                     <p className="truncate text-xs text-zinc-400">
//                       {user?.email}
//                     </p>
//                   </div>
//                   <div className={menuSeparator} />
//                   <button
//                     type="button"
//                     disabled={logoutLoading}
//                     onClick={handleLogout}
//                     className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs text-red-400 transition hover:bg-white/10 hover:text-red-300 disabled:opacity-50"
//                   >
//                     <LogOut size={15} />
//                     <span>{logoutLoading ? "Logging out..." : "Logout"}</span>
//                   </button>
//                 </div>
//               )}
//             </div>
//           </div>
//         </header>

//         {/* Main Chat Section */}
//         <section className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-3 sm:px-5">
//           <div className="flex-1 space-y-5 overflow-y-auto py-4">
//             {messages.length === 0 && !pendingApproval && !aiLoading ? (
//               <div className="flex h-full flex-col items-center justify-center text-center">
//                 <div className="mb-3 grid size-12 place-items-center rounded-2xl border border-white/10 bg-white/[0.05]">
//                   <Workflow size={22} />
//                 </div>
//                 <h1 className="text-xl font-semibold tracking-tight">
//                   How can Automate AI help today?
//                 </h1>
//                 <p className="mt-1 max-w-md text-sm text-zinc-400">
//                   Send emails, schedule calendar events, or publish Instagram
//                   posts with built-in approval controls.
//                 </p>
//               </div>
//             ) : (
//               messages.map((msg, index) => (
//                 <div
//                   key={index}
//                   className={`flex ${
//                     msg.role === "user" ? "justify-end" : "justify-start"
//                   }`}
//                 >
//                   {msg.role === "assistant" && (
//                     <div className="mr-3 mt-1 grid size-8 shrink-0 place-items-center rounded-lg bg-white text-zinc-900">
//                       <Workflow size={15} />
//                     </div>
//                   )}

//                   <div
//                     className={`max-w-[90%] break-words px-4 py-3 text-sm leading-7 sm:max-w-[80%] ${
//                       msg.role === "user"
//                         ? `rounded-2xl rounded-br-md text-white ${darkPanel}`
//                         : "text-zinc-200"
//                     }`}
//                   >
//                     {msg?.image_url && (
//                       <img
//                         src={msg?.image_url}
//                         alt="Attached image"
//                         className="mb-3 max-h-64 rounded-lg object-contain"
//                       />
//                     )}
//                     <p className="whitespace-pre-wrap">{msg.content}</p>
//                   </div>
//                 </div>
//               ))
//             )}



//             {/* Human-in-the-Loop Approval Card */}
//             {/* {pendingApproval && (
//               <div className={`rounded-2xl p-4 ${darkPanel}`}>
//                 <div className="mb-4 flex items-center gap-3">
//                   <div
//                     className={`flex size-10 items-center justify-center rounded-xl ${
//                       pendingApproval.type === "calender"
//                         ? "bg-violet-400/10"
//                         : pendingApproval.type === "instagram"
//                         ? "bg-pink-400/10"
//                         : "bg-amber-400/10"
//                     }`}
//                   >
//                     {pendingApproval.type === "calender" ? (
//                       <Calendar className="size-5 text-violet-400" />
//                     ) : pendingApproval.type === "instagram" ? (
//                       <FaInstagram className="size-5 text-pink-400" />
//                     ) : (
//                       <Mail className="size-5 text-amber-400" />
//                     )}
//                   </div>

//                   <div>
//                     <h3 className="text-sm font-semibold">
//                       {pendingApproval.type === "calender"
//                         ? "Calendar Approval Required"
//                         : pendingApproval.type === "instagram"
//                         ? "Instagram Publish Approval"
//                         : "Email Approval Required"}
//                     </h3>
//                     <p className="text-xs text-zinc-400">
//                       {pendingApproval.type === "instagram"
//                         ? "Review the image and caption before publishing."
//                         : pendingApproval.type === "calender"
//                         ? "Review the event before creating it."
//                         : "Review the email before sending."}
//                     </p>
//                   </div>
//                 </div>

//                 {renderApprovalDetails()}

//                 <div className="mt-4 flex justify-end gap-2">
//                   <button
//                     type="button"
//                     disabled={approvalLoading}
//                     onClick={() => handleApproval(false)}
//                     className="inline-flex h-9 items-center rounded-xl border border-red-500/25 bg-transparent px-4 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
//                   >
//                     <X className="mr-2 size-4" />
//                     {approvalLoading ? "Processing..." : "Reject"}
//                   </button>
//                   <button
//                     type="button"
//                     disabled={approvalLoading}
//                     onClick={() => handleApproval(true)}
//                     className={`inline-flex h-9 items-center px-4 text-xs disabled:opacity-50 ${whiteBtn}`}
//                   >
//                     <Check className="mr-2 size-4" />
//                     {approvalLoading
//                       ? "Processing..."
//                       : pendingApproval.type === "calender"
//                       ? "Approve & Create"
//                       : pendingApproval.type === "instagram"
//                       ? "Approve & Publish"
//                       : "Approve & Send"}
//                   </button>
//                 </div>
//               </div>
//             )} */}



//             {/* Human-in-the-Loop Approval Card */}
//             {pendingApproval && (
//               <div className={`rounded-2xl p-4 ${darkPanel}`}>
//                 <div className="mb-4 flex items-center gap-3">
//                   <div
//                     className={`flex size-10 items-center justify-center rounded-xl ${
//                       pendingApproval.type === "calender"
//                         ? "bg-violet-400/10"
//                         : pendingApproval.type === "instagram"
//                         ? "bg-pink-400/10"
//                         : pendingApproval.type === "google_doc"
//                         ? "bg-blue-400/10"
//                         : pendingApproval.type === "spreadsheet"
//                         ? "bg-emerald-400/10"
//                         : pendingApproval.type === "task"
//                         ? "bg-cyan-400/10"
//                         : "bg-amber-400/10"
//                     }`}
//                   >
//                     {pendingApproval.type === "calender" ? (
//                       <Calendar className="size-5 text-violet-400" />
//                     ) : pendingApproval.type === "instagram" ? (
//                       <FaInstagram className="size-5 text-pink-400" />
//                     ) : pendingApproval.type === "google_doc" ? (
//                       <FileText className="size-5 text-blue-400" />
//                     ) : pendingApproval.type === "spreadsheet" ? (
//                       <Table className="size-5 text-emerald-400" />
//                     ) : pendingApproval.type === "task" ? (
//                       <CheckSquare className="size-5 text-cyan-400" />
//                     ) : (
//                       <Mail className="size-5 text-amber-400" />
//                     )}
//                   </div>

//                   <div>
//                     <h3 className="text-sm font-semibold">
//                       {pendingApproval.type === "calender"
//                         ? "Calendar Approval Required"
//                         : pendingApproval.type === "instagram"
//                         ? "Instagram Publish Approval"
//                         : pendingApproval.type === "google_doc"
//                         ? "Google Doc Approval Required"
//                         : pendingApproval.type === "spreadsheet"
//                         ? "Google Spreadsheet Approval Required"
//                         : pendingApproval.type === "task"
//                         ? "Google Task Approval Required"
//                         : "Email Approval Required"}
//                     </h3>
//                     <p className="text-xs text-zinc-400">
//                       {pendingApproval.type === "instagram"
//                         ? "Review the image and caption before publishing."
//                         : pendingApproval.type === "calender"
//                         ? "Review the event before creating it."
//                         : pendingApproval.type === "google_doc"
//                         ? "Review the document title and content before creating it."
//                         : pendingApproval.type === "spreadsheet"
//                         ? "Review the spreadsheet title and initial rows before creating it."
//                         : pendingApproval.type === "task"
//                         ? "Review the task details before adding it to Google Tasks."
//                         : "Review the email before sending."}
//                     </p>
//                   </div>
//                 </div>

//                 {renderApprovalDetails()}

//                 <div className="mt-4 flex justify-end gap-2">
//                   <button
//                     type="button"
//                     disabled={approvalLoading}
//                     onClick={() => handleApproval(false)}
//                     className="inline-flex h-9 items-center rounded-xl border border-red-500/25 bg-transparent px-4 text-xs font-medium text-red-400 transition hover:bg-red-500/10 hover:text-red-300 disabled:opacity-50"
//                   >
//                     <X className="mr-2 size-4" />
//                     {approvalLoading ? "Processing..." : "Reject"}
//                   </button>
//                   <button
//                     type="button"
//                     disabled={approvalLoading}
//                     onClick={() => handleApproval(true)}
//                     className={`inline-flex h-9 items-center px-4 text-xs disabled:opacity-50 ${whiteBtn}`}
//                   >
//                     <Check className="mr-2 size-4" />
//                     {approvalLoading
//                       ? "Processing..."
//                       : pendingApproval.type === "calender" ||
//                         pendingApproval.type === "google_doc" ||
//                         pendingApproval.type === "spreadsheet" ||
//                         pendingApproval.type === "task"
//                       ? "Approve & Create"
//                       : pendingApproval.type === "instagram"
//                       ? "Approve & Publish"
//                       : "Approve & Send"}
//                   </button>
//                 </div>
//               </div>
//             )}

//             {/* AI / Upload Loading State */}
//             {aiLoading && (
//               <div className="flex items-center gap-3">
//                 <div className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
//                   <Workflow size={15} className="animate-pulse" />
//                 </div>
//                 <div className="text-sm text-zinc-400">
//                   {imageUploading
//                     ? "Uploading image to Cloudinary..."
//                     : "Automate AI is thinking..."}
//                 </div>
//               </div>
//             )}
//           </div>

//           {/* Prompt Composer */}
//           <div className="z-20 w-full shrink-0 px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
//             <form
//               onSubmit={handleSubmit}
//               className={`mx-auto w-full max-w-2xl rounded-2xl p-3 transition focus-within:border-white/25 ${darkPanel}`}
//             >
//               {imagePreview && (
//                 <div className="relative mb-3 inline-block">
//                   <img
//                     src={imagePreview}
//                     alt="Selected preview"
//                     className="max-h-28 rounded-xl border border-white/10 object-cover"
//                   />
//                   <button
//                     type="button"
//                     onClick={clearSelectedImage}
//                     aria-label="Remove selected image"
//                     className="absolute -right-2 -top-2 grid size-6 place-items-center rounded-full bg-zinc-900 text-zinc-200 ring-1 ring-white/15 hover:bg-zinc-800"
//                   >
//                     <X size={13} />
//                   </button>
//                 </div>
//               )}

//               <textarea
//                 rows={2}
//                 value={message}
//                 onChange={(e) => setMessage(e.target.value)}
//                 onKeyDown={(e) => {
//                   if (e.key === "Enter" && !e.shiftKey) {
//                     e.preventDefault();
//                     handleSubmit(e);
//                   }
//                 }}
//                 placeholder="Ask Automate AI anything..."
//                 className="w-full resize-none bg-transparent text-sm text-white placeholder-zinc-500 focus:outline-none"
//               />

//               <div className="mt-2 flex items-center justify-between">
//                 <div>
//                   <input
//                     ref={fileInputRef}
//                     type="file"
//                     accept="image/*"
//                     onChange={handleImageChange}
//                     className="hidden"
//                   />
//                   <button
//                     type="button"
//                     disabled={aiLoading || approvalLoading || imageUploading}
//                     onClick={() => fileInputRef.current?.click()}
//                     aria-label="Attach image"
//                     className="grid size-8 place-items-center rounded-lg text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
//                   >
//                     <ImagePlus size={16} />
//                   </button>
//                 </div>

//                 <div className="flex items-center gap-2">
//                   <button
//                     type="button"
//                     disabled={aiLoading || approvalLoading || imageUploading}
//                     onClick={handleNewChat}
//                     className="h-8 rounded-lg px-3 text-xs text-zinc-400 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
//                   >
//                     New Chat
//                   </button>
//                   <button
//                     disabled={
//                       aiLoading ||
//                       approvalLoading ||
//                       imageUploading ||
//                       Boolean(pendingApproval) ||
//                       (!message.trim() && !selectedImage)
//                     }
//                     type="submit"
//                     aria-label="Send message"
//                     className={`grid size-8 shrink-0 place-items-center ${whiteBtn} disabled:bg-white/10 disabled:text-zinc-500`}
//                   >
//                     <ArrowUpIcon size={16} />
//                   </button>
//                 </div>
//               </div>
//             </form>
//           </div>
//         </section>
//       </div>
//     </div>
//   );
// }

// export default Home;




import React, { useEffect, useRef, useState } from "react";
import { Workflow } from "lucide-react";

import { useAppContext } from "../../context/AppContext";
import { useAgent } from "../../context/AgentContext";

import AutomateHeader from "../../components/automateAi/home/AutomateHeader";
import EmptyState from "../../components/automateAi/home/EmptyState";
import MessageBubble from "../../components/automateAi/home/MessageBubble";
import ApprovalCard from "../../components/automateAi/home/ApprovalCard";
import PromptComposer from "../../components/automateAi/home/PromptComposer";

function Home() {
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [messages, setMessages] = useState([]);
  const [message, setMessage] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  const [imagePreview, setImagePreview] = useState("");
  const [uploadedImage, setUploadedImage] = useState(null);
  const [imageUploading, setImageUploading] = useState(false);

  const [pendingApproval, setPendingApproval] = useState(null);
  const [approvalLoading, setApprovalLoading] = useState(false);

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
  } = useAgent();

  useEffect(() => {
    fetchAgents();
  }, [fetchAgents]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, pendingApproval, aiLoading]);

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
        const res = await sendChat(activeText);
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
        return;
      } else {
        const res = await sendAgentChat(finalMessage, selectedAgent);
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
      const res = await resumeAgent({ approved, agent: selectedAgent });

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
    setMessages([]);
    setMessage("");
    clearSelectedImage();
    setPendingApproval(null);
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
          <div className="flex-1 space-y-6 overflow-y-auto py-6">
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
            selectedAgentObj={selectedAgentObj}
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