type LogContext = Record<string, unknown>;

// Enough structure to search logs by document or user without pulling in a
// logging library for a handful of call sites.
function write(level: "info" | "error", context: LogContext, message: string) {
  const line = { level, time: new Date().toISOString(), ...context, message };
  const output = level === "error" ? console.error : console.log;
  output(JSON.stringify(line));
}

export const logger = {
  info: (context: LogContext, message: string) => write("info", context, message),
  error: (context: LogContext, message: string) => write("error", context, message),
};
