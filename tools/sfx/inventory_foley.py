"""Bring the close-mic inventory foley (ElevenLabs Sound Effects v3, 6 December 2026) into the inventory_foley pack.

Usage (from the repository root):
  python3 tools/sfx/inventory_foley.py <folder with <cue>-<generation id>.mp3>

Cues <class>_<action> for the classes rifle, short, mag, part, ammo, med, fabric, plate, metal and small, actions pick, place and
equip (rifle, short, fabric and plate only), plus one shared turn cue. docs/audio/inventory-foley.json holds every take's generation
id, session and prompt. Owner, 6 Dec 2026: moving items in the hideout, inventory and stash should sound like real kit in a backpack.

Each take is a few seconds holding several events. The cut keeps the loudest window of the action's length (an inventory gesture
lasts under a second or two), starts it 15 ms before the window's first sound within 24 dB of its peak, fades it in 4 ms and out
80 ms, levels it to its class loudness (TARGET, -17 LUFS for plates down to -22 for small items; at most +20 dB) under a
-1.2 dBTP ceiling, then encodes it like the C21 takes (encode_capped keeps the MP3 under -1
dBTP). Keys are invf_<cue>-<take>; the ledger source is elevenlabs-inventory in assets/sfx/credits.json. Played by
src/efc/81-efc-inv-foley.js through the inventory cues of src/efc/45-efc-sounds.js.
"""
import argparse
import csv
import json
import pathlib
import re
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import common  # noqa: E402
from c21_recovery import encode_capped, seconds  # noqa: E402

PACK = 'inventory_foley'
SOURCE = 'elevenlabs-inventory'
DOCS = encoder.ROOT / 'docs' / 'audio'
CEILING, MAX_GAIN = -1.2, 20.0  # a quiet take is not lifted more than 20 dB (its noise floor would come up with it)
# Loudness per class (LUFS): heavy kit lands louder than light kit before the game's own weight scaling
TARGET = {'plate': -17.0, 'rifle': -18.0, 'metal': -18.0, 'fabric': -19.0, 'mag': -19.0, 'short': -19.5, 'ammo': -20.0,
          'part': -21.0, 'med': -21.0, 'small': -22.0, 'turn': -23.0}
CAP = {'pick': 1.1, 'place': 0.9, 'equip': 1.6, 'turn': 0.7}
CAP_CUE = {'plate_equip': 2.0, 'fabric_equip': 1.8}


def measure(path):
    out = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    lufs = float(re.findall(r'I:\s+(-?[\d.]+) LUFS', out)[-1])
    peak = re.findall(r'Peak:\s+(-?[\d.]+|-inf)\s+dBFS', out)
    return lufs, float(peak[-1]) if peak and peak[-1] != '-inf' else -120.0


def window(x, cap):
    """Start and end (samples) of the loudest cap-long stretch, started just before its first sound."""
    sr, hop = common.SR, common.SR // 100
    n = len(x) // hop
    env = np.array([np.mean(x[i * hop:(i + 1) * hop] ** 2) for i in range(n)]) + 1e-12
    w = min(n, int(cap * 100))
    sums = np.convolve(env, np.ones(w), 'valid')
    s = int(np.argmax(sums))
    seg = 10 * np.log10(env[s:s + w])
    first = s + int(np.argmax(seg > seg.max() - 24))
    start = max(0, first * hop - int(0.015 * sr))
    return start, min(len(x), start + int(cap * sr))


def master(src, dst, cap, target):
    x = common.load(src)
    a, b = window(x, cap)
    x = x[a:b].copy()
    fin, fout = int(0.004 * common.SR), int(0.08 * common.SR)
    x[:fin] *= np.linspace(0, 1, fin)
    x[-fout:] *= np.linspace(1, 0, fout)
    with tempfile.TemporaryDirectory() as tmp:
        cut = pathlib.Path(tmp) / 'cut.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(common.SR), '-ac', '1', '-i', '-',
                        '-c:a', 'pcm_s24le', str(cut)], check=True, input=np.clip(x, -1, 1).astype(np.float32).tobytes())
        lufs, peak = measure(cut)
        gain = min(target - lufs, CEILING - peak, MAX_GAIN)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(cut), '-af', f'volume={gain:.2f}dB',
                        '-c:a', 'pcm_s24le', str(dst)], check=True)
    return a / common.SR, gain


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder', type=pathlib.Path)
    folder = parser.parse_args().folder
    takes = json.loads((DOCS / 'inventory-foley.json').read_text(encoding='utf-8'))
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(
        nom='Inventory handling foley', auteur='ElevenLabs for Escape From Claudov',
        licence='ElevenLabs generated-output terms', url='https://elevenlabs.io/app/flows/wHz0zEPnL3UkSnIUX1Pc',
        preuve='Owner asked for weighty ASMR foley when moving items in the hideout, inventory and stash on 6 December 2026; '
               'ElevenLabs credits approved for C21 audio on 5 December 2026. Generation IDs and prompts in docs/audio/inventory-foley.json')
    rate, quality = encoder.enc_of(PACK)
    out = encoder.OUT / PACK
    out.mkdir(parents=True, exist_ok=True)
    meta = {'rate': rate, 's': {}}
    counts, entries, rows = {}, [], []
    with tempfile.TemporaryDirectory() as tmp:
        for row in takes:
            cue = row['cue']
            counts[cue] = counts.get(cue, 0) + 1
            key = f'invf_{cue}-{counts[cue]}'
            cap = CAP_CUE.get(cue, CAP[cue.split('_')[-1]])
            wav = pathlib.Path(tmp) / f'{key}.wav'
            start, gain = master(folder / f"{cue}-{row['id']}.mp3", wav, cap, TARGET[cue.split('_')[0]])
            trim = encode_capped(wav, out / f'{key}.mp3', rate, quality)
            meta['s'][key] = encoder.meta_of(wav)
            rows.append(dict(cue=cue, id=row['id'], key=key, start=f'{start:.2f}', duration=f'{seconds(wav):.3f}',
                             gain_db=f'{gain:.1f}', mp3_trim_db=f'{trim:.1f}'))
            entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    meta['s'] = dict(sorted(meta['s'].items()))
    (out / 'meta.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(DOCS / 'inventory-foley-levels.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f'{len(rows)} takes encoded into {PACK}')


if __name__ == '__main__':
    main()
