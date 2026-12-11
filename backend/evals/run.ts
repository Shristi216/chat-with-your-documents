import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { dbPool } from "../src/db/pool.js";
import { runMigrations } from "../src/db/migrate.js";
import { createDocument, processDocument } from "../src/services/documents.js";
import { answerQuestion, NO_ANSWER_TEXT } from "../src/services/answers.js";

type EvalCase = {
  question: string;
  expect?: string[];
  expectRefusal?: boolean;
};

const evalsDirectory = path.dirname(fileURLToPath(import.meta.url));
const FIXTURE_PATH = path.join(evalsDirectory, "fixtures/service-agreement.pdf");

async function createEvalUser() {
  const result = await dbPool.query<{ id: string }>(
    "INSERT INTO users (email, password_hash) VALUES ($1, 'eval-run') RETURNING id",
    [`eval-${Date.now()}@example.test`],
  );
  return result.rows[0].id;
}

function answerMentions(answer: string, expected: string) {
  return answer.toLowerCase().includes(expected.toLowerCase());
}

function describeResult(evalCase: EvalCase, answer: string) {
  if (evalCase.expectRefusal) {
    const refused = answer.includes(NO_ANSWER_TEXT);
    return { passed: refused, reason: refused ? "" : "answered instead of refusing" };
  }

  const missing = (evalCase.expect ?? []).filter((value) => !answerMentions(answer, value));
  return {
    passed: missing.length === 0,
    reason: missing.length === 0 ? "" : `missing ${missing.join(", ")}`,
  };
}

async function main() {
  await runMigrations();

  const evalCases: EvalCase[] = JSON.parse(
    await fs.readFile(path.join(evalsDirectory, "questions.json"), "utf8"),
  );

  const userId = await createEvalUser();
  console.log("Indexing the fixture document...");

  // The document row records where its file is stored, and deleting a document
  // deletes that file. The fixture is part of the repository, so the run works
  // on a copy of it.
  const fileBytes = await fs.readFile(FIXTURE_PATH);
  const workingCopyPath = path.join(await fs.mkdtemp(path.join(os.tmpdir(), "virallens-eval-")), "service-agreement.pdf");
  await fs.writeFile(workingCopyPath, fileBytes);

  const documentId = await createDocument(userId, "service-agreement.pdf", workingCopyPath, fileBytes.length);
  await processDocument(documentId, userId, workingCopyPath);

  const status = await dbPool.query<{ status: string; failure_reason: string | null }>(
    "SELECT status, failure_reason FROM documents WHERE id = $1",
    [documentId],
  );

  if (status.rows[0].status !== "ready") {
    throw new Error(`Fixture failed to index: ${status.rows[0].failure_reason}`);
  }

  let passedCount = 0;
  const failures: string[] = [];

  for (const evalCase of evalCases) {
    const { answer } = await answerQuestion(userId, evalCase.question);
    const { passed, reason } = describeResult(evalCase, answer);

    console.log(`${passed ? "PASS" : "FAIL"}  ${evalCase.question}`);
    if (passed) {
      passedCount++;
    } else {
      failures.push(`${evalCase.question}\n      ${reason}\n      got: ${answer.replace(/\n/g, " ")}`);
    }
  }

  await dbPool.query("DELETE FROM users WHERE id = $1", [userId]);
  await dbPool.end();

  console.log(`\n${passedCount} of ${evalCases.length} passed`);

  if (failures.length > 0) {
    console.log("\nFailures:");
    for (const failure of failures) console.log(`  - ${failure}`);
    process.exitCode = 1;
  }
}

main().catch(async (error) => {
  console.error(error);
  await dbPool.end();
  process.exit(1);
});
