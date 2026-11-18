// import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
// import Loading from "../components/Loading";
// import toast from "react-hot-toast"
// import { useNavigate } from "react-router-dom";
// import api from "../api/api";
// import debounce from "lodash.debounce";

// const AppContext = createContext(undefined);

// export function AppContextProvider({ children }) {
//   const navigate = useNavigate()
//   // Auth States
//   const [user, setUser] = useState(null);
//   const [loadingUser, setLoadingUser] = useState(true);

//   // States
//     const [projects, setProjects] = useState([]);
//     const [loadingProjects, setLoadingProjects] = useState(true);
//     const [activeProject, setActiveProject] = useState(null);
//     const [loadingActiveProject, setLoadingActiveProject] = useState(true);
//     const [chatLoading, setChatLoading] = useState(false);
//     const [generatingProject, setGeneratingProject] = useState(false);
//     const [activeFile, setActiveFile] = useState("/App.js");
//     const [showCode, setShowCode] = useState(false);

//     //Auth Actions
//     const checkSession = async () => {
//     try {
//         const { data } = await api.get("/api/auth/me");
//         setUser(data.user);
//     } catch (error) {
//         console.log(error)
//         setUser(null);
//     } finally {
//         setLoadingUser(false);
//     }
//     };

//     useEffect(() => {
//     checkSession();
//     }, []);

//     const login = async (email, password) => {
//     try {
//       const { data } = await api.post("/api/auth/login", {email, password});
//       setUser(data.user)
//       toast.success("Welcome back!")
//       navigate("/")
//     } catch (err) {
//       console.error("Login failed:", err);
//       const errMsg = err?.response?.data?.error || "Invalid email or password";
//       toast.error(errMsg);
//       throw new Error(errMsg);
//     }
//   }

//   const register = async (name, email, password) => {
//     try {
//       const { data } = await api.post("/api/auth/register", {name, email, password});
//       setUser(data.user)
//       toast.success("Account created successfully!")
//       navigate("/")
//     } catch (err) {
//       console.error("Registration failed:", err);
//       const errMsg = err?.response?.data?.error || "Registration failed";
//       toast.error(errMsg);
//       throw new Error(errMsg);
//     }
//   }

//   const logout = async ()=>{
//   try {
//     console.log(user)
//     const m = await api.post("/api/auth/logout")
//     // console.log(m)
//     setUser(null)
//     // console.log(user)
//     setProjects([])
//     setActiveProject(null)
//     toast.success("Logged out successfully")
//     navigate("/")
//     // navigate("/homepage")
 
//   } catch (err) {
//     console.error("Logout failed: ", err);
//     toast.error("Logout failed");
//   }
// }


// // Projects Actions
//   const loadProjects = async () =>{
//     if(!user) return;
//     try {
//       const { data } = await api.get("/api/projects")
//       setProjects(data)
//     } catch (err) {
//       console.error("Failed to list projects:", err);
//       toast.error("Failed to load projects list");
//     }finally{
//       setLoadingProjects(false);
//     }
//   }
  
  

//   // data={
//   //       _id: project._id,
//   //       name: project.name,
//   //       description: project.description,
//   //       files: filesObj,
//   //       messages: project.messages,
//   //       version: project.version,
//   //       status: project.status,
//   //       filesPlanned: project.filesPlanned,
//   //       filesGenerated: project.filesGenerated,
//   //       currentFile: project.currentFile,
//   //       error: project.error,
//   //       createdAt: project.createdAt,
//   //       updatedAt: project.updatedAt,
//   //   }
//   const loadProject = async (id, silent = false)=>{
//     if(!user) return;
//     if (!silent) setLoadingActiveProject(true)
//     try {
//       const { data } = await api.get(`/api/projects/${id}`)
//       setActiveProject(data);

//       // Default file selection
//       const files = Object.keys(data.files);
//       if(files.length > 0){
//         setActiveFile((prev)=>{
//           if(files.includes(prev)) return prev;
//           if(files.includes("/App.js")) return "/App.js";
//           return files[0]
//         })
//       }
//     } catch (err) {
//       console.error("Failed to load project:", err);
//       if(!silent){
//         toast.error("Failed to load project details");
//         navigate("/");
//       }
//     }finally{
//       if (!silent) setLoadingActiveProject(false)
//     }
//   }

//   // Automatically poll active project status if generating or pending
//   useEffect(()=>{
//     if (!activeProject?._id || !user) return;

//     const isOngoing = activeProject.status === "generating" || activeProject.status ===
//     "pending" || activeProject.status === "revising";

//     if(isOngoing){
//       setChatLoading(true);
//       const interval = setInterval(()=>{
//         loadProject(activeProject._id, true)
//       },2000);
//       return ()=> clearInterval(interval)
//     }else{
//       setChatLoading(false);
//     }

//   },[activeProject?._id, activeProject?.status, loadProject, user])

  
//   // const handleChat = useCallback(
//   //   async (prompt)=>{
//   //     if(!activeProject || !user) return;
//   //     setChatLoading(true)
//   //     try {
//   //       const { data } = await api.post(`/api/projects/${activeProject._id}/chat`,
//   //       {prompt});
//   //       setActiveProject(data)
//   //       if(data.errors && data.errors.length > 0){
//   //         toast.error(`${data.errors.length} revision patch(es) failed`);
//   //       }else{
//   //         toast.success(`Updated to version ${data.version}`);
//   //       }
//   //     } catch (err) {
//   //       console.error("Revision request failed:", err);
//   //       toast.error(err?.response?.data?.error || "Revision request failed");
//   //     }finally{
//   //       setChatLoading(false)
//   //     }
//   //   },[activeProject, user]
//   // )


//   const handleGenerate = useCallback(
//     async (prompt) => {
//       if(!user) return;

//       setGeneratingProject(true);
//       try {
//         const { data } = await api.post("/api/projects", { prompt });
//         toast.success("AI Agent is planning structure...")
//         navigate(`/builder/${data._id}`);
//       } catch (err) {
//         console.error("Failed to generate project:", err);
//         toast.error(err?.response?.data?.error || "Failed to generate project");
//       }finally{
//         setGeneratingProject(false);
//       }

//     },[navigate, user]
//   )

  
//   const handleDelete = useCallback(
//     async (id) => {
//       if(!user) return;

//       try {
//         await api.delete(`/api/projects/${id}`);
//         setProjects((prev)=>prev.filter((p)=>p._id !== id))
//         toast.success("Project deleted successfully")
//       } catch (err) {
//         console.error("Failed to delete project:", err);
//         toast.error("Failed to delete project");
//       }
//     },[user]
//   )


// //   1. setTimeout()
// // Executes a function once after a specified delay.
// // setTimeout(() => {
// //     console.log("Hello!");
// // }, 2000);


// // Output after approximately 2 seconds:
// // Hello!


// // - 2000 means 2,000 milliseconds = 2 seconds.
// // - The callback executes once, after the delay.


// // 2. setInterval()
// // Executes a function repeatedly at a specified interval.
// // setInterval(() => {
// //     console.log("Hello!");
// // }, 2000);


// // Output:
// // Hello!
// // Hello!
// // Hello!
// // ...


// // It prints repeatedly, approximately every 2 seconds, until the interval is stopped.





  

//   const debouncedSave = React.useMemo(
//         ()=>debounce(async (files, id) => {
//             try {
//                 await api.put(`/api/projects/${id}/files`, {files})
//             } catch (err) {
//                 console.error("Failed to auto-save files:", err);
//                 toast.error("Failed to save code modifications");
//             }
//         }, 1000),[]
//     )

//     useEffect(()=>{
//         return ()=>{
//             // debouncedSave.cancel();
//             debouncedSave.flush();
//         }
//     },[debouncedSave])

//     const updateProjectFiles = useCallback(
//     async (files) => {
//         if(!activeProject || !user) return;
//         debouncedSave(files, activeProject._id)
//     },[activeProject, user, debouncedSave]
//     )


//     // Inside AppContextProvider in AppContext.jsx:
// const [debuggerErrors, setDebuggerErrors] = useState([]);
// const [isAutoFixing, setIsAutoFixing] = useState(false);
// const [leftSidebarTab, setLeftSidebarTab] = useState("chat"); // "chat" | "files" | "debug"

// // Helper to push a new error from SandpackErrorMonitor or backend diff errors
// const reportDebuggerError = useCallback((errObj) => {
//   setDebuggerErrors((prev) => {
//     const exists = prev.some(
//       (e) => e.file === errObj.file && e.message === errObj.message
//     );
//     if (exists) return prev;
//     return [...prev, { id: Date.now() + Math.random(), ...errObj }];
//   });
// }, []);

// // Update your existing handleChat to capture backend patch errors (like missing Portfolio.js):
// const handleChat = useCallback(
//   async (prompt) => {
//     if (!activeProject || !user) return;
//     setChatLoading(true);
//     try {
//       const { data } = await api.post(`/api/projects/${activeProject._id}/chat`, { prompt });
//       setActiveProject(data);
//       if (data.errors && data.errors.length > 0) {
//         toast.error(`${data.errors.length} revision patch(es) failed`);
//         data.errors.forEach((errMsg) => {
//           // Extract file path if formatted like "create /components/Portfolio.js: missing content"
//           const match = errMsg.match(/(\/[^\s:]+\.(js|jsx|css|html))/);
//           reportDebuggerError({
//             file: match ? match[1] : "/App.js",
//             line: 1,
//             type: "PATCH ERROR",
//             message: errMsg,
//             aiDiagnosis: "File operation failed or produced empty content during AI revision.",
//           });
//         });
//       } else {
//         toast.success(`Updated to version ${data.version}`);
//       }
//     } catch (err) {
//       console.error("Revision request failed:", err);
//       toast.error(err?.response?.data?.error || "Revision request failed");
//     } finally {
//       setChatLoading(false);
//     }
//   },
//   [activeProject, user, reportDebuggerError]
// );

// // Auto-Fix action called by FloatingErrorCard or SidebarDebuggerTab
// const handleAutoFix = useCallback(
//   async (errorItem) => {
//     if (!activeProject || !user || !errorItem) return;
//     setIsAutoFixing(true);
//     try {
//       const { data } = await api.post(`/api/projects/${activeProject._id}/autofix`, {
//         filePath: errorItem.file,
//         errorMessage: errorItem.message,
//         stackTrace: errorItem.stack || "",
//       });
//       setActiveProject(data);
//       setDebuggerErrors((prev) => prev.filter((e) => e.file !== errorItem.file));
//       toast.success(`Fixed ${errorItem.file} (v${data.version})`);
//     } catch (err) {
//       console.error("Auto-fix failed:", err);
//       toast.error(err?.response?.data?.error || "AI Auto-Fix failed");
//     } finally {
//       setIsAutoFixing(false);
//     }
//   },
//   [activeProject, user]
// );

//   // return (
//   //   <AppContext.Provider value={{ 
//   //     user,
//   //     setUser, 
//   //     loadingUser, 
//   //     setLoadingUser,
//   //     login,
//   //     register,
//   //     logout,
//   //     projects,
//   //     loadingProjects,
//   //     activeProject,
//   //     loadingActiveProject,
//   //     chatLoading,
//   //     generatingProject,
//   //     activeFile,
//   //     showCode,
//   //     setActiveFile,
//   //     setShowCode,
//   //     loadProjects,
//   //     loadProject,
//   //     handleChat,
//   //     handleGenerate,
//   //     handleDelete,
//   //     updateProjectFiles,
//   //     handleChat

//   //      }}>
//   //     {children}
//   //   </AppContext.Provider>
//   // );

//   return (
//     <AppContext.Provider
//       value={{
//         user,
//         setUser,
//         loadingUser,
//         setLoadingUser,
//         login,
//         register,
//         logout,
//         projects,
//         loadingProjects,
//         activeProject,
//         loadingActiveProject,
//         chatLoading,
//         generatingProject,
//         activeFile,
//         showCode,
//         setActiveFile,
//         setShowCode,
//         loadProjects,
//         loadProject,
//         handleChat,
//         handleGenerate,
//         handleDelete,
//         updateProjectFiles,
//         // AI Debugger States & Actions
//         debuggerErrors,
//         setDebuggerErrors,
//         reportDebuggerError,
//         isAutoFixing,
//         handleAutoFix,
//         leftSidebarTab,
//         setLeftSidebarTab,
//       }}
//     >
//       {children}
//     </AppContext.Provider>
//   );



// }

// export function useAppContext() {
//   const context = useContext(AppContext);
//   if (context === undefined) {
//     throw new Error("useAppContext must be used within an AppContextProvider");
//   }
//   return context;
// }



import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import api from "../api/api";
import debounce from "lodash.debounce";

const AppContext = createContext(undefined);

export function AppContextProvider({ children }) {
  const navigate = useNavigate();

  // Auth States
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // Project & IDE States
  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [activeProject, setActiveProject] = useState(null);
  const [loadingActiveProject, setLoadingActiveProject] = useState(true);
  const [chatLoading, setChatLoading] = useState(false);
  const [generatingProject, setGeneratingProject] = useState(false);
  const [activeFile, setActiveFile] = useState("/App.js");
  const [showCode, setShowCode] = useState(false);

  // AI Debugger & Inline Edit States
  const [debuggerErrors, setDebuggerErrors] = useState([]);
  const [isAutoFixing, setIsAutoFixing] = useState(false);
  const [isInlineEditing, setIsInlineEditing] = useState(false);
  const [leftSidebarTab, setLeftSidebarTab] = useState("chat"); // "chat" | "files" | "debug"

  // Auth Actions
  const checkSession = async () => {
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
    } catch (error) {
      console.log(error);
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  };

  useEffect(() => {
    checkSession();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await api.post("/api/auth/login", { email, password });
      setUser(data.user);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err) {
      console.error("Login failed:", err);
      const errMsg = err?.response?.data?.error || "Invalid email or password";
      toast.error(errMsg);
      throw new Error(errMsg);
    }
  };

  const register = async (name, email, password) => {
    try {
      const { data } = await api.post("/api/auth/register", { name, email, password });
      setUser(data.user);
      toast.success("Account created successfully!");
      navigate("/");
    } catch (err) {
      console.error("Registration failed:", err);
      const errMsg = err?.response?.data?.error || "Registration failed";
      toast.error(errMsg);
      throw new Error(errMsg);
    }
  };

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
      setUser(null);
      setProjects([]);
      setActiveProject(null);
      toast.success("Logged out successfully");
      navigate("/");
    } catch (err) {
      console.error("Logout failed: ", err);
      toast.error("Logout failed");
    }
  };

  // Projects Actions
  const loadProjects = async () => {
    if (!user) return;
    try {
      const { data } = await api.get("/api/projects");
      setProjects(data);
    } catch (err) {
      console.error("Failed to list projects:", err);
      toast.error("Failed to load projects list");
    } finally {
      setLoadingProjects(false);
    }
  };

  const loadProject = useCallback(
    async (id, silent = false) => {
      if (!user) return;
      if (!silent) setLoadingActiveProject(true);
      try {
        const { data } = await api.get(`/api/projects/${id}`);
        setActiveProject(data);

        const files = Object.keys(data.files);
        if (files.length > 0) {
          setActiveFile((prev) => {
            if (files.includes(prev)) return prev;
            if (files.includes("/App.js")) return "/App.js";
            return files[0];
          });
        }
      } catch (err) {
        console.error("Failed to load project:", err);
        if (!silent) {
          toast.error("Failed to load project details");
          navigate("/");
        }
      } finally {
        if (!silent) setLoadingActiveProject(false);
      }
    },
    [user, navigate]
  );

  // Automatically poll active project status if generating or pending
  useEffect(() => {
    if (!activeProject?._id || !user) return;

    const isOngoing =
      activeProject.status === "generating" ||
      activeProject.status === "pending" ||
      activeProject.status === "revising";

    if (isOngoing) {
      setChatLoading(true);
      const interval = setInterval(() => {
        loadProject(activeProject._id, true);
      }, 2000);
      return () => clearInterval(interval);
    } else {
      setChatLoading(false);
    }
  }, [activeProject?._id, activeProject?.status, loadProject, user]);

  const handleGenerate = useCallback(
    async (prompt) => {
      if (!user) return;
      setGeneratingProject(true);
      try {
        const { data } = await api.post("/api/projects", { prompt });
        toast.success("AI Agent is planning structure...");
        navigate(`/builder/${data._id}`);
      } catch (err) {
        console.error("Failed to generate project:", err);
        toast.error(err?.response?.data?.error || "Failed to generate project");
      } finally {
        setGeneratingProject(false);
      }
    },
    [navigate, user]
  );

  const handleDelete = useCallback(
    async (id) => {
      if (!user) return;
      try {
        await api.delete(`/api/projects/${id}`);
        setProjects((prev) => prev.filter((p) => p._id !== id));
        toast.success("Project deleted successfully");
      } catch (err) {
        console.error("Failed to delete project:", err);
        toast.error("Failed to delete project");
      }
    },
    [user]
  );

  const debouncedSave = React.useMemo(
    () =>
      debounce(async (files, id) => {
        try {
          await api.put(`/api/projects/${id}/files`, { files });
        } catch (err) {
          console.error("Failed to auto-save files:", err);
          toast.error("Failed to save code modifications");
        }
      }, 1000),
    []
  );

  useEffect(() => {
    return () => {
      debouncedSave.flush();
    };
  }, [debouncedSave]);

  const updateProjectFiles = useCallback(
    async (files) => {
      if (!activeProject || !user) return;
      debouncedSave(files, activeProject._id);
    },
    [activeProject, user, debouncedSave]
  );

  const reportDebuggerError = useCallback((errObj) => {
    setDebuggerErrors((prev) => {
      const exists = prev.some(
        (e) => e.file === errObj.file && e.message === errObj.message
      );
      if (exists) return prev;
      return [...prev, { id: Date.now() + Math.random(), ...errObj }];
    });
  }, []);

  const handleChat = useCallback(
    async (prompt) => {
      if (!activeProject || !user) return;
      setChatLoading(true);
      try {
        const { data } = await api.post(`/api/projects/${activeProject._id}/chat`, { prompt });
        setActiveProject(data);
        if (data.errors && data.errors.length > 0) {
          toast.error(`${data.errors.length} revision patch(es) failed`);
          data.errors.forEach((errMsg) => {
            const match = errMsg.match(/(\/[^\s:]+\.(js|jsx|css|html))/);
            reportDebuggerError({
              file: match ? match[1] : "/App.js",
              line: 1,
              type: "PATCH ERROR",
              message: errMsg,
              aiDiagnosis: "File operation failed or produced empty content during AI revision.",
            });
          });
        } else {
          toast.success(`Updated to version ${data.version}`);
        }
      } catch (err) {
        console.error("Revision request failed:", err);
        toast.error(err?.response?.data?.error || "Revision request failed");
      } finally {
        setChatLoading(false);
      }
    },
    [activeProject, user, reportDebuggerError]
  );

  const handleAutoFix = useCallback(
    async (errorItem) => {
      if (!activeProject || !user || !errorItem) return;
      setIsAutoFixing(true);
      try {
        const { data } = await api.post(`/api/projects/${activeProject._id}/autofix`, {
          filePath: errorItem.file,
          errorMessage: errorItem.message,
          stackTrace: errorItem.stack || "",
        });
        setActiveProject(data);
        setDebuggerErrors((prev) => prev.filter((e) => e.file !== errorItem.file));
        toast.success(`Fixed ${errorItem.file} (v${data.version})`);
      } catch (err) {
        console.error("Auto-fix failed:", err);
        toast.error(err?.response?.data?.error || "AI Auto-Fix failed");
      } finally {
        setIsAutoFixing(false);
      }
    },
    [activeProject, user]
  );

  // Inline Selection AI Edit via authenticated api instance
  const handleInlineEdit = useCallback(
    async ({ filePath, fullCode, selectedCode, instruction }) => {
      if (!user || !fullCode || !selectedCode || !instruction) return null;
      setIsInlineEditing(true);
      try {
        const { data } = await api.post("/api/projects/inline-edit", {
          filePath,
          fullCode,
          selectedCode,
          instruction,
        });
        if (data?.summary) {
          toast.success(data.summary);
        }
        return data;
      } catch (err) {
        console.error("Inline AI edit failed:", err);
        const errMsg =
          err?.response?.data?.message ||
          err?.response?.data?.error ||
          "Inline AI edit failed";
        toast.error(errMsg);
        throw new Error(errMsg);
      } finally {
        setIsInlineEditing(false);
      }
    },
    [user]
  );

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        loadingUser,
        setLoadingUser,
        login,
        register,
        logout,
        projects,
        loadingProjects,
        activeProject,
        loadingActiveProject,
        chatLoading,
        generatingProject,
        activeFile,
        showCode,
        setActiveFile,
        setShowCode,
        loadProjects,
        loadProject,
        handleChat,
        handleGenerate,
        handleDelete,
        updateProjectFiles,
        // AI Debugger & Inline Edit States & Actions
        debuggerErrors,
        setDebuggerErrors,
        reportDebuggerError,
        isAutoFixing,
        handleAutoFix,
        isInlineEditing,
        handleInlineEdit,
        leftSidebarTab,
        setLeftSidebarTab,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppContextProvider");
  }
  return context;
}