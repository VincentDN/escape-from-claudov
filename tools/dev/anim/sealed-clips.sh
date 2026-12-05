#!/usr/bin/env bash
# Baked soldier clips (assets/anim/clips.bin + clips.json) stay out of the public repository in plain form: Mixamo's terms allow
# using them in a game, not redistributing them on their own. They are committed only as assets/anim-sealed.enc (AES-256, key in
# the EFC_ANIM_KEY repository secret) and opened just before build.py in the Pages workflow, so the deployed game embeds them.
#   EFC_ANIM_KEY=... bash tools/dev/anim/sealed-clips.sh seal   # after node tools/dev/anim/cuire.mjs (or a new clips pair)
#   EFC_ANIM_KEY=... bash tools/dev/anim/sealed-clips.sh open   # restores assets/anim/; a no-op without the key or the sealed file
set -euo pipefail
cd "$(dirname "$0")/../../.."
SEALED=assets/anim-sealed.enc
case "${1:-}" in
  seal)
    [[ -n "${EFC_ANIM_KEY:-}" ]] || { echo "EFC_ANIM_KEY is not set" >&2; exit 1; }
    [[ -f assets/anim/clips.bin && -f assets/anim/clips.json ]] || { echo "assets/anim/clips.bin and clips.json are missing" >&2; exit 1; }
    tar -C assets -cf - anim/clips.bin anim/clips.json | openssl enc -aes-256-cbc -pbkdf2 -iter 200000 -salt -pass env:EFC_ANIM_KEY -out "$SEALED"
    echo "sealed $(stat -c %s "$SEALED") bytes into $SEALED" ;;
  open)
    if [[ -z "${EFC_ANIM_KEY:-}" || ! -f "$SEALED" ]]; then echo "sealed clips: skipped (no key or no $SEALED), procedural soldiers"; exit 0; fi
    tmp=$(mktemp)
    if ! openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -pass env:EFC_ANIM_KEY -in "$SEALED" -out "$tmp" 2>/dev/null \
      || ! mkdir -p assets/anim || ! tar -C assets -xf "$tmp" anim/clips.bin anim/clips.json 2>/dev/null; then
      rm -f "$tmp" assets/anim/clips.bin assets/anim/clips.json
      echo "::warning::sealed clips: could not open $SEALED (wrong EFC_ANIM_KEY?), procedural soldiers"; exit 0
    fi
    rm -f "$tmp"
    echo "sealed clips: opened $(python3 -c 'import json;print(len(json.load(open("assets/anim/clips.json"))["clips"]))') clips" ;;
  *) echo "usage: $0 seal|open" >&2; exit 2 ;;
esac
