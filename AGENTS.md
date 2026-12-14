# AGENTS.md — Byte Swarm

Notes for AI coding agents (and humans) working in this repo. Read this before changing anything.

## What this is

Byte Swarm is a survivors-like browser game: plain JavaScript, HTML and a custom WebGL2 renderer. There is no build step and no npm dependency for the game itself. The live copy runs at https://byteswarm.net. The same files also ship as an offline Electron desktop app and as the AUR package `byteswarm`.

## Layout

- `BYTESWARM.html` (same as `index.html`): the game page. `src/runtime.js` loads every script in the order of its `manifest` list.
- `src/runtime.js`: holds `GAME_VERSION`, the real game version. A new script file must be added to `manifest` or it never loads.
- `src/modules/bundle-*.js`: the game code, as 12 large bundles. `src/config.js` holds the deployment settings (cloud-save endpoint).
- `src/workers/`: enemy AI web worker. `src/shaders/`: shader sources. `src/shaders/vendor/` is reference material, not loaded at runtime.
- `assets/`: art, music (`BGM`) and sound (`SFX`). `assets/glitch-goblin/` is the font.
- `about/`, `source/`, `forum/`, `privacy.html`: side pages the game opens. The forum needs the online server (`forum/config.js`).
- `sw.js` and `offline-manifest.json`: the website's offline service worker and its cache list.
- `electron/`: the desktop shell (`main.js`, `package.json`, `icon.png`).
- `packaging/`: Linux launcher (`byteswarm.sh`), desktop entry, and `aur/` (PKGBUILD and .SRCINFO).
- `scripts/aur-publish.sh`: publishes `packaging/aur` to the AUR.
- `PLAY BYTE SWARM.bat` and `offline-launcher.ps1`: the Windows offline launcher, which runs a local web server.

## Running it

- **Browser:** serve the repo root over HTTP. It won't run from `file://`. For example, run `python3 -m http.server` and open `http://localhost:8000/BYTESWARM.html`. Test labs (`?animation-test`, `?enemy-animation-test` and similar flags in `src/runtime.js`) only work on localhost, and they load files from `tools/`, which is not in this repo.
- **Desktop:** `cd electron && npm install && npm start`. Without a GPU, add `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` after `--` to get software WebGL2.

## Rules

- **Licenses.** The game code is AGPL-3.0-or-later (`LICENSE`). Third-party art, sound and the font keep their own licenses, listed in `ATTRIBUTION.md` and `attribution/`. That includes the Dink Smallwood tree art under `attribution/RTDINK-LICENSE.md`. Never remove those notices. Any new third-party asset needs its author, source, license and a note on what was changed, added to `ATTRIBUTION.md` before it is used. If it is under a new license, also add it to `license=()` in the PKGBUILD.
- **Paths are case-sensitive.** The game ships on Linux, so a path in code must match the file name exactly.
- **The desktop app stays offline.** `electron/main.js` serves files over `app://byteswarm`, refuses every http(s) and ws request, and turns off Chromium's background networking. Don't add telemetry, an auto-updater or any network calls to it. Cloud save switches itself off on non-https origins (see `bsCloudSyncNow` in `bundle-03`), so keep that check if you change cloud code.
- **Saves** are in `localStorage` (keys starting `byteSwarm`). Don't rename those keys without a migration, or players lose progress.
- **Known missing files**, which also 404 on the website: `assets/particles/*.tga` and `assets/SFX/wind/Wind*.ogg`. The game treats them as optional. Don't "fix" this by pointing the code at other files.

## Versions

When releasing, change all of these together:

1. `GAME_VERSION` in `src/runtime.js`, the source of truth.
2. `version` in `electron/package.json`.
3. `pkgver` in `packaging/aur/PKGBUILD` (and reset `pkgrel=1`).
4. `BS_SW_VERSION` in `sw.js` and `version` in `offline-manifest.json`, but only if the website's offline cache should refresh.

If only the packaging changes and the game doesn't, bump `pkgrel` instead of `pkgver`.

## Releasing to the AUR

The package is `byteswarm`, maintained as TheAssFoundation. Its source is GitHub's archive of the tag `v<pkgver>`.

1. Merge the version bump to `main`.
2. Create the tag `v<pkgver>` on `main`. A GitHub release in the web UI does this.
3. Run `scripts/aur-publish.sh` on a machine with the AUR SSH key at `~/.ssh/aur` and `makepkg` installed. It fills in `sha256sums` from the tag archive, regenerates `.SRCINFO` and pushes to `ssh://aur@aur.archlinux.org/byteswarm.git`. The script only needs `scripts/` and `packaging/aur/`, not the whole 290 MB repo.
4. Commit the updated `PKGBUILD` and `.SRCINFO` checksum back to `main`.

To test locally before publishing, run `makepkg -si` in `packaging/aur` (this needs the tag to exist), then `byteswarm`.

Publishing to the AUR is public and uses the maintainer's key. Agents should prepare everything and leave the push to the maintainer unless told otherwise.
