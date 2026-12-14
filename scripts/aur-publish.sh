#!/usr/bin/env bash
# Publish packaging/aur to the AUR package "byteswarm" (first upload creates it).
# Needs: an AUR account with the public key of ~/.ssh/aur (or $AUR_KEY) added (My Account -> SSH Public Key),
# makepkg, the release key's public part in your keyring (gpg --import KEYS.asc), and the signed release
# tarball and its .asc uploaded to the GitHub release v<pkgver> (scripts/release-sign.sh). The checksum is
# taken from that tarball, and nothing is published unless its signature checks out with makepkg.
# Usage: scripts/aur-publish.sh
set -euo pipefail
repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
key="${AUR_KEY:-$HOME/.ssh/aur}"
[[ -f "$key" ]] || { echo "no AUR key at $key" >&2; exit 1; }
export GIT_SSH_COMMAND="ssh -i $key -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"

cd "$repo_root/packaging/aur"
version="$(sed -n 's/^pkgver=//p' PKGBUILD)"
revision="$(sed -n 's/^pkgrel=//p' PKGBUILD)"
fpr="$(sed -n "s/^validpgpkeys=('\([0-9A-F]\{40\}\)').*/\1/p" PKGBUILD)"
[[ -n "$fpr" ]] || { echo "PKGBUILD has no release key fingerprint in validpgpkeys" >&2; exit 1; }
check="$(mktemp -d)"
trap 'rm -rf -- "$check"' EXIT
url="https://github.com/TheAssFoundation/BYTESWARM/releases/download/v$version/byteswarm-$version.tar.gz"
curl -fsSL -o "$check/byteswarm-$version.tar.gz" "$url" \
    && curl -fsSL -o "$check/byteswarm-$version.tar.gz.asc" "$url.asc" \
    || { echo "release v$version has no signed tarball yet (run scripts/release-sign.sh)" >&2; exit 1; }
sum="$(sha256sum "$check/byteswarm-$version.tar.gz" | cut -d' ' -f1)"
# First line of sha256sums is the tarball; the second ('SKIP') is the signature file.
sed -i "/^sha256sums=(/s/(.*/('$sum'/" PKGBUILD
# Check signature and checksum exactly as an AUR user's makepkg will.
SRCDEST="$check" BUILDDIR="$check" makepkg --verifysource -f \
    || { echo "byteswarm-$version.tar.gz is not signed by $fpr (or the key is not in your keyring); not published" >&2; exit 1; }
makepkg --printsrcinfo > .SRCINFO

work="$(mktemp -d)"
trap 'rm -rf -- "$work" "$check"' EXIT
git clone -q ssh://aur@aur.archlinux.org/byteswarm.git "$work/byteswarm"
cp PKGBUILD .SRCINFO "$work/byteswarm/"
cd "$work/byteswarm"
git add PKGBUILD .SRCINFO
if git diff --cached --quiet; then echo "AUR already up to date"; exit 0; fi
git -c user.name="TheAssFoundation" -c user.email="356856693+TheAssFoundation@users.noreply.github.com" commit -q -m "byteswarm $version-$revision"
git push -q origin HEAD:master
echo "published: https://aur.archlinux.org/packages/byteswarm ($version-$revision)"
