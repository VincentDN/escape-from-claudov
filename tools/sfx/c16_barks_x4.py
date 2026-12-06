"""Add the C16 x4 batch (ElevenLabs, 6 December 2026) to the bark voice pack (assets/sfx/barks).

Usage (from the repository root):
  python3 tools/sfx/c16_barks_x4.py <download folder>

The download folder holds the four joined files claudov_barks_x4_part<1-4>.mp3 (every raw take back to back, half a second apart),
index.json (part, start sample at 44.1 kHz, length, plan row and take of each take), plan.json (the prompts and voices) and
gens.txt (generation IDs per row). Raw takes stay out of git.

Barks: rows bark_<g>_<kind>_L5..L7, four takes each, become keys bark_<g>_<kind>-5 .. -16 through the same radio chain as the
first batch (tools/sfx/c16_barks.py master()), so each bank grows from 4 to 16 takes.
Lost-contact radio (src/efc/50-efc-ui-radio.js): rows radio_call_<callsign>, radio_order_<n> and radio_ack_<n>, two takes each,
become radio_call_<callsign>-1..2, radio_order-1..6 and radio_ack-1..6 through radio_far.master(): a distant, garbled
transmission at -28 LUFS. The script merges into the pack meta.json, docs/audio/c16 (manifest, durations) and the elevenlabs-c16
ledger entries in assets/sfx/credits.json, leaving the first batch's entries as they are.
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
import c16_barks as c16  # noqa: E402
import c21_recovery as c21  # noqa: E402
import radio_far  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/S8csMcfnwTmTqVVlTmBK'
PACK = 'barks'
SR_IN = 44100
EXPECTED_TAKES = 652
VOICES = {'u8J6IRF3HyYJ3965FyUk': 'Akh (Wardens)', '7oES1ORyeFJLVrsZXtP7': 'Q. Patrick (Scavengers)',
          'ZPQIhmOU6dxcnhcAjNkS': 'Rich (specials)'}


def key_of(row, take):
    """Pack key of one take: bark rows L5..L7 fill takes 5..16, radio rows keep their own numbering."""
    m = re.fullmatch(r'(bark_[wsx]_[a-z_]+)_L([5-7])', row)
    if m:
        return f'{m.group(1)}-{4 + (int(m.group(2)) - 5) * 4 + take}'
    m = re.fullmatch(r'radio_(order|ack)_([1-3])', row)
    if m:
        return f'radio_{m.group(1)}-{(int(m.group(2)) - 1) * 2 + take}'
    m = re.fullmatch(r'(radio_call_[a-z]+)', row)
    if m:
        return f'{m.group(1)}-{take}'
    raise ValueError(f'Unknown plan row {row}')


def cut(part, start, n, dst):
    """One take out of a joined part, with 60 ms of margin both sides (MP3 decoder delay), leading silence removed."""
    pad = int(0.06 * SR_IN)
    t0 = max(0, start - pad) / SR_IN
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t0:.4f}', '-t', f'{(n + 2 * pad) / SR_IN:.4f}', '-i', str(part),
                    '-ac', '1', '-af', 'silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.02',
                    '-c:a', 'pcm_f32le', str(dst)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('download', type=pathlib.Path)
    parser.add_argument('--only', help='regex on keys, to redo a subset (for example ^radio_)')
    args = parser.parse_args()
    folder = args.download
    index = [r for r in json.loads((folder / 'index.json').read_text()) if r['row']]
    if len(index) != EXPECTED_TAKES:
        raise ValueError(f'Expected {EXPECTED_TAKES} takes, found {len(index)}')
    plan = {r['id']: r for r in json.loads((folder / 'plan.json').read_text())}
    gens = {}
    for line in (folder / 'gens.txt').read_text().split('\n'):
        if line.strip():
            row, *ids = line.split()
            gens[row] = ids
    rate, quality = encoder.enc_of(PACK)
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    src = ledger['sources'][c16.SOURCE]
    if FLOW not in src['preuve']:
        src['preuve'] += f'. x4 batch and lost-contact radio (6 December 2026, owner request): flow {FLOW}'
    manifest_path, dur_path = c16.DOCS / 'manifest.json', c16.DOCS / 'durations.csv'
    manifest = json.loads(manifest_path.read_text(encoding='utf-8'))
    with open(dur_path, newline='', encoding='utf-8') as f:
        durations = list(csv.DictReader(f))
    new_keys, entries, rows_out, dur_out, trims = set(), [], [], [], []
    with tempfile.TemporaryDirectory() as tmp:
        for r in sorted(index, key=lambda r: (r['row'], r['take'])):
            key, p, gid = key_of(r['row'], r['take']), plan[r['row']], gens[r['row']][r['take'] - 1]
            if args.only and not re.search(args.only, key):
                continue
            raw = pathlib.Path(tmp) / f'{key}.wav'
            cut(folder / f"claudov_barks_x4_part{r['part']}.mp3", r['start'], r['n'], raw)
            wav = c16.MASTERS / f'{key}.wav'
            seed = r['take'] * 7919 + sum(map(ord, key))
            far = key.startswith('radio_')
            seconds = radio_far.master(raw, wav, seed) if far else c16.master(raw, 0.0, wav, seed)
            mp3 = encoder.OUT / PACK / f'{key}.mp3'
            trim = c21.encode_capped(wav, mp3, rate, quality)
            if trim:
                trims.append((key, trim))
            meta['s'][key] = encoder.meta_of(wav)
            new_keys.add(key)
            entries.append(dict(id=key, pack=PACK, source=c16.SOURCE, fichier=gid, detail=p['prompt']))
            rows_out.append(dict(cue=f"{r['row']}_{r['take']}", id=gid, session='', voice=VOICES.get(p['voice'], p['voice']),
                                 prompt=p['prompt'], credits=0))
            dur_out.append(dict(cue=f"{r['row']}_{r['take']}", id=gid, key=key, duration=f'{seconds:.3f}',
                                lufs=f'{c16.loudness(wav):.1f}', peak=f'{c21.true_peak(mp3):.1f}'))
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    ledger['sons'] = [e for e in ledger['sons'] if not (e['source'] == c16.SOURCE and e['id'] in new_keys)] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    ids = {row['id'] for row in rows_out}
    manifest = [m for m in manifest if m['id'] not in ids] + rows_out
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    durations = [d for d in durations if d['key'] not in new_keys] + dur_out
    with open(dur_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=['cue', 'id', 'key', 'duration', 'lufs', 'peak'])
        writer.writeheader()
        writer.writerows(sorted(durations, key=lambda d: d['key']))
    print(f'{len(entries)} takes written; peak trims:', ', '.join(f'{k} {t:+.1f} dB' for k, t in trims) or 'none')


if __name__ == '__main__':
    main()
