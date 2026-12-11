import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import multer from "multer";
import { requireAuth } from "../middleware/require-auth.js";
import {
  UPLOADS_DIRECTORY,
  createDocument,
  deleteDocument,
  listDocuments,
  processDocument,
} from "../services/documents.js";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES },
  fileFilter: (_req, file, callback) => {
    if (file.mimetype !== "application/pdf") {
      callback(new Error("Only PDF files are supported"));
      return;
    }
    callback(null, true);
  },
});

export const documentsRouter = Router();

documentsRouter.use(requireAuth);

documentsRouter.get("/", async (req, res) => {
  res.json({ documents: await listDocuments(req.userId) });
});

documentsRouter.post("/", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  // Files are stored under a random name so one user cannot guess or overwrite
  // another user's file by uploading a crafted file name.
  const userDirectory = path.join(UPLOADS_DIRECTORY, req.userId);
  await fs.mkdir(userDirectory, { recursive: true });
  const storedFilePath = path.join(userDirectory, `${crypto.randomUUID()}.pdf`);
  await fs.writeFile(storedFilePath, req.file.buffer);

  const fileName = path.basename(req.file.originalname);
  const documentId = await createDocument(req.userId, fileName, storedFilePath, req.file.size);

  // Parsing and embedding take too long to hold the request open, so the
  // response returns immediately and the client polls for status.
  setImmediate(() => processDocument(documentId, req.userId, storedFilePath));

  res.status(202).json({ id: documentId, fileName, status: "processing" });
});

documentsRouter.delete("/:id", async (req, res) => {
  const wasDeleted = await deleteDocument(req.userId, req.params.id);
  if (!wasDeleted) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.status(204).end();
});
