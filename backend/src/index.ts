import { config } from "./config.js";
import { createApp } from "./app.js";
import { runMigrations } from "./db/migrate.js";
import { resumeInterruptedDocuments } from "./services/documents.js";

async function startServer() {
  await runMigrations();
  await resumeInterruptedDocuments();

  const app = createApp();
  app.listen(config.PORT, () => {
    console.log(`Backend running on http://localhost:${config.PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start server:", error);
  process.exit(1);
});
