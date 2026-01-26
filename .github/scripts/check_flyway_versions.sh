#!/bin/bash
# Check Flyway migration version validity
# FAILS on duplicate versions or invalid format

set -e

MIGRATIONS_DIR="api/src/main/resources/db/migration"

echo "🔍 Checking Flyway migration versions..."

if [ ! -d "$MIGRATIONS_DIR" ]; then
    echo "❌ ERROR: Migrations directory not found: $MIGRATIONS_DIR"
    exit 1
fi

FAILED=0
VERSIONS_FILE=$(mktemp)

# Collect all versions
for file in "$MIGRATIONS_DIR"/*.sql; do
    [ -e "$file" ] || continue
    
    filename=$(basename "$file")
    
    # Check filename format: V<number>__description.sql or V<number>_<number>__description.sql
    if ! echo "$filename" | grep -qE '^V[0-9]+(_[0-9]+)?__.*\.sql$'; then
        echo ""
        echo "❌ GATE FAILED: Invalid migration filename format."
        echo "   File: $filename"
        echo "   Expected: V<NUMBER>__description.sql"
        echo "   Example: V15__add_new_feature.sql"
        echo ""
        FAILED=1
        continue
    fi
    
    # Extract version number
    version=$(echo "$filename" | sed -E 's/^V([0-9]+(_[0-9]+)?)__.*/\1/')
    echo "$version $filename" >> "$VERSIONS_FILE"
done

# Check for duplicates
if [ -f "$VERSIONS_FILE" ]; then
    duplicates=$(cut -d' ' -f1 "$VERSIONS_FILE" | sort | uniq -d)
    
    if [ -n "$duplicates" ]; then
        for dup in $duplicates; do
            echo ""
            echo "❌ GATE FAILED: Duplicate Flyway version detected."
            echo "   Version: $dup"
            echo "   Files:"
            grep "^$dup " "$VERSIONS_FILE" | while read -r line; do
                echo "     - $(echo "$line" | cut -d' ' -f2)"
            done
            echo ""
            echo "   Action: Rename to use unique, increasing version numbers."
            echo ""
        done
        FAILED=1
    fi
    
    count=$(wc -l < "$VERSIONS_FILE" | tr -d ' ')
    echo "   Found $count migration(s)"
fi

rm -f "$VERSIONS_FILE"

if [ $FAILED -eq 1 ]; then
    echo "❌ Flyway version check FAILED"
    exit 1
fi

echo "✅ All Flyway versions are valid"
