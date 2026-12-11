// Provider errors arrive as a wall of JSON naming quota metrics and model
// versions. None of that helps the person who uploaded a file, and some of it
// is internal, so the raw error is logged and the user is told what happened
// and what to do about it.
export function toUserFacingFailure(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);

  if (message.includes("No readable text")) {
    return "No readable text found. This looks like a scanned PDF, which is not supported yet.";
  }

  if (message.includes("429") || message.includes("RESOURCE_EXHAUSTED")) {
    return "The AI service is rate limited right now. Upload this document again in a few minutes.";
  }

  if (message.includes("fetch failed") || message.includes("ETIMEDOUT")) {
    return "Could not reach the AI service. Check the connection and upload again.";
  }

  if (message.includes("API key") || message.includes("API_KEY") || message.includes("PERMISSION_DENIED")) {
    return "The AI service rejected this request. Check the server's API key.";
  }

  return "Something went wrong while preparing this document. Upload it again.";
}
