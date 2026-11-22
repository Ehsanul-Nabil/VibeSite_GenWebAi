// import { GoogleGenAI } from "@google/genai";

// const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// export const embedTexts = async (texts = []) => {
//   if (!texts.length) return [];

//   const response = await ai.models.embedContent({
//     model: "gemini-embedding-001",
//     contents: texts,
//     config: {
//       outputDimensionality: 768,
//     },
//   });

//   return response.embeddings.map((item) => item.values);
// };


import { GoogleGenAI } from "@google/genai";

export const embedTexts = async (texts = []) => {
  if (!texts.length) return [];

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("Missing GEMINI_API_KEY or GOOGLE_API_KEY in environment.");
  }

  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.embedContent({
    model: "gemini-embedding-001",
    contents: texts,
    config: {
      outputDimensionality: 768,
    },
  });

  return response.embeddings.map((item) => item.values);
};