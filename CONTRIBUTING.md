# Contributing

Thank you for contributing.

This repository is an experimental AI-generated project, so consistency and validation are important before merging changes.

## Development Setup

1. Copy `.env.example` to `.env`.
2. Start stack:
   - `powershell -ExecutionPolicy Bypass -File .\scripts\start-fullstack.ps1`
3. Verify services:
   - Frontend: http://localhost:3000
   - Backend: http://localhost:5000

## Branch And Commit Recommendations

- Use short feature/fix branches:
  - `feature/profile-gallery`
  - `fix/notifications-badge`
- Keep commits focused and atomic.
- Write commit messages in imperative mood.

## Before Opening A Pull Request

Run these checks locally:

1. `dotnet build .\backend\SocialNetwork.sln`
2. `dotnet test .\backend\SocialNetwork.sln --nologo`
3. If frontend was changed:
   - `cd .\frontend`
   - `npm run lint`
   - `npm run build`

Optional full check:

- `powershell -ExecutionPolicy Bypass -File .\scripts\test-full-integration.ps1`

## Pull Request Checklist

- Describe what changed and why.
- Include test evidence (command output summary or screenshots).
- Mention any breaking changes.
- Update README or QUICK_REFERENCE if commands/behavior changed.

## Security And Secrets

- Never commit real secrets.
- Keep `.env` local only.
- Use `.env.example` for documented defaults/placeholders.

## AI Disclosure

The project was created as an AI-driven experiment.
When submitting substantial changes, document manual validation steps in the PR description.
