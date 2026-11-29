# Data & Model Adapters

This category contains explicit integration seams for data and model providers.

## Current component

- `model-provider-router` — selects a caller-injected provider adapter using operation, model, capability, preference and exclusion constraints.

The router does not create network clients, retrieve credentials or guarantee provider availability. Transport, authentication, retries, rate limits and lifecycle belong to the host adapter and must be tested there.
