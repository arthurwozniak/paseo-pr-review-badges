import { defineRpc } from "@getpaseo/plugin";
import { z } from "zod";

export const pullRequestRpc = defineRpc({
  name: "pull-request.get",
  input: z.object({ directory: z.string() }),
  output: z
    .object({
      number: z.number(),
      author: z.string(),
      decision: z.enum(["approved", "changes_requested"]).nullable(),
      waitingOn: z.enum(["you", "others"]).nullable(),
      commented: z.boolean(),
    })
    .nullable(),
});
