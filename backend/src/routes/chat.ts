import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/require-auth.js";
import { chatRateLimit } from "../middleware/rate-limit.js";
import { answerQuestion } from "../services/answers.js";
import { clearExchanges, listExchanges, saveExchange } from "../services/chat-history.js";

const questionSchema = z.object({
  question: z.string().min(1).max(1000),
  // Optional: restrict the answer to a single document the user picked.
  documentId: z.string().uuid().nullish(),
});

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.get("/", async (req, res) => {
  res.json({ exchanges: await listExchanges(req.userId) });
});

chatRouter.delete("/", async (req, res) => {
  await clearExchanges(req.userId);
  res.status(204).end();
});

// Only asking costs a model call, so reading or clearing history is not limited.
chatRouter.post("/", chatRateLimit, async (req, res) => {
  const parsed = questionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "A question of up to 1000 characters is required" });
    return;
  }

  const { question, documentId } = parsed.data;
  const result = await answerQuestion(req.userId, question, documentId ?? null);
  await saveExchange(req.userId, question, result.answer, result.citations);

  res.json(result);
});
