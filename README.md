# Device Configuration Reconciliation Service

NestJS reference implementation for reconciling reported device configuration versions with platform desired versions.

## Setup

```bash
npm install
npm test
npm run build
npm start
```

The HTTP service listens on `http://localhost:3000`.

## API

- `POST /tenants/:tenantId/devices/:deviceId/desired-configuration` with `{ "configuration_version": 12 }`
- `POST /tenants/:tenantId/devices/:deviceId/reports` with `{ "tenant_id": "tenant-a", "device_id": "device-001", "configuration_version": 10, "reported_at": "2026-08-13T10:30:00Z" }`
- `POST /tenants/:tenantId/devices/:deviceId/reconcile` retries a pending/failed delivery
- `GET /tenants/:tenantId/devices/:deviceId` reads state

The tenant and device in the URL are authoritative. The report body is validated, and a body tenant/device mismatch is rejected with `400 Bad Request` rather than being normalized.

## Design summary

State is keyed by `(tenantId, deviceId)`. Reports are accepted only when their timestamp is newer than the last accepted timestamp. Processing for each key is serialized in-process. A real deployment would replace the repository and lock with a transactional database update plus distributed per-key coordination or a partitioned queue.

The source is split by responsibility into `src/api`, `src/reconciliation`, `src/state`, `src/delivery`, and `src/common`. `ApiModule` exposes HTTP endpoints, `ReconciliationModule` owns the state machine, and the state repository and delivery gateway are replaceable infrastructure boundaries.

Delivery is an explicit boundary. `DELIVERED` records a successful attempt, `FAILED` records a known failure, and `UNKNOWN` records `PENDING`. Retries reuse the desired-version idempotency key, so the external mechanism must deduplicate that key for at-least-once safety. This sample gateway logs requests and succeeds.

See [docs/architecture.md](docs/architecture.md), [docs/behavior.md](docs/behavior.md), [docs/test-case-catalogue.md](docs/test-case-catalogue.md), [docs/failure-model.md](docs/failure-model.md), and [docs/decision-record.md](docs/decision-record.md).
