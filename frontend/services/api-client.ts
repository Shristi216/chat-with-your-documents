const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

// Carries the status alongside the message, so a caller can tell "sign in
// again" from "slow down" from "something broke" without reading the text.
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// The session lives in an httpOnly cookie, so the browser attaches it rather
// than this code. "include" is needed because the API is on another port.
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let response: Response;

  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, credentials: "include" });
  } catch {
    throw new ApiError("Could not reach the server. Check your connection.", 0);
  }

  if (response.status === 204) return undefined as T;

  const body = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(body.error ?? "Something went wrong", response.status);
  }

  return body as T;
}

const jsonHeaders = { "Content-Type": "application/json" };

export const apiClient = {
  get: <T>(path: string) => request<T>(path),

  post: <T>(path: string, body?: unknown) =>
    request<T>(path, {
      method: "POST",
      headers: jsonHeaders,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),

  postForm: <T>(path: string, formData: FormData) =>
    request<T>(path, { method: "POST", body: formData }),

  delete: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
