# Testing Strategy

The unit suite contains 10 tests and uses a real in-memory repository with a fake delivery gateway. It covers desired-state initialization, mismatch/match flows, duplicate and timestamp ordering, desired-version changes, tenant/device isolation, concurrency, missing state, retry identity, and known/unknown delivery failures. Concurrency uses `Promise.all` and state assertions rather than sleeps.

Transport validation is configured through Nest's `ValidationPipe`; an e2e HTTP test would be appropriate in a larger deployment. The suite intentionally does not claim durability, cross-process locks, or real network delivery because those require integration infrastructure. Those concerns are documented as production follow-up and should be covered with database and contract tests.
