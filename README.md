# PR review badges for Paseo

A [Paseo](https://paseo.sh) plugin that shows the pull request author and its review state on each workspace row in the sidebar.

- **PR author**: `@login` of the pull request author.
- **Review state**: Approved, Changes requested, Waiting on you, Waiting for others or Commented. A decision and a pending request for your review are shown together, for example "Approved · waiting on you".

Each badge can be hidden in the sidebar's **Show** menu.

## Requirements

- Paseo 0.21.3 or later, with plugins enabled (Settings > Plugins).
- `git` and the [GitHub CLI](https://cli.github.com) on the daemon machine, signed in with `gh auth login`.

## Install

```bash
paseo plugin add git:arthurwozniak/paseo-pr-review-badges
```

## How it works

The server part runs on the daemon. For each workspace it reads the current branch and the remote that branch pushes to, then looks the branch up in `gh pr list` for that repository. Pull request lists are cached for 60 seconds per repository, and worktrees of one repository share the cache. Your login comes from `gh api user`.

## Limits

- Only github.com is supported.
- Up to 200 open pull requests per repository are checked.
- Review requests to teams are not counted as waiting on you.
- Reviews from accounts whose login ends in "bot" are ignored.
- In a repository with several remotes, `gh` may need `gh repo set-default`.

## Development

```bash
npm install
npm run typecheck
paseo plugin install "$PWD"
paseo plugin reload pr-review-badges
paseo plugin logs pr-review-badges
```

## License

MIT
