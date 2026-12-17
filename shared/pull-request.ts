import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const reviewStates = ["requested", "approved", "changes_requested", "commented"] as const;

export const pullRequestRpc = defineRpc({
  name: "pull-request.get",
  input: z.object({ directory: z.string() }),
  output: z
    .object({
      number: z.number(),
      author: z.string(),
      reviewRequestedFromMe: z.boolean(),
      pendingReviewers: z.number(),
      reviewState: z.enum(reviewStates).nullable(),
    })
    .nullable(),
});
