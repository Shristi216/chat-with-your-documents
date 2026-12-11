import jwt from "jsonwebtoken";
import { config } from "../config.js";

const TOKEN_LIFETIME = "7d";

export function createAccessToken(userId: string) {
  return jwt.sign({ sub: userId }, config.JWT_SECRET, { expiresIn: TOKEN_LIFETIME });
}

export function readUserIdFromToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, config.JWT_SECRET);
    if (typeof payload === "object" && typeof payload.sub === "string") {
      return payload.sub;
    }
    return null;
  } catch {
    return null;
  }
}
