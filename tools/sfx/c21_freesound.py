"""C21-3: the Freesound CC0 takes chosen from the search run of .github/workflows/freesound-fetch.yml, packed into the C21 banks.

Usage (from the repository root):
  python3 tools/sfx/c21_freesound.py <folder with candidates.json and the downloaded previews>

The folder is what the workflow commits to inbound/freesound-c21/ on the agent's branch (removed before merging); every result of
the 5 December run, with its licence and description, is kept in docs/audio/c21/freesound-candidates.json.

Each take joins an existing bank under a take number from 11 up, so the ElevenLabs and FFSL takes keep their own numbers:
- g_vfar_rifle-11, g_vfar_sniper-11 (pack realism_fire): two real single distant shots with their natural echo;
- c21_c1-11, -12 (pack realism_body): wet body impacts beside the ElevenLabs bullet-into-body take;
- c21_c3-11 to -13 (pack realism_body): celery bone breaks beside the ElevenLabs headshot take.
The licence is read again from candidates.json (the Freesound API's own 'license' field); anything not CC0 stops the run.
Chain: cut, high-pass, 1 ms fade in, fade out, peak -1.2 dBFS, MP3 true peak capped at -1 dBTP. One source per sound in
assets/sfx/credits.json (fs-<id>, as fs-165526), one ledger line per take, and docs/audio/c21/freesound.csv.
"""
import csv
import json
import pathlib
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import common as C  # noqa: E402
import build_sfx as encoder  # noqa: E402
import c21_bands as bands  # noqa: E402

CC0 = 'creativecommons.org/publicdomain/zero/1.0'
# key: (pack, Freesound id, start s, length s, high-pass Hz, why)
PICKS = {
    'g_vfar_rifle-11': ('realism_fire', 541164, 0.0, 3.3, 45, 'distant gunshot heard at night, recorded by the author'),
    'g_vfar_sniper-11': ('realism_fire', 815476, 0.0, 1.55, 45, 'sniper shot and its echo, from a public-domain DVIDS video'),
    'c21_c1-11': ('realism_body', 626405, 0.12, 0.42, 40, 'raw meat dropped on dirt'),
    'c21_c1-12': ('realism_body', 641046, 0.0, 0.5, 40, 'meat and a heart squeezed, first impact only'),
    'c21_c3-11': ('realism_body', 630590, 0.0, 0.3, 80, 'celery and pepper grinder bone break'),
    'c21_c3-12': ('realism_body', 630593, 0.0, 0.26, 80, 'celery and pepper grinder bone break'),
    'c21_c3-13': ('realism_body', 388019, 0.17, 0.6, 80, 'unfrozen celery snapped in half'),
}


def fr(v, n):
    return f'{v:.{n}f}'.replace('.', ',')


def main():
    folder = pathlib.Path(sys.argv[1])
    cand = {row['id']: row for row in json.loads((folder / 'candidates.json').read_text(encoding='utf-8')) if 'file' in row}
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    metas, entries, rows = {}, [], []
    for key, (pack, sid, start, dur, hp, why) in PICKS.items():
        s = cand[sid]
        if CC0 not in (s['licence'] or ''):
            sys.exit(f'{sid}: licence {s["licence"]!r} is not CC0')
        if pack not in metas: metas[pack] = json.loads((encoder.OUT / pack / 'meta.json').read_text())
        x = C.load(folder / s['file'], start=start, dur=dur)
        x = C.ff(x, f'highpass=f={hp}:poles=2,highpass=f={hp}:poles=2')
        x = x[:min(len(x), C.tail_end(x, -70.0))]
        x = C.norm(C.fade(x, 0.001, min(0.3, len(x) / C.SR * 0.3), 2.0), -1.2)
        bands.PACK = pack
        trim, tp = bands.write(key, x, metas[pack], *encoder.enc_of(pack))
        src = f'fs-{sid}'
        ledger['sources'][src] = dict(nom=f'« {s["name"]} » (freesound {sid})', auteur=s['author'], licence='CC0 1.0', url=s['url'],
                                      preuve=f'licence donnée par l\'API de Freesound (apiv2/sounds/{sid}) : {CC0}')
        entries.append(dict(id=key, pack=pack, source=src, fichier=f'freesound/{sid}.mp3',
                            detail=f'{why} ; aperçu HQ, {fr(start, 2)}-{fr(start + len(x) / C.SR, 2)} s, passe-haut {hp} Hz, '
                                   f'fondus, crête -1,2 dBFS' + (f', gain {fr(trim, 1)} dB après encodage' if trim else '')))
        rows.append(dict(key=key, pack=pack, freesound_id=sid, author=s['author'], url=s['url'], licence=s['licence'],
                         seconds=f'{len(x) / C.SR:.3f}', true_peak_dbtp=f'{tp:.2f}', why=why))
        print(f'{key:18s} fs{sid} {s["author"][:16]:16s} {len(x) / C.SR:4.2f}s TP {tp:6.2f}')
    for pack, meta in metas.items():
        meta['s'] = dict(sorted(meta['s'].items()))
        (encoder.OUT / pack / 'meta.json').write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    ledger['sons'] = [e for e in ledger['sons'] if not (e['id'] in PICKS and e['pack'] == PICKS[e['id']][0])] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    with open(encoder.ROOT / 'docs' / 'audio' / 'c21' / 'freesound.csv', 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)


if __name__ == '__main__':
    main()
