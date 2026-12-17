import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const reviewStates = [
  "waiting_for_me",
  "waiting_for_others",
  "approved",
  "changes_requested",
  "commented",
] as const;

export const pullRequestRpc = defineRpc({
  name: "pull-request.get",
  input: z.object({ directory: z.string() }),
  output: z
    .object({
      number: z.number(),
      author: z.string(),
      reviewState: z.enum(reviewStates).nullable(),
    })
    .nullable(),
});
