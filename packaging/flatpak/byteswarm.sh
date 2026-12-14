#!/bin/sh
# Byte Swarm launcher inside the Flatpak: Electron runs through zypak, which gives
# Chromium its sandbox inside Flatpak's. The app itself is in /app/electron/resources/app.
exec zypak-wrapper /app/electron/electron "$@"
