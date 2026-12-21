# @arcanewizards/sigil

## 0.8.2

### Patch Changes

- a623bba: Introduce contentPosition for Select component.
- a623bba: Introduce FloatingBoundary

  Rename and move TooltipBoundary to FloatingBoundary,
  and also use this for Select components. Beyond this, use the boundary
  as the parent component to portal to, avoiding a class of z-index issues.

## 0.8.1

### Patch Changes

- 516bd62: Improve some styling for toolbars & title-bars
  - icon-only buttons are now always 1:1 aspect ratio (on toolbars and titlebars)
  - consistently use gap for toolbar contents, and remove margin from buttons
    (this aligns some of buttons that were not correctly aligned before)
  - `ToolbarSegment` now align-self to stretch to the full height of the toolbar
  - Toolbar variants of `ControlButton` now stretch to match the height of their
    parent, to ensure buttons are always aligned for a toolbar row.

- 49c8054: Add CSS variables for font families;
- 516bd62: Introduce loading state for ControlButton
  - loading property can be a boolean value that will hide the button contents,
    and display the standard ring spinner
  - when onClick returns a promise, the loading state will display and the button
    will be disabled until it fully resolves/rejects,
    unless loading property is defined.

## 0.8.0

### Minor Changes

- 14d4ae1: [breaking]: Removal of `getPathForFile` & `selectDirectory`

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

- 14d4ae1: [breaking] - Listen to loopback interfaces by default

  Rather than listening on host `0.0.0.0` by default when no custom config is
  specified, listen to the first internal (loopback) interface found.

  This is to decrease the severity & impact of any future vulnerabilities like
  [GHSA-88v7-2chj-62c5](https://github.com/ArcaneWizards/open-source/security/advisories/GHSA-88v7-2chj-62c5).
  Users will now need to explicitly specify when they want the application to
  listen to network interfaces reachable by other devices.

### Patch Changes

- fd913c4: Add Outfit & Google Sans Code font to resources and tailwind
- 3d4d879: Adjust purple colors for more contrast

  Adjust the colors used for the purple color theme to increase the contrast
  for text and make it clearer.

- Updated dependencies [fd913c4]
  - @arcanewizards/sigil-assets@0.1.2

## 0.7.0

### Minor Changes

- 23329fd: Upgrade zod to v4

### Patch Changes

- ace4482: Extract button classes into utilities
- ace4482: Allow manual position to be specified

  For control components that allow or require a `position` to be specified,
  `manual` can be specified to avoid setting any grid positions for the component,
  for use in bespoke grids.

- Updated dependencies [23329fd]
  - @arcanewizards/apis@0.2.0

## 0.6.2

### Patch Changes

- 124121f: Introduce direction in ControlButtonGroup

  Allow button groups to be oriented vertically,
  and adjust the button radiuses of the buttons accordingly.

## 0.6.1

### Patch Changes

- 3a989ff: Preload fonts

  Ensure that if there are no icons in-use,
  that when an icon is displayed,
  that there is no FOUC and the icon displays immediately.

## 0.6.0

### Minor Changes

- 81fb95a: Adjust font sizing to consistently use rem / em
  - Control button now use explicit size
  - Control icons now inherit size from button
  - Everything is using rem sizing, and we advise setting a font-size of
    0.875rem for `body` in the main css of your app.

## 0.5.4

### Patch Changes

- 45c8fee: Add additional type-safety to additionalFiles

  Make the type for the `additionalFiles` option stricter so that any
  extension of the original files will require that the adhere to
  ToolkitAdditionalFiles too.

## 0.5.3

### Patch Changes

- aaa7c8c: Export sigil asset types and functions from runtime

  Export getSigilServerAssets and SigilServerAssets so that apps can more easily
  extend the static assets available.

## 0.5.2

### Patch Changes

- f4f8bb2: Improve published type for SIGIL_COMPONENTS

  Upgrade @arcanejs so that the published type definition for `SIGIL_COMPONENTS`
  is more complete, and allows usage in `runSigilApp` without the need for
  referencing the source-code or doing type-coercion.

## 0.5.1

### Patch Changes

- ce34dca: Make additional styling adjustments for new design

  When integrating the new sigil design into Arcane Desktop,
  there were several areas that required some fine-tuning.

- Updated dependencies [f5008a5]
  - @arcanewizards/apis@0.1.0

## 0.5.0

### Minor Changes

- e1719bc: Introduce new skeuomorphic design for to sigil apps

  To make it easier for users to understand how to interact with apps built with
  sigil, refresh the look of buttons and inputs to look more 3D

- e1719bc: Introduce `ControlMultiOptionButtonGroup` and `ControlEnabledDisabledButtonGroup`

  Introduce 2 convenience components for controls where there are a small number
  of options

### Patch Changes

- 2ccab9b: Change default margin of ControlParagraph

## 0.4.0

### Minor Changes

- e5bf408: [breaking] Improve efficiency of internal log handling

  Switch from using Array to FiFo for log storage,
  which allows for O(1) log appending and retrieval.

  This also decreases the limit for the default number of entries to 100.

  As part of this, breaking changes have been made to the API,
  however if the default App-Shell is being used directly,
  it should not require any code changes.

### Patch Changes

- e5bf408: Limit the maximum number of log entries displayed in frontend to 100
- Updated dependencies [b3238bb]
- Updated dependencies [271713b]
  - @arcanewizards/net-utils@0.3.0

## 0.3.1

### Patch Changes

- Updated dependencies [a660b9e]
  - @arcanewizards/net-utils@0.2.0

## 0.3.0

### Minor Changes

- 1e23fdb: Automatically handle uncaught exceptions and rejections

  Improve app stability by automatically routing unhandled rejections into the logger, and preventing app from crashing.

## 0.2.1

### Patch Changes

- cf00003: Add optional extra system information

  Allow a sigil app to include additional system information to display in
  the Debugger component, such as additional paths.

## 0.2.0

### Minor Changes

- c274364: Introduce a new `ShowFileConfig` and `ShowFileSaveAsButton` components

  Introduce new components for the UI / frontend for consistently managing show
  files across sigil-based apps. The first usage of this component will be in
  Arcane Desktop, but additional usages (e.g. timecode-toolbox) are expected
  later on.

### Patch Changes

- c274364: Expand user-actions module with more utilities
  - `ActionResponse` type, designed to allow for more rich error messages from
    e.g. server actions
  - `mapUserActionState` (basic functional map function over `UserActionState`)
  - `useUserAction` - a react hook for managing state relating to user actions
    and promise-based calls

- c274364: Add sigil-grid tailwind utility classes
- c274364: Add vAlign attribute to ControlLabel
- c274364: Introduce ControlFileButton component

  This is a special-case of a ControlButton,
  designed to load files from the users' system.

- 4889337: Avoid calling setPositionState with bad position

  Avoid calling `setPositionState` in browser media session with a position that
  is less than 0 or greater than the duration of the loaded media.

## 0.1.12

### Patch Changes

- a928575: Introduce a new UpdateDetails component for release notes
- 4d6879f: Clear the update state when checkForUpdates is disabled
- 19c0ae4: Introduce new components related to user actions
  - UserAction related types (loaded, idle, success, error)
  - new Spinner component
  - new Alert components
  - new LoadingWrapper and UserActionAlert components

- 37d7c04: Export utils module and apiContentToReact
- a928575: Migrate UpdateBanner component from `timecode-toolbox`
- cf23d63: Migrate UpdateChecker into sigil package
- 19c0ae4: Add & fix some new Tailwind spacing variables
- 5c29ceb: Allow for UpdateBanner and UpdateDetails classes to be customized
- Updated dependencies [19c0ae4]
- Updated dependencies [a928575]
- Updated dependencies [19c0ae4]
  - @arcanewizards/apis@0.0.2

## 0.1.11

### Patch Changes

- 4e80657: Fix arrow-enter bug in ControlInput / InputWithDelayedPropagation

  Previously, when an arrow key was used to edit an input
  (e.g. pressing up/down in a number input)
  enterPressed would be sent as true. This fixes that bug now so it will not be
  true when an arrow key is pressed.

  Also make sure that when a user presses Enter,
  that an onChange event is fired even if the value has not changed
  so that the UI can effectively respond to this to e.g. close dialog windows.

## 0.1.10

### Patch Changes

- a65eaac: Allow debugger text to be selected

  Previously, it wasn't possible to select the text from the Debug Tools window,
  making copying sections of the log, or the system paths, difficult.

- 1fa54e5: Some minor updates to ControlInput & InputWithDelayedPropagation
  - Introduce a hasError property on ControlInput
  - Allow Esc key to reset value to last value provided by the prop

## 0.1.9

### Patch Changes

- 04a01dc: Fix media session in browser windows

  Fix a bug where `createBrowserMediaSession()` was called multiple times,
  leading to apps being unable to register handlers correctly when run
  in the browser.

## 0.1.8

### Patch Changes

- 661bff4: Refactor close confirmation API

  Make it possible for electron apps to block closing windows properly by
  listening to the `close` event,
  by introducing a new API for registering window close confirmation behavior.

## 0.1.7

### Patch Changes

- 858eb09: Allow using hint with sigilColorUsage

## 0.1.6

### Patch Changes

- ce37aec: Introduce new appListenerChangesHandledExternally property

  Introduce a new appListenerChangesHandledExternally property to the browser
  context that indicates to the frontend code if any changes to the app listener
  will be handled externally (by e.g. electron),
  or whether the frontend code should attempt to repair the URL manually.

- ce37aec: Introduce new network config zod types
- e684bc3: Introduce destructive buttons & increase dialog gap
  - Introduce a destructive mode to ControlButton to display buttons as red
  - Increase the gap between control buttons in dialogs

- 4b58c49: Prevent iOS zooming-in when focusing inputs

  Prevent the default behavior of iOS zooming in to small inputs
  (e.g. in timecode-toolbox when opening the edit dialog)

  see #34

- ce37aec: Prefer loopback (internal) interface in AppListenerManager

  When multiple application listeners are available,
  prefer the connection that's bound to an internal / loopback interface.

## 0.1.5

### Patch Changes

- 3d66107: Use label for ControlLabel

  This allows using the htmlFor prop to link the label to the input.

- 879ce15: Introduce ControlColoredSelect

  Generalize the functionality from ControlColorSelect
  so that it can be used for other types of select
  where each option has a color associated with it.

## 0.1.4

### Patch Changes

- 25a2f2b: Pull out styling hooks into own module

  To allow for the core styling module to be used in server components,
  pull out the hooks into their own module,
  so that useEffect will not be imported unless required.

## 0.1.3

### Patch Changes

- 7ddc46b: Include license in package files
- Updated dependencies [7ddc46b]
  - @arcanewizards/net-utils@0.1.3

## 0.1.2

### Patch Changes

- aadf8ef: Introduce README
- Updated dependencies [aadf8ef]
  - @arcanewizards/net-utils@0.1.2

## 0.1.1

### Patch Changes

- Initial version publication from Actions
- Updated dependencies
  - @arcanewizards/net-utils@0.1.1
