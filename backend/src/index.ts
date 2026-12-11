import { config } from "./config.js";
import { createApp } from "./app.js";
import { runMigrations } from "./db/migrate.js";
import { resumeInterruptedDocuments } from "./services/documents.js";
import { logger } from "./shared/logger.js";

async function startServer() {
  await runMigrations();
  await resumeInterruptedDocuments();

  const app = createApp();
  app.listen(config.PORT, () => {
    logger.info({ port: config.PORT }, "Backend started");
  });
}

startServer().catch((error) => {
  logger.error({ cause: error instanceof Error ? error.stack : String(error) }, "Server failed to start");
  process.exit(1);
});
