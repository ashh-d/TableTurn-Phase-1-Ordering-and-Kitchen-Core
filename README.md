# TableTurn Phase 1: Ordering and Kitchen Core

## Run
    docker compose up --build
Health: http://localhost:3000/health

## Menu
Save the client's MENU sheet as `data/menu.csv` (git-ignored: client data, do not commit), then
`MENU_FILE=data/menu.csv docker compose up --build`. A row report is written to `menu-row-report.csv`.
On Render, add `menu.csv` as a Secret File and set `MENU_FILE=/etc/secrets/menu.csv`.
`data/menu.sample.csv` holds 3 sample items only.

## Order
    curl -X POST localhost:3000/api/v1/orders -H 'content-type: application/json' \
      -d '{"source":"TABLE_QR","outlet":"NANAK","items":[{"code":"P333","qty":1},{"code":"P316","qty":2}]}'
Sources: COUNTER, CAPTAIN, TABLE_QR, ORDER_DESK. Expected total: 250.
Status: `POST /api/v1/orders/:id/status` with `{"status":"PREPARING"}`, then READY, SERVED.

## Render
New > Blueprint > select this repo (uses `render.yaml`).

## Not done yet
Staff login: `POST /api/v1/auth/login`, then `Authorization: Bearer <token>`. Needs `AUTH_SECRET`; `SEED_PASSWORD` creates test logins.
Kitchen reads and sockets still have no login. Do not use with real data.
