import { type PluginWorkspaceRowBadgeItemProps, useRpc, useWorkspace } from "@getpaseo/plugin/client";
import { WorkspaceRowBadge } from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { pullRequestRpc } from "../shared/pull-request";

function usePullRequest(workspaceId: string) {
  const directory = useWorkspace(workspaceId, (workspace) => workspace.directory);
  const getPullRequest = useRpc(pullRequestRpc);
  const { data } = useQuery({
    queryKey: ["pull-request", directory],
    queryFn: () => getPullRequest({ directory: directory as string }),
    enabled: Boolean(directory),
    refetchInterval: 60_000,
  });
  return data ?? null;
}

export function AuthorBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const pullRequest = usePullRequest(workspaceId);
  if (!pullRequest) return null;
  return (
    <WorkspaceRowBadge
      icon="User"
      label={`@${pullRequest.author}`}
      accessibilityLabel={`PR author: ${pullRequest.author}`}
    />
  );
}

export function ReviewStateBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const pullRequest = usePullRequest(workspaceId);
  switch (pullRequest?.reviewState) {
    case "approved":
      return <WorkspaceRowBadge icon="CircleCheck" label="Approved" tone="success" />;
    case "changes_requested":
      return <WorkspaceRowBadge icon="CircleX" label="Changes requested" tone="danger" />;
    case "waiting_for_me":
      return <WorkspaceRowBadge icon="Eye" label="Waiting on you" tone="warning" />;
    case "waiting_for_others":
      return <WorkspaceRowBadge icon="Clock" label="Waiting for others" tone="info" />;
    case "commented":
      return <WorkspaceRowBadge icon="MessageSquare" label="Commented" />;
    default:
      return null;
  }
}
