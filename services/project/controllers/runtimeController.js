import { Project } from "../models/Project.js";
import { RuntimeRecord } from "../models/RuntimeRecord.js";

async function ensureCollectionSeeded(projectId, collectionName) {
  const existingCount = await RuntimeRecord.countDocuments({
    projectId,
    collectionName,
  });
  if (existingCount > 0) return;

  const project = await Project.findById(projectId).lean();
  if (!project?.seedData?.length) return;

  const seedEntry = project.seedData.find(
    (s) => s.collection?.toLowerCase() === collectionName.toLowerCase()
  );
  if (!seedEntry?.records?.length) return;

  const docs = seedEntry.records.map((rec) => ({
    projectId,
    collectionName,
    data: rec,
  }));
  await RuntimeRecord.insertMany(docs);
}

function formatRecord(doc) {
  return {
    _id: doc._id,
    id: doc._id,
    ...(doc.data || {}),
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export async function listRecords(req, res) {
  try {
    const { projectId, collection } = req.params;
    await ensureCollectionSeeded(projectId, collection);

    const records = await RuntimeRecord.find({
      projectId,
      collectionName: collection,
    }).sort({ createdAt: -1 });

    return res.json(records.map(formatRecord));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function createRecord(req, res) {
  try {
    const { projectId, collection } = req.params;
    const created = await RuntimeRecord.create({
      projectId,
      collectionName: collection,
      data: req.body || {},
    });
    return res.status(201).json(formatRecord(created));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function updateRecord(req, res) {
  try {
    const { projectId, collection, id } = req.params;
    const existing = await RuntimeRecord.findOne({
      _id: id,
      projectId,
      collectionName: collection,
    });

    if (!existing) {
      return res.status(404).json({ error: "Record not found" });
    }

    existing.data = { ...(existing.data || {}), ...(req.body || {}) };
    existing.markModified("data");
    await existing.save();

    return res.json(formatRecord(existing));
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}

export async function deleteRecord(req, res) {
  try {
    const { projectId, collection, id } = req.params;
    const deleted = await RuntimeRecord.findOneAndDelete({
      _id: id,
      projectId,
      collectionName: collection,
    });

    if (!deleted) {
      return res.status(404).json({ error: "Record not found" });
    }

    return res.json({ success: true, _id: id });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}