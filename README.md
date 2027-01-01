English | [繁體中文](README.zh-TW.md)

**Download the latest version:** [Installer (DisneyPlus-Setup.exe)](https://github.com/trajis-tech/disney-plus-enhanced/releases/latest/download/DisneyPlus-Setup.exe) · [Portable (DisneyPlus.exe)](https://github.com/trajis-tech/disney-plus-enhanced/releases/latest/download/DisneyPlus.exe) · [All releases](https://github.com/trajis-tech/disney-plus-enhanced/releases)

# Disney+ Desktop

A Windows desktop app that wraps the Disney+ website (disneyplus.com) and adds:

- Netflix-style subtitle styling
- Playback speed
- An episode picker in the player
- An info card when the pointer rests on a title
- Filters, sorting and search inside the watchlist and other lists
- More titles per row in wide windows
- Widescreen fill for 21:9 monitors
- 1080p and 4K HDR playback where the PC supports it
- Dolby Digital Plus 5.1 and Dolby Atmos sound where the PC and its sound output support it

Everything lives in Disney+'s own UI: its **Settings** page (profile icon → Settings) and the player's **Settings** menu. No browser extensions are needed.

![The player's Settings menu with Subtitle Styling, Playback quality and Widescreen fill; the speed button is to the left of Settings](docs/screenshots/player-settings.jpg)

*The screenshots on this page were taken at 720p: 1080p and 4K HDR video is DRM-protected and shows as black in a screenshot.*

> **Availability has only been verified with a Taiwan Disney+ account.** Disney+ runs different services, plans and content in different countries. Playback, high quality and the quality labels may behave differently with accounts from other regions.

This app is not made by or affiliated with Disney. It plays your own Disney+ subscription through the official website. Disney+ and the Disney+ logo are trademarks of Disney.

## Getting started

1. Download `DisneyPlus-Setup.exe` from [Releases](https://github.com/trajis-tech/disney-plus-enhanced/releases) and run it (or build it yourself, see [Building](#building)). The wizard follows the Windows display language.
   - The files aren't code-signed, so Windows SmartScreen may warn the first time: choose **More info → Run anyway**.
   - By default the app installs for the current user (`%LOCALAPPDATA%\Programs\Disney+ Desktop`, no admin rights needed); the first dialog can switch to all users.
   - It adds a **Disney+** shortcut to the Start menu and, optionally, the desktop.
   - It's listed as **Disney+ Desktop** in Windows Settings → Apps for uninstalling.
2. Sign in to Disney+ the first time. The app remembers your sign-in.
3. All settings are on Disney+'s **Settings** page: click your profile icon → **Settings** (also in the title-bar and right-click menus). See [Settings page](#settings-page).
4. While a video plays, **Settings (⚙)** at the bottom right of the player contains:

| Item | What it does |
| --- | --- |
| Subtitles | Disney+'s own subtitle language list |
| Audio Options | Disney+'s own audio language list |
| Subtitle Styling | Disney+'s page, filled with this app's options (see below) |
| Playback quality | Shows the Data Usage choice from the Settings page and the resolution really playing, for example "Automatic · 2160p". It never switches while a video plays |
| Widescreen fill | Click to turn on or off |

### Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| `Ctrl+Shift+S` | Open Settings → Subtitle Styling in the player (press again to close) |
| `Ctrl+Shift+W` | Toggle widescreen fill |
| `F11` | Full screen |
| `F5` | Reload |
| `F1` | Help: where everything is and the shortcuts, plus a quality hint when one applies |

Disney+'s player has its own keys, which work here too. The `F1` help lists them as well:

| Key in the player | Action |
| --- | --- |
| `Space` | Play / pause |
| `←` `→` | Back / forward 10 seconds |
| `↑` `↓` | Volume |
| `M` | Mute |
| `C` | Subtitles on / off |
| `F` | Full screen |
| `Shift+N` | Next episode |

The same commands, plus **Settings**, are in the title-bar menu (right-click the title bar or press `Alt+Space`) and the right-click menu. The title bar always reads "Disney+", whatever page is open.

`DisneyPlus.exe` (also on the Releases page, or `dist\DisneyPlus.exe` when you build it) is the same app as a single portable exe: it runs without installing and uses the same sign-in data.

## Settings page

Disney+'s own **Settings** page (profile icon → Settings) starts with its **Data Usage** setting, which is also this app's quality setting (see [High quality](#high-quality-1080p--4k-hdr)). Right under its options, the app shows what **Automatic** plays on this PC, for example "On this PC: 4K HDR". Disney+'s **Save** button saves Data Usage and then returns to the home page.

Below it, the app adds these sections in the same style. Their changes apply immediately, without Save.

| Section | What it has |
| --- | --- |
| Environment check | What this PC supports, the highest quality it can play, the reason and a hint when something is missing, the last video's start time, and **Check again** |
| Subtitle Styling | Where to find it: it stays in the player's own Settings → Subtitle Styling page |
| Widescreen fill | On / Off |
| Disney+ Desktop | Version, **Check for updates automatically** and **Check for updates** |
| Keyboard shortcuts | The list of shortcuts, including the player's own keys |

<p>
  <img src="docs/screenshots/settings-quality.png" alt="Settings page: Data Usage with what Automatic plays on this PC, and the environment check" width="400" align="top">
  <img src="docs/screenshots/settings-app.png" alt="Settings page: the Subtitle Styling, Widescreen fill, Disney+ Desktop and Keyboard shortcuts sections" width="400" align="top">
</p>

*This environment check is from a PC where 4K HDR crashes the graphics driver, so the highest quality is 1080p.*

## Version and updates

The title-bar menu (right-click the title bar or press `Alt+Space`) has three items:

| Item | What it does |
| --- | --- |
| About Disney+ Desktop | Shows the version and a link to this project |
| Check for updates… | Checks now |
| Check for updates automatically | On by default; click to turn off or on |

The Settings page's Disney+ Desktop section has the same update settings. The `F1` help and `__dpd.qualityInfo()` also show the version.

- **Automatic checks:** 20 seconds after the app starts, then every 24 hours. While a video is playing, the app waits until you leave the player before asking.
- **Installed copies:** choose **Update now**. The app then:
  1. Downloads the new installer.
  2. Checks its SHA-256 against the digest GitHub publishes for the release.
  3. Installs it silently, in the same mode as before.
  4. Starts again.

  A current-user install needs no admin rights. An all-users install asks for admin permission (UAC).
- **Portable copy:** the app offers to open the download page instead.
- **Source:** updates come only from this repository's releases.
- **Updating from 1.0.0:** version 1.0.0 has no updater, so install 1.0.1 manually once. Later versions update themselves.

## Subtitle styling

The page keeps the look and components of Disney+'s own Subtitle Styling page in the player; only the options are replaced. Changes apply to the subtitles on screen immediately, show in the preview, and are saved automatically.

![The Subtitle Styling page in the player: preview, size, font, color, effect, background and position](docs/screenshots/subtitle-styling.jpg)

| Section | Option | Choices (**bold** = default) |
| --- | --- | --- |
| Text | Size | XS / S / **M** / L / XL: evenly spaced (3.0 %, 3.75 %, 4.5 %, 5.25 %, 6.0 % of the window height), scaling with the window |
| Text | Font | **Sans-serif** / Sans-serif light / Handwriting / Serif / Noto Sans / Noto Serif |
| Text | Color | **White** / Light yellow / Yellow / Light blue / Light green / Black |
| Text | Effect | **Soft shadow** / Drop shadow / Outline / None |
| Background | Opacity | **None** / Semi-transparent / Opaque |
| Position | Height | **Low** / Middle / High |

- **Defaults:** like Netflix. White sans-serif text, soft shadow, no background, close to the bottom of the picture.
- **Position:** subtitles sit at the bottom of Disney+'s subtitle area. They drop close to the bottom edge while the controls are hidden, and move up out of the way when the controls appear. Subtitles that Disney+ deliberately places at the top (for example, translations of on-screen text) stay at the top. They keep the same distance from the top edge that the Position setting gives bottom subtitles from the bottom edge, and move below the top controls when those appear.
- **Noto Sans / Noto Serif:** these fonts cover every script. The app only uses copies already installed on the PC and never downloads fonts; without them, the system fonts are used.
- **Contrast:** shadows, outlines and the background always contrast with the text color. Light text gets black effects; black text gets white ones.
- **One set of settings:** Disney+'s own subtitle style settings are fully replaced, so two sets never conflict.

## High quality (1080p / 4K HDR)

The quality follows Disney+'s own **Data Usage** setting on the Settings page:

| Data Usage | What plays |
| --- | --- |
| Automatic (Disney+'s default) | The highest level the environment check allows: 4K HDR, otherwise 1080p, otherwise Disney+'s default |
| Moderate / Save Data | Disney+'s own lower-data quality (Widevine, up to 720p) |

| Level | How | Requirements |
| --- | --- | --- |
| 1080p | Uses the Edge PlayReady profile built into Disney+'s own player. Asks for the HEVC 10-bit version, which shows less colour banding; titles without one, and PCs that can't play it, get H.264 | Graphics with hardware DRM (PlayReady SL3000); HDCP 1.x or later on the display connection |
| 4K HDR | As 1080p, but asks Disney+ for its HEVC HDR10 stream | The above plus HDCP 2.2 and HEVC 10-bit decoding. A Disney+ plan that includes 4K, and a title that has a 4K version. Windows HDR turned on to see real HDR |

- **Environment check.** The app checks hardware PlayReady, HDCP 1.x/2.2, HEVC 10-bit decoding, HDR and Dolby sound when it starts. The Settings page shows each result and the highest quality this PC can play. Remote desktop, for example, has no HDCP. HDCP is checked again when a display is connected, switched on or changed, and before a video if none was found, so the app doesn't need to be opened again. If hardware PlayReady isn't found at first, the app reloads itself once and checks again. **Check again** does the same.
- **Decided before a video starts, never switched while it plays.** The level is chosen when a video starts, so a change to Data Usage applies from the next video. The player's Settings menu only shows what the video plays at.
- **Disney+'s wording:** the Traditional Chinese (Taiwan) page writes "Save Data" as 「現省數據」, a typo in Disney+'s own dictionary (its Hong Kong and Simplified Chinese versions say 節省數據), so the app shows 「節省數據」.
- **Steps down only on real failures.** If Disney+'s player gives up on the video (usually error 83), the hardware DRM output fails, a licence or its keys are refused, no usable licence key arrives within 25 seconds, no picture appears after 45 seconds of actual playback (waiting while paused, on an "up next" card or minimised doesn't count), or licences are renewed in a loop, the app drops one level (4K HDR → 1080p → default; HEVC at 1080p goes to H.264 first), says so when the picture gets worse, and goes on from the same place in the video. Network, account and region errors don't count, because a lower quality wouldn't help. Later videos in the same app session start at the lower level straight away.
- **Graphics process crash.** After one, hardware DRM may stop answering. If a video then gets no key, the app goes straight to Disney+'s default quality and says so. Restarting the app brings high quality back. If it crashes while a high-quality video is starting or playing, the app steps down one level at once (4K HDR → 1080p) instead of letting Disney+ retry into error 83. A crash before any picture is remembered for 7 days for the graphics card the monitor is connected to (see below), so later videos start one level lower.
- **No reload when 1080p fails.** Disney+'s player switches to software DRM by itself and continues at 720p from the same position. The app follows that step down. Asking for 1080p again would get the licence refused and end in Disney+ error 83.
- **Hardware DRM only.** Disney+ licenses software PlayReady for 720p at most, so 1080p and above always need hardware DRM.
- **Failures caused by the PC are remembered.** A failure that repeats every time (the display output failing the protection, 4K HDR or HEVC that the graphics can't decode or Disney+'s player gives up on as it starts, or 4K HDR crashing the graphics driver or the whole PC) is remembered for 7 days for the graphics card the monitor is connected to, so the player isn't reloaded on every launch. Connect the monitor to another card (for example the motherboard's Intel output), and the next launch of the app tries again by itself. After fixing another cause (for example a driver update), choose **Check again** on the Settings page.
- **No DRM circumvention.** The app doesn't decrypt anything or fake HDCP or licences. Disney+'s licence servers and the PC's DRM decide what plays.
- **Screenshots** of hardware-DRM playback come out black.

Example from the Taiwan account used for testing: with the monitor on Intel UHD Graphics 770 (HDR monitor, HDCP 2.2), *Avengers: Infinity War* played at 3840×2160 in HEVC HDR10.

### Built-in hints

When the PC can't reach the chosen quality, the app shows the reason and what helps. The hint is always on the Settings page. It also appears in the middle of the window once per launch when a video starts, closes by itself, and is included in the `F1` help. A hint about a remembered 4K HDR failure appears only once, not on every launch.

| Situation | Hint |
| --- | --- |
| The graphics card fails Disney+'s output protection (`0x8004CD22`) | If the CPU has integrated graphics, connect the monitor to the motherboard's video output. After a driver update, choose Check again on the Settings page |
| The graphics card can't play 4K HDR, or 4K HDR crashes its driver or the PC | 1080p is used. If the CPU has Intel integrated graphics, connect the monitor to the motherboard's video output; on a laptop, set the graphics mode to hybrid. After a driver update, choose Check again on the Settings page |
| No hardware PlayReady | Without hardware DRM the maximum is 720p. If the graphics do support it, choose Check again on the Settings page, or close the app and open it again |
| No HDCP | Remote desktop, capture cards, splitters and some docks cause this: connect the monitor directly |
| 4K HDR without HDCP 2.2 | Use a monitor, cable and port that support HDCP 2.2 (1080p is used meanwhile) |
| 4K HDR without HEVC 10-bit decoding | Update the graphics driver or install "HEVC Video Extensions" from the Microsoft Store |
| 4K HDR on a display without HDR | Turn on Windows HDR: Settings → System → Display → Use HDR |

Test results with NVIDIA graphics cards are in [this discussion](https://github.com/trajis-tech/disney-plus-enhanced/discussions/3).

### Dolby sound

At 1080p and 4K HDR, the app plays Disney+'s Dolby Digital Plus sound instead of stereo when Windows can decode it and the default sound output is more than stereo:

| Sound output in Windows | Sound |
| --- | --- |
| Spatial sound is on (for example Dolby Atmos for Headphones or for home theater) | Dolby Atmos, otherwise 5.1 |
| 5.1 or 7.1 speakers | Dolby Digital Plus 5.1 |
| Stereo | Stereo, as on the website |

- **Languages:** not every language has a Dolby version. The others play in stereo, and you can switch between them as usual.
- **Changing the output:** a change to the sound output in Windows applies from the next video.
- **When it fails:** if a video doesn't play with Dolby sound, the app tries the same quality in stereo. If that works, it uses stereo for 7 days, or until you choose **Check again**.

### Quality labels

The Disney+ website labels every title "HD" at most under its title, whatever the title offers. The app labels titles by what this PC can really play:

| Situation | Label (under the title and in the Details tab) |
| --- | --- |
| Data Usage set to Automatic, and this PC can play 4K HDR (requirements met, no step-down) | "4K Ultra HD" for titles with a 4K version, plus "HDR10" on an HDR display |
| Anything else | "HD" |

- **Dolby Atmos and 5.1:** shown only when this PC plays that sound (see [Dolby sound](#dolby-sound)).
- **Removed labels:** Dolby Vision, 3D and DTS:X never reach the player on a PC (4K plays as HDR10), so those labels are removed.
- **When labels update:** after changing Data Usage or a step-down, reopen the page to update its labels.

### Diagnostics

While a video plays, press `F12`, open the Console and run:

```js
copy(JSON.stringify(__dpd.qualityInfo(), null, 1))
```

The result is copied to the clipboard. It includes:

- The app version (`appVersion`)
- Hardware PlayReady and HDCP status, and the highest level this PC passes (`capability`)
- The level in use and whether the player capped quality itself (`playerCappedQuality`)
- Why each level failed (`failures`) and any remembered failure (`blocked`, `hevcBlocked`)
- Dolby sound: whether this PC decodes it, the kind of sound output, and what is used (`dolby`)
- The error code when Disney+'s player last gave up on a video (`playerError`)
- Disney+'s Data Usage setting (`dataUsage`)
- The last few video starts: level, seconds until the first picture and the highest resolution reached (`playbackStarts`)
- The current hint (`tip`) and UI language (`language`)
- The resolution playing
- The graphics adapter, screen resolution, HDR display and HEVC support

## Playback speed

The speed button (gauge icon) sits to the left of Settings (⚙) at the bottom right of the player. Its look and steps follow Netflix.

![The Playback speed panel with five steps from 0.5x to 1.5x](docs/screenshots/playback-speed.jpg)

- The button opens a Playback speed panel with five steps: 0.5x / 0.75x / 1x (Normal) / 1.25x / 1.5x.
- Choose with the mouse or the arrow keys.
- Pitch is preserved and subtitles stay in sync.
- The speed stays for the whole player session, including the next episode, and resets to 1x when you leave the player.
- Dolby sound only plays at 1x. If you pick another speed, the video starts again in stereo at the same place, which takes a few seconds. Dolby sound is back with the next video you play at 1x.
- Only one panel is open at a time: opening the speed panel closes Disney+'s Settings menu and the episode picker.

## Episode picker

While an episode plays, a button to the left of the speed button opens the list of episodes, without leaving the player.

- Each episode shows its picture, number, title, length, a short synopsis and how far you've watched it. The one playing is marked.
- Series with several seasons have a season menu at the top.
- Picking an episode starts it where you left off. The playback speed and full screen stay as they are.
- Arrow keys move through the list, `Enter` plays and `Esc` closes.
- Films have no episode button.

## Browsing

- **Info card:** rest the pointer on a title for half a second. A card beside it shows the synopsis, year, running time or number of seasons, genres, age rating, director and cast. Everything comes from Disney+.
- **List tools:** the watchlist, the search results and the Movies and Series categories have these above the titles:
  - menus for type, genre and year
  - an order: Disney+'s own, title, or year; in the watchlist also the order added
  - a box that finds a title in the list (not in the search results, which have Disney+'s own box)

  The app remembers your last choice for each kind of page. **Clear** goes back to Disney+'s list. Filtering or sorting needs the whole list, so a long one takes a moment to load.
- **More titles per row:** Disney+ stops adding titles per row in windows wider than 1440 pixels and only makes them larger. Here they keep their size and more of them fit.

## Languages

The app's text follows the Disney+ UI language. It supports every UI language that disneyplus.com offers:

| Group | Languages |
| --- | --- |
| East Asian | Chinese (Traditional, including Hong Kong; Simplified), Japanese, Korean |
| Western European | English, Spanish (Spain, Latin America), French, German, Italian, Portuguese (Brazil, Portugal), Dutch |
| Nordic | Swedish, Danish, Norwegian, Finnish |
| Central and Eastern European | Polish, Czech, Slovak, Hungarian, Romanian, Croatian, Greek, Turkish |
| Southeast Asian | Thai, Indonesian, Malay |
| Right-to-left | Arabic, Hebrew |

- **Not included:** languages only offered by Disney+ Hotstar don't apply, because this app only works with disneyplus.com.
- **Disney+'s own names:** names of Disney+ controls (for example "Settings" and "Subtitle Styling") use Disney+'s official wording from its public UI dictionary, including regional variants such as Latin American Spanish. Hints therefore match what the player shows.
- **Right-to-left:** in Arabic and Hebrew, the hints, the list tools, the info card and the player's panels run right to left, and the arrow keys follow the reading direction.
- **Fonts:** subtitle fonts prefer the UI language's own fonts, for example Yu Gothic / Yu Mincho for Japanese and Leelawadee UI for Thai.
- **Window text:** the title-bar menu, context menu and error dialogs follow the Windows display language instead, with the same set of languages.

> Translations other than Traditional Chinese were written for this app and have not been reviewed by native speakers.

## Widescreen fill

The zoom is calculated from the window's shape, so a 2.39:1 film fills a 21:9 monitor without side bars. The top and bottom are cropped slightly.

Off:

![A wide film in a 21:9 window with widescreen fill off: black bars on all four sides](docs/screenshots/widescreen-off.jpg)

On:

![The same frame with widescreen fill on: the picture fills the window](docs/screenshots/widescreen-on.jpg)

- No zoom on 16:9 monitors.
- Never zooms past a 2.39:1 crop.
- Only the playing video is zoomed, never the trailers on browse pages, and only while it fills the window (not while Disney+ shows it smaller).
- Re-applied automatically when the episode changes.

## Requirements

- Windows 10/11 x64.
- Microsoft Edge WebView2 Runtime. It's built into Windows 11; the app offers the download page when it's missing.
- .NET is bundled in the exe; nothing else to install.

## Data location

`%LOCALAPPDATA%\DisneyPlusDesktop\`

- `WebView2\`: sign-in data and cookies.
- `settings.json`: window position, subtitle style, widescreen fill and quality settings.

Uninstalling keeps this folder, so reinstalling doesn't need a new sign-in. To sign out or reset, close the app and delete the folder. Set the environment variable `DPD_DATA_DIR` to use another folder (for example, a portable setup).

## Building

```powershell
.\build.ps1
```

- Needs the .NET SDK 10.0.405 or newer. Outputs the portable `dist\DisneyPlus.exe`.
- With Inno Setup 6 installed (`winget install JRSoftware.InnoSetup`), also outputs the installer `dist\DisneyPlus-Setup.exe`.
- The version comes from `<Version>` in `DisneyPlusDesktop.csproj`. Raise it for every release: the updater only offers a release with a higher version.
- Publish the release with the tag `v<version>` and both files attached under these exact names. The "latest" download links and the updater rely on them.

| File | Contents |
| --- | --- |
| `src\DisneyPlusDesktop\player.js` | Injected into the Disney+ page: subtitle styling, Settings page and Settings menu integration, environment check, widescreen fill, playback speed, episode picker, info card, list tools, cards per row, high quality, quality labels, hints, translations |
| `src\DisneyPlusDesktop\MainForm.cs` | Window, WebView2, full screen, menus, shortcuts, saving settings |
| `src\DisneyPlusDesktop\HardwareDrm.cs` | Asks the browser about hardware DRM at start, before any Disney+ page does |
| `src\DisneyPlusDesktop\Strings.cs` | Window text in every supported language |
| `src\DisneyPlusDesktop\Updater.cs` | Version, update check against GitHub releases, download and SHA-256 check, silent install |
| `src\DisneyPlusDesktop\app.ico` | App icon with rounded corners, made from the Disney+ Windows app icon in disneyplus.com's web app manifest |
| `installer\DisneyPlus.iss` | Inno Setup script; `installer\Languages\` holds the Inno Setup translations it doesn't ship with (Chinese, Greek, Romanian, Croatian, Indonesian, Malay) |

### Implementation notes

- **Web player SDK: the newest one, high quality first.** Disney+'s site asks for its own version of the web player SDK (3.2.0 in December 2026), and newer players may already be published on Disney+'s server as "latest". The app uses the newest one that can play high quality: Disney+'s "latest" or 3.2.0, never older than what the site asks for.
  - **Checked in the background.** Each time the page loads, the app looks up, the way the newer players do, which playback SDK they would use, and checks that it has the settings the high-quality feature uses. When the site then asks for its player, it gets the newest one that passed. If none passed, or the check isn't finished, it gets its own player. Nothing waits and nothing reloads.
  - **Nothing is remembered.** The next page load checks again.
  - **Safety net.** If this PC would play high quality and the newer player turns out unable to after all, the app reloads the page once with an older one. It checks the playback SDK the player really loaded, and at the first licence request that the licence comes from PlayReady.
  - Disney+'s published player code is loaded unchanged from Disney+'s own server.
- **Subtitles:** styles apply to Disney+'s own subtitle elements: `span.hive-subtitle-renderer-cue` under `.hive-subtitle-renderer-cue-positioning-box`, inside the shadow root of `<timed-text-override-region>`.
- **Settings page:** Disney+'s `/app-settings` page (`[data-testid="app-settings"]`). The quality follows the `data-usage` value Disney+ stores for its Data Usage setting. A note goes right under Disney+'s options, and the app's sections go below its Save button, each in a shadow root styled like the page. The menus and `Ctrl+Shift+S` switch to it through the History API, as Disney+'s own profile menu does, so the site doesn't reload.
- **Settings menu:** reuses Disney+'s `<settings-modal>` dialog.
  - The original form on the Subtitle Styling page (`<caption-settings-view>`) is hidden. A form built from Disney+'s own components replaces it: `caption-preview`, `captions-font-size`, `styled-radio-buttons`, `picker-dots` and `snap-slider`.
  - The main menu (`<main-settings-view>`) gets the Playback quality (status only) and Widescreen fill items.
- **Controls:** Disney+ removes the whole control bar when idle. `Ctrl+Shift+S` first simulates a mouse move to bring it back, then opens Settings.
- **Speed and episode buttons:** Disney+'s player covers itself with a transparent click-to-pause layer (`<pointer-actions>`) that only lets clicks through where its controls are registered.
  - The app's buttons register the same way Disney+'s own buttons do: `ui-ptr-exclude-register` sent to the nearest `data-ui-ptr-scope` element.
  - While a panel is in use, the app passes that activity on to the player, so the controls and the panel don't hide mid-use.
  - In full screen, the panels move into the full-screen element: Edge ignores clicks and keys outside it.
- **Episode picker:** the series, its seasons and the watch progress come from Disney+'s explore API, with the same requests its series page makes, only when the picker is opened. Starting an episode uses the website's own router, as Disney+'s next-episode button does, so the page doesn't reload. If a Disney+ update changes that, the app opens the episode with a normal page load and keeps the speed.
- **Info card and list tools:** they use the explore API answers the page has already loaded. The season count, director and cast are requested when a card is shown. The list tools only hide and reorder Disney+'s own cards with CSS.
- **More titles per row:** Disney+'s rows take the number of cards from a CSS variable, which the app raises in windows wider than 1440 pixels.
- **High quality:** the app wraps the Disney+ playback SDK's `createPlaybackSession` and decides the level there, once per video.
  - It passes the SDK's own configuration overrides (PlayReady recommendation flow, playlist filtering and resolution).
  - It declares the formats this PC actually decodes.
  - For 4K HDR, it requests the HEVC HDR10 playback scenario, and for 1080p the HEVC one.
  - It stops shaping requests as soon as the SDK caps quality itself.
- **Quality labels:** the app rewrites the `audioVisual.flags` lists in Disney+'s explore API responses before the page reads them.

## License

This project's code is released under the [MIT License](LICENSE). The license doesn't cover:

- The Disney+ name and logo (including `app.ico`), which are trademarks of Disney.
- The Inno Setup translations in `installer\Languages\`, which remain under the Inno Setup license and belong to their translators.
