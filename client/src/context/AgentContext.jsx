import { createContext, useContext, useState } from "react";

const AgentContext = createContext(null);

export const AgentProvider = ({ children }) => {
  const [agents, setAgents] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState("");
  const [agentsLoading, setAgentsLoading] = useState(false);

  const setDelete = (id) => {
    setAgents((prev) => (prev ? prev.filter((a) => a?._id !== id) : prev));
  };

  return (
    <AgentContext.Provider
      value={{
        agents,
        setAgents,
        selectedAgent,
        setSelectedAgent,
        agentsLoading,
        setAgentsLoading,
        setDelete,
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