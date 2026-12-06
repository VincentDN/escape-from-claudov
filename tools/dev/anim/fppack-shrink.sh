#!/usr/bin/env bash
# Shrinks a first-person pack GLB for the web (src/efc/80-efc-fppack.js): 1024 px WebP textures, resampled clips, unused data pruned.
# Needs @gltf-transform/cli 4 and sharp (npm i @gltf-transform/cli sharp in a scratch folder; GT=<its .bin/gltf-transform>).
#   GT=/tmp/gt/node_modules/.bin/gltf-transform bash tools/dev/anim/fppack-shrink.sh in.glb assets/fppack/name.glb
set -euo pipefail
GT=${GT:-gltf-transform}; t=$(mktemp -d)
"$GT" resize "$1" "$t/a.glb" --width 1024 --height 1024
"$GT" webp "$t/a.glb" "$t/b.glb" --quality 82
"$GT" resample "$t/b.glb" "$t/c.glb"
"$GT" prune "$t/c.glb" "$2"
rm -rf "$t"; echo "$2: $(stat -c %s "$2") bytes"
