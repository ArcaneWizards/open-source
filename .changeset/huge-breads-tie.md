---
'@arcanewizards/sigil': minor
---

[breaking]: Removal of `getPathForFile` & `selectDirectory`

The default convenience functions for interacting with local files when used in
electron windows encouraged architectures that could give rise to untrusted
search path vulnerabilities (CWE-426),
by allowing configuration changes to file paths to be driven via messages from
UI windows -> the server,
instead of requiring that these changes are made in a code-path that can't be
accessed from remote users accessing the `@arcanejs` UIs.

The recommended pattern from now is to extend `BaseBrowserContext` with
use-case specific functions to open file / directory selection dialogs,
that then interact directly with the server-side backend code to store these
values in a data structure that can't also be modified via the @arcanejs proto.
