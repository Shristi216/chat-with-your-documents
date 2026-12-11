import { Router } from "express";
import { questionSchema } from "./chat.schema.js";
import { requireAuth } from "../middleware/require-auth.js";
import { chatRateLimit } from "../middleware/rate-limit.js";
import { answerQuestion } from "../services/answers.js";
import { clearExchanges, listExchanges, saveExchange } from "../services/chat-history.js";
import { AppError, ErrorCodes } from "../shared/errors.js";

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
    throw AppError.badRequest(
      ErrorCodes.INVALID_INPUT,
      "A question of up to 1000 characters is required",
    );
  }

  const { question, documentId } = parsed.data;
  const result = await answerQuestion(req.userId, question, documentId ?? null);
  await saveExchange(req.userId, question, result.answer, result.citations);

  res.json(result);
});
