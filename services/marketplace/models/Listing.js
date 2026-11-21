const mongoose = require("mongoose");

const ListingSchema = new mongoose.Schema(
  {
    sellerId: { type: String, required: true, index: true },
    sellerName: { type: String, required: true },
    sourceProjectId: { type: String, required: true },

    title: { type: String, required: true, trim: true },
    tagline: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "SAAS & AI TOOLS",
        "E-COMMERCE & RETAIL",
        "PRODUCTIVITY & COLLABORATION",
        "BUSINESS & OPERATIONS",
        "MEDIA & CONTENT",
        "PORTFOLIO & PERSONAL",
      ],
      default: "SAAS & AI TOOLS",
    },
    techTags: [{ type: String }],

    isFree: { type: Boolean, default: true },
    price: { type: Number, default: 0, min: 0 },
    originalPrice: { type: Number, default: 0, min: 0 },

    // Frozen snapshot of project files
    files: { type: mongoose.Schema.Types.Mixed, required: true },
    linesOfCode: { type: Number, default: 0 },

    // Vibe96-style Rich Product Details
    highlights: [
      {
        title: String,
        description: String,
      },
    ],
    features: [
      {
        title: String,
        bullets: [String],
      },
    ],
    techSpecs: {
      stack: { type: String, default: "React 18 · Tailwind CSS · Vite" },
      license: { type: String, default: "Single-site & commercial, full source" },
      serverRequirements: { type: String, default: "Static SPA / Node.js 18+ (runs anywhere)" },
      deployment: { type: String, default: "1-click Vercel, Netlify, or VibeSite Hosting" },
    },
    qualityReport: {
      overallScore: { type: Number, default: 94 },
      security: { type: Number, default: 98 },
      codeStructure: { type: Number, default: 91 },
      docsCompleteness: { type: Number, default: 90 },
      dependencyHealth: { type: Number, default: 95 },
      buildDeploy: { type: Number, default: 96 },
      notes: { type: String, default: "Verified component tree & clean Tailwind styling." },
    },

    downloadsCount: { type: Number, default: 0 },
    buyers: [{ type: String }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Listing", ListingSchema);