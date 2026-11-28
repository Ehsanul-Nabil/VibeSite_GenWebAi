

// import JSZip from "jszip";

// export async function exportProjectAsZip(project, files) {
//   const fileEntries = Object.entries(files || {});
//   if (fileEntries.length === 0) {
//     throw new Error("No files available to export yet.");
//   }

//   const zip = new JSZip();

//   const safeName =
//     (project?.name || "vibesite-mern-app")
//       .toLowerCase()
//       .replace(/[^a-z0-9-_]+/g, "-")
//       .replace(/^-+|-+$/g, "") || "vibesite-mern-app";

//   const normalizedFiles = {};
//   for (const [rawPath, content] of fileEntries) {
//     const clean = rawPath.replace(/^\/+/, "");
//     if (!clean) continue;
//     normalizedFiles[clean] =
//       typeof content === "string" ? content : JSON.stringify(content, null, 2);
//   }

//   const paths = Object.keys(normalizedFiles);
//   const hasClientDir = paths.some((p) => p.startsWith("client/"));
//   const hasServerDir = paths.some((p) => p.startsWith("server/"));

//   // Map files into client/ and server/ folders cleanly
//   const clientFiles = {};
//   const serverFiles = {};

//   for (const [path, content] of Object.entries(normalizedFiles)) {
//     if (path.startsWith("server/")) {
//       serverFiles[path.replace(/^server\//, "")] = content;
//     } else if (path.startsWith("client/")) {
//       clientFiles[path.replace(/^client\//, "")] = content;
//     } else {
//       // VibeSite 1.0 / root frontend files -> place inside client/
//       clientFiles[path] = content;
//     }
//   }

//   // ---------------------------------------------------------
//   // 1. Ensure Complete Frontend (/client) Ready for Vite
//   // ---------------------------------------------------------
//   let clientDeps = {
//     react: "^18.3.1",
//     "react-dom": "^18.3.1",
//     "lucide-react": "^0.460.0",
//     axios: "^1.7.7",
//     "react-router-dom": "^6.28.0",
//   };

//   if (clientFiles["package.json"]) {
//     try {
//       const parsed = JSON.parse(clientFiles["package.json"]);
//       clientDeps = { ...clientDeps, ...(parsed.dependencies || {}) };
//     } catch {
//       // Ignore invalid JSON and use default deps
//     }
//   }

//   // Move root App.js / components/* into client/src/* if not already in src/
//   const finalClientFiles = {};
//   for (const [cPath, content] of Object.entries(clientFiles)) {
//     if (cPath === "package.json" || cPath === "public/index.html") continue;
//     if (cPath.startsWith("src/") || cPath === "index.html" || cPath === "vite.config.js") {
//       finalClientFiles[cPath] = content;
//     } else {
//       finalClientFiles[`src/${cPath}`] = content;
//     }
//   }

//   // Ensure client/package.json supports `npm run dev` via Vite
//   finalClientFiles["package.json"] = JSON.stringify(
//     {
//       name: `${safeName}-client`,
//       private: true,
//       version: "1.0.0",
//       type: "module",
//       scripts: {
//         dev: "vite --port 5173",
//         build: "vite build",
//         preview: "vite preview",
//       },
//       dependencies: clientDeps,
//       devDependencies: {
//         vite: "^5.4.10",
//         "@vitejs/plugin-react": "^4.3.3",
//         tailwindcss: "^3.4.14",
//         postcss: "^8.4.47",
//         autoprefixer: "^10.4.20",
//       },
//     },
//     null,
//     2
//   );

//   // Vite config with /api proxy to Express server on port 5000
//   if (!finalClientFiles["vite.config.js"]) {
//     finalClientFiles["vite.config.js"] = `import { defineConfig } from 'vite';
// import react from '@vitejs/plugin-react';

// export default defineConfig({
//   plugins: [react()],
//   server: {
//     port: 5173,
//     proxy: {
//       '/api': {
//         target: 'http://localhost:5000',
//         changeOrigin: true,
//       },
//     },
//   },
// });
// `;
//   }

//   if (!finalClientFiles["tailwind.config.js"]) {
//     finalClientFiles["tailwind.config.js"] = `export default {
//   content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
//   theme: { extend: {} },
//   plugins: [],
// };
// `;
//   }

//   if (!finalClientFiles["postcss.config.js"]) {
//     finalClientFiles["postcss.config.js"] = `export default {
//   plugins: {
//     tailwindcss: {},
//     autoprefixer: {},
//   },
// };
// `;
//   }

//   if (!finalClientFiles["index.html"]) {
//     finalClientFiles["index.html"] = `<!DOCTYPE html>
// <html lang="en">
//   <head>
//     <meta charset="UTF-8" />
//     <meta name="viewport" content="width=device-width, initial-scale=1.0" />
//     <title>${project?.name || "VibeSite App"}</title>
//     <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
//   </head>
//   <body>
//     <div id="root"></div>
//     <script type="module" src="/src/main.jsx"></script>
//   </body>
// </html>
// `;
//   }

//   if (!finalClientFiles["src/index.css"]) {
//     finalClientFiles["src/index.css"] = `@tailwind base;
// @tailwind components;
// @tailwind utilities;
// `;
//   }

//   // Entry point: mount App.js / App.jsx cleanly
//   const appEntry = finalClientFiles["src/App.jsx"]
//     ? "./App.jsx"
//     : finalClientFiles["src/App.js"]
//     ? "./App.js"
//     : "./App";

//   if (!finalClientFiles["src/main.jsx"]) {
//     finalClientFiles["src/main.jsx"] = `import React from 'react';
// import ReactDOM from 'react-dom/client';
// import App from '${appEntry}';
// import './index.css';

// ReactDOM.createRoot(document.getElementById('root')).render(
//   <React.StrictMode>
//     <App />
//   </React.StrictMode>
// );
// `;
//   }

//   for (const [cPath, content] of Object.entries(finalClientFiles)) {
//     zip.file(`client/${cPath}`, content);
//   }

//   // ---------------------------------------------------------
//   // 2. Ensure Complete Backend (/server) Ready for Node/Express
//   // ---------------------------------------------------------
//   let serverDeps = {
//     express: "^4.21.1",
//     mongoose: "^8.8.0",
//     cors: "^2.8.5",
//     dotenv: "^16.4.5",
//     bcryptjs: "^2.4.3",
//     jsonwebtoken: "^9.0.2",
//   };

//   if (serverFiles["package.json"]) {
//     try {
//       const parsed = JSON.parse(serverFiles["package.json"]);
//       serverDeps = { ...serverDeps, ...(parsed.dependencies || {}) };
//     } catch {
//       // Keep default server deps
//     }
//   }

//   const serverEntryFile = serverFiles["server.js"] ? "server.js" : "index.js";

//   serverFiles["package.json"] = JSON.stringify(
//     {
//       name: `${safeName}-server`,
//       version: "1.0.0",
//       main: serverEntryFile,
//       scripts: {
//         start: `node ${serverEntryFile}`,
//         dev: `nodemon ${serverEntryFile}`,
//       },
//       dependencies: serverDeps,
//       devDependencies: {
//         nodemon: "^3.1.7",
//       },
//     },
//     null,
//     2
//   );

//   // Scaffold default Express + MongoDB server if project had no /server files yet
//   if (!hasServerDir || (!serverFiles["index.js"] && !serverFiles["server.js"])) {
//     serverFiles["index.js"] = `const express = require('express');
// const mongoose = require('mongoose');
// const cors = require('cors');
// require('dotenv').config();

// const app = express();
// app.use(cors());
// app.use(express.json());

// const PORT = process.env.PORT || 5000;
// const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/${safeName}';

// mongoose
//   .connect(MONGO_URI)
//   .then(() => console.log('MongoDB connected'))
//   .catch((err) => console.warn('MongoDB connection warning:', err.message));

// app.get('/api/health', (req, res) => {
//   res.json({ status: 'ok', app: '${safeName}' });
// });

// app.listen(PORT, () => {
//   console.log(\`Server running on http://localhost:\${PORT}\`);
// });
// `;
//   }

//   const envTemplate = `PORT=5000
// MONGO_URI=mongodb://127.0.0.1:27017/${safeName}
// JWT_SECRET=change_this_local_secret_key
// CLIENT_URL=http://localhost:5173
// `;

//   if (!serverFiles[".env"]) {
//     serverFiles[".env"] = envTemplate;
//   }
//   serverFiles[".env.example"] = envTemplate;

//   for (const [sPath, content] of Object.entries(serverFiles)) {
//     zip.file(`server/${sPath}`, content);
//   }

//   // ---------------------------------------------------------
//   // 3. Root Orchestrator: `npm i` & `npm run dev`
//   // ---------------------------------------------------------
//   zip.file(
//     "package.json",
//     JSON.stringify(
//       {
//         name: safeName,
//         version: "1.0.0",
//         private: true,
//         scripts: {
//           "install:all": "npm install --prefix client && npm install --prefix server",
//           postinstall: "npm run install:all",
//           dev: "concurrently -n SERVER,CLIENT -c blue,green \"npm run dev --prefix server\" \"npm run dev --prefix client\"",
//           start: "concurrently \"npm start --prefix server\" \"npm run preview --prefix client\"",
//         },
//         devDependencies: {
//           concurrently: "^9.0.1",
//         },
//       },
//       null,
//       2
//     )
//   );

//   zip.file(
//     "README.md",
//     `# ${project?.name || "VibeSite 2.0 Full-Stack MERN App"}

// Exported from **VibeSite 2.0**.

// ## Run Locally in 2 Commands

// 1. **Install all dependencies (root, client, and server):**
//    \`\`\`bash
//    npm i
//    \`\`\`

// 2. **Start both Frontend (http://localhost:5173) and Backend (http://localhost:5000):**
//    \`\`\`bash
//    npm run dev
//    \`\`\`

// > **Database Note:** \`server/.env\` is pre-configured for local MongoDB (\`mongodb://127.0.0.1:27017/${safeName}\`). Replace \`MONGO_URI\` in \`server/.env\` with your MongoDB Atlas string if using cloud MongoDB.
// `
//   );

//   // Generate and download ZIP
//   const blob = await zip.generateAsync({ type: "blob" });
//   const url = URL.createObjectURL(blob);
//   const link = document.createElement("a");
//   link.href = url;
//   link.download = `${safeName}.zip`;
//   document.body.appendChild(link);
//   link.click();
//   document.body.removeChild(link);
//   URL.revokeObjectURL(url);
// }


import JSZip from "jszip";

export async function exportProjectAsZip(project, files) {
  const fileEntries = Object.entries(files || {});
  if (fileEntries.length === 0) {
    throw new Error("No files available to export yet.");
  }

  const zip = new JSZip();

  const safeName =
    (project?.name || "vibesite-mern-app")
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .replace(/^-+|-+$/g, "") || "vibesite-mern-app";

  const normalizedFiles = {};
  for (const [rawPath, content] of fileEntries) {
    const clean = rawPath.replace(/^\/+/, "");
    if (!clean) continue;
    normalizedFiles[clean] =
      typeof content === "string" ? content : JSON.stringify(content, null, 2);
  }

  const paths = Object.keys(normalizedFiles);
  const hasServerDir = paths.some((p) => p.startsWith("server/"));

  // Map files into client/ and server/ folders cleanly
  const clientFiles = {};
  const serverFiles = {};

  for (const [path, content] of Object.entries(normalizedFiles)) {
    if (path.startsWith("server/")) {
      serverFiles[path.replace(/^server\//, "")] = content;
    } else if (path.startsWith("client/")) {
      clientFiles[path.replace(/^client\//, "")] = content;
    } else {
      // Root frontend files -> place inside client/
      clientFiles[path] = content;
    }
  }

  // ---------------------------------------------------------
  // 1. Ensure Complete Frontend (/client) Ready for Vite (ESM)
  // ---------------------------------------------------------
  let clientDeps = {
    react: "^18.3.1",
    "react-dom": "^18.3.1",
    "lucide-react": "^0.460.0",
    axios: "^1.7.7",
    "react-router-dom": "^6.28.0",
  };

  if (clientFiles["package.json"]) {
    try {
      const parsed = JSON.parse(clientFiles["package.json"]);
      clientDeps = { ...clientDeps, ...(parsed.dependencies || {}) };
    } catch {
      // Ignore invalid JSON and use default deps
    }
  }

  const finalClientFiles = {};
  for (const [cPath, content] of Object.entries(clientFiles)) {
    if (cPath === "package.json" || cPath === "public/index.html") continue;
    if (
      cPath.startsWith("src/") ||
      cPath === "index.html" ||
      cPath === "vite.config.js"
    ) {
      finalClientFiles[cPath] = content;
    } else {
      finalClientFiles[`src/${cPath}`] = content;
    }
  }

  finalClientFiles["package.json"] = JSON.stringify(
    {
      name: `${safeName}-client`,
      private: true,
      version: "1.0.0",
      type: "module",
      scripts: {
        dev: "vite --port 5173",
        build: "vite build",
        preview: "vite preview",
      },
      dependencies: clientDeps,
      devDependencies: {
        vite: "^5.4.10",
        "@vitejs/plugin-react": "^4.3.3",
        tailwindcss: "^3.4.14",
        postcss: "^8.4.47",
        autoprefixer: "^10.4.20",
      },
    },
    null,
    2
  );

  if (!finalClientFiles["vite.config.js"]) {
    finalClientFiles["vite.config.js"] = `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
`;
  }

  if (!finalClientFiles["tailwind.config.js"]) {
    finalClientFiles["tailwind.config.js"] = `export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: { extend: {} },
  plugins: [],
};
`;
  }

  if (!finalClientFiles["postcss.config.js"]) {
    finalClientFiles["postcss.config.js"] = `export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
`;
  }

  if (!finalClientFiles["index.html"]) {
    finalClientFiles["index.html"] = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${project?.name || "VibeSite App"}</title>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.2/css/all.min.css" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;
  }

  if (!finalClientFiles["src/index.css"]) {
    finalClientFiles["src/index.css"] = `@tailwind base;
@tailwind components;
@tailwind utilities;
`;
  }

  const appEntry = finalClientFiles["src/App.jsx"]
    ? "./App.jsx"
    : finalClientFiles["src/App.js"]
    ? "./App.js"
    : "./App";

  if (!finalClientFiles["src/main.jsx"]) {
    finalClientFiles["src/main.jsx"] = `import React from 'react';
import ReactDOM from 'react-dom/client';
import App from '${appEntry}';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
`;
  }

  for (const [cPath, content] of Object.entries(finalClientFiles)) {
    zip.file(`client/${cPath}`, content);
  }

  // ---------------------------------------------------------
  // 2. Ensure Complete Backend (/server) Ready for Node/Express (ESM)
  // ---------------------------------------------------------
  let serverDeps = {
    express: "^4.21.1",
    mongoose: "^8.8.0",
    cors: "^2.8.5",
    dotenv: "^16.4.5",
    bcryptjs: "^2.4.3",
    jsonwebtoken: "^9.0.2",
  };

  if (serverFiles["package.json"]) {
    try {
      const parsed = JSON.parse(serverFiles["package.json"]);
      serverDeps = { ...serverDeps, ...(parsed.dependencies || {}) };
    } catch {
      // Keep default server deps
    }
  }

  const serverEntryFile = serverFiles["server.js"] ? "server.js" : "index.js";

  serverFiles["package.json"] = JSON.stringify(
    {
      name: `${safeName}-server`,
      version: "1.0.0",
      type: "module",
      main: serverEntryFile,
      scripts: {
        start: `node ${serverEntryFile}`,
        dev: `nodemon ${serverEntryFile}`,
      },
      dependencies: serverDeps,
      devDependencies: {
        nodemon: "^3.1.7",
      },
    },
    null,
    2
  );

  // Scaffold default ESM Express + MongoDB server if project had no /server files yet
  if (!hasServerDir || (!serverFiles["index.js"] && !serverFiles["server.js"])) {
    serverFiles["index.js"] = `import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import 'dotenv/config';

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/${safeName}';

mongoose
  .connect(MONGO_URI)
  .then(() => console.log('MongoDB connected'))
  .catch((err) => console.warn('MongoDB connection warning:', err.message));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: '${safeName}' });
});

app.listen(PORT, () => {
  console.log(\`Server running on http://localhost:\${PORT}\`);
});
`;
  }

  const envTemplate = `PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/${safeName}
JWT_SECRET=change_this_local_secret_key
CLIENT_URL=http://localhost:5173
`;

  if (!serverFiles[".env"]) {
    serverFiles[".env"] = envTemplate;
  }
  serverFiles[".env.example"] = envTemplate;

  for (const [sPath, content] of Object.entries(serverFiles)) {
    zip.file(`server/${sPath}`, content);
  }

  // ---------------------------------------------------------
  // 3. Root Orchestrator: `npm i` & `npm run dev`
  // ---------------------------------------------------------
  zip.file(
    "package.json",
    JSON.stringify(
      {
        name: safeName,
        version: "1.0.0",
        private: true,
        type: "module",
        scripts: {
          "install:all": "npm install --prefix client && npm install --prefix server",
          postinstall: "npm run install:all",
          dev: 'concurrently -n SERVER,CLIENT -c blue,green "npm run dev --prefix server" "npm run dev --prefix client"',
          start: 'concurrently "npm start --prefix server" "npm run preview --prefix client"',
        },
        devDependencies: {
          concurrently: "^9.0.1",
        },
      },
      null,
      2
    )
  );

  zip.file(
    "README.md",
    `# ${project?.name || "VibeSite 2.0 Full-Stack MERN App"}

Exported from **VibeSite 2.0**.

## Run Locally in 2 Commands

1. **Install all dependencies (root, client, and server):**
   \`\`\`bash
   npm i
   \`\`\`

2. **Start both Frontend (http://localhost:5173) and Backend (http://localhost:5000):**
   \`\`\`bash
   npm run dev
   \`\`\`

> **Database Note:** \`server/.env\` is pre-configured for local MongoDB (\`mongodb://127.0.0.1:27017/${safeName}\`). Replace \`MONGO_URI\` in \`server/.env\` with your MongoDB Atlas string if using cloud MongoDB.
`
  );

  const blob = await zip.generateAsync({ type: "blob" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.zip`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}