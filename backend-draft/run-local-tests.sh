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
supabase test db
