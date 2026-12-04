# OpenMind Local Educational Corpus

This directory contains nine small Vietnamese/English educational text files covering biology, chemistry, English, general knowledge, literature, mathematics, physics, programming and reasoning.

## Current review status

<badge>Not approved for training</badge>

The repository does not yet record the author/source and exact license or permission for each file. The files are therefore marked `provenance_status=undocumented`, `rights_status=pending-review`, `privacy_review_status=pending-review` and `training_allowed=false`.

They may be inspected as repository content, but the native training command must reject them until a responsible reviewer documents the source, verifies permission for model training, completes privacy review, records the exact license/permission, and updates the manifest.

## Integrity manifest

`manifest.json` records each file's byte size and Git blob SHA-1. The training code recomputes the Git blob identifier from the local file bytes before training, so edits or missing files invalidate the manifest.

To approve a corpus, update all required fields only after an actual review:

- `license`: exact license identifier or documented permission.
- `permitted_uses`: must include `model-training`.
- `provenance_reviewed`: `true`.
- `rights_status`: `approved`.
- `privacy_reviewed`: `true`.
- `privacy_review_status`: `approved`.
- `training_allowed`: `true`.
- `reviewed_by` and `reviewed_at`: real reviewer and review timestamp.

Do not mark this manifest approved merely to bypass validation.
