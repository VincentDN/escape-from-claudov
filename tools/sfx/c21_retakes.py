"""C21-5 retakes (owner approved 5 December 2026): pack the second ElevenLabs batch into realism_fire and realism_body.

Usage (from the repository root):
  python3 tools/sfx/c21_retakes.py <retakes folder>

The folder holds retakes.json (cue, generation id, session; written when the batch ran) and <cue>-<id>.mp3 as downloaded from
the flow. Each take is levelled like the first batch (vocals B1 to B14 to -18 LUFS integrated, everything else to a -1.2 dBTP
peak), encoded with the same -1 dBTP guard, and keyed c21_<cue>-N. Cues in REPLACE lose their first-batch takes (wrong length
or too short to loop); cues in ADD keep theirs and gain the new ones. The ledger, the pack meta.json files and
docs/audio/c21 (manifest.json with a 'batch' field, durations.csv) are updated in place. Safe to run twice.
"""
import argparse
import csv
import json
import pathlib
import subprocess
import sys
import tempfile
import wave

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import build_sfx as encoder  # noqa: E402
from c21_recovery import DOCS, SOURCE, encode_capped, seconds, true_peak  # noqa: E402

REPLACE = ['A3', 'A4', 'A5', 'C2', 'B5', 'B11', 'B13', 'B14', 'C5', 'D1', 'D2', 'D3', 'D4']
ADD = ['B6', 'B7', 'B8', 'B9', 'B10', 'B12']
LOOPS = {'A4', 'B5', 'B11', 'B13', 'C5', 'D1', 'D2', 'D4'}
BATCH = 'retakes 2026-12-05'
# prompts as sent (duration, loop and prompt influence 0.6 were set as model parameters, not in the text)
PROMPTS = {
    'A3': 'Single rifle shot heard from 400 metres across open farmland, dull distant thud then a long rolling echo off a treeline. Original video game sound effect, no music, no voice-over.',
    'A4': 'Distant sustained firefight beyond a village, muffled automatic bursts and single shots overlapping, seamless loop. Original video game sound effect, no music, no voice-over.',
    'A5': 'Supersonic bullet cracking past one metre from the ear, single sharp snap, no gunshot. Original video game sound effect, no music, no voice-over.',
    'C2': 'Single sharp wet crack, celery snapped inside soft fruit, prop Foley for a video game hit. No music, no voice-over.',
    'B5': 'Adult male actor, wounded soldier on the ground, wordless pained moans and hard breathing, seamless loop, close mic. Original video game sound effect, no music.',
    'B11': 'Adult female actor, wounded soldier on the ground, wordless pained moans and hard breathing, seamless loop, close mic. Original video game sound effect, no music.',
    'B13': 'Fast, shaky, pained breaths through clenched teeth, close body microphone, seamless loop. Original video game sound effect, no music, no voice-over.',
    'B14': 'Muffled panicked shouting heard through a wall, indistinct words, several voices. Original video game sound effect, no music.',
    'C5': 'Liquid dripping steadily onto wooden floorboards, slow quiet drops, seamless loop. Original video game sound effect, no music, no voice-over.',
    'D1': 'Soft wind gusts buffeting a small body-worn microphone outdoors, seamless loop. Original video game sound effect, no music, no voice-over.',
    'D2': 'Jacket, webbing and belt gear rustling while running, close body microphone, seamless loop. Original video game sound effect, no music, no voice-over.',
    'D3': 'High ear ringing tone after a gunshot, thin steady whine that slowly decays to silence. Original video game sound effect, no music, no voice-over.',
    'D4': 'Fast heartbeat under stress heard from inside the body, muffled low thumps through a chest microphone, seamless loop. Original video game sound effect, no music.',
    'B6': 'Adult male actor hit in the stomach, winded cough and groan, doubled over, close mic. Original video game sound effect, no music.',
    'B7': 'Adult female actor, sharp involuntary grunt and gasp of pain, close mic. Original video game sound effect, no music.',
    'B8': 'Adult female actor, raw scream of pain breaking into ragged breathing, close mic. Original video game sound effect, no music.',
    'B9': 'Adult female actor, wet laboured breathing and a choking cough, struggling for air, close mic. Original video game sound effect, no music.',
    'B10': 'Adult female actor, last weak exhale and a faint rattle, very quiet, close mic. Original video game sound effect, no music.',
    'B12': 'Adult female actor hit in the stomach, winded cough and groan, doubled over, close mic. Original video game sound effect, no music.',
}
SECONDS = {'A3': 4, 'A4': 10, 'A5': 0.6, 'C2': 0.5, 'B5': 8, 'B11': 8, 'B13': 6, 'B14': 4, 'C5': 4, 'D1': 6, 'D2': 4, 'D3': 5, 'D4': 4,
           'B6': 2, 'B7': 1, 'B8': 3, 'B9': 4, 'B10': 3, 'B12': 2}


def pack_of(cue):
    return 'realism_fire' if cue.startswith('A') else 'realism_body'


def master(mp3, wav, cue):
    """Decode to a 48 kHz mono master, levelled like the first batch."""
    if cue.startswith('B'):
        af = 'loudnorm=I=-18:TP=-1.5:LRA=20'
    else:
        with tempfile.TemporaryDirectory() as tmp:
            raw = pathlib.Path(tmp) / 'raw.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-ac', '1', '-ar', '48000', str(raw)], check=True)
            gain = -1.2 - true_peak(raw)
        af = f'volume={gain:.2f}dB'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-af', af, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s24le', str(wav)], check=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('folder', type=pathlib.Path)
    folder = parser.parse_args().folder
    rows = json.loads((folder / 'retakes.json').read_text(encoding='utf-8-sig'))
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    manifest = json.loads((DOCS / 'manifest.json').read_text(encoding='utf-8'))
    with open(DOCS / 'durations.csv', encoding='utf-8') as f:
        durations = list(csv.DictReader(f))
    new_ids = {r['id'] for r in rows}
    # forget any earlier run of this script, then drop the first-batch takes of replaced cues
    manifest = [m for m in manifest if m['id'] not in new_ids]
    for m in manifest:
        m.setdefault('batch', 'first 2026-12-04')
        if m['cue'] in REPLACE:
            m['batch'] = 'first 2026-12-04, replaced 2026-12-05'
    gone = {d['key'] for d in durations if d['cue'] in REPLACE} | {d['key'] for d in durations if d['id'] in new_ids}
    durations = [d for d in durations if d['key'] not in gone]
    ledger['sons'] = [e for e in ledger['sons'] if not (e['source'] == SOURCE and (e['id'] in gone or e['fichier'] in new_ids))]
    metas = {p: json.loads((encoder.OUT / p / 'meta.json').read_text()) for p in ('realism_fire', 'realism_body')}
    for key in gone:
        p = pack_of(key[4:].split('-')[0].upper())
        metas[p]['s'].pop(key, None)
        (encoder.OUT / p / f'{key}.mp3').unlink(missing_ok=True)
    trims = []
    with tempfile.TemporaryDirectory() as tmp:
        for r in sorted(rows, key=lambda r: (r['cue'], r['id'])):
            cue, pack = r['cue'], pack_of(r['cue'])
            used = {int(d['key'].rsplit('-', 1)[1]) for d in durations if d['cue'] == cue}
            n = next(i for i in range(1, 99) if i not in used)
            key = f'c21_{cue.lower()}-{n}'
            wav = pathlib.Path(tmp) / f'{key}.wav'
            master(folder / f"{cue}-{r['id']}.mp3", wav, cue)
            rate, quality = encoder.enc_of(pack)
            trim = encode_capped(wav, encoder.OUT / pack / f'{key}.mp3', rate, quality)
            if trim:
                trims.append((key, trim))
            metas[pack]['s'][key] = encoder.meta_of(wav)
            durations.append(dict(cue=cue, id=r['id'], key=key, duration=f'{seconds(wav):.3f}'))
            detail = PROMPTS[cue] + f" ({SECONDS[cue]} s{', loop' if cue in LOOPS else ''}, prompt influence 0.6)"
            ledger['sons'].append(dict(id=key, pack=pack, source=SOURCE, fichier=r['id'], detail=detail))
            manifest.append(dict(cue=cue, id=r['id'], session=r['session'], prompt=PROMPTS[cue], seconds=SECONDS[cue],
                                 loop=cue in LOOPS, prompt_influence=0.6, batch=BATCH))
    for p, m in metas.items():
        m['s'] = dict(sorted(m['s'].items()))
        (encoder.OUT / p / 'meta.json').write_text(json.dumps(m, separators=(',', ':')) + '\n')
    ledger['sources'][SOURCE]['preuve'] = ('Owner approved the C21-4 pilot on 4 December 2026 and all C21 audio and retakes on 5 December 2026. '
                                           'Generation IDs and original prompts in docs/audio/c21/manifest.json; batch log in docs/audio/c21/README.md')
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    (DOCS / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    durations.sort(key=lambda d: (d['cue'][0], int(d['cue'][1:]), int(d['key'].rsplit('-', 1)[1])))
    with open(DOCS / 'durations.csv', 'w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, fieldnames=['cue', 'id', 'key', 'duration'])
        w.writeheader()
        w.writerows(durations)
    print(len(rows), 'retakes packed,', len(gone), 'first-batch takes removed; trims:', ', '.join(f'{k} {t:+.1f} dB' for k, t in trims) or 'none')


if __name__ == '__main__':
    main()
