# README and Release Actions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add user-facing documentation, PR data validation, and a manual/tag-driven GitHub Release pipeline that packages `Work/` as an installable ZIP, then protect `master` through pull requests without requiring self-approval.

**Architecture:** A dependency-free Node validator is shared by local checks and both workflows. A PowerShell packager uses .NET ZIP APIs so the same code runs locally and on GitHub-hosted runners. CI lands through a PR before branch protection is enabled; the release workflow never runs as part of implementation testing.

**Tech Stack:** Node 22 (`node:test`), PowerShell 7 + .NET `ZipArchive`, GitHub Actions, GitHub CLI.

**Spec:** `docs/superpowers/specs/2026-12-09-readme-release-actions-design.md`

## Global Constraints

- Do not alter translated data in `Work/` or the existing game release `HK_V281126_By_AI`.
- Do not include `tools/qa/open-items.json` in any commit.
- `validate.yml` runs on PR and pushes to `master`; its job name is exactly `validate`.
- `release.yml` runs only on `workflow_dispatch` or tags matching `HK_V*_By_AI`; release version must match `HK_V[0-9]{6}_By_AI`.
- ZIP contains only `Work/` content under one root folder `HK_Vddmmyy_By_AI/`, with forward-slash entry paths.
- No GitHub Release is created during implementation testing.
- `master` requires PR and the `validate` check, **no approving review**; block force-pushes/deletions and apply to admins only after `validate.yml` exists on `master`.

## Review Focus

- BOM/no-BOM and nested JSON must parse without reformatting source data — Task 1 tests both.
- Invalid JSON, missing `dataList`, and non-array `dataList` must fail with a file path — Task 1 tests each.
- `pending`/`in_progress` must block release but not normal PR validation — Task 1 tests the opt-in gate.
- ZIP entry names must use `/`, contain no `tools/` files, and start with `HK_Vddmmyy_By_AI/` — Task 2 inspects the archive.
- Enabling branch protection before `validate` exists would block PRs — Task 4 verifies workflow presence before applying settings and checks the final protection object.

---

### Task 1: Work validation and PR workflow

**Files:**
- Create: `tools/ci/validate-work.mjs`
- Create: `tools/ci/validate-work.test.mjs`
- Create: `.github/workflows/validate.yml`

**Interfaces:**
- CLI: `node tools/ci/validate-work.mjs [--work-dir <dir>] [--progress <file>] [--require-complete]`.
- Defaults: repository `Work/` and `tools/qa/progress.json`.
- Export for tests: `validateWork({ workDir, progressPath, requireComplete })` returns `{ files, jsonFiles, ttfFiles }`; throws an `Error` listing invalid paths.

- [ ] **Step 1: Write failing tests**

Create `validate-work.test.mjs` using `node:test` and `assert` with temp directories:
- valid: one BOM JSON with nested `dataList`, one no-BOM JSON, two TTF placeholders.
- invalid JSON, missing `dataList`, and `dataList` not an array: each must fail and include the file name.
- progress `{pending:0,in_progress:0}` passes with `requireComplete`; `{pending:1,in_progress:0}` and `{pending:0,in_progress:1}` fail.

Run: `node --test tools/ci/validate-work.test.mjs`
Expected: FAIL because `validate-work.mjs` does not exist.

- [ ] **Step 2: Implement the validator**

Implement `validateWork` and the CLI. Recursively inspect only `.json` under `Work/`; require each root to be a non-array object with `dataList` as an array. Count JSON/TTF files without rewriting them. Apply the completion gate only when `requireComplete` is true.

Run: `node --test tools/ci/validate-work.test.mjs`
Expected: all tests PASS.

- [ ] **Step 3: Add `validate.yml`**

Use `pull_request` and `push.branches: [master]`, `contents: read`, Node 22, checkout, then `node tools/ci/validate-work.mjs`. Job name is `validate`.

Verify locally: `node tools/ci/validate-work.mjs`
Expected: reports at least 2.470 JSON and 2 TTF, exit code 0.

- [ ] **Step 4: Check workflow syntax and commit**

Run: `npx --yes prettier --check .github/workflows/validate.yml tools/ci/validate-work.mjs tools/ci/validate-work.test.mjs`
Expected: syntax/format check PASS.

Commit: `feat: add Work data validation and PR checks`.

### Task 2: Release packager and workflow

**Files:**
- Create: `tools/ci/package-release.ps1`
- Create: `tools/ci/package-release.test.ps1`
- Create: `.github/workflows/release.yml`

**Interfaces:**
- Local: `pwsh tools/ci/package-release.ps1 -Version <HK_Vddmmyy_By_AI> -OutFile <zip-path>`.
- Workflow input `version` is optional; blank input computes `HK_V<UTC-ddMMyy>_By_AI`.
- Release archive layout: `<version>/<relative-path-from-Work>`.

- [ ] **Step 1: Write the failing packaging test**

Create a temporary `Work/` containing one nested JSON and two TTF placeholders. Invoke the packager with `HK_V091226_By_AI`, open the ZIP using .NET and assert:
- all three entries begin with `HK_V091226_By_AI/`;
- entry paths contain `/`, not `\`;
- no entry starts with `tools/` or `.git/`;
- an invalid version is rejected.

Run: `pwsh tools/ci/package-release.test.ps1`
Expected: FAIL because `package-release.ps1` does not exist.

- [ ] **Step 2: Implement the packager**

Use `System.IO.Compression.ZipArchive` and `CreateEntryFromFile`, sorting input files and using `/` in entry names. Do not include anything outside `Work/`.

Run: `pwsh tools/ci/package-release.test.ps1`
Expected: PASS.

- [ ] **Step 3: Add `release.yml`**

Use `contents: write` only for this workflow, a concurrency group keyed by version, checkout, Node 22, PowerShell 7, version validation, `node tools/ci/validate-work.mjs --require-complete`, packaging, and `softprops/action-gh-release@v2` with the ZIP. Include commit SHA, file count, and install instructions in the release body. Do not add automatic push triggers outside `workflow_dispatch` and `tags: ['HK_V*_By_AI']`.

Verify the packaging command on the real data into the system temp directory and inspect the archive count; do not run the GitHub Release action itself.

- [ ] **Step 4: Check workflow syntax and commit**

Run: `npx --yes prettier --check .github/workflows/release.yml`
Expected: syntax/format check PASS.

Commit: `feat: add release packaging workflow`.

### Task 3: README and repository-facing documentation

**Files:**
- Create: `README.md`

**Interfaces:**
- README links to `.github/workflows/validate.yml`, `.github/workflows/release.yml`, and `AGENTS.md`.
- Installation instructs extracting the release under `LimbusCompany_Data/Lang/` and setting `config.json["lang"]` to the release folder name.

- [ ] **Step 1: Write the README**

Include badges, project summary/current content counts, requirements, download/install steps, ZIP layout, QA commands with `LIMBUS_EN/KR/JP`, PR contribution flow, and release instructions. Explain that `Work/` is the deliverable and no application build is required.

- [ ] **Step 2: Verify content and formatting**

Check required strings/sections with `Select-String`: `Releases`, `LimbusCompany_Data/Lang`, `config.json`, `workflow_dispatch`, `pending`, `AGENTS.md`.
Run: `npx --yes prettier --check README.md`
Expected: all required text present and check PASS.

- [ ] **Step 3: Commit**

Commit: `docs: add installation and contribution guide`.

### Task 4: PR rollout, About, and master protection

**Files:**
- No repository files; remote-only changes.

**Interfaces:**
- GitHub About description in Vietnamese and topics `limbus-company`, `vietnamese`, `localization`, `translation`, `game-localization`.
- Protection requires `validate`, allows zero approving reviews, blocks force-pushes/deletions, applies to admins.

- [ ] **Step 1: Push the implementation branch and open the PR**

Push `docs/release-pipeline`, create the PR against `master`, and wait for `validate` to pass. Do not create a release.

- [ ] **Step 2: Merge and confirm `validate.yml` is on master**

Merge the PR, update local `master` from origin, and confirm `.github/workflows/validate.yml` exists on `origin/master`.

- [ ] **Step 3: Update About and enable protection**

Update description/topics using `gh repo edit`. Apply branch protection with required status context `validate`, zero required approving reviews, `enforce_admins: true`, `allow_force_pushes: false`, and `allow_deletions: false`.

- [ ] **Step 4: Verify remote state**

Run `gh repo view --json description` and `gh api repos/HKStudio011/trans-limbus/branches/master/protection`.
Expected: About is updated; required checks contain `validate`; no approving review is required; force-pushes/deletions are blocked; `tools/qa/open-items.json` is absent from every implementation commit.
