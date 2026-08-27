# Failure and Recovery Model

Repository failures should fail the request and leave the previous durable state unchanged; the production repository must use transactions. Delivery failures are persisted as `FAILED`; unknown outcomes are persisted as `PENDING`. A retry endpoint or background worker calls reconcile again. The same desired-version key is used for deduplication.

The sample writes `PENDING` before delivery, which makes a process termination visible as pending. If it terminates after the external call but before recording the result, the retry may duplicate the call; the gateway's idempotency contract is therefore required. If desired configuration changes, the new version gets a new key and supersedes the old work.

The in-memory implementation does not survive restart and its locks do not coordinate multiple processes. These are explicit local-evaluation limitations. Production requires durable state, an outbox, retry backoff, dead-letter handling, authorization, rate limits, structured metrics, tracing, and alerting for pending/failed deliveries.
