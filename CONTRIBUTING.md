# Contributing to AI Roleplay

Thank you for your interest in contributing! This document outlines the workflow for contributing to this project.

## Branching Strategy

We use **GitHub Flow**. All work must be done in a dedicated branch:

| Type     | Pattern               | Example                      |
| -------- | --------------------- | ---------------------------- |
| Feature  | `feat/<issue>-<desc>` | `feat/5-webrtc-realtime-mvp` |
| Bug fix  | `fix/<issue>-<desc>`  | `fix/12-cors-error`          |
| Refactor | `refactor/<desc>`     | `refactor/service-layer`     |
| Chore    | `chore/<desc>`        | `chore/update-deps`          |
| Docs     | `docs/<desc>`         | `docs/api-reference`         |

The `main` branch is protected. **Never push directly to `main`.**

## Commit Messages

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <subject>
```

**Types:** `feat`, `fix`, `refactor`, `chore`, `docs`, `style`, `test`, `ci`

**Scopes:** `api`, `web`, `db`, `config`, `deps`

**Examples:**

```
feat(api): add POST /roleplay/start endpoint
fix(web): correct WebRTC SDP offer handling
refactor(api): extract service layer from routes
chore(deps): update elysia to v1.5
```

## Development Setup

1. Install [Bun](https://bun.sh/) and [Docker](https://docs.docker.com/get-docker/)
2. Clone the repo and run `bun install`
3. Copy `.env.example` files:
   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```
4. Start the database: `docker compose up -d`
5. Run migrations: `bun --filter @roleplayai/api db:push`
6. Start dev servers:
   - Backend: `bun --filter @roleplayai/api dev`
   - Frontend: `bun --filter @roleplayai/web dev`

## Code Quality

Before pushing, ensure your code passes all checks:

```bash
bun run typecheck   # TypeScript checks
bun run lint        # ESLint
bun run format      # Prettier formatting
```

## Pull Request Process

1. Create a branch from `main` following the naming convention above.
2. Make your changes with granular, well-described commits.
3. Push your branch and open a PR using the PR template.
4. Ensure all CI checks pass.
5. Request a review before merging.
