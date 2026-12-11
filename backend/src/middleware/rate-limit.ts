import { rateLimit } from "express-rate-limit";

// Sign-in is the one endpoint an attacker can call repeatedly with guesses, so
// it is capped far lower than the rest of the API. There is no account yet at
// this point, so this one is necessarily counted per address.
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: { error: "Too many attempts. Try again in a few minutes." },
});

// Each question costs an embedding call and a model call, so this limit exists
// to keep one account from exhausting the provider quota for everyone. It is
// counted per account rather than per address: several people behind one office
// address are separate users, and one user on several devices is still one.
export const chatRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 20,
  keyGenerator: (req) => req.userId,
  message: { error: "Too many questions. Wait a moment and try again." },
});
