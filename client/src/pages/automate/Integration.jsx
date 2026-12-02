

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