#!/bin/sh
# Byte Swarm launcher: runs the system Electron on the installed app.
# Extra Electron flags can go in ~/.config/electron-flags.conf (Arch's electron wrapper reads it).
exec electron /usr/lib/byteswarm "$@"
