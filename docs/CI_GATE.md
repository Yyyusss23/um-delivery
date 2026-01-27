# CI Gate & Flyway Policy

## Plan Limitation: Private Repo without Rulesets
This repository is on a plan where GitHub Branch Protection Rules (Rulesets) are **not enforced**. 
This means we cannot physically block direct pushes to `main` via GitHub settings.

**We enforce this via CI Policy instead:**
A new `policy` job runs first in the pipeline. It will **fail the build** if:
1. A push to `main` is detected that is NOT a merge commit (Direct Push).
2. Historical migrations (V1-V15) are modified.

---

## Operational Policy

1.  **NO DIRECT PUSHES TO `main`**
    *   All changes must go through a Pull Request.
    *   CI must be Green (Passing) before merging.
    *   **Allowed Merge Methods:**
        *   ✅ **Squash and Merge** (Recommended: keeps history linear).
        *   ✅ **Merge Commit** (Standard).
        *   ❌ **Rebase and Merge** (Avoid: rewrites history in a way that triggers anti-push protection).

2.  **Migration Immutability**
    *   **NEVER EDIT APPLIED MIGRATIONS (V1-V15).**
    *   If a fix is needed, create `V16__fix_issue.sql`.
    *   Emergency repair (`flyway repair`) requires Lead approval.

3.  **Deploy Safety (Main Only)**
    *   **Production:** Deploys are triggered **ONLY** from the `main` branch.
    *   **Previews:** Vercel Previews allowed for PRs.
    *   **CI Enforcement:** While GitHub won't physically block the button on this plan, treat a Red CI as a hard stop.

---

## Deployment Configuration

Since GitHub Rulesets are not enforced on this plan, use the hosting providers to enforce the gate:

### 1. Render (Backend) - "Main Only + CI Green"
**Enforcement Level:** High (Native Support)

*   **Service Settings** -> **Build & Deploy**:
    *   **Branch**: Set to `main` (Strict).
    *   **Auto-Deploy**: `Yes`
*   **Wait for CI** (Critical):
    *   Enable **"Wait for CI to pass before deploying"** in Render settings.
    *   This ensures Render pauses the deploy until the "CI Gate" workflow on GitHub checks out green.
    *   *If this feature is unavailable on your tier:* Use `scripts/deploy/check_gh_ci_status.sh` as a pre-build step (requires `GITHUB_TOKEN`).

### 2. Vercel (Frontend) - "Production Main Only"
**Enforcement Level:** High (Native Support)

*   **Project Settings** -> **Git**:
    *   **Production Branch**: `main`.
*   **Deployment Protection**:
    *   Vercel automatically waits for GitHub Checks if "Git Checks" are enabled in the Vercel project integration settings.
    *   Ensure "CI Gate" is not blocking the "Vercel" check, but Vercel shouldn't deploy if the commit status is red.
*   **Preview Deployments**:
    *   Allowed for PRs (feature branches).
    *   **Security Note:** Ensure checks run on previews, but do not expose production secrets to untrusted PRs.


---

## Required CI Checks (Best Effort)
Although GitHub won't block the button, do not merge unless these pass:
*   `🛡️ Policy Gate`
*   `🗄️ Flyway Check`
*   `☕ Backend Verify`
*   `⚛️ Frontend Verify`
*   `🎭 E2E Playwright`

_Note: All checks (including E2E) are now enforcing._
