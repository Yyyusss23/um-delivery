#!/bin/bash
set -e

# Configuration
DB_PORT=5434
DB_NAME=umdelivery_test
DB_USER=test
DB_PASS=test
JDBC_URL="jdbc:postgresql://localhost:$DB_PORT/$DB_NAME"

function start_db() {
    echo "Starting simple Postgres Docker container on port $DB_PORT..."
    docker run --name um_migration_test -p $DB_PORT:5432 -e POSTGRES_DB=$DB_NAME -e POSTGRES_USER=$DB_USER -e POSTGRES_PASSWORD=$DB_PASS -d postgis/postgis:15-3.3
    
    echo "Waiting for DB to be ready..."
    until docker exec um_migration_test pg_isready -U $DB_USER > /dev/null 2>&1; do
        sleep 1
    done
    sleep 2 # Extra buffer
}

function stop_db() {
    echo "Stopping DB..."
    docker rm -f um_migration_test || true
}

function run_migrations() {
    echo "Running Flyway Migrations..."
    # Assuming mvn is efficient or just running flyway goal
    mvn flyway:migrate -Dspring.datasource.url=$JDBC_URL -Dspring.datasource.username=$DB_USER -Dspring.datasource.password=$DB_PASS -q
}

function verify_invariants() {
    echo "Verifying Invariants..."
    
    # Check 1: No 'riders' table
    EXISTS_RIDERS=$(docker exec -e PGPASSWORD=$DB_PASS um_migration_test psql -U $DB_USER -d $DB_NAME -tAc "SELECT EXISTS (SELECT FROM pg_tables WHERE tablename  = 'riders');")
    if [ "$EXISTS_RIDERS" = "t" ]; then
        echo "FAIL: 'riders' table still exists!"
        exit 1
    fi

    # Check 2: drivers has user_id
    HAS_USER_ID=$(docker exec -e PGPASSWORD=$DB_PASS um_migration_test psql -U $DB_USER -d $DB_NAME -tAc "SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_name='drivers' AND column_name='user_id');")
    if [ "$HAS_USER_ID" = "f" ]; then
        echo "FAIL: drivers table missing user_id!"
        exit 1
    fi

    # Check 3: ratings table exists
    HAS_RATINGS=$(docker exec -e PGPASSWORD=$DB_PASS um_migration_test psql -U $DB_USER -d $DB_NAME -tAc "SELECT EXISTS (SELECT FROM pg_tables WHERE tablename  = 'ratings');")
    if [ "$HAS_RATINGS" = "f" ]; then
        echo "FAIL: ratings table missing!"
        exit 1
    fi

    echo "SUCCESS: All invariants passed."
}

# --- Scenario A: Fresh DB ---
echo "=== SCENARIO A: Fresh DB ==="
stop_db
start_db
run_migrations
verify_invariants
stop_db

# --- Scenario B: Dirty DB ---
echo "=== SCENARIO B: Dirty DB ==="
stop_db
start_db

# Simulate Dirty State (Partial Migration + Existing Tables)
echo "Simulating Dirty DB State..."
docker exec -i -e PGPASSWORD=$DB_PASS um_migration_test psql -U $DB_USER -d $DB_NAME <<EOF
-- Simulate existing ratings table (V7 blocker legacy)
CREATE TABLE ratings (
    id UUID PRIMARY KEY,
    order_id UUID NOT NULL,
    rater_type VARCHAR(10),
    rating INT,
    comment TEXT
);

-- Simulate drivers with legacy columns but no user_id yet
CREATE TABLE drivers (
    id UUID PRIMARY KEY,
    name TEXT,
    email TEXT,
    rider_id TEXT -- Legacy column
);

-- Simulate history table only partially applied (e.g. up to V3)
CREATE TABLE flyway_schema_history (
    installed_rank INT NOT NULL PRIMARY KEY,
    version VARCHAR(50),
    description VARCHAR(200),
    type VARCHAR(20),
    script VARCHAR(1000),
    checksum INT,
    installed_by VARCHAR(100),
    installed_on TIMESTAMP DEFAULT now(),
    execution_time INT,
    success BOOLEAN
);
INSERT INTO flyway_schema_history (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
VALUES (1, '1', 'init', 'SQL', 'V1__init.sql', 0, 'test', 0, true);
-- We intentionally leave out V7+ to force Flyway to try applying them over existing tables
EOF

run_migrations
verify_invariants
stop_db

echo "=== ALL VERIFICATIONS PASSED ==="
