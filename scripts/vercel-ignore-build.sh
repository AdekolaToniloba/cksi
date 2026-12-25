#!/usr/bin/env bash
# scripts/vercel-ignore-build.sh
#
# Vercel "Ignored Build Step": exit 0 skips the deployment, exit 1 builds it.
#
# Skips a build only when every file changed since the last successful
# deployment of this branch is documentation (*.md outside public/) or CI
# configuration (.github/). Anything else, or any doubt, builds.
#
# VERCEL_GIT_PREVIOUS_SHA is the last successful deployment for the branch, so
# a push with several commits is compared as a whole (comparing only HEAD^
# would skip code that arrived in an earlier commit of the same push).

set -u
base="${VERCEL_GIT_PREVIOUS_SHA:-}"

if [ -z "$base" ]; then
  echo "No previous deployment to compare with: building."
  exit 1
fi

# The clone is shallow; fetch the base if it is missing. On failure, build.
if ! git cat-file -e "${base}^{commit}" 2>/dev/null; then
  git fetch --quiet --depth=1 origin "$base" 2>/dev/null || { echo "Base $base unavailable: building."; exit 1; }
fi

# --no-renames lists both sides of a rename, so moving a served file into docs/ still builds.
# core.quotePath=false prints non-ASCII names as they are (docs/café.md, not "docs/caf\303\251.md").
changed="$(git -c core.quotePath=false diff --no-renames --name-only "$base" HEAD 2>/dev/null)" || { echo "Diff failed: building."; exit 1; }

if [ -z "$changed" ]; then
  # Same tree as the last deployment, e.g. a manual redeploy: build.
  echo "No file changes since $base: building."
  exit 1
fi

# A file counts as docs/CI when it is under .github/, or is Markdown outside
# public/ (files in public/ are served as they are). awk exits 0 when some file
# is not docs/CI (build), 1 when every file is (skip), and anything else on an
# error (build).
printf '%s\n' "$changed" | awk '
  /^\.github\// { next }
  /\.md$/ && !/^public\// { next }
  { found = 1; exit }
  END { exit found ? 0 : 1 }'
status=$?
if [ "$status" -ne 1 ]; then
  if [ "$status" -eq 0 ]; then echo "App files changed since $base: building."; else echo "File filter failed: building."; fi
  exit 1
fi

echo "Only documentation or CI files changed since $base: skipping."
exit 0
