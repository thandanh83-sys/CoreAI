# Android source repository review

Reviewed 2026-11-29. OpenMind baseline was re-fetched immediately before changes: `2710f57fce8dc2ba3408faa42aea6d3098479a29` (tree `7263115a2531cf136cb3aaa8f518a7f4ad579fad`). This is a repository metadata, README, license and complete recursive Git-tree review; it is not a line-by-line source-code security audit or an Android build/test claim.

## Summary

| Upstream | Branch | Pinned commit | Tree entries | Blobs | Blob bytes | License | OpenMind decision |
|---|---|---|---:|---:|---:|---|---|
| [open-android/Android](https://github.com/open-android/Android) | `master` | `1e785fb7e2c4b6c0b8ce996b74f7c5a3b9bd1572` | 1 | 1 | 19,040 | No LICENSE file or GitHub license declaration found; redistribution permission unverified | Metadata-only; no code redistribution |
| [hmkcode/Android](https://github.com/hmkcode/Android) | `master` | `a301aa4b1b6b684978f15e7528507ac350aea3f2` | 797 | 412 | 3,240,103 | No LICENSE file or GitHub license declaration found; redistribution permission unverified | Metadata-only; no code redistribution |
| [owncloud/android](https://github.com/owncloud/android) | `master` | `268c1284e0be4417a4adf01ca4a7785df7e75287` | 2889 | 2146 | 33,179,261 | GPL-2.0 | Pinned submodule; reference-only |
| [bitwarden/android](https://github.com/bitwarden/android) | `main` | `2461e3bc9b0f77778ff963bb011d83e59aff8f31` | 4608 | 3180 | 39,934,139 | GPL-3.0 | Pinned submodule; reference-only |

Combined complete recursive inventory: **8,295 entries, 5,739 blobs, 2,556 directories and 76,372,543 tracked blob bytes**. All four GitHub recursive tree responses were non-truncated. The indexes record upstream-relative paths, Git modes, object types, SHAs and blob sizes; they do not copy upstream file payloads.

## Repository findings

### open-android/Android
- Curated Android learning/resource directory. Its README covers Kotlin lessons, project/library references, networking engines, custom controls, audio/video, utilities, image loading and databases.
- The pinned Git tree contains only one tracked file: `README.md` (19,040 bytes); this is a link/catalog repository, not a full Android application source tree.
- README links to separate repositories `open-android/Android1`, `Android2` and `Android3`. Those repositories were not among the four supplied URLs and were not imported.
- No LICENSE file or GitHub license declaration was found. Do not copy or redistribute its README or linked project contents as if they were permissively licensed.
- Decision: metadata/tree index only; no submodule and no runtime integration.

### hmkcode/Android
- Complete example projects accompanying Android blog posts.
- The complete tree contains 797 entries (412 blobs), including examples for camera, custom views, connectivity/location, HTTP and asynchronous tasks, JSON requests, RecyclerView, SQLite, navigation, menus, swipe tabs and older Android APIs.
- Root documentation is `readme.md`; it describes the repository as example code for hmkcode.com blog posts.
- No LICENSE file or GitHub license declaration was found. A public repository is not automatically permission to copy or redistribute its code.
- Decision: metadata/tree index only; no submodule, copied source files, dependency installation or runtime integration.

### owncloud/android
- Official Kotlin Android client for ownCloud Classic and ownCloud Infinite Scale (oCIS), with file browsing, synchronization/sharing, photo galleries, Spaces, passcode lock and biometric authentication.
- Architecture is divided across app, data, domain, communication/library and test-support modules. Upstream setup documentation describes Android Studio/Gradle build setup.
- License: **GPL-2.0**, verified from `LICENSE.txt` and upstream README. Preserve original license and notices inside the upstream repository.
- Development/process observations: upstream asks for signed commits and DCO sign-off, uses a rebase workflow and Conventional Commit guidance. Security reports must use ownCloud's private reporting channel rather than public issue disclosure.
- Decision: pinned Git submodule at `268c1284e0be4417a4adf01ca4a7785df7e75287`, kept separate and reference-only. No OpenMind dependency, component, credentials, build configuration or application code is activated.

### bitwarden/android
- Android Password Manager and Authenticator.
- Architecture documentation describes multiple application and library modules, data sources/managers/repositories, ViewModels/MVVM, Jetpack Compose screens, state hoisting and navigation.
- README documents Android SDK compatibility, JDK 21 setup, Gradle, dependency declarations and code-style setup. The inspected revision reports minimum SDK 29 and target SDK 37; these are upstream README claims, not a OpenMind build configuration.
- License: **GPL-3.0**, verified from `LICENSE.txt` and GitHub metadata. Preserve original license and notices inside the upstream repository.
- Security policy directs vulnerability reports to Bitwarden's HackerOne program and requests authorized, non-disruptive research. OpenMind does not automate security testing, account access or submissions against this service.
- Decision: pinned Git submodule at `2461e3bc9b0f77778ff963bb011d83e59aff8f31`, kept separate and reference-only. No credentials, GitHub token, signing data, dependencies or application code are activated.

## Import layout and boundaries
- `sources/android-platforms/owncloud-android` and `sources/android-platforms/bitwarden-android` are gitlinks pinned to the exact inspected commits. Their original source trees and license files remain upstream submodule content.
- `open-android/Android` and `hmkcode/Android` are represented only by source metadata and complete Git-tree indexes because no license was found.
- `research-source-indexes/` contains one complete JSON index per requested repository. Indexes are provenance metadata, not copies of source code.
- All four entries are registered in `CATALOG/repositories.json`; source documentation and import status are updated. No active component or agent count changes.
- Initialize the two pinned submodules with `git submodule update --init --recursive`. A normal clone without submodule initialization does not materialize their source files.
- No APK, signing key, GitHub PAT, Firebase configuration, passwords, account data, hosted build artifact or external package cache was imported.

## Validation boundary
- All four recursive trees were checked for `truncated: false`; commit and tree SHAs are recorded in the manifest and per-source indexes.
- The repository validator checks the manifest, index counts, .gitmodules declarations and committed mode-160000 gitlink SHAs for the two pinned submodules.
- No Android Studio/Gradle build, emulator test, app installation, penetration test or line-by-line source audit is claimed by this documentation/import pass.
