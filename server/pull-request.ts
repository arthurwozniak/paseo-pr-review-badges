import type { RpcInput, RpcOutput } from "@getpaseo/plugin";
import { execCommand } from "@getpaseo/plugin/server";
import type { pullRequestRpc } from "../shared/pull-request";

const CACHE_TTL_MS = 60_000;

interface GhPullRequest {
  number: number;
  headRefName: string;
  author: { login: string };
  reviewDecision: string;
  reviewRequests: { __typename: string; login?: string }[];
  latestReviews: { author: { login: string }; state: string }[];
}

const pullRequestsByRepository = new Map<string, { fetchedAt: number; request: Promise<GhPullRequest[]> }>();
let currentLogin: Promise<string> | undefined;

export async function getPullRequest({
  directory,
}: RpcInput<typeof pullRequestRpc>): Promise<RpcOutput<typeof pullRequestRpc>> {
  const branch = await git(directory, ["branch", "--show-current"]);
  if (!branch) return null;

  const repository = await git(directory, ["rev-parse", "--path-format=absolute", "--git-common-dir"]);
  const [pullRequests, login] = await Promise.all([openPullRequests(repository, directory), myLogin()]);
  const pullRequest = pullRequests.find((candidate) => candidate.headRefName === branch);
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
    "number,headRefName,author,reviewDecision,reviewRequests,latestReviews",
  ]).then((stdout) => JSON.parse(stdout) as GhPullRequest[]);
  request.catch(() => pullRequestsByRepository.delete(repository));
  pullRequestsByRepository.set(repository, { fetchedAt: Date.now(), request: request });
  return request;
}

function myLogin() {
  currentLogin ??= gh(undefined, ["api", "user", "--jq", ".login"]).then((stdout) => stdout.trim());
  return currentLogin;
}

async function gh(directory: string | undefined, args: string[]) {
  const { stdout } = await execCommand("gh", args, { cwd: directory, timeout: 20_000, maxBuffer: 10_000_000 });
  return stdout;
}

function reviewState(pullRequest: GhPullRequest, login: string) {
  const pendingLogins = pullRequest.reviewRequests.flatMap((request) => (request.login ? [request.login] : []));
  const states = pullRequest.latestReviews
    .filter((review) => !/bot\b/.test(review.author.login))
    .map((review) => review.state);

  let decision: "approved" | "changes_requested" | null = null;
  if (pullRequest.reviewDecision === "CHANGES_REQUESTED" || states.includes("CHANGES_REQUESTED")) {
    decision = "changes_requested";
  } else if (pullRequest.reviewDecision === "APPROVED" || (!pendingLogins.length && states.includes("APPROVED"))) {
    decision = "approved";
  }

  let waitingOn: "you" | "others" | null = null;
  if (pendingLogins.includes(login)) {
    waitingOn = "you";
  } else if (pendingLogins.length) {
    waitingOn = "others";
  }

  return { decision: decision, waitingOn: waitingOn, commented: states.includes("COMMENTED") };
}
