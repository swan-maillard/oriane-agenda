# Electron desktop app (Windows) — reference
For the developers of the desktop app (per-user NSIS installer, auto-updates). Researched December 2026, official docs first.
**(verify)** marks what no official page confirms and needs a spike.

## Target version

- Electron supports the latest **three** stable majors, newest minor only; a major ships every
  8 weeks. Goals: 44 EOL 2 Mar 2027; **45** stable 20 Oct 2026, EOL 27 Apr 2027; 46 EOL 22 Jun 2027.
- **Target Electron 45** (Chromium 156, Node 24), pinned exactly; move to 46 in January 2027,
  then one major every 3-4 months. No auto-update here, so each app release is the only way to
  patch Chromium: never ship an EOL major.

Sources: https://www.electronjs.org/docs/latest/tutorial/electron-timelines ·
https://releases.electronjs.org/schedule

## 1. Security

Source: https://www.electronjs.org/docs/latest/tutorial/security

**Window**: `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false` (all defaults,
set them explicitly), `webSecurity: true`, `devTools: !app.isPackaged`; never `webviewTag`.
A sandboxed preload can only require `electron` and
a few built-ins: **bundle it to one CommonJS file** (esbuild).

**Custom protocol, not `file://`**
- Before `ready`: `protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges:
  { standard: true, secure: true, supportFetchAPI: true } }])`; then `protocol.handle('app', …)`
  serving `dist/` with `net.fetch(pathToFileURL(file))`.
- Resolve against the `dist` root, reject paths escaping it (`path.relative` starts with `..`),
  default to `index.html`, else 404. Load `app://agenda/index.html`.
- This gives a real origin (localStorage, CSP, `senderFrame` checks).

**CSP**, sent as a header by the protocol handler (a looser policy only for the dev server,
chosen on `app.isPackaged`):

```
default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:;
font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none';
frame-ancestors 'none'; object-src 'none'
```

No `unsafe-eval`/`unsafe-inline` (Vue `:style` is not blocked). No remote content at all.

**Navigation and external links**
- `will-navigate` and `will-frame-navigate`: `preventDefault()` unless `new URL(url).origin`
  is the app origin.
- `setWindowOpenHandler(({ url }) => { openExternalSafely(url); return { action: 'deny' } })`.
- `openExternalSafely` parses with `new URL`, allows only `https:`, `http:`, `mailto:`, then
  `shell.openExternal`. Never `file:`, `smb:`, `ms-*:` or custom handlers (they run programs).

**Permissions**: `session.setPermissionRequestHandler((_w, _p, cb) => cb(false))`, plus
`setPermissionCheckHandler(() => false)` and `setDevicePermissionHandler(() => false)`. Electron
approves everything by default. Allow only `clipboard-sanitized-write` if the UI needs it.

**IPC**
- One narrow typed API through `contextBridge.exposeInMainWorld('desktop', { loadData,
  saveData, chooseBackupFolder, openExternal, onLockRequest })`. Never expose `ipcRenderer`
  or a generic `invoke(channel)`; wrap listeners so the IPC event is not passed on, and return
  an unsubscribe function.
- Every `ipcMain.handle` starts with `assertSender(event)`: `event.senderFrame.url` has origin
  `app://agenda` and `event.sender === mainWindow.webContents`.
- Validate arguments in main as if the renderer were hostile: type, size cap (~20 MB),
  `JSON.parse` in a try, `schemaVersion`. Channel names and types live in one shared file.

**Fuses** (flip before signing; electron-builder `electronFuses`, check key names against the
installed version) — https://www.electronjs.org/docs/latest/tutorial/fuses ·
https://www.electron.build/docs/tutorials/adding-electron-fuses

| Fuse | Value | Why |
|---|---|---|
| `runAsNode` | false | the exe cannot be used as a Node shell |
| `enableNodeOptionsEnvironmentVariable` | false | ignores `NODE_OPTIONS` |
| `enableNodeCliInspectArguments` | false (release) | no `--inspect`; must be true for Playwright |
| `onlyLoadAppFromAsar` | true | no loose `app/` folder |
| `enableEmbeddedAsarIntegrityValidation` | true (verify) | tamper evidence, Windows Electron 30+ |
| `grantFileProtocolExtraPrivileges` | false | we never load `file://` |

Set `strictlyRequireAllFuses`; read the result with `npx @electron/fuses read --app <exe>`.

**Single instance**, before any window or file read:
`if (!app.requestSingleInstanceLock()) app.quit()`; on `second-instance`, restore and focus the
existing window. The lock is per `userData` path, i.e. per data file.

## 2. Data safety

Sources: https://nodejs.org/api/fs.html · https://www.electronjs.org/docs/latest/api/app

**Atomic write**
1. One in-process write queue (promise chain); if a write is queued while one runs, keep only
   the latest content.
2. Write `agenda.json.tmp` in the **same folder** (rename across volumes is not atomic):
   `fs.open`, `write`, `filehandle.sync()`, `close`.
3. `fs.rename(tmp, target)` replaces the target on Windows but fails with `EPERM`, `EBUSY`
   or `EACCES` while an antivirus or sync agent holds it: retry about 8 times, 25 ms doubling
   to 1 s. Then fail visibly ("L'enregistrement a échoué"), keep the data in memory, retry on
   the next change.
4. Keep the previous good file as `agenda.json.bak` (copy before replacing).
5. Write on change, debounced ~300 ms, plus a forced flush on lock, blur and quit.

**Flush on quit**
- `before-quit`: if a write is pending, `preventDefault()`, `await flush()`, set a `quitting`
  flag, call `app.quit()` again. Same for the window `close` (hide the window while flushing).
  Cap the flush at ~5 s.
- Main already holds the latest state (the renderer pushes every change): never rely on the
  renderer answering during shutdown. `session-end` (logoff) leaves almost no time.

**Where to store**
- `app.getPath('userData')` (`%APPDATA%\<name>`), for portable and installed builds alike; it
  survives replacing the exe. Fix `name` and `appId` once: the folder follows them. Not next to
  the exe (read-only or shared folder; the portable exe unpacks to temp). `%APPDATA%` may be
  redirected to a network path: same retries.

**Backups**
- Daily, at start and when the date changes while open: copy to
  `Sauvegardes\agenda-YYYY-MM-DD.json` via temp name then rename; skip if that day's copy exists
  and parses. Run it off the save path with a timeout (an offline share can hang): failure is
  non-fatal, show the last success date. Keep 30 dailies + 1 per
  month, delete only files with the app's name pattern. The data file is unencrypted: say so.

**Versions and corruption**
- `{ "schemaVersion": n, … }`; migrations are pure `n → n+1` functions in `packages/domain`,
  tested against a fixture of each version. Copy to `agenda.v<n>.pre-migration.json` first.
- A newer `schemaVersion` than the app: do not open or write. Never start empty over an
  unreadable file (the next save would overwrite it): show a recovery screen.
- Load order: `agenda.json`, `agenda.json.bak`, newest valid file in the backup folder. A bad
  file is renamed `agenda.corrupt-<timestamp>.json`, never deleted; tell the user which date was
  restored.

## 3. Packaging (electron-builder)

Sources: https://www.electron.build/ (Windows, NSIS, Portable pages) ·
https://learn.microsoft.com/windows/security/operating-system-security/virus-and-threat-protection/microsoft-defender-smartscreen/

- **portable** (single exe, no install, no admin): `win.target: portable`, x64 only,
  `portable.requestExecutionLevel: 'user'` (verify the key in the PortableOptions page).
  It self-extracts to a temp folder at every launch: startup is a few seconds slower, the
  antivirus scans it, no self-update. Data stays in `userData`.
- **nsis per-user** (`oneClick: true`, `perMachine: false`): installs under
  `%LOCALAPPDATA%\Programs`, no admin, faster start, uninstaller; keep it as a fallback target.
- Managed PCs may block both through AppLocker/WDAC rules on user-writable paths. Test on the
  real PC before anything else: no code change fixes it.
- **Size** 80-120 MB: `electronLanguages: ['fr','en-US']`, `compression: 'maximum'`, `asar: true`.
  Multi-size `icon.ico` (16-256 px); `app.setAppUserModelId(appId)`; `appId` `fr.oriane.agenda`.
- **SmartScreen**: an unsigned exe with Mark-of-the-Web shows "Windows protected your PC"
  (More info, Run anyway); reputation builds slowly and resets per binary. Without a
  certificate: deliver through IT, a shared drive or USB (no Mark-of-the-Web), publish a SHA-256,
  keep the file name stable. With one: OV/EV no longer give instant reputation and need a
  hardware key; Azure Trusted Signing (Artifact Signing) is the cheap route if eligible (verify).

## 4. Desktop UX on Windows

Sources: https://www.electronjs.org/docs/latest/api/browser-window ·
https://www.electronjs.org/docs/latest/tutorial/spellchecker

- **Window state**: own small module (or `electron-window-state`) writing `window-state.json`,
  apart from the data file: `getNormalBounds()`, `isMaximized`, zoom, debounced. On restore,
  require ~100 px overlap with a `screen.getAllDisplays()` `workArea`, else center on the primary.
  Default 1200x800, `minWidth: 360`, `minHeight: 480`.
- **Title bar: native frame.** `titleBarOverlay` brings drag regions that swallow clicks and
  manual colours and focus order in High Contrast, for no gain here; native keeps Snap layouts,
  system menu and screen-reader behaviour.
- **Menu: none.** `Menu.setApplicationMenu(null)` also drops the default reload, DevTools and
  zoom accelerators (right for a release); Ctrl+C/V/X/Z/A still work in fields. In
  `before-input-event` add Ctrl+`=`/`-`/`0` zoom (`setZoomFactor`, 0.8-2.0, persisted) and F11.
- **Shortcuts** live in the web UI (`keydown`): Ctrl+N, Ctrl+F, Ctrl+Z (app undo only outside
  text fields), Ctrl+, , Esc. Avoid Ctrl+W/Q, F10, Alt+letter, Win combos; ignore
  `ctrlKey && altKey` (AltGr on French keyboards). List them on a help screen.
- **Context menu**: none by default. On `webContents` `context-menu` build a French menu in
  editable fields and on selections (Couper, Copier, Coller, Tout sélectionner as roles, enabled
  from `params.editFlags`) plus `params.dictionarySuggestions` (`webContents.replaceMisspelling`).
- **Spellcheck**: on Windows the Hunspell dictionaries are **downloaded from Google's CDN**,
  against "no Internet" and failing offline. Default `spellcheck: false`. Spike (verify): bundle
  the `fr` `.bdic`, set `session.setSpellCheckerDictionaryDownloadURL` to a local origin and
  `session.setSpellCheckerLanguages(['fr'])`; keep it only if it works with the network off.
- **No white flash**: `show: false`, `backgroundColor` = page colour, `once('ready-to-show')`.
  Light theme only (`nativeTheme.themeSource = 'light'`); Chromium handles per-monitor DPI.
- **Auto-lock**: renderer inactivity timer plus `powerMonitor` `lock-screen`/`suspend`.
## 5. Accessibility

Sources: https://www.electronjs.org/docs/latest/tutorial/accessibility ·
https://www.w3.org/TR/WCAG21/ · https://www.rgaa.fr/ (RGAA 4.1)

- Chromium enables its accessibility tree when it detects a screen reader (NVDA, JAWS,
  Narrator); `app.setAccessibilitySupportEnabled(true)` forces it at a performance cost: leave it.
- The browser build's semantic HTML carries over. Test the exe with NVDA and Narrator: window
  title, focus at load and after unlock, dialog focus trap and restore.
- **High Contrast**: Windows themes map to `@media (forced-colors: active)`. Keep borders that
  carry meaning, use system colours (`CanvasText`, `ButtonText`, `Highlight`) for custom
  controls and focus rings, SVG icons in `currentColor`.
- **Text size**: Windows "Make text bigger" does not scale Chromium content. Offer in-app zoom
  (Ctrl +/-, persisted), use `rem`, verify 200 % zoom and 320 px reflow (WCAG 1.4.4, 1.4.10).
- Honour `@media (prefers-reduced-motion: reduce)`. Native dialogs (`dialog.showOpenDialog`) are
  accessible: pass the parent window and French `title`/`buttonLabel`.

## 6. Testing

Source: https://playwright.dev/docs/api/class-electron

- Most e2e stay in the browser build. The shell gets 3-5 smoke tests with
  `_electron.launch({ args: ['.'], env })` (experimental API): the window opens,
  the data file is created, a task survives quit and relaunch, a second launch focuses the first,
  external links reach a stubbed `shell.openExternal`.
- Unit tests (Vitest, no Electron): keep main logic in plain modules with injected `fs` and
  paths: atomic write (failing rename retried), write queue, migrations, corruption recovery,
  backup retention, window-state clamping, URL allow-list, sender check, CSP builder. Mock
  `electron` only at the thin edge. For the preload, check the exposed object with a mocked
  `contextBridge` and `ipcRenderer`.
- Use a temp `userData` via an env var ignored when packaged; the `nodeCliInspect` fuse must be
  on for Playwright, so test the unpackaged app and check the real installed exe by hand.

## 7. Dev workflow

Sources: https://electron-vite.org/ · https://esbuild.github.io/

- Leave the Vite app alone; add `desktop/` (`main.ts`, `preload.ts`, `ipc.ts`)
  and a `build.mjs` using **esbuild** to bundle main (`platform: 'node'`, `external:
  ['electron']`) and preload (single CJS file) into `dist-electron/`. `electron` and
  `electron-builder` are devDependencies.
- Dev: Vite serves the renderer, a script launches Electron with the dev URL and restarts it on
  `dist-electron/` changes. Types: `tsc --noEmit` on a `desktop` tsconfig (esbuild does not
  check). `electron-vite` is an acceptable one-config alternative. The renderer falls back to
  browser storage when `window.desktop` is absent; desktop checks join `npm run ci`.

## Decisions for this project

- [ ] Electron 45 pinned exactly; move to 46 in January 2027; never ship an EOL major.
- [ ] `contextIsolation` and `sandbox` on, `nodeIntegration` off, preload bundled to one CJS file.
- [ ] UI served from a privileged `app://agenda` protocol (traversal-safe); never `file://`.
- [ ] Strict CSP header (`default-src 'none'`, `script-src 'self'`); looser only in dev.
- [ ] Deny foreign navigation and new windows; `openExternal` only for https, http, mailto.
- [ ] Deny every permission request, check and device request.
- [ ] One typed `window.desktop` preload API; validate sender origin and arguments in main.
- [ ] Fuses: runAsNode, NODE_OPTIONS, CLI inspect off; asar-only on; ASAR integrity if it starts.
- [ ] `requestSingleInstanceLock()` first; a second launch focuses the existing window.
- [ ] Data in `userData`; freeze app name and `appId` (`fr.oriane.agenda`).
- [ ] Atomic write: queue, same-folder temp, fsync, rename with EPERM/EBUSY retries, `.bak`.
- [ ] Flush in `before-quit` and `close` (5 s cap); renderer pushes each change, debounced.
- [ ] Daily async backup with timeout, non-fatal offline; 30 daily + 1 monthly kept.
- [ ] `schemaVersion` + pure migrations + pre-migration copy; load data, `.bak`, newest backup.
- [x] Ship per-user `nsis` x64 (electron-updater cannot update a portable exe); test on the
  real managed PC first.
- [ ] Unsigned for now: deliver through IT with a SHA-256; revisit signing if SmartScreen blocks.
- [ ] Native title bar, no menu; hand-made zoom, F11 and French context menu.
- [ ] Window state in its own file, clamped to displays, minimum size 360x480.
- [ ] Spellcheck off; spike a bundled local `fr` dictionary, enable only if it works offline.
- [ ] Light theme only; support `forced-colors` and `prefers-reduced-motion`.
- [ ] Auto-lock on inactivity and on Windows lock/suspend; help text says PIN guards the screen.
- [ ] Browser e2e stay primary; 3-5 Playwright `_electron` smoke tests; unit-test main modules.
- [ ] esbuild for main/preload, Vite for renderer, browser fallback when `window.desktop` absent.
- [ ] Before each release: NVDA and Narrator, 100 and 150 % scaling, High Contrast.
