"""Build the Shield Warden shout pack (assets/sfx/barks_shield) from the ElevenLabs takes of 6 December 2026.

Usage (from the repository root):
  python3 tools/sfx/c29_shield_barks.py <download folder>

The folder holds takes.json (cue, generation id, session, prompt, voice, credits) and the raw takes as <cue>-<generation id>.mp3
(downloaded on the owner's PC; signed links expire). Cues bark_h_<kind>_<n> for the kinds shield_charge, shield_windup and
shield_break (takes.json says charge, windup and shield_break; mapped below). Keys are bark_h_<kind>-<n>, so the game's bank is
bark_h_<kind> (src/efc/45d-efc-bark-voice.js; group h falls back to the specials voice for every other bark).

Unlike the radio barks (c16_barks.py), these are shouted in the open by a man a few metres away: no band-pass and no squelch. Trim
the leading and trailing silence, a gentle high-pass at 90 Hz, light compression, one loudness for all (-15 LUFS, a touch above the
radio barks) and the -1 dBTP cap after MP3 encoding (encode_capped). Writes the pack meta.json, docs/audio/c29 (manifest and
durations) and the elevenlabs-c29 ledger entries in assets/sfx/credits.json; other ledger entries are untouched.
"""
import argparse
import csv
import json
import pathlib
import subprocess
import sys
import tempfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import build_sfx as encoder  # noqa: E402
import c21_recovery as c21  # noqa: E402

FLOW = 'https://elevenlabs.io/app/flows/ODK1TW1az90q6Drj44i7'
SOURCE = 'elevenlabs-c29'
PACK = 'barks_shield'
DOCS = encoder.ROOT / 'docs' / 'audio' / 'c29'
TARGET_LUFS = -15.0
KIND = {'charge': 'shield_charge', 'windup': 'shield_windup', 'shield_break': 'shield_break'}
CHAIN = ('silenceremove=start_periods=1:start_threshold=-42dB:start_silence=0.02,'
         'areverse,silenceremove=start_periods=1:start_threshold=-46dB:start_silence=0.05,areverse,'
         'highpass=f=90:p=2,acompressor=threshold=-20dB:ratio=3:attack=6:release=90:makeup=3,'
         'afade=t=in:d=0.006')


def _lufs(path):
    import re
    out = subprocess.run(['ffmpeg', '-nostats', '-i', str(path), '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    vals = re.findall(r'I:\s+(-?[\d.]+|-inf)\s+LUFS', out)
    return float(vals[-1]) if vals and vals[-1] != '-inf' else -70.0


def master(raw, dst):
    """48 kHz mono master at the target loudness, peaks held by a limiter; returns its length in seconds."""
    with tempfile.TemporaryDirectory() as tmp:
        mid = pathlib.Path(tmp) / 'mid.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(raw), '-ac', '1', '-ar', '48000', '-af', CHAIN, '-c:a', 'pcm_f32le', str(mid)], check=True)
        gain = 0.0
        for _ in range(2):
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mid), '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=1:release=40:level=0',
                            '-c:a', 'pcm_s24le', str(dst)], check=True)
            gain += TARGET_LUFS - _lufs(dst)
    return c21.seconds(dst)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('download', type=pathlib.Path)
    folder = parser.parse_args().download
    takes = json.loads((folder / 'takes.json').read_text(encoding='utf-8-sig'))
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    ledger['sources'][SOURCE] = dict(nom='C4 Shield Warden shouts', auteur='ElevenLabs for Escape From Claudov',
                                     licence='ElevenLabs generated-output terms', url=FLOW,
                                     preuve='Owner asked for special charge and wind-up voice lines for the Shield Warden and approved new '
                                            'ElevenLabs takes on 6 December 2026. Generation IDs, voice and prompts in docs/audio/c29/manifest.json')
    rate, quality = encoder.enc_of(PACK)
    out = encoder.OUT / PACK
    out.mkdir(parents=True, exist_ok=True)
    meta, entries, rows, counts = {}, [], [], {}
    with tempfile.TemporaryDirectory() as tmp:
        for row in sorted(takes, key=lambda r: r['cue']):
            stem = row['cue'][len('bark_h_'):].rsplit('_', 1)[0]
            kind = KIND[stem]
            counts[kind] = counts.get(kind, 0) + 1
            key = f'bark_h_{kind}-{counts[kind]}'
            wav = pathlib.Path(tmp) / f'{key}.wav'
            secs = master(folder / f"{row['cue']}-{row['id']}.mp3", wav)
            trim = c21.encode_capped(wav, out / f'{key}.mp3', rate, quality)
            meta[key] = encoder.meta_of(wav)
            rows.append(dict(cue=row['cue'], id=row['id'], key=key, duration=f'{secs:.3f}', lufs=f'{_lufs(wav):.1f}', mp3_trim_db=f'{trim:.1f}'))
            entries.append(dict(id=key, pack=PACK, source=SOURCE, fichier=row['id'], detail=row['prompt']))
    (out / 'meta.json').write_text(json.dumps(dict(rate=48000, s=dict(sorted(meta.items()))), separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if e['source'] != SOURCE and e['id'] not in keys] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    DOCS.mkdir(parents=True, exist_ok=True)
    manifest = [{k: row[k] for k in ('cue', 'id', 'session', 'voice', 'prompt', 'credits')} for row in sorted(takes, key=lambda r: r['cue'])]
    (DOCS / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(DOCS / 'durations.csv', 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f'{len(rows)} takes in {len(counts)} banks, {sum(r["credits"] for r in takes)} credits')


if __name__ == '__main__':
    main()
