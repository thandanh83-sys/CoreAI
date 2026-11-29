# Cached JSON Data Hub

A provider-independent, read-only local data gateway adapted from the DataHub pattern in Plants-vs.-Zombies.

It reads JSON object collections from configured directories, uses each filename stem as the record ID, detects changes through per-file name/size/mtime signatures, and returns defensive copies. Absolute paths and paths escaping the configured root are rejected.

The hub does not write source data, fetch remote records or execute loaded content.

It complements JsonContentRegistry: this hub treats filenames as IDs, while the registry indexes records that carry their own stable `id`.
