// A code names what went wrong in a way a client can branch on, which a message
// cannot: messages get reworded, codes do not.
export const ErrorCodes = {
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  EMAIL_ALREADY_REGISTERED: "EMAIL_ALREADY_REGISTERED",
  INVALID_INPUT: "INVALID_INPUT",
  NOT_AUTHENTICATED: "NOT_AUTHENTICATED",
  DOCUMENT_NOT_FOUND: "DOCUMENT_NOT_FOUND",
  UNSUPPORTED_FILE_TYPE: "UNSUPPORTED_FILE_TYPE",
  FILE_TOO_LARGE: "FILE_TOO_LARGE",
  TOO_MANY_FILES: "TOO_MANY_FILES",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];

// Services throw this instead of reaching for the response object, so the
// decision about what the HTTP reply looks like stays in one place.
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: ErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "AppError";
  }

  static badRequest(code: ErrorCode, message: string) {
    return new AppError(400, code, message);
  }

  static unauthorized(code: ErrorCode, message: string) {
    return new AppError(401, code, message);
  }

  static notFound(code: ErrorCode, message: string) {
    return new AppError(404, code, message);
  }

  static conflict(code: ErrorCode, message: string) {
    return new AppError(409, code, message);
  }
}
