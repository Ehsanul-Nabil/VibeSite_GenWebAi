import { Router } from "express";
import {
  listRecords,
  createRecord,
  updateRecord,
  deleteRecord,
} from "../controllers/runtimeController.js";

const runtimeRoutes = Router();

runtimeRoutes.get("/:projectId/:collection", listRecords);
runtimeRoutes.post("/:projectId/:collection", createRecord);
runtimeRoutes.put("/:projectId/:collection/:id", updateRecord);
runtimeRoutes.patch("/:projectId/:collection/:id", updateRecord);
runtimeRoutes.delete("/:projectId/:collection/:id", deleteRecord);

export default runtimeRoutes;