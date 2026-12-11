import type { NextFunction, Request, Response } from "express";
import { MulterError } from "multer";
import { AppError, ErrorCodes } from "../shared/errors.js";
import { logger } from "../shared/logger.js";

// Multer rejects a file before any handler runs, so its errors are translated
// here rather than in the upload route.
function fromMulterError(error: MulterError) {
  if (error.code === "LIMIT_FILE_SIZE") {
    return AppError.badRequest(ErrorCodes.FILE_TOO_LARGE, "Each file must be 25 MB or smaller");
  }
  return AppError.badRequest(ErrorCodes.TOO_MANY_FILES, "Upload up to 10 files at a time");
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  const appError =
    error instanceof MulterError
      ? fromMulterError(error)
      : error instanceof AppError
        ? error
        : null;

  if (appError) {
    res.status(appError.status).json({ error: appError.message, code: appError.code });
    return;
  }

  // Anything unrecognised is a bug: the details go to the log, not to the user.
  logger.error({ error: error instanceof Error ? error.stack : String(error) }, "Unhandled error");
  res.status(500).json({ error: "Something went wrong", code: ErrorCodes.INTERNAL_ERROR });
}
