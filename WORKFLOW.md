# TradeDecide Code Workflow

## Branch Strategy
- **main** — Production branch. Protected.
- **feature/*** — Feature branches for new work.

## Process
1. Create a feature branch from main
2. Make changes and commit
3. Push the branch and create a PR to main
4. The team lead reviews and merges via `gh pr merge --squash`

## Conventions
- Backend code in `tradedecide-api/`
- Frontend code in `tradedecide-frontend/`