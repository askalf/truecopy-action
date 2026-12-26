# Changelog

All notable changes to `truecopy-action` are documented here. The action follows
the moving-major-tag convention: pin `@v1` to track patches, or `@<full-sha>` for
an airtight supply chain.

## [Unreleased]

## [1.2.1] - 2026-12-26

### Fixed
- **An input with a line break cannot issue workflow commands.** When the
  action refuses `mcp`, `mcp-strict`, `command` or `truecopy-ref`, its error
  names the value it got. The runner read a second line of that value as a
  command of its own. The value is now escaped.

## [1.2.0] - 2026-12-26

### Added
- **`mcp: true` holds live MCP servers to their pins.** With `command: verify`
  the action also starts each server pinned in the client config and fails the
  build when its tools, its `instructions` or its launch line changed since the
  pin (truecopy's `verify --mcp`). `mcp-config` names a config other than
  `.mcp.json`, and `mcp-strict` also fails a server nobody pinned. It runs the
  servers' code on the runner, so use it in a job that holds no secrets.
  truecopy before 0.11.0 ignores the flag and reports a clean verify, so the
  action refuses `mcp` on an older `truecopy-ref`.

### Changed
- **Default `truecopy-ref` moved `v0.10.6` to `v0.11.0`.** `verify` now also
  checks an MCP pin's per-tool hashes, and the entry's kind, against the pinned
  manifest: a lock edited to vouch for a different tool used to pass and is now
  `drifted`. `scan` reads a manifest's `instructions` as text, so an injection
  wrapped over two lines is now `flagged`.

### Security
- **Text from a checked manifest or server cannot issue workflow commands.**
  truecopy prints tool names as they are, line breaks included, so a name could
  put `::error::` or another command at the start of a log line. The runner now
  reads no commands while truecopy's output is printed.

## [1.1.3] - 2026-12-12

### Changed
- **Default `truecopy-ref` moved `v0.10.4` to `v0.10.6`.** 0.10.5 makes
  `truecopy --version` print the version, and a lock file in a read-only
  directory now fails at once with the real `EACCES` or `EPERM` error instead
  of spinning a CPU core for 10 s and blaming another truecopy process.
  0.10.6 changes no code. Both install from their signed release tarballs.

## [1.1.2] - 2026-09-27

### Fixed
- **The action now installs on non-root self-hosted runners.** It ran
  `npm install -g`, which writes npm's global prefix. On a runner whose user
  cannot write that prefix (a distro node under `/usr/lib`), the install failed
  with `ENOENT: no such file or directory, mkdir
  '/usr/lib/node_modules/@askalf/truecopy'`. truecopy now installs into
  `$RUNNER_TEMP/truecopy-action` on every runner, and the action runs that
  binary by absolute path. The download and attestation checks are unchanged.
  The bin directory is still added to `PATH` for later steps.

## [1.1.1] - 2026-09-25

This release also moves the `v1` tag, which had been left on v1.0.3 when
v1.1.0 shipped. Until now `@v1` did not have the `require-signed` input: a
workflow setting `require-signed: true` on `@v1` got an "unexpected input"
warning and unsigned pins still passed.

### Security
- **A scanned manifest can no longer forge the `report` output.** The report was
  written to `$GITHUB_OUTPUT` between fixed `TRUECOPY_REPORT_EOF` markers, and
  truecopy prints manifest names verbatim, newlines included. A manifest whose
  name contained that marker on its own line closed the block early, and every
  line after it set a step output of the manifest's choosing (for example a
  replacement `report`). The delimiter is now random per run and regenerated if
  the report contains it. A CI job scans such a manifest and asserts the report
  survives intact.

### Changed
- **Default `truecopy-ref` moved `v0.10.3` to `v0.10.4`.** 0.10.4 fixes
  concurrent pins failing with `EPERM` on Windows (askalf/truecopy#197).
  CI's own pinned installs move with it.

### Fixed
- ShellCheck SC2155 in CI: the signing key is assigned, then exported, so a
  failed read is not masked by `export`'s exit status.

## [1.1.0] - 2026-08-17

### Added
- **`require-signed` input for `verify`.** Fails any pinned entry lacking a
  valid signature from a trusted key. Off by default: a policy ratchet for
  repos whose whole pinned set is signed. Self-tested in CI both ways (an
  unsigned pin fails; a pin signed and trusted in the same run passes).

## [1.0.3]

### Changed
- **Default `truecopy-ref` moved `v0.10.1` → `v0.10.3`.** truecopy 0.10.3 carries its redstamp dependency forward, `0.7.3` → `0.7.5`: a proven bypass of redstamp's deterministic black gate via PowerShell's `-ArgumentList` array form (`'-ExecutionPolicy','Bypass',...`), which scored green while the equivalent space-separated command correctly scored black (askalf/redstamp#124). Since redstamp is the engine every `verify`/`scan` call in this action runs through, a consumer on the old default could miss a skill or MCP server using that evasion shape. No input contract change — a tag, branch, or SHA all still work the same way.

*(The entry below was left over from before v1.0.0 shipped — corrected here since it still claimed the default was `v0.8.0`, three releases stale.)*

### Changed (v1.0.0)
- **Renamed `canon-action` → `truecopy-action`**, tracking the [`canon` → `truecopy`](https://github.com/askalf/truecopy) rename. The old `askalf/canon-action` name still resolves via GitHub's rename redirect; the `canon-ref` input is now `truecopy-ref`.

### Fixed (v1.0.0)
- **`canon.lock` back-compat now works from the action.** The action previously always passed `--lock truecopy.lock`, which defeated truecopy's built-in fallback to a pre-rename `canon.lock` — a repo pinned before the rename would fail the gate looking for a file it never had. The `lock` input now defaults to empty and only passes `--lock` when set to a non-default path, so truecopy resolves `truecopy.lock` → `canon.lock` itself.

### Added (v1.0.0)
- `SECURITY.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`.
- OpenSSF Scorecard + CodeQL workflows (pinned by SHA) and a Scorecard badge.
- Dependabot (`github-actions`) to keep the pinned `actions/checkout` SHA fresh.
- This changelog.

## [0.1.0] — 2026-07-04

### Added
- Initial release: composite action wrapping the engine (then `canon`). `verify` gates the lock for drift / poisoning / publisher trust; `scan` poison-scans manifests, skill directories, or a cloned marketplace repo. Zero third-party action dependencies; the engine is installed at the ref you pin.

[Unreleased]: https://github.com/askalf/truecopy-action/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/askalf/truecopy-action/releases/tag/v0.1.0
