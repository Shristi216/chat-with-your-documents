import { Router } from "express";
import { z } from "zod";
import { dbPool } from "../db/pool.js";
import { hashPassword, verifyPassword } from "../auth/passwords.js";
import { createAccessToken } from "../auth/tokens.js";
import { clearAuthCookie, setAuthCookie } from "../auth/cookies.js";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

type UserRow = { id: string; email: string; password_hash: string };

export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  const credentials = credentialsSchema.safeParse(req.body);
  if (!credentials.success) {
    res.status(400).json({ error: credentials.error.issues[0].message });
    return;
  }

  const { email, password } = credentials.data;
  const passwordHash = await hashPassword(password);

  try {
    const inserted = await dbPool.query<UserRow>(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email",
      [email, passwordHash],
    );
    const user = inserted.rows[0];
    setAuthCookie(res, createAccessToken(user.id));
    res.status(201).json({ user: { id: user.id, email: user.email } });
  } catch (error) {
    // 23505 is Postgres' unique-violation code, raised by the lowercased email index.
    if (error instanceof Error && "code" in error && error.code === "23505") {
      res.status(409).json({ error: "An account with this email already exists" });
      return;
    }
    throw error;
  }
});

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

authRouter.post("/login", async (req, res) => {
  const credentials = credentialsSchema.safeParse(req.body);
  if (!credentials.success) {
    res.status(400).json({ error: "Invalid email or password" });
    return;
  }

  const { email, password } = credentials.data;
  const found = await dbPool.query<UserRow>(
    "SELECT id, email, password_hash FROM users WHERE lower(email) = lower($1)",
    [email],
  );
  const user = found.rows[0];

  // The same message is returned for an unknown email and a wrong password so
  // the response cannot be used to discover which emails are registered.
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    res.status(401).json({ error: "Invalid email or password" });
    return;
  }

  setAuthCookie(res, createAccessToken(user.id));
  res.json({ user: { id: user.id, email: user.email } });
});
