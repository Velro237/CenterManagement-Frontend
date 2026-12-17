#!/usr/bin/env bash
# Copy generated database types from the backend repo and record the source commit.
# Usage: scripts/sync-types.sh [path-to-backend-repo]   (default: ../CenterManagement-Backend)
set -euo pipefail
cd "$(dirname "$0")/.."
BACKEND="${1:-../CenterManagement-Backend}"
cp "$BACKEND/types/database.ts" src/types/database.ts
# shared game vocabulary (single source: backend supabase/functions/_shared/nouns.ts)
cp "$BACKEND/supabase/functions/_shared/nouns.ts" src/content/nouns.ts
HASH=$(git -C "$BACKEND" rev-parse --short HEAD 2>/dev/null || echo "uncommitted")
DIRTY=$(git -C "$BACKEND" status --porcelain -- types/database.ts 2>/dev/null | wc -l | tr -d ' ')
echo "{ \"backend_commit\": \"$HASH\", \"backend_types_dirty\": $([ "$DIRTY" = "0" ] && echo false || echo true), \"synced_at\": \"$(date -u +%Y-%m-%dT%H:%M:%SZ)\" }" > src/types/SYNCED_FROM.json
echo "Synced types from backend $HASH"
