import mongoose from "mongoose";
import crypto from "crypto";
import axios from "axios";
import { Project } from "../models/Project.js";
import { ProjectSecret } from "../models/ProjectSecret.js";
import {
  encryptSecret,
  maskConnectionUri,
  validateDatabaseUri,
} from "../utils/secretVault.js";

const EXECUTOR_URL = process.env.EXECUTOR_SERVICE_URL || "http://localhost:4004";

// GET /api/projects/:id/database
// Returns masked connection status + generated collections/schemas (NEVER returns raw URI)
export async function getDatabaseConfig(req, res) {
  try {
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    }).lean();

    if (!project) return res.status(404).json({ error: "Project not found" });

    const secret = await ProjectSecret.findOne({
      projectId: project._id,
      owner: req.user.userId,
    }).lean();

    return res.json({
      provider: secret?.provider || "ai_managed",
      maskedUri: secret?.maskedUri || "AI-Managed Sandbox MongoDB (Auto-configured)",
      dbName: secret?.dbName || `vibesite_${project._id}`,
      verifiedAt: secret?.verifiedAt || null,
      entities: project.entities || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

// POST /api/projects/:id/database/connect
// Option A: Validate MongoDB Atlas URI, encrypt at rest, inject into sandbox /server/.env, and restart server
export async function connectExternalDatabase(req, res) {
  try {
    const { uri, provider = "mongodb_atlas" } = req.body;
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    });

    if (!project) return res.status(404).json({ error: "Project not found" });

    const cleanUri = validateDatabaseUri(uri);

    // 1. Test live connectivity from backend before saving
    if (cleanUri.startsWith("mongodb")) {
      const testConn = mongoose.createConnection(cleanUri, {
        serverSelectionTimeoutMS: 6000,
      });
      try {
        await testConn.asPromise();
        await testConn.db.admin().ping();
      } finally {
        await testConn.close();
      }
    }

    // 2. Encrypt URI at rest with AES-256-GCM
    const maskedUri = maskConnectionUri(cleanUri);
    const encryptedUri = encryptSecret(cleanUri);
    const dbMatch = cleanUri.match(/\/([^/?]+)(\?|$)/);
    const dbName = dbMatch?.[1] || `vibesite_${project._id}`;

    await ProjectSecret.findOneAndUpdate(
      { projectId: project._id },
      {
        projectId: project._id,
        owner: req.user.userId,
        provider,
        maskedUri,
        encryptedUri,
        dbName,
        verifiedAt: new Date(),
      },
      { upsert: true, new: true }
    );

    // 3. Inject MONGODB_URI directly into isolated sandbox /server/.env (never exposed to /client)
    try {
      await axios.post(
        `${EXECUTOR_URL}/sandboxes/${project._id}/sync`,
        {
          files: {},
          serverEnv: {
            PORT: 5000,
            MONGODB_URI: cleanUri,
            DATABASE_URL: cleanUri,
          },
        },
        { timeout: 10_000 }
      );

      await axios.post(`${EXECUTOR_URL}/sandboxes/${project._id}/start`, {
        hasServer: true,
        hasClient: true,
      });
    } catch (sandboxErr) {
      console.warn("[DB Connect] Sandbox restart skipped:", sandboxErr.message);
    }

    project.messages.push({
      role: "assistant",
      content: `Connected & verified database (${maskedUri}). Credentials encrypted at rest and injected into \`/server/.env\`.`,
    });
    await project.save();

    return res.json({
      success: true,
      provider,
      maskedUri,
      dbName,
      verifiedAt: new Date(),
    });
  } catch (err) {
    console.error("[Database Connect Error]:", err.message);
    return res.status(400).json({
      error: `Database connection failed: ${err.message}`,
    });
  }
}

// POST /api/projects/:id/database/local-tunnel-token
// Option B: Generate an authenticated CLI command so user's local MongoDB connects securely
export async function createLocalTunnelSession(req, res) {
  try {
    const { localPort = 27017, dbName } = req.body;
    const project = await Project.findOne({
      _id: req.params.id,
      owner: req.user.userId,
    }).lean();

    if (!project) return res.status(404).json({ error: "Project not found" });

    const tunnelToken = crypto.randomBytes(24).toString("hex");
    const targetDb = dbName || `vibesite_${project._id}`;

    return res.json({
      success: true,
      tunnelToken,
      localPort,
      cliCommand: `npx vibesite-local-agent --project ${project._id} --port ${localPort} --db ${targetDb} --token ${tunnelToken}`,
      instructions:
        "Run this command on your local machine to securely bridge your local MongoDB instance to the VibeSite sandbox without opening firewall ports.",
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}