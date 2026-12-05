"""C21-2: fetch CC0 sounds from Freesound for the C21 banks, with the licence checked from the API itself, never from a page.

Needs the owner's Freesound API token in the FREESOUND_TOKEN environment variable (https://freesound.org/apiv2/apply). Without
it the tool stops before any network call. Only sounds whose API 'license' field is Creative Commons 0 are kept; anything else
is listed as rejected and never downloaded. Downloads are the HQ MP3 previews (the token-only route; originals need OAuth2).

Usage (from the repository root):
  python3 tools/sfx/freesound_cc0.py search "body fall concrete" [--max 15] [--min-dur 0.2] [--max-dur 4]
  python3 tools/sfx/freesound_cc0.py fetch <sound id> [<sound id> ...] --cue c21_c6 --out assets-incoming/freesound

'search' prints candidates (id, CC0 or not, duration, author, name). 'fetch' downloads the listed CC0 sounds to --out (which is
git-ignored: assets-incoming/, see .gitignore) as <cue>-fs<id>.mp3 and appends a ledger stub to <out>/ledger-stub.json for each one: source
'freesound-cc0', the sound page, author and the licence URL the API returned. A human copies the stubs into
assets/sfx/credits.json when the takes are packed with tools/build_sfx.py.
"""
import argparse
import json
import os
import pathlib
import sys
import urllib.parse
import urllib.request

API = 'https://freesound.org/apiv2'
CC0 = 'creativecommons.org/publicdomain/zero/1.0'
FIELDS = 'id,name,username,license,duration,url,previews,tags'


def token():
    t = os.environ.get('FREESOUND_TOKEN', '').strip()
    if not t:
        sys.exit('FREESOUND_TOKEN is not set: ask the owner for a Freesound API token (nothing was fetched).')
    return t


def get(path, params):
    params = dict(params, token=token())
    req = urllib.request.Request(f'{API}{path}?{urllib.parse.urlencode(params)}', headers={'User-Agent': 'efc-sfx-tools/1'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode('utf-8'))


def is_cc0(sound):
    return CC0 in (sound.get('license') or '')


def search(args):
    flt = f'duration:[{args.min_dur} TO {args.max_dur}] license:"Creative Commons 0"'
    res = get('/search/text/', dict(query=args.query, filter=flt, fields=FIELDS, page_size=args.max, sort='rating_desc'))
    for s in res.get('results', []):
        print(f"{s['id']:>8}  {'CC0' if is_cc0(s) else 'NOT CC0':7}  {s['duration']:5.2f}s  {s['username'][:18]:18}  {s['name'][:60]}")
    print(res.get('count', 0), 'matches in all')


def fetch(args):
    out = pathlib.Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    stub_path = out / 'ledger-stub.json'
    stubs = json.loads(stub_path.read_text(encoding='utf-8')) if stub_path.exists() else []
    for sid in args.ids:
        s = get(f'/sounds/{sid}/', dict(fields=FIELDS))
        if not is_cc0(s):
            print(f'rejected {sid}: licence is {s.get("license")!r}, not CC0')
            continue
        dest = out / f'{args.cue}-fs{sid}.mp3'
        req = urllib.request.Request(s['previews']['preview-hq-mp3'], headers={'User-Agent': 'efc-sfx-tools/1'})
        with urllib.request.urlopen(req, timeout=60) as r:
            dest.write_bytes(r.read())
        stubs = [x for x in stubs if x['fichier'] != dest.name] + [dict(
            fichier=dest.name, cue=args.cue, source='freesound-cc0', url=s['url'], auteur=s['username'], titre=s['name'],
            licence=s['license'], duree=round(s['duration'], 3))]
        print('saved', dest)
    stub_path.write_text(json.dumps(stubs, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')


def main():
    p = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    sub = p.add_subparsers(dest='cmd', required=True)
    s = sub.add_parser('search')
    s.add_argument('query')
    s.add_argument('--max', type=int, default=15)
    s.add_argument('--min-dur', type=float, default=0.1)
    s.add_argument('--max-dur', type=float, default=6.0)
    f = sub.add_parser('fetch')
    f.add_argument('ids', nargs='+')
    f.add_argument('--cue', required=True)
    f.add_argument('--out', default='assets-incoming/freesound')
    a = p.parse_args()
    (search if a.cmd == 'search' else fetch)(a)


if __name__ == '__main__':
    main()
