# Independent capabilities

Each capability has one bounded responsibility and an independent entry point:

- `domain_expertise`: route a task to a registered expert.
- `synthesis`: combine supplied evidence and expose conflicts.
- `coordination`: validate dependencies and produce execution layers; it does not execute tasks.
- `information_management`: tenant-scoped in-memory records, versions and retrieval.
- `psychological_understanding`: observe explicit wording cues; never diagnose.
- `question_answering`: extract answers from supplied evidence; unknown if unsupported.
- `reading_comprehension`: extract text structure and terms.
- `presentation`: format supplied content without changing facts.

Use `createCapabilityRegistry()` to access all eight independently. Domain expertise is registered by default but returns `DOMAIN_EXPERT_NOT_REGISTERED` until an executable expert is registered. These deterministic foundations do not claim general semantic understanding or replace configured generative models.
