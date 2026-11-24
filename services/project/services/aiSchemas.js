import { z } from "zod";

export const FileEntrySchema = z.object({
  path: z
    .string()
    .describe(
      "File path: use /server/... for Express/MongoDB files (e.g. /server/server.js, /server/models/Task.js) and /client/... for React files (e.g. /client/App.js, /client/styles.css, /client/components/Navbar.js)"
    ),
  layer: z
    .enum(["backend", "frontend"])
    .describe("backend for Node/Express/Mongoose, frontend for React/Tailwind"),
  description: z.string().describe("One-sentence summary of what this file does"),
  exports: z.string().describe("Exported symbol e.g. 'default App', 'default Header', 'router', 'none'"),
  imports: z.array(z.string()).describe("Relative or package imports used by this file"),
});

export const FilePlanSchema = z.object({
  projectName: z.string(),
  projectDescription: z.string(),
  isFullStack: z
    .boolean()
    .describe("True when the user requests a full-stack app, CRUD app, SaaS, store, or database-backed tool; false for pure static landing pages or standalone browser games like Tic Tac Toe."),
  entities: z
    .array(
      z.object({
        name: z.string().describe("Mongoose model name e.g. Task, Product, Booking"),
        fields: z.array(z.string()).describe("Schema fields e.g. title:String, completed:Boolean, price:Number"),
      })
    )
    .default([]),
  apiEndpoints: z
    .array(
      z.object({
        method: z.enum(["GET", "POST", "PUT", "DELETE"]),
        path: z.string().describe("e.g. /api/tasks or /api/tasks/:id"),
        description: z.string(),
        requestBody: z.string().optional(),
        responseShape: z.string(),
      })
    )
    .default([]),
  files: z.array(FileEntrySchema),
});

export const FileCodeSchema = z.object({
  code: z.string().describe("Complete, runnable source code for the requested file"),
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
  description: z.string().optional(),
});