# PVR Assistant

PVR Assistant is a standalone internal operations-agent platform for Public Vinyl Radio. The current vertical slice accepts a website-change request, persists an `AgentTask`, delegates engineering work to Codex in a configured local copy of the PVR website, and displays the result.

## Setup

```sh
npm install
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run worker:migrate
npm run dev
```

In a second terminal, run the durable job worker:

```sh
npm run dev:worker
```

Set `PVR_WEBSITE_REPO_PATH` to an absolute path for a local checkout of the PVR website. Configure Codex authentication in the server environment (for example, `OPENAI_API_KEY` when using API-key authentication). The website repository is external to this project and is never imported as application code.

Each website-change task starts from the configured repository's committed `HEAD` in a persistent sibling worktree at `../.pvr-assistant-worktrees/<task-id>` and a branch named `pvr-assistant/<task-id-prefix>`. Existing uncommitted website changes are therefore not exposed to Codex or altered by PVR Assistant. Worktrees are retained for later review and pull-request creation.

## Commands

```sh
npm run typecheck
npm run lint
npm test
```

## Homelab deployment

The homelab stack runs the web app, durable worker, migrations, and PostgreSQL in Docker. It mounts the PVR website checkout and a persistent worktree directory from the host; they are intentionally not included in the image.

```sh
cp .env.homelab.example .env
# Edit .env: credentials, POSTGRES_PASSWORD, and the two host paths.
# Ensure the non-root container user (UID 1000) can create Git worktrees.
sudo mkdir -p /srv/docker/pvr-assistant/worktrees
sudo chown -R 1000:1000 /srv/docker/pvr-site /srv/docker/pvr-assistant/worktrees
docker compose -f docker-compose.homelab.yml build app
docker compose -f docker-compose.homelab.yml up -d db
docker compose -f docker-compose.homelab.yml run --rm migrate
docker compose -f docker-compose.homelab.yml up -d --no-build
```

Point Caddy (or another reverse proxy) at `http://<homelab-host>:3030`. If Caddy joins the same Compose network, it can instead proxy to `http://app:3000`. Keep the app private to the Tailnet or put authentication in front of it before exposing it beyond the homelab.

### Deploy to the Beelink

The repository includes a source-based deploy command for the current Beelink (`100.117.118.15`). It copies this checkout over SSH, uploads a deployment-only environment file, clones the public PVR website if it is not already present, runs migrations, and starts the stack. It does not pull or modify an existing website checkout.

```sh
cp .env.homelab.example .env.homelab
# Edit .env.homelab with real credentials.
./scripts/deploy-homelab.sh
```

The script deploys to `/srv/docker/pvr-assistant`, uses `/srv/docker/pvr-site` as the external website checkout, and publishes the application only on host port `3030`. This avoids Groovenet's port `3000`.

### Codex on the worker

The worker image includes the Codex CLI through the `@openai/codex-sdk` dependency; it is available as `codex` inside the worker container. Use a server-side API key for unattended jobs—do not run interactive `codex login` in the container and do not mount a personal Codex session directory.

Set this in the local `.env.homelab` that the deploy script uploads:

```dotenv
OPENAI_API_KEY=...
PVR_CODEX_MODEL=gpt-5.2-codex
PVR_CODEX_REASONING_EFFORT=high
```

Then redeploy. Verify the CLI and non-empty credential without revealing the key:

```sh
ssh 100.117.118.15 'cd /srv/docker/pvr-assistant && docker compose -f docker-compose.homelab.yml exec -T worker sh -lc "codex --version; test -n \"$OPENAI_API_KEY\" && echo key-present"'
```

The homelab worker uses Codex's `danger-full-access` mode because its normal Linux `workspace-write` sandbox relies on bubblewrap namespaces that cannot be created from the unprivileged Docker container. This is unrestricted only *inside that worker container*: it runs as the non-root `node` user, has no Docker socket or host filesystem mount, and can write only to the mounted PVR website checkout and its worktrees. Do not add privileged mode, `SYS_ADMIN`, or the Docker socket to this service.

Website changes explicitly use `gpt-5.2-codex` with `high` reasoning unless overridden by the two `PVR_CODEX_*` variables. The selected model and effort are recorded in each task's execution log.

### Groovenet track search

PVR Assistant can perform read-only track searches against Groovenet. It uses a small server-side HTTP adapter with Zod validation for the API responses; it does not import Groovenet's CLI or client package. This keeps the two repositories independently deployable and gives the assistant a narrow, replaceable integration boundary.

For the homelab deployment, the app joins Groovenet's existing Docker network and the default configuration reaches the Groovenet service at `http://myapp:3000/api`. Override these only if that service or network changes:

```dotenv
GROOVENET_API_BASE=http://myapp:3000/api
GROOVENET_API_KEY=
GROOVENET_DOCKER_NETWORK=dj-playlist_default
```

After deployment, ask the assistant something like: `Search Groovenet tracks for Aphex Twin`.

Add a Caddy site to the `townhaus-caddy` repository for `https://pvr` and `https://pvr.home.arpa`:

```caddyfile
pvr, pvr.home.arpa {
	import common
	reverse_proxy http://host.docker.internal:3030
}
```

Also add `pvr` and `pvr.home.arpa` to `adguard_dns_rewrites` in that repository's active `ansible/group_vars/townhaus_caddy/beszel.yml`, then deploy the Caddy/AdGuard configuration through its normal Ansible workflow.

## Architecture

- `src/app`: small Next.js App Router UI and server-only API routes.
- `src/server/agent`: intent routing and the top-level PVR-agent orchestration contract.
- `src/server/tools`: Zod-validated tools with approval policies. Only website change/status work; future operational tools explicitly reject execution.
- `src/server/groovenet`: a narrow, server-only Groovenet API adapter. The first capability is automatic, read-only track search; future Groovenet writes should be added as separate tools with their appropriate approval policy.
- `src/server/coding-agent`: `CodingAgent` abstraction and the local `CodexCodingAgent` adapter. Replace this adapter for remote Codex/GitHub execution without changing `createWebsiteChange`.
- `src/server/jobs`: Graphile Worker queue and task executor. The UI enqueues a website change immediately and polls the persisted `AgentTask`; the worker owns Codex execution and retries it up to three times.
- Conversations and tasks persist in PostgreSQL. The active conversation is restored from browser storage after refresh (with an optional `?conversation=` URL fallback); the conversation list loads recent conversations.
- Website tasks share one isolated Git branch/worktree per conversation, so follow-up requests build on the same changes. Codex command output and agent errors are persisted as task execution logs.
- `src/server/tasks` and `src/server/db`: Drizzle/PostgreSQL persistence for conversations, messages, and agent tasks.

Approval policies are reusable: `automatic` (inspection/code changes), `review` (opening a PR), and `explicit` (financial, destructive, merge, or deployment actions). Creating a draft PR is review-gated: it only runs after the operator explicitly uses the UI action. Merging, deployment, and Stripe actions are not implemented.

## Next steps

Add authenticated users, Caddy/Tailscale access controls, and review/explicit-approval UI before enabling additional external writes.
