# Cached JSON Data Hub

Provider-independent local data access adapted from the DataHub pattern in Plants-vs.-Zombies.

- Reads JSON object collections from configured directories.
- Uses each filename stem as the record ID.
- Detects changes using a per-file name/size/mtime signature rather than a single maximum mtime.
- Returns defensive copies and never writes source data.
- Rejects absolute paths and paths escaping the configured root.
- Does not fetch remote data or execute loaded content.

This complements `JsonContentRegistry`: the registry indexes records that carry their own `id`; this hub reads file-oriented collections whose IDs are their filenames.
