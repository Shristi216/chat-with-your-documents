import type { Response } from "express";
import { config } from "../config.js";

export const AUTH_COOKIE_NAME = "virallens_session";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

// httpOnly keeps the token out of reach of any script on the page, so an XSS
// bug cannot read it. sameSite "lax" means the browser does not attach it to
// requests started by another site, which is what stops cross-site forgery
// without a separate CSRF token.
export function setAuthCookie(res: Response, token: string) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.NODE_ENV === "production",
    maxAge: SEVEN_DAYS_MS,
    path: "/",
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(AUTH_COOKIE_NAME, { path: "/" });
}
