---
'@arcanewizards/sigil': minor
---

[breaking] - Listen to loopback interfaces by default

Rather than listening on host `0.0.0.0` by default when no custom config is
specified, listen to the first internal (loopback) interface found.

This is to decrease the severity & impact of any future vulnerabilities like
[GHSA-88v7-2chj-62c5](https://github.com/ArcaneWizards/open-source/security/advisories/GHSA-88v7-2chj-62c5).
Users will now need to explicitly specify when they want the application to
listen to network interfaces reachable by other devices.
