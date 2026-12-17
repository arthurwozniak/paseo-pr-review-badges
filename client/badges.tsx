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
      accessibilityLabel={`Autor PR: ${pullRequest.author}`}
    />
  );
}

export function MyReviewBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const pullRequest = usePullRequest(workspaceId);
  if (!pullRequest?.reviewRequestedFromMe) return null;
  return <WorkspaceRowBadge icon="Eye" label="Tvoje review" tone="warning" />;
}

export function ReviewStateBadge({ workspaceId }: PluginWorkspaceRowBadgeItemProps) {
  const pullRequest = usePullRequest(workspaceId);
  switch (pullRequest?.reviewState) {
    case "approved":
      return <WorkspaceRowBadge icon="CircleCheck" label="Schváleno" tone="success" />;
    case "changes_requested":
      return <WorkspaceRowBadge icon="CircleX" label="Změny" tone="danger" />;
    case "requested":
      return (
        <WorkspaceRowBadge
          icon="Clock"
          label={`Čeká ${pullRequest.pendingReviewers}`}
          tone="info"
          accessibilityLabel={`Čeká na review: ${pullRequest.pendingReviewers}`}
        />
      );
    case "commented":
      return <WorkspaceRowBadge icon="MessageSquare" label="Komentováno" />;
    default:
      return null;
  }
}
