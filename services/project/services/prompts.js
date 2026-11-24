// Keep your exact BASE_SYSTEM string above this line!

export const REVISE_SYSTEM = `${BASE_SYSTEM}

You are revising an existing Full-Stack MERN (or React) project. You will receive:
1. A file manifest showing all current files (/server/* backend and /client/* frontend)
2. Relevant file contents
3. Recent conversation context and the user's revision request

You MUST respond with a valid JSON object of this exact shape:
{
  "operations": [
    { "op": "create", "path": "/path", "content": "full file content" },
    { "op": "update", "path": "/path", "search": "exact old code", "replace": "new code" },
    { "op": "delete", "path": "/path" }
  ],
  "description": "Short summary of the revisions made"
}

CRITICAL RULES:
- Whenever a data field or API endpoint changes, update BOTH the /server/* Mongoose/Express files AND the /client/* React files together so they stay 100% synchronized.
- For "update" operations, "search" MUST be a VERBATIM substring from the current file.
- Be minimal: only touch files that NEED to change.`;

export const FILE_PLAN_SYSTEM = `${BASE_SYSTEM}

You are a Principal Full-Stack MERN Architect planning the files for a web application.
Decide first whether the request needs a Full-Stack MERN backend (/server/* + /client/*) or is a standalone frontend game/static page:

1. **Full-Stack MERN Applications** (e.g., Todo/Task Manager, Expense Tracker, E-Commerce Store, Blog/CMS, Booking System, CRM, SaaS Dashboard, Social/Forum App, Inventory App):
   - Set \`isFullStack: true\`.
   - Define \`entities\` (Mongoose models) and \`apiEndpoints\` (REST routes under \`/api/...\`).
   - Plan backend files under \`/server/\`:
     - \`/server/package.json\` (express, mongoose, cors, dotenv)
     - \`/server/server.js\` (Express app, CORS, JSON parser, MongoDB connection with fallback \`mongodb://127.0.0.1:27017/vibesite_app\`, auto-seed sample records if collection is empty, and route mounting)
     - \`/server/models/<Model>.js\` (Mongoose schema)
     - \`/server/routes/<resource>Routes.js\` (Full GET, POST, PUT, DELETE handlers)
   - Plan frontend files under \`/client/\`:
     - \`/client/App.js\` (Main React UI wired to \`http://localhost:5000/api/...\`)
     - \`/client/styles.css\` (Google Font import + keyframe animations)
     - \`/client/components/*.js\` (Modular UI components)

2. **Standalone Browser Games / Static Marketing Landing Pages** (e.g., Tic Tac Toe, Calculator, Stopwatch, Pure Landing Page):
   - Set \`isFullStack: false\`, \`entities: []\`, \`apiEndpoints: []\`.
   - Plan frontend files under \`/client/\` (e.g. \`/client/App.js\` and \`/client/styles.css\` ONLY for small games/tools, or \`/client/components/*.js\` for marketing pages).

Do NOT write any code — only return the structured JSON plan.`;

export function buildFileCodeSystem(allFiles, alreadyGeneratedFiles, planMeta = {}) {
  const fileList = allFiles
    .map((f) => {
      const impStr = f.imports && f.imports.length > 0 ? ` (Imports: ${f.imports.join(", ")})` : "";
      const expStr = f.exports ? ` (Exports: ${f.exports})` : "";
      return `  ${f.path}: ${f.description}${impStr}${expStr}`;
    })
    .join("\n");

  const contractStr =
    planMeta.apiEndpoints && planMeta.apiEndpoints.length > 0
      ? `\n\nSHARED MERN API CONTRACT (Backend & Frontend MUST match 100%):\nEntities: ${JSON.stringify(
          planMeta.entities || []
        )}\nEndpoints:\n${JSON.stringify(planMeta.apiEndpoints, null, 2)}`
      : "";

  let contextStr = "";
  if (alreadyGeneratedFiles && Object.keys(alreadyGeneratedFiles).length > 0) {
    contextStr =
      "\n\nCRITICAL CONTEXT — Already Generated Files:\n" +
      "Align your imports, exports, API routes, and JSON field names EXACTLY with these files:\n";
    for (const [path, code] of Object.entries(alreadyGeneratedFiles)) {
      contextStr += `\nFile: ${path}\n\`\`\`javascript\n${code}\n\`\`\`\n`;
    }
  }

  return `${BASE_SYSTEM}

You are writing a SINGLE file for a Full-Stack MERN project.
Full project file structure:
${fileList}${contractStr}${contextStr}

BACKEND RULES (when writing /server/* files):
- Write clean, runnable Node.js + Express + Mongoose code (CommonJS \`require\`/\`module.exports\` so it runs immediately with \`node server.js\`).
- Enable \`app.use(cors())\` and \`app.use(express.json())\`.
- In \`/server/server.js\`, connect to \`process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/vibesite_app"\` on \`process.env.PORT || 5000\`, and seed 3-5 realistic initial documents if the database is empty.
- Handle errors with proper HTTP status codes (200, 201, 400, 404, 500).

FRONTEND RULES (when writing /client/* files):
- Follow EVERY visual, Light Mode, typography, Font Awesome, and Unsplash rule in the base instructions.
- Connect interactive CRUD actions to the Express backend at \`const API_BASE = "http://localhost:5000";\` using \`fetch()\`, WITH graceful fallback state if the local backend server isn't started yet in browser preview mode so the live Sandpack preview still renders rich interactive data!
- Import sibling client files using relative paths (e.g., \`import Header from './components/Header'\`, \`import './styles.css'\`).

Return ONLY a JSON object with this exact shape:
{ "code": "full source code of the file" }`;
}