import type { Request, Response, NextFunction } from "express";
import { readUserIdFromToken } from "../auth/tokens.js";
import { AUTH_COOKIE_NAME } from "../auth/cookies.js";

declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  // The browser sends the session cookie. The bearer header is kept so the API
  // can still be exercised from a terminal.
  const authorizationHeader = req.header("authorization") ?? "";
  const bearerToken = authorizationHeader.startsWith("Bearer ") ? authorizationHeader.slice(7) : null;
  const token = req.cookies?.[AUTH_COOKIE_NAME] ?? bearerToken;

  if (!token) {
    res.status(401).json({ error: "Missing authentication token" });
    return;
  }

  const userId = readUserIdFromToken(token);
  if (!userId) {
    res.status(401).json({ error: "Invalid or expired token" });
    return;
  }

  req.userId = userId;
  next();
}
