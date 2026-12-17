# Deployment, environments and releases

## Preview (now)

GitHub Pages serves the `main` branch root at https://shakurdaye.github.io/the-garden/. No build step; any static host works. `.nojekyll` keeps Pages from processing files.

## Environments

| Environment | Purpose | Data |
|---|---|---|
| Development | Local work | Local Supabase or a dev project, fictional data only |
| QA | Test execution, retests | Own database, fictional test accounts |
| Staging | Release candidate, production-like | Own database; production data only if authorized **and** sanitized |
| Production | Members | Real data |

Each environment has its own database and its own `feature_flag_configs` rows. Set `APP_ENVIRONMENT` and the database setting `app.environment` to match. Admin pages always show the active environment.

The preview simulates all four; the Owner can switch which one the preview "runs as" in Feature Management.

## Branches and commits

- `main` is release-ready and deployed. Change it only through reviewed pull requests with passing CI.
- Branch names: `feature/issue-reporting`, `bugfix/amen-reaction-count`, `hotfix/registration-failure`, `refactor/issue-management`.
- Commit messages: `type(scope): summary [GRD-0001]`, e.g. `fix(issue-reporting): resolve duplicate submissions [GRD-0001]`.
- One concern per branch; no unrelated changes in a defect fix.
- Nothing is pushed, merged or deployed to Production without the Owner's approval. Never force-push or rewrite shared history.

## Release checklist

1. CI green on the pull request.
2. `CHANGELOG.md` updated (features, fixes, security, breaking, database and flag changes).
3. New migrations reviewed; destructive ones have a backup and rollback plan.
4. New or unverified features ship with their flag **off** in Production.
5. Merge; then confirm the Pages deploy (Actions → "pages build and deployment").
