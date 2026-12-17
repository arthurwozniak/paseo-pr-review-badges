import type { PluginClientContext } from "@getpaseo/plugin/client";
import { AuthorBadge, ReviewStateBadge } from "./client/badges";

export default function contribute(client: PluginClientContext) {
  if (!client.addWorkspaceRowBadgeItem) return () => {};
  client.addWorkspaceRowBadgeItem({
    id: "author",
    title: "PR author",
    icon: "User",
    Component: AuthorBadge,
  });
  client.addWorkspaceRowBadgeItem({
    id: "review-state",
    title: "Review state",
    icon: "CircleCheck",
    Component: ReviewStateBadge,
  });
  return () => {};
}
