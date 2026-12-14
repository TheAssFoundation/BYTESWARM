#!/usr/bin/env bash
# Write the Flathub copy of the Flatpak manifest for a release tag.
# The manifest in packaging/flatpak builds from the checkout; Flathub builds from GitHub's
# archive of a tag. This swaps the game-source block for that archive and its checksum.
# Needs: the tag pushed to GitHub, curl, sha256sum.
# Usage: scripts/flathub-manifest.sh TAG [OUTPUT_DIR]
#   e.g. scripts/flathub-manifest.sh v0.9.292-1 ../flathub
set -euo pipefail
tag="${1:?usage: scripts/flathub-manifest.sh TAG [OUTPUT_DIR]}"
out_dir="${2:-.}"
repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)"
id=io.github.TheAssFoundation.Byteswarm
manifest="$repo_root/packaging/flatpak/$id.yml"

url="https://github.com/TheAssFoundation/BYTESWARM/archive/refs/tags/$tag.tar.gz"
echo "downloading $url (about 290 MB) for its checksum..." >&2
sum="$(curl -fsSL "$url" | sha256sum | cut -d' ' -f1)" || { echo "tag $tag not on GitHub yet" >&2; exit 1; }

mkdir -p "$out_dir"
awk -v url="$url" -v sum="$sum" '
  /# BEGIN game-source/ { indent = substr($0, 1, index($0, "#") - 1); skipping = 1
    print indent "- type: archive"
    print indent "  url: " url
    print indent "  sha256: " sum
    print indent "  dest: game-src"
    next }
  /# END game-source/ { skipping = 0; next }
  !skipping
' "$manifest" > "$out_dir/$id.yml"

grep -q "sha256: $sum" "$out_dir/$id.yml" || { echo "failed to write the source block" >&2; exit 1; }
echo "wrote $out_dir/$id.yml for $tag" >&2
