# Decision Record

## Durable repository boundary

**Problem:** reconciliation state must survive failures and scale beyond one process.

**Alternatives:** embed persistence in the service, use a local file, or define a repository boundary.

**Decision:** use a repository interface with an in-memory implementation for the assignment.

**Reasoning:** keeps domain behavior testable and infrastructure minimal while making the production replacement explicit.

**Trade-off:** restart and multi-instance durability are not provided by the sample.

## Per-device serialization

**Problem:** concurrent reports can race and cause duplicate or stale actions.

**Decision:** serialize `(tenant, device)` operations with an in-process promise lock.

**Reasoning:** deterministic and easy to test. A production deployment should use database compare-and-swap plus queue partitioning or a distributed lock.

**Trade-off:** lock coordination is process-local.

## At-least-once delivery with idempotency

**Problem:** a delivery can succeed while its response is lost.

**Decision:** persist pending before sending, classify unknown as pending, and reuse a stable desired-version key on retry.

**Reasoning:** avoids falsely claiming synchronization and makes recovery explicit.

**Trade-off:** exactly-once behavior requires the external delivery system to deduplicate keys.
