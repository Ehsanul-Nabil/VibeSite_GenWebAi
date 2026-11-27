import { Router } from "express";
import { importMarketplaceProject } from "../controllers/marketplaceImportController.js";

const marketplaceImportRouter = Router();

marketplaceImportRouter.post("/import-marketplace", importMarketplaceProject);

export default marketplaceImportRouter;