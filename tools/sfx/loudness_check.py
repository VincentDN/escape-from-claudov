#!/usr/bin/env python3
"""C21-12 loudness check: integrated loudness (LUFS) and true peak (dBTP) of every take in the realism packs, measured with
ffmpeg's ebur128 filter. Writes docs/audio/c21/loudness.csv and exits 1 when a sound take peaks above -1.0 dBTP, or a vocal
take (cue letter B) is louder than -15 LUFS or quieter than -26 LUFS. Vocals aim at -18 LUFS, but the -1.2 dBTP cap holds
peaky screams a few LU under it; that is noted, not failed. Impulse responses (realism_space) are only measured: the
convolver normalises them, so their peak does not reach the mix. Usage: python3 tools/sfx/loudness_check.py"""
import csv, pathlib, re, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parents[2]
PACKS = ['realism_fire', 'realism_body', 'realism_space']
OUT = ROOT / 'docs/audio/c21/loudness.csv'


def measure(path):
    r = subprocess.run(['ffmpeg', '-nostats', '-hide_banner', '-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'],
                       capture_output=True, text=True)
    tail = r.stderr[r.stderr.rfind('Summary:'):]
    i = re.search(r'I:\s+(-?[\d.]+|-inf) LUFS', tail)
    p = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', tail)
    f = lambda m: float(m.group(1)) if m and m.group(1) != '-inf' else float('-inf')
    return f(i), f(p)


def main():
    rows, bad = [], []
    for pack in PACKS:
        for path in sorted((ROOT / 'assets/sfx' / pack).glob('*.mp3')):
            lufs, peak = measure(path)
            cue = path.stem.split('-')[0]
            vocal = cue.startswith('c21_b')
            issue = ''
            ir = pack == 'realism_space'
            note = 'IR, convolver normalises' if ir else ''
            if not ir and peak > -1.0:
                issue = 'peak above -1 dBTP'
            elif vocal and lufs != float('-inf') and not -26 <= lufs <= -15:
                issue = 'vocal outside -26 to -15 LUFS'
            elif vocal and lufs < -21:
                note = 'under -18 LUFS, held by the peak cap'
            rows.append([pack, path.name, f'{lufs:.1f}', f'{peak:.1f}', issue, note])
            if issue:
                bad.append(f'{pack}/{path.name}: {issue} ({lufs:.1f} LUFS, {peak:.1f} dBTP)')
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open('w', newline='') as fh:
        w = csv.writer(fh)
        w.writerow(['pack', 'file', 'integrated_lufs', 'true_peak_dbtp', 'issue', 'note'])
        w.writerows(rows)
    print(f'{len(rows)} takes measured, {len(bad)} issues; {OUT.relative_to(ROOT)}')
    for b in bad:
        print('  ' + b)
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())
