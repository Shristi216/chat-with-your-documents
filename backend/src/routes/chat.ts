import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../middleware/require-auth.js";
import { answerQuestion } from "../services/answers.js";

const questionSchema = z.object({
  question: z.string().min(1).max(1000),
});

export const chatRouter = Router();

chatRouter.use(requireAuth);

chatRouter.post("/", async (req, res) => {
  const parsed = questionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "A question of up to 1000 characters is required" });
    return;
  }

  res.json(await answerQuestion(req.userId, parsed.data.question));
});
