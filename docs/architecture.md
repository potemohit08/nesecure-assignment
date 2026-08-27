# Architecture

```mermaid
flowchart LR
  Device -->|report| API[NestJS Controller]
  API --> Service[Reconciliation Service]
  Service --> Lock[Per tenant/device lock]
  Service --> Repo[(State Repository)]
  Service --> Gateway[Delivery Gateway]
  Gateway --> External[External configuration delivery]
```

The NestJS module layout mirrors these responsibilities:

- `ApiModule` in `src/api` owns controllers and DTO validation.
- `ReconciliationModule` in `src/reconciliation` owns ordering, state transitions, locking, and observability events.
- `StateModule` in `src/state` owns device state persistence.
- `DeliveryModule` in `src/delivery` owns the external delivery adapter.
- `common` contains shared domain contracts.

The controller validates that report identity in the body matches the tenant/device URL scope and rejects mismatches. The reconciliation service owns ordering, state transitions, locking, and observability events. The repository owns device state. The delivery gateway is the only external system boundary.

The sample uses an in-memory map to keep local evaluation infrastructure-free. Production persistence should use a durable table keyed by `(tenant_id, device_id)`, optimistic version checks, and an outbox/retry worker. Tenant ID is part of every key and operation; it is never inferred from device ID.

Data flow: desired configuration or a report enters the service, the key is serialized, the newest report is persisted, and a mismatch creates a delivery attempt. Delivery outcome is persisted after the call. An interrupted call can leave `PENDING`; a retry is safe only when the gateway honors the idempotency key.
