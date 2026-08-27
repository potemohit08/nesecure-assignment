# Test Case Catalogue

| Test case | Purpose | Initial state / trigger | Expected behavior | Invariants |
|---|---|---|---|---|
| Matching report | Verify no action is needed | Desired 12, report 12 | Synchronized; zero delivery | Equality is stable |
| Mismatch report | Verify reconciliation | Desired 12, report 10 | Delivery is attempted and recorded | Reported version changes only via report |
| Duplicate report | Verify idempotent ingestion | Process the same report twice | Timestamp/version remain unchanged; no extra delivery | State remains valid |
| Out-of-order report | Prevent stale overwrite | Newer report then older report | Older report ignored | Timestamp never decreases |
| Tenant and device isolation | Prevent cross-tenant or cross-device access | Same device ID in two tenants and two devices in one tenant | Independent desired/report state | Composite identity |
| Concurrent processing | Verify serialization | Two simultaneous reports | Final state follows timestamp order | One key has ordered mutations |
| Delivery failure | Preserve retryability | Gateway returns FAILED | Failure recorded; retry remains possible | No false synchronization |
| Uncertain delivery | Model interrupted/unknown call | Gateway returns UNKNOWN | PENDING with stable idempotency key | At-least-once retry contract |
| No existing state | Define explicit retry behavior | Reconcile or read an unknown device | `NotFoundException` is returned | Unknown devices are not mutated |
| Invalid input | Protect boundary | Missing/invalid DTO fields or body identity mismatch | Nest validation or controller scope check rejects request | No invalid state is persisted |

The current automated unit suite covers the first nine behavioral cases except transport-level invalid input; HTTP validation is configured in `main.ts` and should be covered by a future e2e suite.
