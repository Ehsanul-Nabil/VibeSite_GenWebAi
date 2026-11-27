// import { Router } from "express";
// import {
//   createProject,
//   listProjects,
//   getProject,
//   deleteProject,
//   updateProjectFiles,
//   publishProject,
//   getPublicProject,
//   inlineEditCode,
//   startDiscoveryProject,
//   refineProjectBrief,
//   approveAndBuildProject,
//   reviseProjectEndpoint,
//   getDeployBundle,
//   exportProjectBundle,
// } from "../controllers/projectController.js";
// import { authMiddleware } from "../authMiddleware/authMiddleware.js";
// import { chat, autoFixError } from "../controllers/chatController.js";
// import {
//   getDatabaseConfig,
//   connectExternalDatabase,
//   createLocalTunnelSession,
// } from "../controllers/databaseController.js";
// import { importMarketplaceProject } from "../controllers/marketplaceImportController.js";

// const projectRouter = Router();

// // Marketplace Studio Import & Export Routes (before authMiddleware for service-to-service calls)projectRouter.post("/import-marketplace", importMarketplaceProject);
// projectRouter.post("/api/projects/import-marketplace", importMarketplaceProject);
// projectRouter.post("/projects/import-marketplace", importMarketplaceProject);

// projectRouter.post("/:id/export-bundle", exportProjectBundle);
// projectRouter.post("/api/projects/:id/export-bundle", exportProjectBundle);
// projectRouter.post("/projects/:id/export-bundle", exportProjectBundle);


// // Public Route
// projectRouter.get("/public/:id", getPublicProject);

// // Protect all following routes
// projectRouter.use(authMiddleware);

// // Static POST routes first (before /:id param routes)
// projectRouter.post("/", createProject);
// projectRouter.post("/discover", startDiscoveryProject);
// projectRouter.post("/inline-edit", inlineEditCode);

// // Project CRUD & Human-in-the-Loop Workflow
// projectRouter.get("/", listProjects);
// projectRouter.get("/:id", getProject);
// projectRouter.delete("/:id", deleteProject);
// projectRouter.put("/:id/files", updateProjectFiles);
// projectRouter.post("/:id/publish", publishProject);
// projectRouter.post("/:id/refine", refineProjectBrief);
// projectRouter.post("/:id/approve-build", approveAndBuildProject);
// projectRouter.post("/:id/chat", chat);
// projectRouter.post("/:id/autofix", autoFixError);
// projectRouter.post("/:id/revise", reviseProjectEndpoint);
// // Intelligent Database Integration Routes (Protected by authMiddleware)
// projectRouter.get("/:id/database", getDatabaseConfig);
// projectRouter.post("/:id/database/connect", connectExternalDatabase);
// projectRouter.post("/:id/database/local-tunnel-token", createLocalTunnelSession);

// //deploy bundle
// projectRouter.get("/:id/deploy-bundle", getDeployBundle);

// export default projectRouter;



import { Router } from "express";
import {
  createProject,
  listProjects,
  getProject,
  deleteProject,
  updateProjectFiles,
  publishProject,
  getPublicProject,
  inlineEditCode,
  startDiscoveryProject,
  refineProjectBrief,
  approveAndBuildProject,
  reviseProjectEndpoint,
  stopProjectGeneration,
  streamProjectEvents,
  getDeployBundle,
  exportProjectBundle,
} from "../controllers/projectController.js";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import { chat, autoFixError } from "../controllers/chatController.js";
import {
  getDatabaseConfig,
  connectExternalDatabase,
  createLocalTunnelSession,
} from "../controllers/databaseController.js";
import { importMarketplaceProject } from "../controllers/marketplaceImportController.js";

const projectRouter = Router();

// Marketplace Studio Import & Export Routes (before authMiddleware for service-to-service calls)
projectRouter.post("/import-marketplace", importMarketplaceProject);
projectRouter.post("/api/projects/import-marketplace", importMarketplaceProject);
projectRouter.post("/projects/import-marketplace", importMarketplaceProject);

projectRouter.post("/:id/export-bundle", exportProjectBundle);
projectRouter.post("/api/projects/:id/export-bundle", exportProjectBundle);
projectRouter.post("/projects/:id/export-bundle", exportProjectBundle);

// Public & SSE Stream Routes
projectRouter.get("/public/:id", getPublicProject);
projectRouter.get("/:id/stream", streamProjectEvents);

// Protect all following routes
projectRouter.use(authMiddleware);

// Static POST routes first (before /:id param routes)
projectRouter.post("/", createProject);
projectRouter.post("/discover", startDiscoveryProject);
projectRouter.post("/inline-edit", inlineEditCode);

// Project CRUD & Human-in-the-Loop Workflow
projectRouter.get("/", listProjects);
projectRouter.get("/:id", getProject);
projectRouter.delete("/:id", deleteProject);
projectRouter.put("/:id/files", updateProjectFiles);
projectRouter.post("/:id/publish", publishProject);
projectRouter.post("/:id/refine", refineProjectBrief);
projectRouter.post("/:id/approve-build", approveAndBuildProject);
projectRouter.post("/:id/chat", chat);
projectRouter.post("/:id/autofix", autoFixError);
projectRouter.post("/:id/revise", reviseProjectEndpoint);
projectRouter.post("/:id/stop", stopProjectGeneration);

// Intelligent Database Integration Routes (Protected by authMiddleware)
projectRouter.get("/:id/database", getDatabaseConfig);
projectRouter.post("/:id/database/connect", connectExternalDatabase);
projectRouter.post("/:id/database/local-tunnel-token", createLocalTunnelSession);

// Deploy bundle
projectRouter.get("/:id/deploy-bundle", getDeployBundle);

export default projectRouter;