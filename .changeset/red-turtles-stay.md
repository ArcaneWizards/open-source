---
'@arcanewizards/timecode-toolbox': patch
---

Disable Remote Access by default

The [Remote Access](https://arcanewizards.com/docs/timecode-toolbox/advanced/remote-access)
feature of Timecode Toolbox now requires users to manually specify a different interface.

This is to decrease the severity & impact of any future vulnerabilities like
[GHSA-88v7-2chj-62c5](https://github.com/ArcaneWizards/open-source/security/advisories/GHSA-88v7-2chj-62c5).
Users will now need to explicitly specify when they want this feature enabled
via the settings interface.
