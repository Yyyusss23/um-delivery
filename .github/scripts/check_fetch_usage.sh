#!/bin/bash
# Check fetch usage in authenticated routes
# FAILS if raw fetch() is used instead of apiClient

set -e

FRONTEND_DIR="web/um-delivery-web/src"

echo "🔍 Checking fetch usage in authenticated routes..."

if [ ! -d "$FRONTEND_DIR" ]; then
    echo "⚠️  WARNING: Frontend directory not found: $FRONTEND_DIR"
    exit 0
fi

FAILED=0

# Protected route directories (require authentication)
PROTECTED_DIRS=(
    "$FRONTEND_DIR/app/(admin)"
    "$FRONTEND_DIR/app/(driver)"
    "$FRONTEND_DIR/app/(sender)"
    "$FRONTEND_DIR/components/layout"
)

for dir in "${PROTECTED_DIRS[@]}"; do
    [ -d "$dir" ] || continue
    
    # Find raw fetch() calls - must be "fetch(" not "refetch(" or "prefetch(" etc
    # Use word boundary to match only standalone "fetch"
    results=$(grep -rn --include="*.tsx" --include="*.ts" -E '\bfetch\s*\(' "$dir" 2>/dev/null | \
              grep -v "// ci-ignore" | \
              grep -v "prefetch" | \
              grep -v "refetch" | \
              grep -v "useFetch" || true)
    
    if [ -n "$results" ]; then
        while IFS= read -r line; do
            [ -z "$line" ] && continue
            
            # Skip API client implementation files
            if echo "$line" | grep -qE "lib/api|apiClient"; then
                continue
            fi
            
            # Skip import statements
            if echo "$line" | grep -qE "^\s*(import|from)\s"; then
                continue
            fi
            
            # Skip type definitions
            if echo "$line" | grep -qE "(type|interface)\s.*fetch"; then
                continue
            fi
            
            file=$(echo "$line" | cut -d: -f1)
            linenum=$(echo "$line" | cut -d: -f2)
            code=$(echo "$line" | cut -d: -f3-)
            
            echo ""
            echo "❌ GATE FAILED: Raw fetch() used in authenticated route."
            echo "   File: $file:$linenum"
            echo "   Code: $code"
            echo ""
            echo "   Action: Use apiClient.get() or apiClient.post() instead."
            echo "   Reason: apiClient automatically includes JWT token."
            echo ""
            FAILED=1
        done <<< "$results"
    fi
done

if [ $FAILED -eq 1 ]; then
    echo "❌ Fetch usage check FAILED"
    echo ""
    echo "   To suppress false positives, add '// ci-ignore' to the line"
    exit 1
fi

echo "✅ Fetch usage check passed (all authenticated routes use apiClient)"
