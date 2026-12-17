---
'@arcanewizards/sigil': patch
---

Introduce loading state for ControlButton

- loading property can be a boolean value that will hide the button contents,
  and display the standard ring spinner
- when onClick returns a promise, the loading state will display and the button
  will be disabled until it fully resolves/rejects,
  unless loading property is defined.
