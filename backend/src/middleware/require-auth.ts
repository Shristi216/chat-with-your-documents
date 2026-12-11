import type { Request, Response, NextFunction } from "express";
import { readUserIdFromToken } from "../auth/tokens.js";

declare global {
  namespace Express {
    interface Request {
      userId: string;
    }
  }
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const authorizationHeader = req.header("authorization") ?? "";
  const token = authorizationHeader.startsWith("Bearer ") ? authorizationHeader.slice(7) : null;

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
