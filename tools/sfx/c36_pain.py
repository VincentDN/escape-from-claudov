"""Cut the C36 batch (ElevenLabs, 7 December 2026) into the game's packs: soldier pain voices, plate sounds and the new bark lines.

Usage (from the repository root):
  python3 tools/sfx/c36_pain.py <download folder>

The download folder holds the joined parts c36_part<N>.mp3 (takes back to back, half a second apart) with their indexes
idx<N>.json ([generation id, start sample at 44.1 kHz, length]), loose takes <generation id>.mp3 (parts the join could not save),
the plate sounds sfx_plate_<1-4>.mp3 and sfx_plate_break_<1-4>.mp3, and gens.txt (row, then its generation ids in take order).
Copies of the indexes and gens.txt are in the project files (c36-pain/); raw takes stay out of git.

Rows and keys:
  pain_<g>_<kind>_v<n>        -> pack pain,  pain_<g>_<kind>_v<n>-1..4   wordless, positional: no radio chain, -18 LUFS
  sfx_plate, sfx_plate_break  -> pack pain,  c36_plate-1..4, c36_plate_break-1..4   -15 LUFS
  line_<g>_plate_ok_L1..3     -> pack barks, bark_<g>_plate_ok-1..12      through the C16 radio chain (c16_barks.master)
  line_<g>_wounded_L1..2      -> pack barks, bark_<g>_wounded-1..8
  line_<g>_buddy_down_<call>  -> pack barks, bark_<g>_buddy_down_<call>-1..2
Prints one line per key group with the loudness and peak range; no audio is played.
"""
import argparse
import json
import pathlib
import re
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import c16_barks as c16  # noqa: E402
import c21_recovery as c21  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/PwXX5GpsRlXB4Is34v12'
SOURCE = 'elevenlabs-c36'
SR_IN = 44100
LUFS = {'pain': -18.0, 'sfx': -15.0}
# Longest a pain take may run (s), faded over its last 0.18 s: the takes carry gasps and groans after the yelp, which pile up
# under fire. A death is cut again in game (56-efc-wounds.js), a fall cry at 1.3 s (45g-efc-pain.js).
MAXLEN = {'hit': 1.2, 'plate': 1.8, 'death': 1.5, 'down': 2.6}
TRIM = 'silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.01,areverse,' \
       'silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.04,areverse'


def key_of(row, take):
    """(pack, key, kind) of one take; kind is 'pain', 'sfx' or 'line'."""
    m = re.fullmatch(r'(pain_[wsx]_(hit|plate|down|death)_v[0-3])', row)
    if m:
        return 'pain', f'{m.group(1)}-{take}', 'pain'
    m = re.fullmatch(r'sfx_(plate|plate_break)', row)
    if m:
        return 'pain', f'c36_{m.group(1)}-{take}', 'sfx'
    m = re.fullmatch(r'line_([wsx])_(plate_ok|wounded)_L([1-3])', row)
    if m:
        return 'barks', f'bark_{m.group(1)}_{m.group(2)}-{(int(m.group(3)) - 1) * 4 + take}', 'line'
    m = re.fullmatch(r'line_([wsx])_buddy_down_([a-z]+)', row)
    if m:
        return 'barks', f'bark_{m.group(1)}_buddy_down_{m.group(2)}-{take}', 'line'
    raise ValueError(f'Unknown row {row}')


def raw_take(folder, where, gid, dst):
    """The raw take as 44.1 kHz mono float WAV: cut out of its part (60 ms margin for the MP3 decoder delay) or the loose file."""
    if gid in where:
        part, start, n = where[gid]
        pad = int(0.06 * SR_IN)
        cmd = ['-ss', f'{max(0, start - pad) / SR_IN:.4f}', '-t', f'{(n + 2 * pad) / SR_IN:.4f}', '-i', str(folder / f'c36_part{part}.mp3')]
    else:
        loose = folder / f'{gid}.mp3'
        if not loose.exists():
            raise FileNotFoundError(f'{gid}: in no part index and no loose file')
        cmd = ['-i', str(loose)]
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *cmd, '-ac', '1', '-ar', str(SR_IN), '-c:a', 'pcm_f32le', str(dst)], check=True)


def level(raw, dst, target, maxlen=None):
    """Trimmed, faded 48 kHz master at the target loudness, limited near -1.5 dBFS; returns seconds."""
    cap = f'atrim=0:{maxlen},afade=t=out:st={maxlen - 0.18}:d=0.18,' if maxlen else ''
    gain = 0.0
    for _ in range(2):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1', '-ar', '48000', '-af',
                        f'{TRIM},{cap}afade=t=in:d=0.004,areverse,afade=t=in:d=0.03,areverse,volume={gain:.2f}dB,'
                        'alimiter=limit=0.84:attack=1:release=30:level=0', '-c:a', 'pcm_s24le', str(dst)], check=True)
        lu = c16.loudness(dst)
        if lu <= -69:  # too short for gated loudness (plate hits under 0.4 s): peak at -3 dBFS instead
            peak = float(re.findall(r'max_volume: (-?[\d.]+) dB', subprocess.run(
                ['ffmpeg', '-i', str(dst), '-af', 'volumedetect', '-f', 'null', '-'], capture_output=True, text=True).stderr)[-1])
            gain += -3.0 - peak
        else:
            gain += target - lu
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', str(dst)],
                         capture_output=True, text=True).stdout
    return float(out or 0)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('download', type=pathlib.Path)
    parser.add_argument('--only', help='regex on rows, to redo a subset (for example ^sfx_)')
    args = parser.parse_args()
    folder = args.download
    where = {}
    for f in folder.glob('idx*.json'):
        part = int(re.search(r'idx(\d+)', f.name).group(1))
        if (folder / f'c36_part{part}.mp3').exists():
            for gid, start, n in json.loads(f.read_text()):
                where[gid] = (part, start, n)
    rows = [line.split() for line in (folder / 'gens.txt').read_text().split('\n') if line.strip()]
    metas, entries, stats = {}, [], {}
    for pack in ('pain', 'barks'):
        path = encoder.OUT / pack / 'meta.json'
        metas[pack] = json.loads(path.read_text()) if path.exists() else {'rate': encoder.enc_of(pack)[0], 's': {}}
    with tempfile.TemporaryDirectory() as tmp:
        tmp = pathlib.Path(tmp)
        for row, *ids in rows:
            if args.only and not re.search(args.only, row):
                continue
            for take, gid in enumerate(ids, 1):
                pack, key, kind = key_of(row, take)
                raw, wav = tmp / 'raw.wav', tmp / f'{key}.wav'
                if kind == 'sfx':
                    src = folder / f'{row}_{take}.mp3'
                    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src), '-ac', '1', '-c:a', 'pcm_f32le', str(raw)], check=True)
                else:
                    raw_take(folder, where, gid, raw)
                if kind == 'line':
                    secs = c16.master(raw, 0.0, wav, take * 7919 + sum(map(ord, key)))
                else:
                    m = re.match(r'pain_[wsx]_(\w+)_v', row)
                    secs = level(raw, wav, LUFS[kind], MAXLEN[m.group(1)] if m else None)
                rate, quality = encoder.enc_of(pack)
                mp3 = encoder.OUT / pack / f'{key}.mp3'
                c21.encode_capped(wav, mp3, rate, quality)
                metas[pack]['s'][key] = encoder.meta_of(wav)
                entries.append(dict(id=key, pack=pack, source=SOURCE, fichier=gid, detail=row))
                group = key.rsplit('-', 1)[0]
                g = stats.setdefault(re.sub(r'_(alpha|bravo|charlie|delta|echo|foxtrot|golf|hotel|india|juliet|kilo|lima|mike|november)$',
                                            '_<call>', group), [])
                g.append((c16.loudness(mp3), c21.true_peak(mp3), secs))
    for pack, meta in metas.items():
        meta['s'] = dict(sorted(meta['s'].items()))
        (encoder.OUT / pack / 'meta.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='C36 soldier pain voices, plate hits and reaction lines', auteur='ElevenLabs for Escape From Claudov',
                                     licence='ElevenLabs generated-output terms', url=FLOW,
                                     preuve=f'Generated 7 December 2026 (owner request, card BD-25), flow {FLOW}')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    for group, vals in sorted(stats.items()):
        lu = [v[0] for v in vals]; pk = [v[1] for v in vals]; s = [v[2] for v in vals]
        print(f'{group:34s} n={len(vals):3d} LUFS {min(lu):6.1f}..{max(lu):6.1f}  peak <= {max(pk):5.1f} dBTP  {min(s):.2f}..{max(s):.2f} s')
    print(f'{len(entries)} takes written')


if __name__ == '__main__':
    main()
