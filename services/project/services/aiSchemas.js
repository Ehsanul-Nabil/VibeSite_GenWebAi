// import { z } from "zod";

// export const FilePlanItemSchema = z.object({
//   path: z
//     .string()
//     .describe("Absolute project path starting with /client/ or /server/, e.g. /client/App.js or /server/main.py"),
//   description: z.string().describe("What this file implements"),
//   imports: z.array(z.string()).default([]),
//   exports: z.string().default(""),
// });

// export const FilePlanSchema = z.object({
//   projectName: z.string(),
//   projectDescription: z.string(),
//   generationMode: z
//     .enum(["frontend_only", "fullstack_mern", "custom_stack"])
//     .describe(
//       "frontend_only for static sites/games/UI-only; fullstack_mern for default full-stack apps; custom_stack when user requests PostgreSQL, MySQL, Prisma, FastAPI, Supabase, or Firebase."
//     ),
//   stackConfig: z.object({
//     frontend: z.string().default("React + Tailwind CSS"),
//     backend: z.string().default("None"),
//     database: z.string().default("None"),
//     language: z.enum(["javascript", "typescript", "python"]).default("javascript"),
//   }),
//   isFullStack: z.boolean(),
//   entities: z
//     .array(
//       z.object({
//         name: z.string(),
//         collection: z.string(),
//         fields: z.array(
//           z.object({
//             name: z.string(),
//             type: z.string(),
//             required: z.boolean().default(false),
//           })
//         ),
//       })
//     )
//     .default([]),
//   apiEndpoints: z
//     .array(
//       z.object({
//         method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
//         path: z.string(),
//         description: z.string(),
//         authRequired: z.boolean().default(false),
//       })
//     )
//     .default([]),
//   seedData: z
//     .array(
//       z.object({
//         collection: z.string(),
//         records: z.array(z.record(z.any())),
//       })
//     )
//     .default([]),
//   files: z.array(FilePlanItemSchema),
// });

// export const FileCodeSchema = z.object({
//   code: z.string().describe("Complete, runnable source code for this single file"),
// });

// export const RevisionOperationSchema = z.object({
//   op: z.enum(["create", "update", "delete"]),
//   path: z.string(),
//   content: z.string().optional(),
//   search: z.string().optional(),
//   replace: z.string().optional(),
// });

// export const RevisionResultSchema = z.object({
//   operations: z.array(RevisionOperationSchema),
//   description: z.string(),
// });

// export const DiscoveryResponseSchema = z.object({
//   assistantReply: z.string(),
//   readyToPlan: z.boolean(),
//   quickReplies: z.array(z.string()),
//   brief: z.object({
//     projectName: z.string(),
//     summary: z.string(),
//     detectedMode: z
//       .enum(["frontend_only", "fullstack_mern", "custom_stack"])
//       .default("fullstack_mern"),
//     stackSummary: z.string().default("React + Express + MongoDB"),
//     targetUsers: z.array(z.string()),
//     selectedFeatures: z.array(z.string()),
//     optionalAddOns: z.array(z.string()),
//   }),
// });


import { z } from "zod";

export const FilePlanItemSchema = z.object({
  path: z
    .string()
    .describe("Absolute project path starting with /client/ or /server/, e.g. /client/App.js or /server/main.py"),
  description: z.string().describe("What this file implements"),
  imports: z.array(z.string()).default([]),
  exports: z.string().default(""),
});

export const FilePlanSchema = z.object({
  projectName: z.string(),
  projectDescription: z.string(),
  generationMode: z
    .enum(["frontend_only", "fullstack_mern", "custom_stack"])
    .describe(
      "frontend_only for static sites/games/UI-only; fullstack_mern for default full-stack apps; custom_stack when user requests PostgreSQL, MySQL, Prisma, FastAPI, Supabase, or Firebase."
    ),
  stackConfig: z.object({
    frontend: z.string().default("React + Tailwind CSS"),
    backend: z.string().default("None"),
    database: z.string().default("None"),
    language: z.enum(["javascript", "typescript", "python"]).default("javascript"),
  }),
  isFullStack: z.boolean(),
  entities: z
    .array(
      z.object({
        name: z.string(),
        collection: z.string(),
        fields: z.array(
          z.object({
            name: z.string(),
            type: z.string(),
            required: z.boolean().default(false),
          })
        ),
      })
    )
    .default([]),
  apiEndpoints: z
    .array(
      z.object({
        method: z.enum(["GET", "POST", "PUT", "PATCH", "DELETE"]),
        path: z.string(),
        description: z.string(),
        authRequired: z.boolean().default(false),
      })
    )
    .default([]),
  seedData: z
    .array(
      z.object({
        collection: z.string(),
        records: z
          .array(z.string())
          .describe("JSON-stringified sample documents for this collection"),
      })
    )
    .default([]),
  files: z.array(FilePlanItemSchema),
});

export const FileCodeSchema = z.object({
  code: z.string().describe("Complete, runnable source code for this single file"),
});

export const RevisionOperationSchema = z.object({
  op: z.enum(["create", "update", "delete"]),
  path: z.string(),
  content: z.string().optional(),
  search: z.string().optional(),
  replace: z.string().optional(),
});

export const RevisionResultSchema = z.object({
  operations: z.array(RevisionOperationSchema),
  description: z.string(),
});

export const DiscoveryResponseSchema = z.object({
  assistantReply: z.string(),
  readyToPlan: z.boolean(),
  quickReplies: z.array(z.string()),
  brief: z.object({
    projectName: z.string(),
    summary: z.string(),
    detectedMode: z
      .enum(["frontend_only", "fullstack_mern", "custom_stack"])
      .default("fullstack_mern"),
    stackSummary: z.string().default("React + Express + MongoDB"),
    targetUsers: z.array(z.string()),
    selectedFeatures: z.array(z.string()),
    optionalAddOns: z.array(z.string()),
  }),
});