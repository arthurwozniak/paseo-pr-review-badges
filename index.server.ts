import type { PluginServerContext } from "@getpaseo/plugin/server";
import { getPullRequest } from "./server/pull-request";
import { pullRequestRpc } from "./shared/pull-request";

export default function contribute(server: PluginServerContext) {
  server.handle(pullRequestRpc, getPullRequest);
  return () => {};
}
