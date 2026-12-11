# Contributing to Glamora

Thanks for helping build Glamora. This guide keeps issues, branches and pull requests consistent so that anyone on the team can pick up any piece of work.

## Ground rules

- Write everything on GitHub (issues, PRs, commits, comments) in **English**.
- Every change starts with an **issue**. Link it in the PR with `Closes #<number>`.
- One PR should do one thing. Prefer several small PRs over one large one.
- Never commit secrets. `.env*` files are ignored; only `.env.example` is tracked.
- Be respectful. See the [Code of Conduct](CODE_OF_CONDUCT.md).

## Workflow

1. Pick or open an issue. Use the issue templates.
2. Create a branch from `main`:
   - `feature/<short-name>-<issue>` for new features
   - `fix/<short-name>-<issue>` for bug fixes
   - `chore/<short-name>-<issue>` for tooling, docs and refactors
3. Commit in small steps using [Conventional Commits](https://www.conventionalcommits.org/):
   `feat: add dark mode toggle`, `fix: handle expired reset link`, `docs: update setup guide`.
4. Run the checks locally (below) and make sure they pass.
5. Open a pull request using the template. Fill in *What changed* and *How to test*.
6. Address review comments with new commits. Do not force-push over a reviewer's comments.
7. A PR is merged when CI is green and it has at least one approval **or** the author has waited 48 hours after requesting review with no objections. Prefer squash merge.

## Run the project locally

See [SETUP.md](SETUP.md) for the full guide. In short:

```bash
npm install
npx supabase start     # local database, auth and demo data (needs Docker)
npm run dev            # http://localhost:3000
```

## Checks before you push

```bash
npm run typecheck
npm run lint
npm run build
```

## Code style

- TypeScript everywhere; avoid `any`.
- Validate input on the server (zod schemas live in `packages/core`). Never trust the client.
- Keep user-facing text in English first; strings that appear on translated pages must go through the i18n dictionary once it exists.
- Database changes go in a new, timestamped file under `supabase/migrations/`. Never edit a migration that has already been merged.
- Every new table needs Row Level Security policies.
- Keep UI responsive (360px up), keyboard accessible and readable in light and dark themes.

## Reporting security problems

Do not open a public issue. Follow [SECURITY.md](SECURITY.md).
