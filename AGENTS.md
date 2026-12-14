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
- `packaging/`: Linux launcher (`byteswarm.sh`), desktop entry, `aur/` (PKGBUILD and .SRCINFO) and `flatpak/` (Flatpak manifest, its own launcher, desktop entry, AppStream metainfo and store screenshots).
- `scripts/aur-publish.sh`: publishes `packaging/aur` to the AUR.
- `scripts/flathub-manifest.sh`: writes the Flathub copy of the Flatpak manifest for a release tag.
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
5. A new `<release>` entry (version and date) at the top of `<releases>` in `packaging/flatpak/io.github.TheAssFoundation.Byteswarm.metainfo.xml`.

The Electron version for the Flatpak is pinned in its manifest (both download URLs and their `sha256`, taken from `checksums.json` in the `electron` npm package of that version). Keep it on the same major version as `electron/package.json`.

If only the packaging changes and the game doesn't, bump `pkgrel` instead of `pkgver`.

## Releasing to the AUR

The package is `byteswarm`, maintained as TheAssFoundation. Its source is a release tarball (`git archive` of the signed tag `v<pkgver>`) with a detached signature, both attached to the GitHub release. makepkg checks the signature against `validpgpkeys` and refuses to build otherwise.

The release key belongs to the maintainer. Agents never create, read, copy or use the private key or its passphrase, and never sign anything; they use only the public fingerprint (`validpgpkeys`, `KEYS.asc`).

1. Merge the version bump to `main`.
2. The maintainer creates the signed tag on `main` and pushes it: `git tag -s v<pkgver> -m "Byte Swarm <pkgver>" && git push origin v<pkgver>`. Then creates the GitHub release for that tag (web UI or `gh release create v<pkgver> --verify-tag`). A tag made in the web UI is not signed and will not pass.
3. The maintainer runs `scripts/release-sign.sh`. It checks the tag's signature, builds `byteswarm-<pkgver>.tar.gz` from the tag, signs it (gpg asks for the passphrase) and uploads the tarball and `.asc` to the release.
4. Run `scripts/aur-publish.sh` on a machine with the AUR SSH key at `~/.ssh/aur`, `makepkg`, and the release key imported (`gpg --import KEYS.asc`). It downloads the signed tarball, fills in its `sha256sums`, runs `makepkg --verifysource` (nothing is published if the signature fails), regenerates `.SRCINFO` and pushes to `ssh://aur@aur.archlinux.org/byteswarm.git`. The script only needs `scripts/` and `packaging/aur/`, not the whole 290 MB repo.
5. Commit the updated `PKGBUILD` and `.SRCINFO` checksum back to `main`.

To test locally before publishing, run `makepkg -si` in `packaging/aur` after step 4 has filled in the checksum (until then the placeholder checksum makes makepkg refuse, on purpose), then `byteswarm`. A check that must fail: `GNUPGHOME="$(mktemp -d)" makepkg --verifysource -f` (the key is unknown there).

Publishing to the AUR is public and uses the maintainer's key. Agents should prepare everything and leave the push to the maintainer unless told otherwise.

## Flatpak and Flathub

The app id is `io.github.TheAssFoundation.Byteswarm`. Everything is in `packaging/flatpak`. The manifest uses the Electron BaseApp and the official Electron release build, runs Electron through `zypak-wrapper`, and puts the shell and game in `/app/electron/resources/app` (same file set as the AUR package). It has no network permission, on purpose.

- **Local build** (needs `flatpak-builder` and the Flathub remote): `flatpak-builder --user --install --install-deps-from=flathub --force-clean build-dir packaging/flatpak/io.github.TheAssFoundation.Byteswarm.yml`, then `flatpak run io.github.TheAssFoundation.Byteswarm`. The manifest in the repo builds from the checkout.
- **Release on Flathub:** Flathub builds from a tag, and the metainfo, desktop entry and screenshots must be in that tag. After merging, create the tag on `main`, then run `scripts/flathub-manifest.sh <tag> <flathub checkout>` to write the Flathub manifest (it swaps the checkout source for the tag archive and its checksum) and open a PR on the app's Flathub repository with it.
- Screenshots in the metainfo are loaded from `main` on GitHub (`packaging/flatpak/screenshots/`). Flathub copies them when it builds, so a renamed file needs a metainfo change too.
- Submitting to Flathub, and every push to the Flathub repository, is public and done by the maintainer. Agents prepare the files and leave the submission to the maintainer unless told otherwise.
