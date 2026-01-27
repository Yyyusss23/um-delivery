#!/bin/bash
set -e

# Configuration
MIGRATION_DIR="api/src/main/resources/db/migration"
PROTECTED_PATTERN="V[1-15]__.*\.sql"

echo "🔍 Checking for modifications to protected migrations (V1-V15)..."

# Determine diff range based on event context
DIFF_CMD=""

if [[ -n "$GITHUB_BASE_REF" ]]; then
    # Pull Request Context
    # We must fetch the target branch to diff against it
    echo "ℹ️  Context: Pull Request (Base: $GITHUB_BASE_REF)"
    
    # Try fetching origin/base if not present
    if ! git rev-parse --verify "origin/$GITHUB_BASE_REF" >/dev/null 2>&1; then
        echo "🔄 Fetching origin/$GITHUB_BASE_REF..."
        git fetch origin "$GITHUB_BASE_REF" --depth=1 || echo "⚠️  Fetch warning (proceeding)"
    fi

    DIFF_CMD="git diff --name-only origin/$GITHUB_BASE_REF...HEAD"
    
elif [[ -n "$GITHUB_EVENT_BEFORE" && -n "$GITHUB_SHA" && "$GITHUB_EVENT_BEFORE" != "0000000000000000000000000000000000000000" ]]; then
    # Push Event with verified range
    echo "ℹ️  Context: Push (Range: $GITHUB_EVENT_BEFORE..$GITHUB_SHA)"
    DIFF_CMD="git diff --name-only $GITHUB_EVENT_BEFORE..$GITHUB_SHA"
    
else
    # Fallback: Local or simple push (HEAD~1)
    echo "ℹ️  Context: Local / Fallback (Checking last commit)"
    DIFF_CMD="git diff --name-only HEAD~1..HEAD"
fi

echo "📋 Executing: $DIFF_CMD"
CHANGED_FILES=$($DIFF_CMD)

# Critical: If diff command failed or returned nothing, verify carefully.
# But empty output is valid if no files changed.

if [[ -z "$CHANGED_FILES" ]]; then
    echo "✅ No files changed in this range (or empty diff)."
else
    echo "📂 Changed files detected:"
    echo "$CHANGED_FILES" | sed 's/^/  - /'
fi

VIOLATIONS=""
for file in $CHANGED_FILES; do
    # Check if file is in migration dir
    if [[ "$file" == "$MIGRATION_DIR"/* ]]; then
        filename=$(basename "$file")
        # Check against V1-V15 pattern
        if [[ "$filename" =~ ^V([0-9]+)__.*\.sql$ ]]; then
            version="${BASH_REMATCH[1]}"
            version_num=$((10#$version)) # Parse as base-10
            
            if (( version_num <= 15 )); then
                VIOLATIONS="$VIOLATIONS\n- $file (V$version_num is PROTECTED)"
            fi
        fi
    fi
done

if [[ -n "$VIOLATIONS" ]]; then
    echo ""
    echo "❌ ERROR: The following historical migrations have been modified:"
    echo -e "$VIOLATIONS"
    echo ""
    echo "🚨 POLICY ENFORCEMENT 🚨"
    echo "Applied migrations (V1-V15) are IMMUTABLE. Modifying them breaks production checksums."
    echo "ACTION: Revert changes to these files. Create a NEW migration (e.g. V16+) to apply your fix."
    echo ""
    exit 1
fi

echo ""
echo "✅ No protected migrations modified."
exit 0
