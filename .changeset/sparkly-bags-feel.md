---
'@arcanewizards/sigil': patch
---

Introduce FloatingBoundary

Rename and move TooltipBoundary to FloatingBoundary,
and also use this for Select components. Beyond this, use the boundary
as the parent component to portal to, avoiding a class of z-index issues.
