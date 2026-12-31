# Package10 — isolated QA ticket connection

## Configuration contract

The safety-ticket service uses only these dedicated admin-backend variables:

- `QA_TICKET_API_BASE_URL`: internal URL of the QA backend, normally `http://yarsalam-p10-qa-backend:5000`.
- `QA_TICKET_API_KEY`: secret that must exactly match the QA backend's `INTERNAL_API_KEY`.

The admin-backend container joins the external Docker network `yarsalam-p10-qa-net` so it can resolve the QA backend container by name.

The existing `USER_API_BASE_URL` and `USER_API_KEY` are deliberately unchanged. Other admin features continue using the existing user API client.

## Local secret files

Do not commit populated secret files. On the host, create the Compose-referenced file:

`/home/nima/projects/yarsalam-project/.secrets/qa-ticket-api.env`

Its contents must be:

```dotenv
QA_TICKET_API_BASE_URL=http://yarsalam-p10-qa-backend:5000
QA_TICKET_API_KEY=<same value as QA backend INTERNAL_API_KEY>
```

Keep permissions restricted (for example, `chmod 600`). Configure the same randomly generated key as `INTERNAL_API_KEY` in the QA backend environment file `/tmp/p10-qa-backend.env`, then recreate only the QA backend container so it receives the new variable.

A host-side setup example (the generated key is not printed):

```bash
set -eu
umask 077
KEY="$(openssl rand -hex 32)"
BACKEND_ENV="/tmp/p10-qa-backend.env"
ADMIN_ENV="/home/nima/projects/yarsalam-project/.secrets/qa-ticket-api.env"

sed -i '/^INTERNAL_API_KEY=/d' "$BACKEND_ENV"
printf 'INTERNAL_API_KEY=%s\\n' "$KEY" >> "$BACKEND_ENV"
printf 'QA_TICKET_API_BASE_URL=http://yarsalam-p10-qa-backend:5000\\nQA_TICKET_API_KEY=%s\\n' "$KEY" > "$ADMIN_ENV"
chmod 600 "$BACKEND_ENV" "$ADMIN_ENV"
unset KEY
```

Before recreating the admin backend, verify that both secret files exist and that the QA Docker network already exists. Validate Compose configuration first. Recreate only `admin-backend`; do not recreate the admin database, Redis, web service, or production backend.

## Read and write routes

The admin backend calls these QA backend routes with `x-api-key`:

- `GET /admin-api/safety/tickets`
- `GET /admin-api/safety/tickets/stats`
- `GET /admin-api/safety/tickets/:id`
- `GET /admin-api/safety/tickets/:id/ai-analysis`
- `POST /admin-api/safety/tickets/:id/resolve`
- `POST /admin-api/safety/tickets/:id/messages`
- `POST /admin-api/safety/tickets/:id/re-analyze`

## Database safety

The QA backend uses MySQL. Resolution-time averages use MySQL `TIMESTAMPDIFF`. If there are no resolved tickets, `avgResolutionHours` remains `null`.

Keep `DB_SYNC=false`. No schema change or database synchronization is required for this integration.
