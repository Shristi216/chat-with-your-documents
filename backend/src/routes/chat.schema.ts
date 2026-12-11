import { z } from "zod";

export const questionSchema = z.object({
  question: z.string().min(1).max(1000),
  // Optional: restrict the answer to a single document the user picked.
  documentId: z.string().uuid().nullish(),
});
