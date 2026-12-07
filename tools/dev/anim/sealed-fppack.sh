#!/usr/bin/env bash
# Third-party test-gun files (assets/fppack/*.glb: the PP-19-01 of src/efc/18c-efc-pp19.js) stay out of the public repository in plain form. They are
# committed only as assets/fppack-sealed.enc (AES-256, key in the EFC_FPPACK_KEY repository secret) and opened just before build.py in
# the Pages workflow, so the deployed game serves them.
#   EFC_FPPACK_KEY=... bash tools/dev/anim/sealed-fppack.sh seal   # after replacing or adding a pack in assets/fppack/
#   EFC_FPPACK_KEY=... bash tools/dev/anim/sealed-fppack.sh open   # restores assets/fppack/; a no-op without the key or the sealed file
# Packs are made smaller before sealing: tools/dev/anim/fppack-shrink.sh in.glb out.glb (1024 px WebP textures, resampled clips).
set -euo pipefail
cd "$(dirname "$0")/../../.."
SEALED=assets/fppack-sealed.enc
case "${1:-}" in
  seal)
    [[ -n "${EFC_FPPACK_KEY:-}" ]] || { echo "EFC_FPPACK_KEY is not set" >&2; exit 1; }
    ls assets/fppack/*.glb >/dev/null 2>&1 || { echo "assets/fppack/*.glb is missing" >&2; exit 1; }
    (cd assets && tar -cf - fppack/*.glb) | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:EFC_FPPACK_KEY -out "$SEALED"
    echo "sealed $(stat -c %s "$SEALED") bytes into $SEALED" ;;
  open)
    if [[ -z "${EFC_FPPACK_KEY:-}" || ! -f "$SEALED" ]]; then echo "weapon packs: skipped (no key or no $SEALED), our own viewmodel"; exit 0; fi
    tmp=$(mktemp)
    if ! openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:EFC_FPPACK_KEY -in "$SEALED" -out "$tmp" 2>/dev/null || ! tar -C assets -xf "$tmp" 2>/dev/null; then
      rm -rf "$tmp" assets/fppack
      echo "::warning::weapon packs: could not open $SEALED (wrong EFC_FPPACK_KEY?), our own viewmodel"; exit 0
    fi
    rm -f "$tmp"
    echo "weapon packs: opened $(ls assets/fppack/*.glb | wc -l) packs" ;;
  *) echo "usage: $0 seal|open" >&2; exit 2 ;;
esac
