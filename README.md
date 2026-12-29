# AI SDLC framework

[![CI](https://github.com/ram2228/ai-sdlc-framework/actions/workflows/ci.yml/badge.svg)](https://github.com/ram2228/ai-sdlc-framework/actions/workflows/ci.yml)

A delivery process where AI writes the code, automated checks test it, a different AI reviews it, and a person decides at four gates. Only small, low-risk changes can merge on two reviews by the same AI family. By [PermiesIntelli](https://www.permiesintelli.com).

**Status: early.** The framework is being built and tested in the open. It has not delivered a production system yet.

```mermaid
flowchart LR
  A[Owner approves scope] --> B[Claude writes a patch]
  B --> C[Pull request]
  C --> D[Automated checks]
  D -->|fail, max 3 tries| B
  D --> E[AI review]
  E -->|revise| B
  E --> F{High risk?}
  F -->|yes| G[Owner decides]
  F -->|no| H[Automatic merge]
  G --> H
```

- [How work flows, and the four gates](docs/DELIVERY-PROCESS.md)
- [Risk levels, review rules and known limits](docs/REVIEW-SECURITY-STANDARD.md)
- [Rules Claude works under](CLAUDE.md)
- `policy/`: the approval rules as tested code
- `sample-app/`: a small Java, React and PostgreSQL app the process is tested on

## Run the sample app
You need Docker.

```sh
cd sample-app
export DB_PASSWORD=choose-one   # PowerShell: $env:DB_PASSWORD = "choose-one"
docker compose up --build --wait
```

Open http://localhost:8088.

## Use it in your own repository
1. Copy `.github/`, `policy/`, `docs/` and `CLAUDE.md`.
2. Put your numeric GitHub user ID in `policy/config.json` (`ownerId`).
3. Create an environment called `claude` that only `main` can use. Run `claude setup-token` and save the result there as the secret `CLAUDE_CODE_OAUTH_TOKEN`.
4. In Settings → Actions → General, allow GitHub Actions to create pull requests.
5. Create the labels `story`, `in-progress` and `needs-human`.
6. Add a rule for `main` that requires a pull request, the CI jobs and `policy/merge-allowed`.
7. Change the CI jobs to match your project.
