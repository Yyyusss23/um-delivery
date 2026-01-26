#!/bin/bash
# Check frontend null safety
# FAILS if unsafe string operations are found on potentially null values

set -e

FRONTEND_DIR="web/um-delivery-web/src"

echo "🔍 Checking frontend null safety..."

if [ ! -d "$FRONTEND_DIR" ]; then
    echo "⚠️  WARNING: Frontend directory not found: $FRONTEND_DIR"
    exit 0
fi

FAILED=0

# Look for common unsafe patterns on object properties
# Pattern: something.property.charAt( without ?. before it
# We search for .<identifier>.charAt( where there's no ?. before the method

# Find all .charAt( usages
results=$(grep -rn --include="*.tsx" --include="*.ts" '\.charAt(' "$FRONTEND_DIR" 2>/dev/null | \
          grep -v "node_modules" | \
          grep -v "\.next" | \
          grep -v "// ci-ignore" || true)

if [ -n "$results" ]; then
    while IFS= read -r line; do
        [ -z "$line" ] && continue
        
        file=$(echo "$line" | cut -d: -f1)
        linenum=$(echo "$line" | cut -d: -f2)
        code=$(echo "$line" | cut -d: -f3-)
        
        # Check if the line already has optional chaining before .charAt
        # Pattern: ?.charAt( is safe
        if echo "$code" | grep -q '\?\.charAt('; then
            continue
        fi
        
        # String literals are safe: "string".charAt(
        if echo "$code" | grep -qE "\"[^\"]*\"\.charAt\(|'[^']*'\.charAt\("; then
            continue
        fi
        
        # Template literals are generally safe
        if echo "$code" | grep -qE "\`[^\`]*\`\.charAt\("; then
            continue
        fi
        
        echo ""
        echo "❌ GATE FAILED: Frontend assumes non-null legacy data."
        echo "   File: $file:$linenum"
        echo "   Pattern: .charAt("
        echo "   Code: $code"
        echo ""
        echo "   Action: Add optional chaining + fallback."
        echo "   Example: driver.name?.charAt(0) || '?'"
        echo ""
        FAILED=1
    done <<< "$results"
fi

if [ $FAILED -eq 1 ]; then
    echo "❌ Frontend null safety check FAILED"
    echo ""
    echo "   To suppress false positives, add '// ci-ignore' to the line"
    exit 1
fi

echo "✅ Frontend null safety check passed"
