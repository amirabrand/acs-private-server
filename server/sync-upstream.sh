#!/usr/bin/env bash
# sync-upstream.sh — pull new Apexpowa/ACS upstream updates into the
# debug-instrumented copy (server/ACS) using a 3-way merge, so every
# [DBG]/[PKT]/[CMD]/[DB ] debug line added in this repo is preserved.
#
#   base   = upstream commit currently pinned in server/ACS-upstream
#   ours   = server/ACS/<file>            (vendored + debug instrumentation)
#   theirs = new upstream <file>
#
# Files that merge cleanly are written automatically; files with conflicts
# keep our version untouched and a .upstream-new copy is left next to them
# so you can resolve manually. Never loses the debug work silently.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SUB="$ROOT/server/ACS-upstream"
REL="server/ACS-upstream"
VEND="$ROOT/server/ACS"

# base = the gitlink commit recorded in the parent repo's index (the pin),
# NOT the submodule's current checkout (which may have moved).
OLD="$(git -C "$ROOT" ls-files -s -- "$REL" | awk '{print $2}')"
if [ -z "$OLD" ]; then
  echo "error: $REL is not registered as a submodule in the parent repo" >&2
  exit 1
fi
echo "pinned upstream commit : $OLD"
cd "$SUB"
git fetch --quiet origin
NEW="$(git rev-parse origin/main 2>/dev/null || git rev-parse origin/master)"
echo "latest upstream commit : $NEW"

if [ "$OLD" = "$NEW" ]; then
  echo "upstream unchanged — nothing to do"
  exit 0
fi

git checkout -q "$NEW"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

added=0; merged=0; conflicted=0; deleted=0

# status \0 path \0 — safe with spaces in "Apexpowa Clash Server/..."
while IFS= read -rd '' st; IFS= read -rd '' f; do
  case "$st" in
    A)
      mkdir -p "$(dirname "$VEND/$f")"
      cp "$SUB/$f" "$VEND/$f"
      echo "ADDED     $f"; added=$((added+1))
      ;;
    M)
      dst="$VEND/$f"
      if [ ! -f "$dst" ]; then
        cp "$SUB/$f" "$dst"; echo "RESTORED  $f (missing locally)"; merged=$((merged+1)); continue
      fi
      git show "$OLD:$f" > "$TMP/base"
      git show "$NEW:$f" > "$TMP/theirs"
      cp "$dst" "$TMP/ours"
      if git merge-file -L "server/ACS (ours, debug)" -L "upstream@${OLD:0:8}" \
           -L "upstream@$NEW" "$TMP/ours" "$TMP/base" "$TMP/theirs" >/dev/null 2>&1; then
        cp "$TMP/ours" "$dst"
        echo "MERGED    $f"; merged=$((merged+1))
      else
        nconf=$(grep -c '^<<<<<<<' "$TMP/ours" || true)
        cp "$TMP/theirs" "$VEND/$f.upstream-new"
        echo "CONFLICT  $f  ($nconf conflict(s)) — kept ours, theirs saved as $f.upstream-new"
        conflicted=$((conflicted+1))
      fi
      ;;
    D)
      if [ -f "$VEND/$f" ]; then
        echo "DELETED   $f upstream — left in server/ACS, review manually"
      else
        echo "DELETED   $f upstream — not present in server/ACS, nothing to do"
      fi
      deleted=$((deleted+1))
      ;;
  esac
done < <(git diff --name-status -z "$OLD" "$NEW" -- "Apexpowa Clash Server" "Apexpowa Clash Proxy")

rm -rf "$TMP"

# update the submodule gitlink in the parent repo
cd "$ROOT"
git add "server/ACS-upstream"
git add "server/ACS" 2>/dev/null || true

echo
echo "summary: merged=$merged added=$added conflicts=$conflicted upstream-deletions=$deleted"
echo
echo "next steps:"
echo "  1. grep -rn '<<<<<<<' server/ACS        # resolve conflicts if any"
echo "  2. for f in \$(git diff --name-only --diff-filter=M server/ACS); do node --check \"\$f\"; done"
echo "  3. git add server/ACS && git commit && git push"
