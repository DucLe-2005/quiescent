import { Router } from "express";

import { libraryController } from "../controller/library.controller.js";
import { requireAuth } from "../middleware/auth.middleware.js";
import { folderController } from "../controller/folder.controller.js";

export const libraryRouter = Router();

libraryRouter.use(requireAuth());
libraryRouter.get("/", libraryController.listLibrary);
libraryRouter.get("/folders", folderController.list);
libraryRouter.post("/folders", folderController.create);
libraryRouter.patch("/folders/:id", folderController.update);
libraryRouter.put("/folders/:id/readings", folderController.manageReadings);
libraryRouter.delete("/folders/:id", folderController.remove);
libraryRouter.put("/readings/:id/folders", folderController.setReadingFolders);
