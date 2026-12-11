import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { Router } from "express";
import multer, { MulterError } from "multer";
import type { NextFunction, Request, Response } from "express";
import { requireAuth } from "../middleware/require-auth.js";
import {
  UPLOADS_DIRECTORY,
  createDocument,
  deleteDocument,
  listDocuments,
  processDocument,
} from "../services/documents.js";

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
const MAX_FILES_PER_UPLOAD = 10;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: MAX_FILES_PER_UPLOAD },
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

documentsRouter.post("/", upload.array("files", MAX_FILES_PER_UPLOAD), async (req, res) => {
  const uploadedFiles = (req.files ?? []) as Express.Multer.File[];

  if (uploadedFiles.length === 0) {
    res.status(400).json({ error: "No file uploaded" });
    return;
  }

  // Files are stored under a random name so one user cannot guess or overwrite
  // another user's file by uploading a crafted file name.
  const userDirectory = path.join(UPLOADS_DIRECTORY, req.userId);
  await fs.mkdir(userDirectory, { recursive: true });

  const accepted = [];

  for (const uploadedFile of uploadedFiles) {
    const storedFilePath = path.join(userDirectory, `${crypto.randomUUID()}.pdf`);
    await fs.writeFile(storedFilePath, uploadedFile.buffer);

    const fileName = path.basename(uploadedFile.originalname);
    const documentId = await createDocument(req.userId, fileName, storedFilePath, uploadedFile.size);

    // Parsing and embedding take too long to hold the request open, so the
    // response returns immediately and the client polls for status.
    setImmediate(() => processDocument(documentId, req.userId, storedFilePath));

    accepted.push({ id: documentId, fileName, status: "processing" });
  }

  res.status(202).json({ documents: accepted });
});

// Multer rejects a non-PDF or an oversized file by passing an error here, which
// would otherwise surface as a generic 500.
documentsRouter.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (error instanceof MulterError) {
    const message =
      error.code === "LIMIT_FILE_SIZE"
        ? "Each file must be 25 MB or smaller"
        : "Too many files. Upload up to 10 at a time.";
    res.status(400).json({ error: message });
    return;
  }

  if (error instanceof Error && error.message === "Only PDF files are supported") {
    res.status(400).json({ error: error.message });
    return;
  }

  next(error);
});

documentsRouter.delete("/:id", async (req, res) => {
  const wasDeleted = await deleteDocument(req.userId, req.params.id);
  if (!wasDeleted) {
    res.status(404).json({ error: "Document not found" });
    return;
  }
  res.status(204).end();
});
