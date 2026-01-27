#!/bin/bash
set -e

# Usage: ./check_gh_ci_status.sh <commit_sha>
# Env: GITHUB_TOKEN (required)

COMMIT_SHA=$1
REPO_OWNER="penrune"
REPO_NAME="um-delivery"

if [[ -z "$COMMIT_SHA" ]]; then
  echo "Usage: $0 <commit_sha>"
  exit 1
fi

if [[ -z "$GITHUB_TOKEN" ]]; then
  echo "Error: GITHUB_TOKEN environment variable is required."
  exit 1
fi

echo "🔍 Checking CI status for commit $COMMIT_SHA..."

# Fetch check runs with proper headers (using Accept header for API v3)
RESPONSE=$(curl -s -H "Authorization: token $GITHUB_TOKEN" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/repos/$REPO_OWNER/$REPO_NAME/commits/$COMMIT_SHA/check-runs")

# 1. Check for API errors or empty response
if [[ -z "$RESPONSE" ]] || echo "$RESPONSE" | grep -q '"message": "Not Found"'; then
  echo "❌ Error: Could not fetch check runs or commit not found."
  exit 1
fi

if echo "$RESPONSE" | grep -q '"message": "Bad credentials"'; then
  echo "❌ Error: Bad credentials. Check GITHUB_TOKEN."
  exit 1
fi

# 2. Parse JSON with Python for reliable status checking
# Logic: ALL check runs must be 'completed' and 'success'. If any are failing or running, exit 1.
# Also ensure we found at least one check run to avoid false positives on fresh commits with no CI.

PYTHON_SCRIPT="
import sys, json

try:
    data = json.load(sys.stdin)
    runs = data.get('check_runs', [])
    if not runs:
        print('NO_CHECKS')
        sys.exit(1) # Fail closed if no checks found

    # Helper to parse time if needed, or just iterate
    # GitHub check_runs are usually sorted or can be filtered.
    # We need the LATEST run for each job name.
    
    latest = {}
    for r in runs:
        name = r.get('name', '')
        if not name:
            continue
        # Pick the latest run based on completed_at (preferred) or started_at
        cur_time = r.get('completed_at') or r.get('started_at') or ''
        
        if name not in latest:
            latest[name] = r
        else:
            prev_r = latest[name]
            prev_time = prev_r.get('completed_at') or prev_r.get('started_at') or ''
            if cur_time > prev_time:
                latest[name] = r

    # Define REQUIRED jobs (Exact names from workflow)
    REQUIRED = [
      '🛡️ Policy Gate',
      '🗄️ Flyway Check',
      '☕ Backend Verify',
      '⚛️ Frontend Verify',
      '🎭 E2E Playwright'
    ]

    missing = [n for n in REQUIRED if n not in latest]
    
    # Fail if any required job is missing entirely
    if missing:
        print(f'MISSING_REQUIRED: {missing}')
        sys.exit(1)

    bad = []
    running = []
    
    for n in REQUIRED:
        r = latest[n]
        status = r.get('status')
        concl = r.get('conclusion')
        
        if status in ('in_progress', 'queued'):
            running.append(n)
        elif status != 'completed' or concl != 'success':
            # It's finished but not success (failure, timed_out, skipped, etc.)
            bad.append(f'{n} (conclusion={concl})')

    if running:
        print(f'IN_PROGRESS: {running}')
        sys.exit(1)

    if bad:
        print(f'NOT_SUCCESS: {bad}')
        sys.exit(1)

    print(f'SUCCESS: Verified {len(REQUIRED)} required checks.')

except Exception as e:
    print(f'ERROR_JSON: {e}')
    sys.exit(1)
"

RESULT=$(echo "$RESPONSE" | python3 -c "$PYTHON_SCRIPT")
EXIT_CODE=$?

if [[ $EXIT_CODE -ne 0 ]]; then
    if [[ "$RESULT" == *"IN_PROGRESS"* ]]; then
        echo "⏳ CI Gate is running: $RESULT"
    elif [[ "$RESULT" == *"NOT_SUCCESS"* ]]; then
        echo "❌ CI Gate not green: $RESULT"
    elif [[ "$RESULT" == *"MISSING_REQUIRED"* ]]; then
        echo "❌ Missing required checks: $RESULT"
    elif [[ "$RESULT" == *"NO_CHECKS"* ]]; then
        echo "❌ No check runs found. CI might not have started."
    else
        echo "❌ Error verifying CI status: $RESULT"
    fi
    exit 1
fi

echo "✅ CI Gate Passed. All checks green."
exit 0
