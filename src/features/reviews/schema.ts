import { z } from "zod";
import { COMMENT_MAX_LENGTH } from "./utils";

export const reviewSchema = z.object({
  rating: z
    .number({ error: "Choose a rating from 1 to 5 stars." })
    .int("Choose a rating from 1 to 5 stars.")
    .min(1, "Choose a rating from 1 to 5 stars.")
    .max(5, "Choose a rating from 1 to 5 stars."),
  comment: z
    .string()
    .trim()
    .min(1, "Write a short comment about your experience.")
    .max(
      COMMENT_MAX_LENGTH,
      `Keep your comment under ${COMMENT_MAX_LENGTH} characters.`,
    ),
});

export type ReviewFormValues = z.input<typeof reviewSchema>;
export type ReviewPayload = z.output<typeof reviewSchema>;
