import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { config } from "./config.js";
import { dbPool } from "./db/pool.js";
import { authRouter } from "./routes/auth.js";
import { requireAuth } from "./middleware/require-auth.js";
import { authRateLimit } from "./middleware/rate-limit.js";
import { errorHandler } from "./middleware/error-handler.js";
import { documentsRouter } from "./routes/documents.js";
import { chatRouter } from "./routes/chat.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.FRONTEND_ORIGIN, credentials: true }));
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", async (_req, res) => {
    try {
      await dbPool.query("SELECT 1");
      res.json({ status: "ok", database: "connected" });
    } catch {
      res.status(503).json({ status: "error", database: "unreachable" });
    }
  });

  app.use("/auth", authRateLimit, authRouter);
  app.use("/documents", documentsRouter);
  app.use("/chat", chatRouter);

  app.get("/me", requireAuth, async (req, res) => {
    const found = await dbPool.query("SELECT id, email FROM users WHERE id = $1", [req.userId]);
    res.json({ user: found.rows[0] });
  });

  app.use(errorHandler);

  return app;
}
