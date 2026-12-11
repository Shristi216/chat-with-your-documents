import type { NextFunction, Request, Response } from "express";
import { readUserIdFromToken } from "../auth/tokens.js";
import { AUTH_COOKIE_NAME } from "../auth/cookies.js";
import { AppError, ErrorCodes } from "../shared/errors.js";

declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  // The browser sends the session cookie. The bearer header is kept so the API
  // can still be exercised from a terminal.
  const authorizationHeader = req.header("authorization") ?? "";
  const bearerToken = authorizationHeader.startsWith("Bearer ") ? authorizationHeader.slice(7) : null;
  const token = req.cookies?.[AUTH_COOKIE_NAME] ?? bearerToken;

  if (!token) {
    throw AppError.unauthorized(ErrorCodes.NOT_AUTHENTICATED, "Missing authentication token");
  }

  const userId = readUserIdFromToken(token);
  if (!userId) {
    throw AppError.unauthorized(ErrorCodes.NOT_AUTHENTICATED, "Invalid or expired token");
  }

  req.userId = userId;
  next();
}
