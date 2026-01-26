#!/bin/bash
# Check Flyway migrations immutability
# FAILS if any locked migration has been modified

set -e

MIGRATIONS_DIR="api/src/main/resources/db/migration"
LOCK_FILE=".github/migrations.lock"

echo "🔍 Checking Flyway migration immutability..."

if [ ! -f "$LOCK_FILE" ]; then
    echo "⚠️  WARNING: No migrations lock file found at $LOCK_FILE"
    echo "   Run: .github/scripts/generate_migrations_lock.sh to create one"
    echo "   Skipping immutability check for now..."
    exit 0
fi

FAILED=0

# Read each locked migration and verify
while IFS= read -r line; do
    # Skip comments and empty lines
    [[ "$line" =~ ^#.*$ ]] && continue
    [[ -z "$line" ]] && continue
    
    locked_hash=$(echo "$line" | cut -d' ' -f1)
    filename=$(echo "$line" | cut -d' ' -f3)
    
    filepath="$MIGRATIONS_DIR/$filename"
    
    if [ ! -f "$filepath" ]; then
        echo "⚠️  WARNING: Locked migration missing: $filename"
        continue
    fi
    
    current_hash=$(shasum -a 256 "$filepath" | cut -d' ' -f1)
    
    if [ "$locked_hash" != "$current_hash" ]; then
        echo ""
        echo "❌ GATE FAILED: Flyway migration modified after being locked."
        echo "   File: $filename"
        echo "   Expected hash: $locked_hash"
        echo "   Current hash:  $current_hash"
        echo ""
        echo "   Action: Create a new migration (V16+) instead of editing existing ones."
        echo "           Locked migrations are IMMUTABLE in production."
        echo ""
        FAILED=1
    fi
done < "$LOCK_FILE"

if [ $FAILED -eq 1 ]; then
    echo "❌ Migration immutability check FAILED"
    exit 1
fi

echo "✅ All locked migrations are immutable"
