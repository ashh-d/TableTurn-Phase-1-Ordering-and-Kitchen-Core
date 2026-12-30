# TableTurn Phase 1: Ordering and Kitchen Core

## Run
    docker compose up --build
Health: http://localhost:3000/health

## Menu
Export the client's MENU sheet to `data/menu.csv`, then `MENU_FILE=data/menu.csv docker compose up --build`.
`data/menu.sample.csv` holds 3 sample items only.

## Order
    curl -X POST localhost:3000/api/v1/orders -H 'content-type: application/json' \
      -d '{"source":"COUNTER","outlet":"NANAK","items":[{"code":"P333","qty":1},{"code":"P316","qty":2}]}'
Sources: COUNTER, CAPTAIN, TABLE_QR, ORDER_DESK. Expected total: 250.
Status: `PATCH /api/v1/orders/:id/status` with `{"status":"PREPARING"}`, then READY, SERVED.

## Render
New > Blueprint > select this repo (uses `render.yaml`).

## Not done yet
No login/roles on these endpoints. Do not use with real data.
