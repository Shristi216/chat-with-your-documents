const MAX_ATTEMPTS = 3;
const FIRST_DELAY_MS = 500;

// A rejected request is worth repeating; a rejected request body is not. Only
// network failures and the provider's own retryable statuses are tried again.
function isWorthRetrying(error: unknown) {
  if (!(error instanceof Error)) return false;

  const status = (error as { status?: number }).status;
  if (status === 429 || (status !== undefined && status >= 500)) return true;

  return error.message.includes("fetch failed") || error.message.includes("ETIMEDOUT");
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

export async function withRetry<T>(operation: () => Promise<T>): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS || !isWorthRetrying(error)) break;

      // Each wait is longer than the last, so a provider that is rate limiting
      // or restarting is given room instead of being hit again immediately.
      await wait(FIRST_DELAY_MS * 2 ** (attempt - 1));
    }
  }

  throw lastError;
}
