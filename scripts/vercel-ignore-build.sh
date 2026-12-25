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

# Git classifies the files itself through pathspecs, so no file name is ever
# parsed here. `git diff --quiet` exits 0 for no changes, 1 for changes, and
# anything else on an error. --no-renames counts both sides of a rename, so
# moving a served file into docs/ still builds.
changes() { git diff --quiet --no-renames "$base" HEAD -- "$@"; }

changes .
case $? in
  0) echo "No file changes since $base: building."; exit 1 ;; # e.g. a manual redeploy
  1) ;;
  *) echo "Diff failed: building."; exit 1 ;;
esac

# Markdown under public/ is served as it is, so it deploys.
changes ':(glob)public/**/*.md'
case $? in
  0) ;;
  1) echo "Served Markdown changed since $base: building."; exit 1 ;;
  *) echo "Diff failed: building."; exit 1 ;;
esac

# Anything other than Markdown and .github/ deploys.
changes . ':(exclude,glob).github/**' ':(exclude,glob)**/*.md'
case $? in
  0) echo "Only documentation or CI files changed since $base: skipping."; exit 0 ;;
  1) echo "App files changed since $base: building."; exit 1 ;;
  *) echo "Diff failed: building."; exit 1 ;;
esac
