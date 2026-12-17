import {
  type PluginWorkspaceRowBadgeItemProps,
  useRpc,
  useWorkspace,
} from "@getpaseo/plugin/client";
import { WorkspaceRowBadge } from "@getpaseo/plugin/client/ui";
import { useQuery } from "@tanstack/react-query";
import { pullRequestRpc } from "../shared/pull-request";

function usePullRequest(workspaceId: string) {
  const workspace = useWorkspace(workspaceId, (snapshot) => ({
    directory: snapshot.directory,
    projectKind: snapshot.projectKind,
  }));
  const getPullRequest = useRpc(pullRequestRpc);
  const { data } = useQuery({
    queryKey: ["pull-request", workspace?.directory],
    queryFn: () => getPullRequest({ directory: workspace?.directory as string }),
    enabled: workspace?.projectKind === "git",
    refetchInterval: 60_000,
    retry: false,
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
  if (!pullRequest) return null;

  const waitingOnYou = pullRequest.waitingOn === "you" ? " · waiting on you" : "";
  if (pullRequest.decision === "approved") {
    return (
      <WorkspaceRowBadge icon="CircleCheck" label={`Approved${waitingOnYou}`} tone="success" />
    );
  } else if (pullRequest.decision === "changes_requested") {
    return (
      <WorkspaceRowBadge
        icon="CircleX"
        label={`Changes requested${waitingOnYou}`}
        tone="danger"
      />
    );
  } else if (pullRequest.waitingOn === "you") {
    return <WorkspaceRowBadge icon="Eye" label="Waiting on you" tone="warning" />;
  } else if (pullRequest.waitingOn === "others") {
    return <WorkspaceRowBadge icon="Clock" label="Waiting for others" tone="info" />;
  } else if (pullRequest.commented) {
    return <WorkspaceRowBadge icon="MessageSquare" label="Commented" />;
  } else {
    return null;
  }
}
