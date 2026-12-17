import type { PluginClientContext } from "@getpaseo/plugin/client";
import { AuthorBadge, MyReviewBadge, ReviewStateBadge } from "./client/badges";

export default function contribute(client: PluginClientContext) {
  if (!client.addWorkspaceRowBadgeItem) return () => {};
  client.addWorkspaceRowBadgeItem({ id: "author", title: "Autor PR", icon: "User", Component: AuthorBadge });
  client.addWorkspaceRowBadgeItem({ id: "my-review", title: "Review od tebe", icon: "Eye", Component: MyReviewBadge });
  client.addWorkspaceRowBadgeItem({
    id: "review-state",
    title: "Stav review",
    icon: "CircleCheck",
    Component: ReviewStateBadge,
  });
  return () => {};
}
