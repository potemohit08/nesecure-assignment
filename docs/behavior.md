# Behavioral Specification and Invariants

## Decisions

- Equality means synchronized; no delivery is sent for an equal version.
- The newest `reported_at` wins. Equal timestamps are duplicates and are ignored. A report with an older timestamp cannot overwrite state or trigger delivery.
- Desired changes are reconciled immediately when a last report exists; otherwise state becomes pending until a report or explicit retry arrives.
- Delivery `UNKNOWN` is not success. It remains pending and can be retried with the same idempotency key.
- Delivery is at-least-once from this service's perspective. Exactly-once device application depends on the external gateway's idempotency guarantee.

## Invariants

1. State identity is `(tenantId, deviceId)` and tenants cannot read or mutate each other's state.
2. `lastReportedAt` never moves backward.
3. A synchronized state has `reportedVersion === desiredVersion`.
4. A delivery attempt never changes reported device state; only a newer device report does that.
5. Every retry for the same desired version uses the same idempotency key.
6. Concurrent operations for one key are serialized.
