export const MAX_ATTEMPTS = 4;
const FIRST_DELAY_MS = 2000;
const LONGEST_DELAY_MS = 90_000;

// A rejected request is worth repeating; a rejected request body is not. Only
// network failures and the provider's own retryable statuses are tried again.
function isWorthRetrying(error: unknown) {
  if (!(error instanceof Error)) return false;

  const status = (error as { status?: number }).status;
  if (status === 429 || (status !== undefined && status >= 500)) return true;

  return (
    error.message.includes("fetch failed") ||
    error.message.includes("ETIMEDOUT") ||
    error.message.includes("RESOURCE_EXHAUSTED")
  );
}

// When a provider says how long to wait, waiting less is pointless: the next
// attempt is refused for the same reason. Gemini reports this as a retryDelay
// in the error body, for example "retryDelay":"58s".
function delayRequestedByProvider(error: unknown) {
  if (!(error instanceof Error)) return null;

  const match = error.message.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/);
  if (!match) return null;

  return Math.min(Math.ceil(Number(match[1]) * 1000) + 1000, LONGEST_DELAY_MS);
}

function wait(milliseconds: number) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

type RetryOptions = {
  // Only set by tests, so they do not have to sit through real backoff.
  firstDelayMs?: number;
};

export async function withRetry<T>(
  operation: () => Promise<T>,
  { firstDelayMs = FIRST_DELAY_MS }: RetryOptions = {},
): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === MAX_ATTEMPTS || !isWorthRetrying(error)) break;

      // Each wait is longer than the last, so a provider that is rate limiting
      // or restarting is given room instead of being hit again immediately.
      const backoff = Math.min(firstDelayMs * 2 ** (attempt - 1), LONGEST_DELAY_MS);
      await wait(delayRequestedByProvider(error) ?? backoff);
    }
  }

  throw lastError;
}
