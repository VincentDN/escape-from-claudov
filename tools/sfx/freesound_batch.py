"""C21-3: run a list of Freesound CC0 searches and download the candidates' HQ previews, for the GitHub Actions job
.github/workflows/freesound-fetch.yml (the owner's key lives only there, as the secret FREESOUND_API_KEY).

The key goes in the Authorization header ("Token <key>"), never in a URL, so it cannot leak into a log or an error message.
Only sounds whose own API 'license' field is Creative Commons 0 are downloaded; any other result is listed as rejected.

Usage (from the repository root, FREESOUND_TOKEN set):
  python3 tools/sfx/freesound_batch.py tools/sfx/freesound-c21.json --out freesound-out

The request file holds {"searches": [{"cue", "query", "n", "min", "max"}], "ids": [{"cue", "id"}]}: each search keeps its
first n CC0 results (rating order) between min and max seconds; 'ids' fetches named sounds. Output: <out>/<cue>/fs<id>.mp3
and <out>/candidates.json with, per sound, the cue, page, author, licence, duration, rating, downloads, tags and description
(the proof for assets/sfx/credits.json, source 'freesound-cc0', as for fs-165526).
"""
import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

API = 'https://freesound.org/apiv2'
CC0 = 'creativecommons.org/publicdomain/zero/1.0'
FIELDS = 'id,name,username,license,duration,url,previews,tags,description,avg_rating,num_downloads,samplerate,channels'


def headers():
    t = os.environ.get('FREESOUND_TOKEN', '').strip()
    if not t:
        sys.exit('FREESOUND_TOKEN is not set (nothing was fetched).')
    return {'Authorization': f'Token {t}', 'User-Agent': 'efc-sfx-tools/1'}


def get(path, params, tries=3):
    url = f'{API}{path}?{urllib.parse.urlencode(params)}'
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=headers()), timeout=30) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            print(f'  HTTP {e.code} on {path}', file=sys.stderr)
            if e.code in (401, 403): sys.exit('Freesound refused the key (HTTP %d).' % e.code)
            time.sleep(2 + 3 * i)
    return {}


def download(url, dest):
    req = urllib.request.Request(url, headers={'User-Agent': 'efc-sfx-tools/1'})
    with urllib.request.urlopen(req, timeout=60) as r:
        dest.write_bytes(r.read())


def keep(s, cue, out, rows, query=''):
    row = dict(cue=cue, query=query, id=s['id'], name=s['name'], author=s['username'], url=s['url'], licence=s.get('license'),
               duration=round(s.get('duration') or 0, 3), rating=s.get('avg_rating'), downloads=s.get('num_downloads'),
               samplerate=s.get('samplerate'), channels=s.get('channels'), tags=s.get('tags', []),
               description=(s.get('description') or '')[:600])
    if CC0 not in (s.get('license') or ''):
        row['rejected'] = 'not CC0'
        rows.append(row); return
    d = out / cue; d.mkdir(parents=True, exist_ok=True)
    dest = d / f'fs{s["id"]}.mp3'
    try:
        download(s['previews']['preview-hq-mp3'], dest); row['file'] = f'{cue}/{dest.name}'
    except Exception as e:  # noqa: BLE001 (a failed preview is listed, the batch goes on)
        row['rejected'] = f'download failed: {type(e).__name__}'
    rows.append(row)


def main():
    req = json.loads(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'))
    out = pathlib.Path(sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else 'freesound-out')
    out.mkdir(parents=True, exist_ok=True)
    rows, seen = [], set()
    for q in req.get('searches', []):
        flt = f'duration:[{q.get("min", 0.1)} TO {q.get("max", 8)}] license:"Creative Commons 0"'
        res = get('/search/text/', dict(query=q['query'], filter=flt, fields=FIELDS, page_size=min(150, q.get('n', 10) * 2),
                                         sort='rating_desc'))
        n = 0
        for s in res.get('results', []):
            if n >= q.get('n', 10): break
            if (q['cue'], s['id']) in seen: continue
            seen.add((q['cue'], s['id'])); keep(s, q['cue'], out, rows, q['query']); n += 1
        print(f"{q['cue']:16s} {q['query'][:40]:40s} {res.get('count', 0):6d} matches, kept {n}")
    for x in req.get('ids', []):
        s = get(f'/sounds/{x["id"]}/', dict(fields=FIELDS))
        if s: keep(s, x['cue'], out, rows, 'id')
    (out / 'candidates.json').write_text(json.dumps(rows, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    ok = sum(1 for r in rows if 'file' in r)
    print(f'{ok} CC0 previews saved, {len(rows) - ok} rejected or failed')


if __name__ == '__main__':
    main()
