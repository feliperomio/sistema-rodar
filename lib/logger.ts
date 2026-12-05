type LogLevel = "info" | "warn" | "error";

type LogMetadata = Record<string, unknown>;

function sanitize(metadata?: LogMetadata) {
  if (!metadata) return undefined;
  const sensitive = ["password", "token", "secret", "authorization", "cookie", "card"];
  return Object.fromEntries(
    Object.entries(metadata).map(([key, value]) => [
      key,
      sensitive.some((item) => key.toLowerCase().includes(item)) ? "[redacted]" : value
    ])
  );
}

function write(level: LogLevel, message: string, metadata?: LogMetadata) {
  const payload = {
    level,
    message,
    app: "sistema-rodar",
    env: process.env.APP_ENV ?? process.env.NODE_ENV ?? "development",
    timestamp: new Date().toISOString(),
    metadata: sanitize(metadata)
  };

  const line = JSON.stringify(payload);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.info(line);
}

export const logger = {
  info: (message: string, metadata?: LogMetadata) => write("info", message, metadata),
  warn: (message: string, metadata?: LogMetadata) => write("warn", message, metadata),
  error: (message: string, metadata?: LogMetadata) => write("error", message, metadata)
};
