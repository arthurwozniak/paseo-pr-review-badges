import type { RpcInput, RpcOutput } from "@getpaseo/plugin";
import { execCommand } from "@getpaseo/plugin/server";
import type { pullRequestRpc } from "../shared/pull-request";

const CACHE_TTL_MS = 60_000;

interface GhPullRequest {
  number: number;
  headRefName: string;
  headRepositoryOwner: { login: string };
  author: { login: string };
  reviewDecision: string;
  reviewRequests: { __typename: string; login?: string }[];
  latestReviews: { author: { login: string }; state: string }[];
}

const pullRequestsByRepository = new Map<
  string,
  { fetchedAt: number; request: Promise<GhPullRequest[]> }
>();
const failingRepositories = new Set<string>();
let currentLogin: Promise<string> | undefined;

export async function getPullRequest({
  directory,
}: RpcInput<typeof pullRequestRpc>): Promise<RpcOutput<typeof pullRequestRpc>> {
  const branch = await git(directory, ["branch", "--show-current"]);
  if (!branch) return null;

  const owner = await pushOwner(directory, branch);
  if (!owner) return null;

  const repository = await git(directory, [
    "rev-parse",
    "--path-format=absolute",
    "--git-common-dir",
  ]);
  const [pullRequests, login] = await Promise.all([
    openPullRequests(repository, directory),
    myLogin(),
  ]);
  const pullRequest = pullRequests.find(
    (candidate) =>
      candidate.headRefName === branch &&
      candidate.headRepositoryOwner.login.toLowerCase() === owner,
  );
  if (!pullRequest) return null;

  return {
    number: pullRequest.number,
    author: pullRequest.author.login,
    ...reviewState(pullRequest, login),
  };
}

async function git(directory: string, args: string[]) {
  const { stdout } = await execCommand("git", ["-C", directory, ...args], { timeout: 5_000 });
  return stdout.trim();
}

async function pushOwner(directory: string, branch: string) {
  const remote =
    (await git(directory, [
      "for-each-ref",
      "--format=%(push:remotename)",
      `refs/heads/${branch}`,
    ])) || "origin";
  const url = await git(directory, ["ls-remote", "--get-url", remote]);
  return url.match(/[:/]([^/:]+)\/[^/]+?(?:\.git)?\/?$/)?.[1]?.toLowerCase() ?? null;
}

function openPullRequests(repository: string, directory: string) {
  const cached = pullRequestsByRepository.get(repository);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) return cached.request;

  const request = gh(directory, [
    "pr",
    "list",
    "--state",
    "open",
    "--limit",
    "200",
    "--json",
    "number,headRefName,headRepositoryOwner,author,reviewDecision,reviewRequests,latestReviews",
  ]).then(
    (stdout) => {
      failingRepositories.delete(repository);
      return JSON.parse(stdout) as GhPullRequest[];
    },
    (error: Error) => {
      if (!failingRepositories.has(repository)) {
        failingRepositories.add(repository);
        console.error(`gh pr list failed in ${directory}: ${error.message}`);
      }
      return cached?.request ?? [];
    },
  );
  pullRequestsByRepository.set(repository, { fetchedAt: Date.now(), request: request });
  return request;
}

function myLogin() {
  if (!currentLogin) {
    currentLogin = gh(undefined, ["api", "user", "--jq", ".login"]).then((stdout) =>
      stdout.trim(),
    );
    currentLogin.catch(() => {
      currentLogin = undefined;
    });
  }
  return currentLogin;
}

async function gh(directory: string | undefined, args: string[]) {
  const { stdout } = await execCommand("gh", args, {
    cwd: directory,
    timeout: 20_000,
    maxBuffer: 10_000_000,
  });
  return stdout;
}

function reviewState(pullRequest: GhPullRequest, login: string) {
  const pendingLogins = pullRequest.reviewRequests.flatMap((request) =>
    request.login ? [request.login] : [],
  );
  const states = pullRequest.latestReviews
    .filter((review) => !/bot$/.test(review.author.login))
    .map((review) => review.state);

  let waitingOn: "you" | "others" | null = null;
  if (pendingLogins.includes(login)) {
    waitingOn = "you";
  } else if (pendingLogins.length) {
    waitingOn = "others";
  }

  return {
    decision: reviewDecision(pullRequest.reviewDecision, states),
    waitingOn: waitingOn,
    commented: states.includes("COMMENTED"),
  };
}

function reviewDecision(
  decision: string,
  states: string[],
): "approved" | "changes_requested" | null {
  if (decision === "APPROVED") {
    return "approved";
  } else if (decision === "CHANGES_REQUESTED") {
    return "changes_requested";
  } else if (decision === "REVIEW_REQUIRED") {
    return null;
  } else if (states.includes("CHANGES_REQUESTED")) {
    return "changes_requested";
  } else if (states.includes("APPROVED")) {
    return "approved";
  } else {
    return null;
  }
}
