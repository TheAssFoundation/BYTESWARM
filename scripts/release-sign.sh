#!/usr/bin/env bash
# Make and sign the release tarball for the AUR package. Run by the maintainer, on their own machine, after pushing
# the signed tag v<pkgver>. gpg asks for the release key's passphrase itself; this script never sees the key.
# It checks the tag's signature, writes byteswarm-<version>.tar.gz with git archive (the files of the tag, prefix
# BYTESWARM-<version>/), signs it with a detached .asc, and uploads both to the GitHub release with gh.
# Usage: scripts/release-sign.sh [version]   (default: pkgver in packaging/aur/PKGBUILD)
set -euo pipefail
repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
cd "$repo_root"
pkgb=packaging/aur/PKGBUILD
version="${1:-$(sed -n 's/^pkgver=//p' "$pkgb")}"
fpr="$(sed -n "s/^validpgpkeys=('\([0-9A-F]\{40\}\)').*/\1/p" "$pkgb")"
[[ -n "$fpr" ]] || { echo "$pkgb has no release key fingerprint in validpgpkeys" >&2; exit 1; }

status="$(git -c gpg.format=openpgp verify-tag --raw "v$version" 2>&1 >/dev/null || true)"
signer="$(awk '$1 == "[GNUPG:]" && $2 == "VALIDSIG" { print $12; exit }' <<<"$status")"
grep -q '^\[GNUPG:\] GOODSIG ' <<<"$status" && [[ "$signer" == "$fpr" ]] \
    || { echo "tag v$version is not signed by $fpr; sign it first: git tag -s v$version" >&2; exit 1; }

out="$(mktemp -d)"
trap 'rm -rf -- "$out"' EXIT
tarball="$out/byteswarm-$version.tar.gz"
git archive --format=tar --prefix="BYTESWARM-$version/" "v$version" | gzip -n -9 >"$tarball"
gpg --local-user "$fpr" --armor --detach-sign --output "$tarball.asc" "$tarball"
gpg --verify "$tarball.asc" "$tarball"
gh release upload "v$version" "$tarball" "$tarball.asc" --repo TheAssFoundation/BYTESWARM --clobber
echo "uploaded byteswarm-$version.tar.gz and its signature to release v$version"
