#!/bin/bash
# Generate Flyway migrations lockfile
# This script creates a deterministic hash of all migration files

set -e

MIGRATIONS_DIR="api/src/main/resources/db/migration"
LOCK_FILE=".github/migrations.lock"

if [ ! -d "$MIGRATIONS_DIR" ]; then
    echo "❌ ERROR: Migrations directory not found: $MIGRATIONS_DIR"
    exit 1
fi

echo "# Flyway Migrations Lock File" > "$LOCK_FILE"
echo "# Generated: $(date -u +"%Y-%m-%dT%H:%M:%SZ")" >> "$LOCK_FILE"
echo "# DO NOT EDIT - This file is auto-generated" >> "$LOCK_FILE"
echo "#" >> "$LOCK_FILE"
echo "# Format: <sha256>  <filename>" >> "$LOCK_FILE"
echo "" >> "$LOCK_FILE"

# Generate deterministic hashes (sorted by filename)
find "$MIGRATIONS_DIR" -name "*.sql" -type f | sort | while read -r file; do
    filename=$(basename "$file")
    hash=$(shasum -a 256 "$file" | cut -d' ' -f1)
    echo "$hash  $filename" >> "$LOCK_FILE"
done

echo "✅ Generated migrations lock file: $LOCK_FILE"
echo "   Locked $(grep -c "\.sql" "$LOCK_FILE" || echo 0) migration(s)"
