#!/bin/sh
set -eu

remote_name="${1:-}"
remote_url="${2:-}"

if [ "$remote_name" != "origin" ]; then
  echo "lefthook pre-push: remote '$remote_name' detected, skipping build gate."
  exit 0
fi

echo "lefthook pre-push: pushing to origin ($remote_url). Running full build..."

if ! command -v pnpm >/dev/null 2>&1; then
  echo "lefthook pre-push: pnpm is not installed or not on PATH. Aborting push."
  exit 1
fi

pnpm build

echo "lefthook pre-push: build passed. Continuing push to origin."
