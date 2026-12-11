import { rateLimit } from "express-rate-limit";

// Sign-in is the one endpoint an attacker can call repeatedly with guesses, so
// it is capped far lower than the rest of the API.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: "Too many attempts. Try again in a few minutes." },
});

// Each question costs an embedding call and a model call, so this limit exists
// to keep one account from exhausting the provider quota for everyone.
export const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  message: { error: "Too many questions. Wait a moment and try again." },
});
