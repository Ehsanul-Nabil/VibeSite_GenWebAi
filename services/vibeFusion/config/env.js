// const env = {
//   port: Number(process.env.PORT || 4006),
//   mongoUri: process.env.MONGO_URI || "mongodb://localhost:27017/vibesite_vibefusion",
//   rabbitUrl: process.env.RABBIT_URL || "",
//   creditDeductionQueue: process.env.CREDIT_DEDUCTION_QUEUE || "credit.deduct",
//   vibefusionCreditCost: Number(process.env.VIBEFUSION_CREDIT_COST || 60),
//   jwtSecret: process.env.JWT_SECRET || "fallback_secret",
//   origins: (process.env.ORIGINS || "http://localhost:5173")
//     .split(",")
//     .map((origin) => origin.trim())
//     .filter(Boolean),
//   openRouterApiKey: process.env.OPENROUTER_API_KEY || "",
//   openRouterBaseUrl: (process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1").replace(/\/+$/, ""),
//   modelCacheTtlMs: Number(process.env.OPENROUTER_MODEL_CACHE_TTL_MS || 5 * 60 * 1000),
//   requestTimeoutMs: Number(process.env.OPENROUTER_REQUEST_TIMEOUT_MS || 45000),
//   maxCompareModels: Number(process.env.MAX_COMPARE_MODELS || 6),
//   maxConsensusModels: Number(process.env.MAX_CONSENSUS_MODELS || 6),
//   creditMarkupMultiplier: Number(process.env.CREDIT_MARKUP_MULTIPLIER || 1.25),
//   tokensPerCredit: Number(process.env.TOKENS_PER_CREDIT || 1000),
//   defaultSynthesisModel: process.env.DEFAULT_SYNTHESIS_MODEL || "openai/gpt-4o-mini",
// };

// export default env;