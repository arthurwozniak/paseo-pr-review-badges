Shows who opened the pull request of each workspace and where its review stands, on the line under the workspace title in the sidebar.

Two badges are added, and each can be hidden in the sidebar's Show menu:

- **PR author**: the GitHub login of the pull request author.
- **Review state**: Approved, Changes requested, Waiting on you, Waiting for others or Commented. When a decision exists and your review is still requested, both are shown, for example "Approved · waiting on you".

A workspace is matched to an open pull request by its current branch and the GitHub owner of the remote that branch pushes to. Workspaces without an open pull request show no badges.

## Setup

The daemon machine needs `git` and the GitHub CLI (`gh`) signed in with `gh auth login`. The plugin requires Paseo 0.21.3 or later.

## Data and limits

The plugin runs `gh pr list` once a minute per repository and `gh api user` to find your login. Nothing is sent anywhere else.

- Only github.com is supported.
- Up to 200 open pull requests per repository are checked.
- Review requests to teams are not counted as waiting on you.
- Reviews from accounts whose login ends in "bot" are ignored.
- In a repository with several remotes, `gh` may need `gh repo set-default`.
