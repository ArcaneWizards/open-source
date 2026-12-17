---
'@arcanewizards/sigil': patch
---

Improve some styling for toolbars & title-bars

- icon-only buttons are now always 1:1 aspect ratio (on toolbars and titlebars)
- consistently use gap for toolbar contents, and remove margin from buttons
  (this aligns some of buttons that were not correctly aligned before)
- `ToolbarSegment` now align-self to stretch to the full height of the toolbar
- Toolbar variants of `ControlButton` now stretch to match the height of their
  parent, to ensure buttons are always aligned for a toolbar row.
