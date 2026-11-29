# Apple-platform iOS source review

Reviewed 2026-11-29. This records repository metadata, pinned commits, project purpose, licenses, maintenance state and import boundaries. It is not a line-by-line security audit or an assertion that the apps build in OpenMind.

## OpenMind integration decision

The three repositories are stored as Git submodules under `sources/apple-platforms/`, pinned to exact commits. Their source remains reference-only. They are not loaded by the OpenMind component registry and are not executable runtime dependencies. Full recursive path inventories are under `sources/apple-platforms/research-source-indexes/` and are described by `SOURCE_IMPORT.json`.

| Upstream | Branch | Commit | Tree SHA | Entries | Blobs | Blob bytes |
|---|---|---|---|---:|---:|---:|
| [nextcloud/ios](https://github.com/nextcloud/ios) | `master` | `aa4acf95d2d15acfc386423ff058e2cc10a3ed58` | `3a69db48424453879f961223a678bf8919b8c912` | 1569 | 1195 | 27,873,562 |
| [home-assistant/iOS](https://github.com/home-assistant/iOS) | `main` | `097ab3533c2717004769ec263cb528590a443d8a` | `893573a4854fdbfdeb7a7453f46f5f73457b8659` | 6364 | 5540 | 343,427,175 |
| [duckduckgo/iOS](https://github.com/duckduckgo/iOS) | `main` | `7b3f6010d27a3a69fe92a2ad698543f2e67c8900` | `d74293ec8647294d2b8c7d334ce3494666d7163c` | 5318 | 4077 | 52,369,249 |

Combined: 13251 entries, 10812 blobs, 2438 directories, 423,669,986 tracked blob bytes. All recursive tree responses were complete and non-truncated.

## Nextcloud iOS

- Purpose: native Swift iOS client for Nextcloud, including file synchronization, File Provider and notification extensions, sharing and widgets.
- License: README identifies GPLv3 and the Apple App Store exception in `COPYING.iOS`. The repository also includes `LICENSES/` and REUSE metadata. Preserve per-file attribution/license headers.
- Build notes: README describes Xcode, Swift Package Manager and a required Firebase `GoogleService-Info.plist`. No Firebase plist, credentials, signing identities or developer configuration were imported.
- GitHub metadata reports 1,097,266 KiB repository size, while the pinned recursive tree contains 1,569 entries and 27,873,562 blob bytes. Repository size includes Git storage/history and is not current-tree payload size.
- Decision: preserve complete tracked tree via submodule; no app runtime integration or build is claimed.

## Home Assistant iOS

- Purpose: Home Assistant Apple-platform companion app, including Swift app sources, widgets, Watch app, build tools and frontend WebView integration.
- License: Apache-2.0, declared by upstream README and GitHub metadata.
- Build notes: README describes Xcode, Bundler/Fastlane, Homebrew and Swift Package Manager. These dependencies are not installed by this import.
- Important project policy: upstream `AI_POLICY.md` says autonomous agents are not allowed to contribute to Home Assistant projects and AI-assisted contributions require human review and understanding. OpenMind treats this source as read-only reference material and must not create autonomous issues, PRs, reviews or comments for this project.
- Decision: preserve complete tracked tree via submodule; no app runtime integration or build is claimed.

## DuckDuckGo iOS (archived)

- Purpose: historical DuckDuckGo iOS privacy browser source, including browser UI, WebKit integration, autofill, privacy protection components, extensions, tests and build configuration.
- License: Apache-2.0; `NOTICE` is present and retained in the upstream submodule.
- Maintenance state: GitHub metadata marks this repository archived. Its README says development moved to https://github.com/duckduckgo/apple-browsers and that this repository no longer accepts contributions. The requested repository is retained as a historical reference; the successor was not substituted.
- Nested submodule: `submodules/privacy-reference-tests` points to https://github.com/duckduckgo/privacy-reference-tests at commit `6133e7d9d9cd5f1b925cab1971b4d785dc639df7`. Recursive initialization is needed to materialize it.
- Decision: preserve complete tracked tree and nested gitlink via submodule; do not treat this archived tree as current DuckDuckGo iOS implementation.

## Inventory format and retrieval

Each JSON index entry records upstream-relative `path`, Git `mode`, object `type`, object `sha` and blob `size` where available. The source manifest records default branch, pinned commit, tree SHA, entry counts, license notes, nested gitlinks and index part filenames. These indexes are metadata, not copies of file payloads.

Run from a OpenMind checkout:

```bash
git submodule update --init --recursive
```

This materializes pinned upstream working trees in their original directory structures. It does not flatten source files into OpenMind's own Git object database or include untracked release assets, package-manager caches, hosted binaries, signing identities or secrets.

## Non-goals and validation limits

- No iOS application was built, signed, launched or tested in an Xcode simulator in this import.
- No dependencies were installed and no API credentials, Firebase configuration, signing certificates or developer IDs were added.
- No project code was copied into `library/` or activated by OpenMind runtime.
- A complete recursive tree inventory is not a line-by-line code audit, dependency audit, vulnerability assessment or license opinion for every third-party dependency.
- Recheck upstream commit pins and maintenance state before future implementation work.
