# Production Considerations

Use a durable database with a composite tenant/device key and transactional state transitions. Consume reports through a partitioned queue keyed by tenant/device, or use optimistic concurrency controls for horizontally scaled API instances. Add an outbox so state changes and delivery jobs are durable, with exponential backoff, dead-letter queues, and an idempotent delivery provider.

Add authentication and authorization scoped to tenant, payload size/rate limits, audit records, structured logs, metrics for delivery outcomes and age of pending work, tracing, health checks, and operational alerts. Define retention for reports and delivery history. The sample's in-memory state and logging gateway are intentionally not production guarantees.
