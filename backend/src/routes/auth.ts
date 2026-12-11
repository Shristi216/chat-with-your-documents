import { Router } from "express";
import { credentialsSchema } from "./auth.schema.js";
import { dbPool } from "../db/pool.js";
import { hashPassword, verifyPassword } from "../auth/passwords.js";
import { createAccessToken } from "../auth/tokens.js";
import { clearAuthCookie, setAuthCookie } from "../auth/cookies.js";
import { AppError, ErrorCodes } from "../shared/errors.js";

type UserRow = { id: string; email: string; password_hash: string };

// Postgres raises this when the lowercased email index is violated.
const UNIQUE_VIOLATION = "23505";

export const authRouter = Router();

authRouter.post("/signup", async (req, res) => {
  const credentials = credentialsSchema.safeParse(req.body);
  if (!credentials.success) {
    throw AppError.badRequest(ErrorCodes.INVALID_INPUT, credentials.error.issues[0].message);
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
    if (error instanceof Error && "code" in error && error.code === UNIQUE_VIOLATION) {
      throw AppError.conflict(
        ErrorCodes.EMAIL_ALREADY_REGISTERED,
        "An account with this email already exists",
      );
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
    throw AppError.unauthorized(ErrorCodes.INVALID_CREDENTIALS, "Invalid email or password");
  }

  const { email, password } = credentials.data;
  const found = await dbPool.query<UserRow>(
    "SELECT id, email, password_hash FROM users WHERE lower(email) = lower($1)",
    [email],
  );
  const user = found.rows[0];

  // The same error is returned for an unknown email and a wrong password so the
  // response cannot be used to discover which emails are registered.
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw AppError.unauthorized(ErrorCodes.INVALID_CREDENTIALS, "Invalid email or password");
  }

  setAuthCookie(res, createAccessToken(user.id));
  res.json({ user: { id: user.id, email: user.email } });
});
