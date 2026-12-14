# @arcanewizards/timecode-toolbox

## 0.5.6

### Patch Changes

- 14d4ae1: Introduce the environment variable `IFACE`

  The network interface used by the app can now be hard-coded / locked by
  specifying this environment variable.

  To allow connections from any interface,
  the value `*` can be specified.

  This differs from the usual environment variable `HOST` as you need to specify
  the name of the network interface rather than the IP address of it.

- fd913c4: Start using the fonts Outfit & Google Sans Code.

  They are both slightly more stylized sans-serif fonts,
  and it means text now appears consistently across all operating systems.

  See: https://github.com/Outfitio/Outfit-Fonts

- 14d4ae1: **Address High-Severity Security Vulnerability**

  Devices running Timecode Toolbox (both Desktop & Server editions) with versions
  older than this release are vulnerable to an attack that allows someone to
  remotely download any file from that computer if they have direct network access
  to the device, and timecode toolbox is configured to listen on any interface.

  It's highly recommended that you update to this or a newer version if you are
  actively using the app.

- 14d4ae1: Disable Remote Access by default

  The [Remote Access](https://arcanewizards.com/docs/timecode-toolbox/advanced/remote-access)
  feature of Timecode Toolbox now requires users to manually specify a different interface.

  This is to decrease the severity & impact of any future vulnerabilities like
  [GHSA-88v7-2chj-62c5](https://github.com/ArcaneWizards/open-source/security/advisories/GHSA-88v7-2chj-62c5).
  Users will now need to explicitly specify when they want this feature enabled
  via the settings interface.

- 3d4d879: Adjust purple colors for more contrast

  Adjust the colors used for the purple color theme to increase the contrast
  for text and make it clearer.

## 0.5.5

### Patch Changes

- 336f30a: Upgrade some internal dependencies (zod)

## 0.5.4

### Patch Changes

- 0c1b802: Avoid splicing the LTC writer output on small timeline adjustments

  Play state updates that shift the timeline by up to 10ms (such as clock-sync
  jitter between the browser and server) are now slewed in gradually instead of
  jumping the waveform mid-frame. Previously each adjustment produced a frame with
  the wrong number of bits, which LTC readers would drop or misread as an
  unrelated timecode.

- 15d9877: Minor optimization

  Ensure that a more production-ready build is produced,
  avoiding bugs and optimizing the bundle using react-compiler,
  and minifying the code for faster execution & removal of dead code.

## 0.5.3

### Patch Changes

- 874ebc2: Ensure that SMPTE mode is sent with stopped frames in MTC

  Make sure that the configured SMPTE mode is used when sending stopped timecode
  frames over MTC.

  Fixes https://github.com/ArcaneWizards/open-source/issues/119

## 0.5.2

### Patch Changes

- 28d6138: Update Timecode Toolbox for compatibility with ShowKontrol R27

  ShowKontrol R27 made some changes to the way they implement TCNet,
  and some changes were required for compatibility with R27 on MacOS.

## 0.5.1

### Patch Changes

- 5347cbb: Introduce new Timecode Toolbox Icon
- 2ccab9b: Fix memory leak and other performance improvements

  Prior to this version, we were incorrectly building with the dev version of
  react-reconciler, both for the server and GUI,
  meaning that over time the app would be taking performance measurements
  and eventually reach 1M measurements and crash the UI or the main app.

  We now build with the production version of react-reconciler,
  meaning that these measurements are disabled,
  and memory usage is substantially better in general.

- e1719bc: New UI Design

  The UI design has been refreshed to make it easier for users to understand how
  to interact with various UI elements, in particular buttons and text inputs.

## 0.5.0

### Minor Changes

- b3238bb: Introduce CLX (Clockworks) Input

  [Clockworks Server](https://clockworks.live/products/server) and
  [Clockworks Gateway](https://clockworks.live/products/gateway) can now be used
  to feed timecode info into Timecode Toolbox, including track metadata.

  This means you can now connect Serato, Traktor and VirtualDJ to Timecode
  Toolbox, along with Denon DJ equipment.

  Clockworks Gateway can also be used as an alternative to ShowKontrol or
  Pro DJ Link Bridge to connect to Pioneer DJ equipment.

### Patch Changes

- 271713b: Use native MacOS API to request local network access

  On some macs, despite the 2 releases since 0.4.7,
  local network access was still blocked.

  We're now trying a different approach to request local network access when it's
  needed that should, hopefully, resolve the issue

- 2299816: Allow configuring for multiple sending hosts for CLX

  Allow CLX inputs to be configured with different behavior when receiving messages
  from multiple hosts, or from multiple source ports on the same machine.

  Users can choose to either consider this a single timecode, and use the latest
  value for all of them, or treat them as independent sources that can be
  monitored or linked separately to outputs.

- Updated dependencies [271713b]
  - @arcanewizards/net-utils-native@0.2.0

## 0.4.9

### Patch Changes

- 897d4ea: Use Bonjour to request local network access

  MacOS was still not showing a prompt to request local network access when users
  try to use TCNet. This changes introduces use of Apple's Bonjour framework to
  try and encourage MacOS to display a local network request prompt.

- 897d4ea: Fix error message on app close

  Address the error message that was appearing in release 0.4.7,
  when the user tries to quit the app.

  Fixes [#163](https://github.com/ArcaneWizards/open-source/issues/163)

## 0.4.8

### Patch Changes

- f9534bb: Fix requesting local network access for ArtNet and TCNet.

  Starting from MacOS 15 Sequoia, apps that require local network access need to
  provide a description as to why they need it. WIthout this, only apps that had
  previously been allowed through would work, and otherwise they would silently
  fail. A description is now provided for Timecode Toolbox.

## 0.4.7

### Patch Changes

- 1e23fdb: Improve app stability by preventing unexpected errors crashing app

  Previously, minor logical errors,
  or intermittent Network, MIDI errors etc...
  would cause the entire app to crash.
  Now it will be logged to the debugger instead,
  and errors can be seen and shared with others.

  This was implemented by updating `@arcanewizards/sigil`,
  which now handles this by default.

## 0.4.6

### Patch Changes

- 8413b04: Fix occasional MacOS MIDI crashing

  CoreMIDI can sometimes return with response code -304 when attempting to
  initialize a client to listen for changes to the MIDI devices.
  Timecode Toolbox now handles this by falling-back to polling mode if this error
  is encountered. It is usually temporary, and future attempts to establish
  listeners (e.g. after the app is restarted) usually works.

## 0.4.5

### Patch Changes

- a928575: Start displaying release notes of new updates
- 19c0ae4: Update API used for getting update information
- 19c0ae4: Switch from displaying MIT license to EULA

  In the published version of the application,
  we're now showing the EULA instead of the MIT license,
  so that users agree to our privacy policy before the app
  make calls to the ArcaneWizards update API.

  The app is still open sourced and the source code remains licensed under
  MIT and available on GitHub for anyone to modify and redistribute.
  The EULA only governs usage of the built app.

## 0.4.4

### Patch Changes

- 0a5f769: Fix TCNet / Pioneer / ShowKontrol integration on MacOS

  A previous change to attempt to fix TCNet binding in Windows inadvertently broke
  the MacOS implementation.

  A proper fix has now been implemented, and tested with real Pioneer equipment and
  the most recent version of ShowKontrol (v26.5.12).

## 0.4.3

### Patch Changes

- 1bee456: Fix bug in windows, prevent multiple simultaneous instances (#131)

  Previously, it was possible to launch multiple instances of Timecode Toolbox on
  windows, resulting in multiple icons in the system tray that would need to be
  individually closed, and potentially resulting in interference on TC protocols,
  or inability to listen to interfaces.

  This is now prevented, and only one instance of Timecode Toolbox may be run at
  any one time.

  fixes #131

- fd60072: bug: Fix retransmission of paused / stopped timecode states (#128)

  Previously, all SMPTE outputs (ArtNet, MTC & LTC) would intermittently
  re-transmit frame information for paused timecodes
  (such as when internal timing information changed).

  This bug has now been addressed, so that frames are only transmitted if the
  information being transmitted has actually changed,
  and not only related data that doesn't affect the timecode timing.

- 3974533: Improve MacOS MIDI integration & Properly shut-down (#130)
  - Properly tear-down the MIDI module during shutdown.
  - Allow the MIDI module to produce log messages
  - Only initialize a single instance using midi()

- Updated dependencies [3974533]
- Updated dependencies [3974533]
  - @arcanewizards/midi@0.1.3

## 0.4.2

### Patch Changes

- Fix windows build
- Updated dependencies [d6ec3c1]
  - @arcanewizards/midi@0.1.2

## 0.4.1

### Patch Changes

- 9e8d4c6: Address react render errors/warnings

  Address some warnings and errors that were printed directly to the stdout
  in the timecode toolbox process, mostly related to missing keys and
  invalid calls to setState within render methods.

- 9e8d4c6: Better handling of native module loading errors

  When there are issues loading the native `midi` module,
  catch the errors and log appropriately,
  and display an error on the relevant inputs and outputs.

- 9e8d4c6: Fix MIDI usage in Intel Macs

  An issue with the native MIDI module meant that the app crashed when MIDI
  inputs or outputs were created, this should now be addressed.

- Updated dependencies [9e8d4c6]
  - @arcanewizards/midi@0.1.1

## 0.4.0

### Minor Changes

- 3acf75c: Add support for LTC Inputs & Outputs

  You can now select audio devices & specific channels to input / output
  Linear Timecode from/to, with the usual Frame-Rate & Delay/Offset options,
  and taking into account playback speed.

  For now, Input is limited to 2 channels (due to chromium / electron limitations),
  however some users may be able to get round this
  (e.g. if using Firefox and connecting to the remote port).

### Patch Changes

- 4e80657: Allow Audio Player Volume Changes

  Allow users to adjust the playback volume for Audio Player generators.
  This control is a per-device setting that will only reflect configuration for
  local playback, but will be synchronized across all windows for a particular
  device, regardless as to whether they're accessed remotely or via the
  application windows.

- 8c81e94: Allow for Audio Output Device Selection

  Allow for users to configure audio players to go to specific audio output devices,
  this allows for multiple players to go to different outputs on the same device.

  This configuration option is like audio volume,
  and only affects the current device being interacted with.

- 4e80657: Allow Audio Player generator speed changes

  Audio Players can now be configured with specific speeds,
  which is a configuration option that applies to any device that may be playing
  the audio.

  For example if the audio is being played remotely,
  and speed is configured from the local device,
  the remote device will immediately change playback speed.

## 0.3.1

### Patch Changes

- a65eaac: Allow debugger text to be selected

  Previously, it wasn't possible to select the text from the Debug Tools window,
  making copying sections of the log, or the system paths, difficult.

- 5d6029f: Introduce system clock generator

  Allow users to configure a clock generator to use the system time rather than
  have controlled playback. Users can also select different timezones to the
  default system timezone.

- 05fa056: Keep player running when settings/debugger/info opened

  Previously, when opening any of the other app windows while music was playing,
  the music would stop without any warning. Now it continues playing in the
  background.

  fixes 82

- fb725fa: Add more config metadata to timecodes UI
  - ArtNet & TCNet Inputs now display interface name & IP address
  - ArtNet Outputs now display interface name & IP address, or hostname
  - MIDI Inputs & Outputs now display device type (virtual vs physical)
    and device name
  - System clock generators now show timezone when it's different to
    system clock

  All this information is displayed at the top of the timecode alongside
  the name. If a name is set, that will be shown first (to the left),
  with the metadata shown after. If no name is set,
  the metadata is shown to the left of the placeholder.

- 1fa54e5: Improve usability of Delay config
  - Make it clear that delay field can also be used for an offset
  - Highlight either Offset or Delay, depending on whether the value is negative
    or positive.
  - Allow users to enter offsets/delays using a timecode format,
    and display this by default in the config options

  fixes #78

## 0.3.0

### Minor Changes

- 0dfacd9: Introduce MIDI Timecode (MTC)

  It's now possible for you to connect MIDI devices
  (and create virtual devices on MacOS) that allows you to send MIDI timecode
  signals as outputs, and receive them as inputs.

  Right now this feature is only supported on Windows and MacOS,
  but linux support for our CLI users will come at some point in the future.

### Patch Changes

- c63004c: Required Action: Correct Application folder in Windows

  On windows, Timecode Toolbox was incorrectly using the folder `ArcaneDesktop` to
  install itself, which was incorrect and conflicting with our other application
  that's currently in early-access.

  This will probably mean that when you install this version, the existing version
  will remain installed, which will require you to manually uninstall it yourself.

- cd35667: Introduce clearer messages for misconfigured Art-Net
  - Display a warning when broadcast is configured for a loopback interface
  - Display a warning when no interface has been selected

- Updated dependencies [3e62576]
- Updated dependencies [3e62576]
- Updated dependencies [816aa78]
  - @arcanewizards/midi@0.1.0

## 0.2.1

### Patch Changes

- 4d71081: Add links to help and support pages

## 0.2.0

### Minor Changes

- 04a01dc: Implement local audio player generator (#54)

  Implement a brand new feature that allows for music files to be loaded into
  the app, and used as a timecode source. Players can load music on the same
  device, or remotely via a web browser. Multiple devices are also able to
  control playback regardless as to which device is playing the music.

- 04a01dc: Allow delay to be added to clock generators

### Patch Changes

- 588a2e7: Update electron and dependencies

  Update electron from v33 to v41, addressing a number of security vulnerabilities
  in addition to security updates from other dependencies in use by the app.

## 0.1.7

### Patch Changes

- 4755e41: Ensure TCNet errors are correctly displayed

  Previously only warnings were being displayed on the timecode itself,
  and you needed to go to the logs to see errors.

- f65c6ee: Fix port binding in inputs for windows (#70)

## 0.1.6

### Patch Changes

- 0d50503: Address Art-Net output loop forking.

  Maintaining a custom frame event loop using `setTimeout` caused previous
  ArtNet states to continue sending even though they should have stopped.

  This issue has now been addressed.

  fixes #66

## 0.1.5

### Patch Changes

- 858eb09: Correct some input/output mis-labelling
- 4fdb9d6: Make it more obvious when output/input is paused/disabled

  Replace the timecode display with a pause icon when an input/output is disabled,
  making it very clear when a timecode won't be sending/receiving a signal.

  Fixes #31

- 858eb09: Clearly display when an output is linked to something

  Previously, it wasn't obvious when an output was connected to an input or
  generator, and which input or generator was linked.

  This is now prominently displayed underneath the output type & name.

  Fixes #55

- 6d025db: Fix Art-Net Drift

  The previous implementation of our artnet timecode broadcast would regularly be
  out by about 1 frame, due to us not timing sending of the packets appropriately,
  and rounding down to the nearest frame when converting millisecond timecodes
  to frame timecodes.

  We now schedule appropriate timeouts based on when the next frame starts.

  Fixes #30

- e342d52: Display errors & warnings prominently

  Display any errors and warnings for inputs / outputs
  (such as network / connectivity issues)

  Fixes #59

## 0.1.4

### Patch Changes

- 9281c7c: Address browser access to desktop edition of timecode-toolbox (#33)
- e684bc3: Introduce delete buttons

  It's now possible to delete inputs, generators, and outputs.

- 4b58c49: Prevent iOS zooming-in when focusing inputs

  Prevent the default behavior of iOS zooming in to small inputs
  (e.g. in timecode-toolbox when opening the edit dialog)

  see #34

- ce37aec: Allow for the main port used by timecode-toolbox to be configured

  Timecode-Toolbox will use attempt to find an open port in a range
  on all interfaces by default,
  but now users can customize the interface and port or range of ports
  that the app uses for its websocket & browser UI.

  Port config can be overridden with the PORT variable

- 4d0e305: Fix icon size for some resolutions

  The icon generation for some resolutions seems to be an incorrect size. This
  change regenerates all icon images for timecode-toolbox.

- 4b58c49: Correct height on iOS devices

  When using a browser on iOS to connect to timecode-toolbox,
  Ensure that the full UI is visible.

## 0.1.3

### Patch Changes

- b091c07: Updated app icon to latest version
- b091c07: Flesh out README with a bit more information

## 0.1.2

### Patch Changes

- ec49a94: Add README to timecode-toolbox

## 0.1.1

### Patch Changes

- eb97d76: Add missing shebang for timecode-toolbox executable
- 7ddc46b: Include license in package files
- 7ddc46b: Remove source from package

  The source code was incorrectly included in the published npm package,
  this was bloating the package, and so now only specific files are published.

- 7ddc46b: Include license & source details in UI

  Introduce a new "license" view that displays the monorepo & package license.
  Also add links to the source code.

- 6517f17: Implement periodic check for updates

  Using a dedicated API endpoint,
  automatically check for updates periodically,
  and display a banner when an update is available,
  giving the user an appropriate link to download the latest version.

  This behavior can be configured in the app settings.

- 7ddc46b: Introduce a license gate on startup

  Require that users accept the disclaimer from the MIT license before
  being able to use the software

## 0.1.0

### Minor Changes

- 046e311: Allow timecode-toolbox to be run from cli

  Introduce a "bin" entry to allow for the package to be installed via npx,
  or globally, and executed easily on a host machine.

### Patch Changes

- 109936d: Correct dependencies in timecode-toolbox

  Certain dev dependencies were incorrectly listed as normal dependencies,
  meaning they would be incorrectly installed.

## 0.0.3

### Patch Changes

- Introduce Appearance Settings

  Make it possible to choose between light/dark/os mode,
  and to pick a primary interface color.

- Introduce new clock generator

  Introduce a new generator that uses the local time of the system clock,
  and can be started, stopped, reset etc...

  This can be connected to an output like all the existing inputs.

- Allow individual timecodes to be opened in new window

  For cases where users want to be able to focus on one particular timecode,
  or have complex multi-window / workspace. /monitor setups where they want to be
  able to display specific timecodes in different places,
  it's now possible to open a specific timecode in a new window.
