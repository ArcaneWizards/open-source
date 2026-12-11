---
'@arcanewizards/timecode-toolbox': patch
---

Introduce the environment variable `IFACE`

The network interface used by the app can now be hard-coded / locked by
specifying this environment variable.

To allow connections from any interface,
the value `*` can be specified.

This differs from the usual environment variable `HOST` as you need to specify
the name of the network interface rather than the IP address of it.
