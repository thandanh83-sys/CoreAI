# Game Content Validator

A deterministic, provider-independent adaptation of the content validation stage in Plants-vs.-Zombies AI Content Studio.

It validates Plant, Zombie and Level records, supported ability keys, numeric ranges, growth-stage ordering, and cross-references supplied by the caller. It rejects generated `behavior_script` paths because script changes require manual review.

It does **not** generate content, call a model, execute GDScript, or install files. The validator is domain-specific and is not presented as a general-purpose reasoning engine.
