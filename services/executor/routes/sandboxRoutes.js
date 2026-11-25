import { Router } from "express";
import {
  syncSandbox,
  executeCommand,
  startSandboxServers,
  getSandboxLogs,
  deleteSandbox,
} from "../controllers/sandboxController.js";

const router = Router();

router.post("/:projectId/sync", syncSandbox);
router.post("/:projectId/exec", executeCommand);
router.post("/:projectId/start", startSandboxServers);
router.get("/:projectId/logs", getSandboxLogs);
router.delete("/:projectId", deleteSandbox);

export default router;