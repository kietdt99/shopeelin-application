# Release and environment process

## Environment mapping

| Environment | Git source | Frontend host | Backend |
|---|---|---|---|
| Local | Personal `feature/...` or `test/...` branch | Vite at `localhost` | Local Supabase through Docker |
| Preview/Staging | Any non-production branch, including `main` and `release/vX.Y.Z` | Vercel Preview | Supabase Staging, through Vercel Preview variables |
| Production | `release/production` only | Vercel Production | Supabase Production, through Vercel Production variables |

Vercel Preview is a deployment environment, not a separate Vercel project. Preview deployments use only the staging Supabase URL and publishable key. The production branch setting must be `release/production`; until the customer changes that setting, Vercel still treats `main` as Production. Do not switch it if doing so would deploy before customer review and authorization.

Supabase GitHub integrations are disconnected. Git branches do not automatically apply database migrations. Apply and verify changes against Staging first using the approved migration/SQL process, then handle Production separately under its release authorization and data-safety gates.

GitHub Pages is a legacy fallback. Its workflow is manual-only and can deploy only from `release/production`; candidate branches must never publish to Pages.

## Targeted Staging gate

Staging is for evidence that depends on hosted infrastructure or configuration. It is not a second full Local/CI test pass. Local development and the required CI suite remain responsible for application behavior, business rules, responsive layouts, accessibility, and regression coverage. Do not repeat those checks on Staging unless the change affects how the hosted environment runs them or CI leaves a specific risk unresolved.

Run only the Staging checks relevant to the release diff:

| Change or release condition | Staging evidence |
|---|---|
| Every release candidate | Confirm the exact candidate commit is deployed; app boot, static assets, SPA fallback/direct routes, and one representative sign-in work on the hosted Preview. |
| Auth, roles, RLS, or session routing changed | Sign in as each affected role; verify allowed routes/actions and at least one denied cross-role or cross-user access path. |
| Database schema or migration changed | Verify the intended migration is applied to the correct Staging project; check affected data and authorization invariants. A Local migration test does not prove the hosted migration ran. |
| OAuth, email/send, Edge Functions, Cron, Storage, or another external integration changed | Exercise only the affected integration with Staging credentials/configuration and verify its observable result. |
| No hosted behavior/configuration changed | Do not rerun the full product flow on Staging. Record the gate as not applicable with the reason. |

Before testing, map each changed area to one row above. Save the commit SHA, Preview URL, checks actually run, results, and any not-applicable reason in release evidence. If a check fails, investigate that hosted boundary; do not respond by rerunning unrelated screens or weakening Local/CI coverage. Never use Production credentials or data to fill a Staging gap.

## Branch and release flow

For the current v2.0.0 candidate, use the customer-approved Local-first gate: keep the candidate in its isolated local worktree, let the customer manually review Local against Docker Supabase, and do not push the candidate to GitHub while that review is pending. Any code/UI edits after acceptance reopen Local review for the updated candidate. After explicit Local acceptance, publish the branch to obtain its Vercel Preview against Supabase Staging and continue the hosted checks below. This sequencing keeps an unreviewed candidate out of Staging without changing the established branch promotion policy.

The Sen Vườn redesign is versioned as **v2.0.0** under the customer-approved `v[Major].[Minor].[Patch]` policy. Keep the old `release/v0.2.1` pointer unchanged; do not reuse or force-update it. Create `release/v2.0.0` from the accepted, tested `main` tree only after the versioned candidate passes the applicable checks. For a qualifying Production P0/P1 issue, use `docs/production-hotfix-process.md` from the exact deployed commit and choose a patch version that does not collide with the pending major release.

1. Develop on one personal `feature/...` branch. Test-only changes use `test/...`.
2. Open a pull request into `main`. The required `build-and-e2e` check runs the full E2E suite for this PR. Merge only after it passes.
3. When the version scope is complete, create `release/vX.Y.Z` at the exact `main` commit selected for release. This is a version snapshot/candidate; do not add or amend code on it.
4. Open a pull request from `release/vX.Y.Z` to `release/production`. Do not run full E2E again at either branch-promotion step. The candidate must be the unchanged, already-tested `main` tree, and its source PRs into `main` must have passed `build-and-e2e`.
5. Merge into protected `release/production` only after candidate review and explicit customer authorization for Production. Vercel automatically creates the Production deployment from that branch.
6. After the deployment and authorized smoke check pass, create tag `vX.Y.Z` at the deployed commit and record the deployment evidence.

The full E2E check is attached to the feature PR's tested merge result. Promotion does not change application code, so the branch name alone is not a reason to repeat the suite. If a candidate needs a code change, make that change through a new personal-branch PR into `main`, pass full E2E there, then recreate the candidate from the accepted `main` commit. Never patch a candidate or `release/production` directly.

Keep `release/production` protected against direct pushes, force-pushes, and deletion. Require pull requests and conversation resolution. The single maintainer may merge without a second approval after checking the passing source PR evidence and confirming that the candidate contains no untested changes.

## Rollback

Use Vercel's prior successful Production deployment or promote the prior reviewed commit on `release/production`. Keep version candidate branches and tags as immutable evidence. Do not revert database changes by restoring a whole Supabase project; database recovery is a separate reviewed action.
