// import React, { useEffect, useState } from "react";
// import { Link } from "react-router-dom";
// import {
//   ArrowLeft,
//   ArrowUpRight,
//   Check,
//   Mail,
//   Unplug,
//   Workflow,
// } from "lucide-react";
// import { FaInstagram } from "react-icons/fa";
// import { SlCalender } from "react-icons/sl";
// import { useAgent } from "../../context/AgentContext";

// const integrationList = [
//   {
//     id: "gmail",
//     name: "Gmail",
//     description: "Send and manage emails through your AI agent.",
//     icon: Mail,
//     provider: "google",
//   },
//   {
//     id: "google_calender",
//     name: "Google Calendar",
//     description: "Manage calendar events using your AI agent.",
//     icon: SlCalender,
//     provider: "google",
//   },
//   {
//     id: "instagram",
//     name: "Instagram",
//     description: "Publish images with AI-generated captions and hashtags.",
//     icon: FaInstagram,
//     provider: "instagram",
//   },
// ];

// function Integration() {
//   const [error, setError] = useState("");
//   const [success, setSuccess] = useState("");
//   const [connecting, setConnecting] = useState(null);
//   const [disconnecting, setDisconnecting] = useState(null);
//   const [integrations, setIntegrations] = useState({});

//   const {
//     connectGoogle,
//     connectInstagram,
//     disconnectGoogle,
//     disconnectInstagram,
//     getAllIntegrations,
//   } = useAgent();

//   const fetchAllIntegrations = async () => {
//     const data = await getAllIntegrations();
//     setIntegrations(data?.integrations || {});
//   };

//   const handleConnect = async (id) => {
//     setConnecting(id);
//     setError("");
//     setSuccess("");

//     if (
//       id === "gmail" ||
//       id === "google_calender" ||
//       id === "google" ||
//       id === "googleCalendar"
//     ) {
//       const data = await connectGoogle();
//       if (!data?.url) {
//         setError(
//           data?.response?.data?.message ||
//             "Google authorization URL not received."
//         );
//         setConnecting(null);
//         return;
//       }
//       window.location.assign(data.url);
//       return;
//     }

//     if (id === "instagram") {
//       const data = await connectInstagram();
//       if (!data?.url) {
//         setError(
//           data?.response?.data?.message ||
//             "Instagram authorization URL not received."
//         );
//         setConnecting(null);
//         return;
//       }
//       window.location.assign(data.url);
//       return;
//     }
//   };

//   const handleDisconnect = async (id) => {
//     setDisconnecting(id);
//     setError("");
//     setSuccess("");

//     const confirmed = window.confirm(
//       `Are you sure you want to disconnect ${id}?`
//     );
//     if (!confirmed) {
//       setDisconnecting(null);
//       return;
//     }

//     if (
//       id === "gmail" ||
//       id === "google_calender" ||
//       id === "google" ||
//       id === "googleCalendar"
//     ) {
//       await disconnectGoogle();
//       setSuccess("Disconnected Successfully");
//       setDisconnecting(null);
//       fetchAllIntegrations();
//     }

//     if (id === "instagram") {
//       await disconnectInstagram();
//       setSuccess("Disconnected Successfully");
//       setDisconnecting(null);
//       fetchAllIntegrations();
//     }
//   };

//   useEffect(() => {
//     fetchAllIntegrations();
//   }, []);

//   return (
//     <div className="relative min-h-screen bg-[radial-gradient(ellipse_80%_50%_at_50%_0%,#2b2f3a_0%,#191b21_55%,#121317_100%)] text-white">
//       <div
//         aria-hidden
//         className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.35)_100%)]"
//       />
//       <div className="relative z-10">
//         <header className="z-30 flex h-16 shrink-0 items-center justify-between px-4 sm:px-6">
//           <Link to="/automate" className="flex items-center gap-2.5">
//             <span className="grid size-8 place-items-center rounded-lg bg-white text-zinc-900">
//               <Workflow size={17} />
//             </span>
//             <span className="text-sm font-medium tracking-tight">
//               Automate AI
//             </span>
//           </Link>

//           <Link
//             to="/automate"
//             className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-2 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
//           >
//             <ArrowLeft size={14} />
//             <span>Back to chat</span>
//           </Link>
//         </header>

//         <div className="relative z-10 mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
//           <div className="space-y-2">
//             <p className="text-xs font-medium uppercase tracking-[0.18em] text-violet-300/80">
//               Settings / Integrations
//             </p>
//             <h1 className="text-3xl font-semibold tracking-tight">
//               Integrations
//             </h1>
//             <p className="text-sm text-zinc-500">
//               Connect your accounts and let Automate AI handle tasks for you.
//             </p>
//           </div>

//           <hr className="border-white/10" />

//           {error && (
//             <div className="rounded-xl border border-red-500/20 bg-red-500/[0.08] p-4">
//               <p className="text-sm text-red-300">{error}</p>
//             </div>
//           )}

//           {success && (
//             <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.08] p-4">
//               <p className="text-sm text-emerald-300">{success}</p>
//             </div>
//           )}

//           <div className="space-y-4">
//             {integrationList.map((item) => {
//               const integration = integrations?.[item?.id];
//               const connected = Boolean(integration?.connected);
//               const Icon = item.icon;
//               const isConnecting = connecting === item?.id;
//               const isDisconnecting = disconnecting === item?.id;

//               return (
//                 <div
//                   key={item?.id}
//                   className="rounded-2xl border border-white/10 bg-white/[0.04] text-white shadow-[0_20px_60px_rgba(0,0,0,0.35),inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-xl transition hover:border-white/25 hover:bg-white/[0.06]"
//                 >
//                   <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
//                     <div className="flex items-start gap-4">
//                       <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-zinc-900 shadow-[0_8px_24px_rgba(255,255,255,0.1)]">
//                         <Icon className="h-5 w-5" />
//                       </div>

//                       <div className="space-y-1.5">
//                         <div className="flex flex-wrap items-center gap-2">
//                           <h2 className="font-medium text-white">
//                             {item.name}
//                           </h2>

//                           {!connecting && connected && (
//                             <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-2.5 py-0.5 text-xs font-normal text-emerald-300">
//                               <Check className="h-3 w-3" />
//                               connected
//                             </span>
//                           )}
//                         </div>

//                         <p className="max-w-md text-sm leading-relaxed text-zinc-500">
//                           {item.description}
//                         </p>

//                         {connected && (
//                           <p className="pt-1 text-xs text-zinc-500">
//                             {integration?.email ||
//                               integration?.username ||
//                               integration?.displayName ||
//                               ""}
//                           </p>
//                         )}
//                       </div>
//                     </div>

//                     <div className="flex shrink-0 gap-2">
//                       {connected ? (
//                         <button
//                           type="button"
//                           disabled={isDisconnecting}
//                           onClick={() => handleDisconnect(item.id)}
//                           className="inline-flex h-10 items-center rounded-xl border border-red-400/20 bg-red-400/[0.06] px-4 text-xs font-medium text-red-300 transition hover:bg-red-400/10 hover:text-red-200 disabled:opacity-50"
//                         >
//                           <Unplug className="mr-2 h-4 w-4" />
//                           {isDisconnecting ? "Disconnecting..." : "Disconnect"}
//                         </button>
//                       ) : (
//                         <button
//                           type="button"
//                           disabled={isConnecting}
//                           onClick={() => handleConnect(item.id)}
//                           className="inline-flex h-10 items-center rounded-xl bg-white px-4 text-xs font-medium text-zinc-900 transition hover:bg-zinc-200 disabled:opacity-50"
//                         >
//                           {isConnecting ? "Connecting..." : "Connect"}
//                           {!isConnecting && (
//                             <ArrowUpRight className="ml-2 h-4 w-4" />
//                           )}
//                         </button>
//                       )}
//                     </div>
//                   </div>
//                 </div>
//               );
//             })}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }

// export default Integration;

import React, { useEffect, useState } from "react";
import { useAgent } from "../../context/AgentContext";

import { integrationList } from "../../components/automateAi/integration/integrationData";
import IntegrationHeader from "../../components/automateAi/integration/IntegrationHeader";
import IntegrationHero from "../../components/automateAi/integration/IntegrationHero";
import IntegrationCard from "../../components/automateAi/integration/IntegrationCard";

const GOOGLE_SERVICE_IDS = [
  "gmail",
  "google_calender",
  "google_docs",
  "google_sheets",
  "google_drive",
  "google_tasks",
  "google",
  "googleCalendar",
];

function Integration() {
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [connecting, setConnecting] = useState(null);
  const [disconnecting, setDisconnecting] = useState(null);
  const [integrations, setIntegrations] = useState({});

  const {
    connectGoogle,
    connectInstagram,
    disconnectGoogle,
    disconnectInstagram,
    getAllIntegrations,
  } = useAgent();

  const fetchAllIntegrations = async () => {
    const data = await getAllIntegrations();
    setIntegrations(data?.integrations || {});
  };

  const handleConnect = async (id) => {
    setConnecting(id);
    setError("");
    setSuccess("");

    if (GOOGLE_SERVICE_IDS.includes(id)) {
      const data = await connectGoogle();
      if (!data?.url) {
        setError(
          data?.response?.data?.message ||
            "Google authorization URL not received."
        );
        setConnecting(null);
        return;
      }
      window.location.assign(data.url);
      return;
    }

    if (id === "instagram") {
      const data = await connectInstagram();
      if (!data?.url) {
        setError(
          data?.response?.data?.message ||
            "Instagram authorization URL not received."
        );
        setConnecting(null);
        return;
      }
      window.location.assign(data.url);
      return;
    }
  };

  const handleDisconnect = async (id) => {
    setDisconnecting(id);
    setError("");
    setSuccess("");

    const isGoogle = GOOGLE_SERVICE_IDS.includes(id);
    const label = isGoogle ? "Google Workspace (all Google services)" : id;

    const confirmed = window.confirm(
      `Are you sure you want to disconnect ${label}?`
    );
    if (!confirmed) {
      setDisconnecting(null);
      return;
    }

    if (isGoogle) {
      await disconnectGoogle();
      setSuccess("Google Workspace Disconnected Successfully");
      setDisconnecting(null);
      fetchAllIntegrations();
    }

    if (id === "instagram") {
      await disconnectInstagram();
      setSuccess("Instagram Disconnected Successfully");
      setDisconnecting(null);
      fetchAllIntegrations();
    }
  };

  useEffect(() => {
    fetchAllIntegrations();
  }, []);

  const connectedCount = integrationList.filter((item) =>
    Boolean(integrations?.[item.id]?.connected)
  ).length;

  return (
    <div className="relative min-h-screen bg-[#040404] text-white">
      {/* VibeSite Studio Ambient Glow */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_75%_45%_at_50%_-10%,rgba(99,102,241,0.16),transparent_70%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[38rem] -translate-x-1/2 rounded-full bg-cyan-500/[0.06] blur-3xl"
      />

      <div className="relative z-10">
        <IntegrationHeader />

        <main className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6 sm:py-14">
          <IntegrationHero
            connectedCount={connectedCount}
            totalCount={integrationList.length}
          />

          <div className="h-px bg-white/[0.08]" />

          {error && (
            <div className="rounded-xl border border-red-500/25 bg-red-500/10 p-4">
              <p className="text-sm text-red-300">{error}</p>
            </div>
          )}

          {success && (
            <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-4">
              <p className="text-sm text-emerald-300">{success}</p>
            </div>
          )}

          <div className="space-y-4">
            {integrationList.map((item) => (
              <IntegrationCard
                key={item.id}
                item={item}
                integration={integrations?.[item?.id]}
                connecting={connecting}
                disconnecting={disconnecting}
                onConnect={handleConnect}
                onDisconnect={handleDisconnect}
              />
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export default Integration;