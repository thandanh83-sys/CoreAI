# Game Content Validator

A deterministic, provider-independent adaptation of the validation stage in Plants-vs.-Zombies AI Content Studio.

It validates Plant, Zombie and Level records, supported ability keys, numeric ranges, growth-stage ordering and caller-supplied cross-references. Generated `behavior_script` paths are rejected because script changes require manual review.

It does not generate content, call a model, execute GDScript or install files. This is a domain validator, not a general-purpose reasoning engine.
