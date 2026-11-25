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
  getDeployBundle
} from "../controllers/projectController.js";
import { authMiddleware } from "../authMiddleware/authMiddleware.js";
import { chat, autoFixError } from "../controllers/chatController.js";
import {
  getDatabaseConfig,
  connectExternalDatabase,
  createLocalTunnelSession,
} from "../controllers/databaseController.js";

const projectRouter = Router();

// Public Route
projectRouter.get("/public/:id", getPublicProject);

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
// Intelligent Database Integration Routes (Protected by authMiddleware)
projectRouter.get("/:id/database", getDatabaseConfig);
projectRouter.post("/:id/database/connect", connectExternalDatabase);
projectRouter.post("/:id/database/local-tunnel-token", createLocalTunnelSession);

//deploy bundle
projectRouter.get("/:id/deploy-bundle", getDeployBundle);

export default projectRouter;