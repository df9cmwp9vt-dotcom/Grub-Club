#!/usr/bin/env bash
# Disposable local stack only. Never link to a hosted project.
set -euo pipefail
root="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
command -v supabase >/dev/null
command -v docker >/dev/null
docker info >/dev/null
work="$(mktemp -d)"
cd "$work"
cleanup() {
  supabase stop --no-backup >/dev/null 2>&1 || true
  cd /
  rm -rf -- "$work"
}
trap cleanup EXIT
supabase init
# Normalize newer CLI-generated JSONC configuration before editing the project ID.
if [[ ! -f supabase/config.toml && -f supabase/config.jsonc ]]; then
  supabase config convert --to toml --reason "Disposable local test configuration"
fi
[[ -f supabase/config.toml && ! -f supabase/config.jsonc && ! -f supabase/config.json ]]
# Unique project ID prevents accidentally stopping another local project.
sed -i.bak "s/^project_id = .*/project_id = \"qp-family-$(basename "$work" | tr -cd '[:alnum:]')\"/" supabase/config.toml
grep -q "^project_id = \"qp-family-" supabase/config.toml
mkdir -p supabase/migrations supabase/tests
cp "$root/001_family_links.sql" supabase/migrations/20261217000100_family_links.sql
cp "$root/001_family_links_test.sql" supabase/tests/001_family_links_test.sql
supabase start
echo "Phase 1: baseline link permissions"
supabase test db
# Baseline tests intentionally allow direct deletion; do not run them against 003.
rm -- supabase/tests/001_family_links_test.sql
cp "$root/002_family_invitations.sql" supabase/migrations/20261218000200_family_invitations.sql
cp "$root/003_family_revocation.sql" supabase/migrations/20261218000300_family_revocation.sql
cp "$root/003_family_revocation_test.sql" supabase/tests/003_family_revocation_test.sql
echo "Phase 2: upgraded revocation permissions"
# Reset only the disposable local stack, never a linked database.
supabase db reset --local --no-seed
supabase test db

# Phase 3: invitation issuance and redemption, isolated from previous fixtures.
cp "$root/004_family_redemption.sql" supabase/migrations/20261219000400_family_redemption.sql
cp "$root/005_family_issuance.sql" supabase/migrations/20261219000500_family_issuance.sql
rm -- supabase/tests/003_family_revocation_test.sql
cp "$root/005_family_invitation_test.sql" supabase/tests/005_family_invitation_test.sql
echo "Phase 3: invitation permissions and lifecycle"
supabase db reset --local --no-seed
supabase test db

# Phase 4: timestamp defaults removed; rerun invitation lifecycle plus new checks.
cp "$root/006_family_invitation_timestamps.sql" supabase/migrations/20261219000600_family_invitation_timestamps.sql
cp "$root/006_family_invitation_timestamps_test.sql" supabase/tests/006_family_invitation_timestamps_test.sql
echo "Phase 4: explicit invitation timestamps"
supabase db reset --local --no-seed
supabase test db

# Phase 5: independent connections against the exact runner-created container.
echo "Phase 5: duplicate redemption concurrency"
project_id="$(awk -F '"' '/^project_id = / {print $2}' supabase/config.toml)"
[[ "$project_id" == qp-family-* ]]
container="supabase_db_${project_id}"
# Fail closed if this CLI uses a different container naming convention.
docker inspect --type container "$container" >/dev/null
port="$(docker port "$container" 5432/tcp | awk -F: '$1=="127.0.0.1" || $1=="0.0.0.0" {print $NF; exit}')"
[[ "$port" =~ ^[0-9]+$ ]]
marker="$(python3 -c 'import secrets; print(secrets.token_hex(32))')"
# Read the disposable container's own password internally; never print it.
docker exec "$container" sh -ec '
  : "${POSTGRES_PASSWORD:?Missing disposable database password}"
  export PGPASSWORD="$POSTGRES_PASSWORD"
  exec psql -X -w -U supabase_admin -d postgres -v ON_ERROR_STOP=1 -c "$1"
' sh "ALTER DATABASE postgres SET qp.disposable_marker = '$marker'" >/dev/null
python3 -m venv "$work/concurrency-venv"
"$work/concurrency-venv/bin/python" -m pip install 'psycopg[binary]>=3.2,<4'
QP_DISPOSABLE_CONFIRM=yes QP_DISPOSABLE_MARKER="$marker" QP_DISPOSABLE_DSN="postgresql://postgres:postgres@127.0.0.1:$port/postgres" "$work/concurrency-venv/bin/python" "$root/concurrency-duplicate-redemption.py"
