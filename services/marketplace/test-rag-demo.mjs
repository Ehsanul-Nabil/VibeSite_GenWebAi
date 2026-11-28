const BASE_URL = process.env.RAG_TEST_URL || "http://localhost:4005/api/marketplace/rag";

async function sendChat(payload) {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function sendResume(payload) {
  const res = await fetch(`${BASE_URL}/resume`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function runDemo() {
  const threadId = `demo-${Date.now()}`;
  console.log("Thread ID:", threadId);

  console.log("\n--- 1. Greeting Node Demo ---");
  const greeting = await sendChat({ message: "hi", threadId });
  console.log(greeting);

  console.log("\n--- 2. DB Vector RAG Demo ---");
  const ragQuery = await sendChat({
    message: "Show me React + Vite or SaaS projects in VibeSite Marketplace",
    threadId,
    topK: 5,
  });
  console.log(ragQuery);

  console.log("\n--- 3. Web Search Fallback Demo ---");
  const webQuery = await sendChat({
    message: "What is LangGraph interrupt and Command resume?",
    threadId,
  });
  console.log(webQuery);

  console.log("\n--- 4. Human-in-the-Loop Interrupt & Resume Demo ---");
  const hitlStart = await sendChat({
    message: "publish now",
    threadId,
  });
  console.log("Interrupted response:", hitlStart);

  if (hitlStart?.status === "interrupted") {
    const hitlResumed = await sendResume({
      threadId: hitlStart.threadId || threadId,
      resumeValue: "approve",
    });
    console.log("Resumed response:", hitlResumed);
  }
}

runDemo().catch((err) => {
  console.error("Demo failed:", err);
  process.exit(1);
});