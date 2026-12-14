# BYTE SWARM

**A free-to-play  survival game. No downloads. No accounts. No bullshit.**

## 🎮 [PLAY NOW — BYTESWARM.NET](https://byteswarm.net)

Launch directly in your browser and start playing. Supports desktop, mobile, keyboard, touch and gamepad controls.

No installation required.

---

## About

Byte Swarm is a fast-paced, pixel-art survivors-like game set in a hostile universe.

Survive increasingly aggressive enemy swarms, collect experience, upgrade your weapons, unlock characters and pets, and battle through procedurally generated environments.

Built independently with an emphasis on gameplay, visual effects, performance and replayability.

## Features

- **20 unique stages** with distinct environments and enemy populations.
- **140 enemy and boss designs** rather than simple color-swapped variants.
- **Procedural environments** with animated scenery and environmental obstacles.
- **Dynamic weather** and day/night lighting transitions.
- **Diverse weapons** featuring distinct attack patterns, homing projectiles, beams, rings and elemental effects.
- **Weapon upgrades and evolutions** for varied character builds.
- **Playable characters and unlockable pets** with unique abilities.
- **Adaptive difficulty** for players seeking a greater challenge.
- **GPU-accelerated WebGL rendering** with configurable graphical effects.
- **Cross-platform controls** supporting keyboard, touch and gamepad.
- **Questionable environmental hazards.** Watch where you step.

## Controls

| Action | Keyboard | Gamepad |
|---|---|---|
| Movement | WASD / Arrow Keys | Left Stick |
| Select | Enter | A |
| Pause | P | B / Start |
| Attack | Automatic | Automatic |

Touch controls are available on compatible mobile devices.

## Player-first philosophy

Byte Swarm is designed around a simple principle: games should be fun, accessible and respectful of their players.

- Completely free to play.
- No advertisements.
- No mandatory accounts.
- No invasive tracking.
- No pay-to-win mechanics.
- No artificial monetization barriers.

Just visit the website and play.

## Technology

Byte Swarm is built using web technologies with a custom GPU-accelerated rendering pipeline.

- JavaScript
- HTML5
- WebGL
- GPU shaders
- Procedural content generation
- Dynamic environmental effects
- Adaptive enemy behavior
- Responsive cross-platform input systems

No heavyweight game engine installation is required to play.

## Source code

This repository provides access to the Byte Swarm source code.

The official playable version is hosted independently at:

**https://byteswarm.net**

## Desktop app (offline)

The `electron/` folder wraps the game in a small Electron window that runs fully offline: it loads the game files from disk, makes no network requests and keeps saves in `~/.config/byteswarm`. Cloud save and the bug report board need the website, so they are off in the desktop app.

- **Arch Linux (AUR):** `yay -S byteswarm` (or any AUR helper). It runs on the system `electron` package.
- **Flatpak:** `packaging/flatpak` holds the Flatpak manifest (app id `io.github.TheAssFoundation.Byteswarm`) for Flathub. To build it yourself: `flatpak-builder --user --install --install-deps-from=flathub --force-clean build-dir packaging/flatpak/io.github.TheAssFoundation.Byteswarm.yml`. Saves are in `~/.var/app/io.github.TheAssFoundation.Byteswarm/config/byteswarm`.
- **From this repository:** `cd electron && npm install && npm start`.
- **Fullscreen:** F11 or Alt+Enter. Start with `byteswarm --fullscreen` or `--windowed` to override the remembered setting.

AUR packaging lives in `packaging/aur`; `scripts/aur-publish.sh` publishes a tagged release.

### Verifying releases

From the first signed release on, release tags `vX.Y.Z` and the release tarball `byteswarm-X.Y.Z.tar.gz` are signed with the TheAssFoundation release key, fingerprint `<FULL_FINGERPRINT>`. The public key is [`KEYS.asc`](KEYS.asc), also at `https://github.com/TheAssFoundation.gpg` and on `keys.openpgp.org`; compare the fingerprint from two of those places. Then `gpg --import KEYS.asc`, and `git verify-tag vX.Y.Z` for a tag or `gpg --verify byteswarm-X.Y.Z.tar.gz.asc byteswarm-X.Y.Z.tar.gz` for a tarball. The AUR package checks the tarball signature when it builds. `scripts/flathub-manifest.sh` writes the Flathub manifest for a tagged release.

## Bug reports and feedback

Found a bug? Have a gameplay suggestion? Discovered a completely broken weapon combination?

Open an issue in this repository.

When reporting bugs, please include your device, browser, game version and steps to reproduce the issue where possible.

## Development

Byte Swarm is an independently developed passion project built through extensive experimentation, iteration and playtesting.

The focus is on making a genuinely enjoyable game rather than building another monetization platform.

---

**ENTER THE SWARM.**

[![PLAY BYTE SWARM](https://img.shields.io/badge/PLAY_NOW-BYTESWARM.NET-ff0080?style=for-the-badge)](https://byteswarm.net)
