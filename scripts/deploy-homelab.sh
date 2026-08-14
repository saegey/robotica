#!/usr/bin/env bash
# Deploy the current checkout to the PVR homelab over SSH.
#
# First run:
#   cp .env.homelab.example .env.homelab
#   # edit .env.homelab with the PVR Assistant credentials
#   ./scripts/deploy-homelab.sh
set -euo pipefail

remote_host="${PVR_HOMELAB_HOST:-100.117.118.15}"
remote_dir="${PVR_HOMELAB_APP_DIR:-/srv/docker/pvr-assistant}"
website_dir="${PVR_HOMELAB_WEBSITE_DIR:-/srv/docker/pvr-site}"
env_file="${PVR_HOMELAB_ENV_FILE:-.env.homelab}"

if ! command -v rsync >/dev/null 2>&1; then
  echo "rsync is required on this machine." >&2
  exit 1
fi

if ! command -v ssh >/dev/null 2>&1; then
  echo "ssh is required on this machine." >&2
  exit 1
fi

if [[ ! -f "$env_file" ]]; then
  echo "Missing $env_file. Create it with: cp .env.homelab.example $env_file" >&2
  exit 1
fi

echo "Preparing $remote_host:$remote_dir"
ssh "$remote_host" "mkdir -p '$remote_dir' '$website_dir' '$remote_dir/worktrees'"

echo "Copying application source and deployment environment"
rsync -az \
  --exclude '.git/' \
  --exclude '.next/' \
  --exclude 'node_modules/' \
  --exclude '.env' \
  --exclude '.env.homelab' \
  --exclude 'coverage/' \
  ./ "$remote_host:$remote_dir/"
scp "$env_file" "$remote_host:$remote_dir/.env"

echo "Ensuring the external PVR website checkout exists"
ssh "$remote_host" "
  set -e
  if [ ! -d '$website_dir/.git' ]; then
    git clone https://github.com/saegey/pvr-site.git '$website_dir'
  fi
"

echo "Migrating and starting PVR Assistant"
ssh "$remote_host" "
  set -e
  cd '$remote_dir'
  docker compose -f docker-compose.homelab.yml build app
  docker compose -f docker-compose.homelab.yml up -d db
  docker compose -f docker-compose.homelab.yml run --rm migrate
  docker compose -f docker-compose.homelab.yml up -d --no-build --remove-orphans
  docker compose -f docker-compose.homelab.yml ps
"

echo "PVR Assistant is deployed on $remote_host. Configure Caddy to proxy https://pvr to host.docker.internal:3030."
