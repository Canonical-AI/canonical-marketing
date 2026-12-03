#!/usr/bin/env bash
# Rebuilds the sample spec folder's real diff and downloadable zip.
#
# The diff published on /guides/track-changes-in-markdown is not written by
# hand: it is the output of `git diff` between the two checked revisions in
# public/downloads/markdown-spec-template/revisions/. Run this script after
# editing either revision so the page and the download stay in sync.
#
# Usage (from the repo root): bash scripts/build-sample-template.sh
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
sample="$repo_root/public/downloads/markdown-spec-template"
rev1="$sample/revisions/01-first-draft.md"
rev2="$sample/revisions/02-review-ready.md"
out_diff="$sample/changes.diff"
out_zip="$repo_root/public/downloads/markdown-spec-template.zip"

for f in "$rev1" "$rev2"; do
    [ -f "$f" ] || { echo "missing revision: $f" >&2; exit 1; }
done

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

cp "$rev1" "$work/SPEC.md"
git -C "$work" init -q
git -C "$work" add SPEC.md
GIT_AUTHOR_DATE="2026-01-12T09:00:00+00:00" GIT_COMMITTER_DATE="2026-01-12T09:00:00+00:00" \
    git -C "$work" -c user.name="Priya Raman" -c user.email="priya@example.com" \
    -c commit.gpgsign=false commit -q -m "First draft: search filters spec"

cp "$rev2" "$work/SPEC.md"
GIT_AUTHOR_DATE="2026-01-19T16:30:00+00:00" GIT_COMMITTER_DATE="2026-01-19T16:30:00+00:00" \
    git -C "$work" -c user.name="Priya Raman" -c user.email="priya@example.com" \
    -c commit.gpgsign=false commit -q -am "Tighten the problem, note the chip step, close a question"

git -C "$work" diff HEAD~1 HEAD -- SPEC.md > "$out_diff"

if ! grep -q '^-' "$out_diff" || ! grep -q '^+' "$out_diff"; then
    echo "diff has no changed lines — check the revisions" >&2
    exit 1
fi

# SPEC.md is always the newest revision.
cp "$rev2" "$sample/SPEC.md"

# Deterministic zip: stable file order, fixed mtimes, no extra attributes.
stamp="202601190000"
rm -f "$out_zip"
find "$sample" -type f -exec touch -t "$stamp" {} +
(
    cd "$repo_root/public/downloads"
    find markdown-spec-template -type f | LC_ALL=C sort | TZ=UTC zip -X -9 -q "$out_zip" -@
)

echo "wrote $out_diff"
echo "wrote $out_zip"
shasum -a 256 "$out_diff" "$out_zip"

# The guide embeds this diff; keep the page in step with the file.
node "$repo_root/scripts/render-sample-diff.mjs"
