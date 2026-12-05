"""C21-1: mid and far distance bands for every firing profile, from the Free Firearm Sound Library (FFSL, CC0).

Each engine bank (g_<bank>_pov and g_<bank>_near in pack 'armes') gets g_<bank>_mid-1..3 (a shooter 40 to 120 m away) and
g_<bank>_far-1..3 (beyond 120 m) in pack 'realism_fire', cut from the FFSL "mid distance" and "far distance, front of shooter"
Master Tracks of the same gun the bank's near shots come from, with the same transposition (docs/audio/ffsl-map.md lists every
track and why it was chosen), and g_vfar_<class>-1..3 for rifles, sniper rifles and shotguns heard past the gun's old cut-off
(far takes low-passed at 1.8 kHz). No sound is synthesised.

Usage (from the repository root):
  python3 tools/sfx/c21_bands.py <ffsl folder>

<ffsl folder> holds the Master Tracks used here (<gun folder>/<track>.wav, as in the library), for example a sparse checkout of
github.com/buddingmonkey/FreeFirearmsSFXLibrary or the C21 recovery folder's ffsl/. Shots are found in each track by their
envelope (5 ms RMS, 25 dB above the floor and within 20 dB of the loudest shot, 1.5 s apart). Chain: one channel (the one with
the lower noise floor: a summed spaced pair comb-filters), transposition by resampling, high-pass 45 Hz, start 30 ms before
the shot, end before the track's next shot, cut where the tail falls under -75 dB (else at the band's length, with a fade), peak -1.2 dBFS, and every MP3
re-encoded with less gain until its true peak is at or under -1 dBTP (same rule as tools/sfx/c21_recovery.py).
Writes assets/sfx/realism_fire/*.mp3 and meta.json, ledger entries (source ffsl_tirs) in assets/sfx/credits.json and
docs/audio/c21/bands.csv.
"""
import csv
import json
import pathlib
import subprocess
import sys
import tempfile

import numpy as np

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1]))
import common as C  # noqa: E402
import build_sfx as encoder  # noqa: E402
from c21_recovery import encode_capped, true_peak  # noqa: E402

PACK = 'realism_fire'
TAKES = 3
BAND_LEN = {'mid': 2.0, 'far': 2.6}  # seconds at most
AK, AR, M17, M45, PPSH = 'AK-47', 'AR-15', '1917', 'Carl Gustav M45_Swedish K', 'PPSh'
MOS, TIK, NOVA, M12, PPQ = 'Mosin Nagant', 'Tikka', 'Nova', 'Model 12', 'Walther PPQ'
BERSA, COLT, SW = 'Bersa', '1911', 'Smith & Wesson 642'

# FFSL tracks per gun: mid and far distance, front of shooter, single shots (Master Sheet.xlsx of the library)
TRACKS = {
    AR: dict(mid=['D_23', 'D_24'], far=['D_25', 'D_26']),
    AK: dict(mid=['C_31', 'C_37'], far=['C_17', 'C_23']),
    M17: dict(mid=['B_15', 'B_16'], far=['B_21', 'B_22']),
    M45: dict(mid=['G_14', 'G_20'], far=['G_13', 'G_19']),
    PPSH: dict(mid=['P_13', 'P_15'], far=['P_12', 'P_14']),
    MOS: dict(mid=['M_24', 'M_26'], far=['M_23', 'M_25']),
    TIK: dict(mid=['W_22', 'W_24'], far=['W_23', 'W_25']),
    NOVA: dict(mid=['O_14', 'O_16'], far=['O_15', 'O_17']),
    M12: dict(mid=['K_15', 'K_17'], far=['K_16', 'K_18']),
    PPQ: dict(mid=['X_30', 'X_32'], far=['X_31', 'X_33']),
    BERSA: dict(mid=['F_40', 'F_41'], far=['F_42', 'F_43']),
    COLT: dict(mid=['A_33', 'A_34'], far=['A_39', 'A_40']),
    SW: dict(mid=['V_20', 'V_22'], far=['V_21', 'V_23']),
}

# Engine bank -> (FFSL gun, transposition in semitones per take), the same guns and pitches as the bank's near shots in
# tools/sfx/armes.py, so a shooter keeps one voice from 5 m to 300 m
BANKS = {
    'rifle': (AR, [0, 0.2, -0.2]), 'famas': (AR, [1.2, 1.6, 2.0]), 'ak': (AK, [0, -0.2, 0.2]), 'battle': (M17, [-0.3, -0.5, -0.1]),
    'smg': (M45, [0, 0.2, -0.2]), 'mp7': (M45, [2.0, 2.3, 1.7]), 'smg45': (PPSH, [-1.0, -1.2, -0.8]),
    'vector': (PPSH, [-0.6, -0.4, -0.8]), 'dmr': (MOS, [0, -0.2, 0.2]), 'sniper': (TIK, [0, -0.2, 0.1]),
    'sniper50': (MOS, [-3.5, -3.2, -3.8]), 'shotgun': (NOVA, [0, -0.2, 0]), 'aa12': (M12, [0.3, 0.5, 0.2]),
    'pistol': (PPQ, [0, 0.2, -0.2]), 'glock': (BERSA, [0, 0.2, -0.2]), 'pistol45': (COLT, [0, -0.2, 0.2]),
    'pistol50': (SW, [-2.5, -2.8, -2.2]),
}


# Very far (past the gun's old cut-off, raids only): per class, far takes heard through more air (low-pass 1.8 kHz, the
# highs a rifle report loses over several hundred metres), from (gun, track, semitones); Freesound takes join these banks
# through tools/sfx/c21_freesound.py
VFAR = {
    'rifle': [(AR, 'D_25', 0), (AK, 'C_17', 0), (AK, 'C_23', -0.2)],
    'sniper': [(TIK, 'W_23', 0), (MOS, 'M_23', 0), (MOS, 'M_25', -2.0)],
    'shotgun': [(NOVA, 'O_15', 0), (M12, 'K_16', 0)],
}
VFAR_LEN, VFAR_LP = 2.6, 1800


def fr(v, n):
    """Number in French notation, as in the rest of the ledger"""
    return f'{v:.{n}f}'.replace('.', ',')


def find_shots(path):
    """[(time s, channel, level dB)] of each shot in a track, loudest first, on the quieter-floor channel"""
    x = C.load(path, mono=False)
    best = None
    for ch in (0, 1):
        a = x[:, ch]; w = int(0.005 * C.SR)
        e = np.sqrt(np.convolve(a * a, np.ones(w) / w, 'same'))
        floor, top = np.median(e) + 1e-9, e.max()
        thr = max(floor * 10 ** (25 / 20), top * 10 ** (-20 / 20))
        shots = []
        for i in np.nonzero(e > thr)[0]:
            if not shots or i - shots[-1][0] > 1.5 * C.SR: shots.append([int(i), 0.0])
            shots[-1][1] = max(shots[-1][1], float(e[i]))
        cand = (20 * np.log10(floor), ch, shots)
        if best is None or cand[0] < best[0]: best = cand
    _, ch, shots = best
    n = len(x) / C.SR
    return sorted([(i / C.SR, ch, 20 * np.log10(p)) for i, p in shots if i / C.SR + 1.0 < n], key=lambda s: -s[2])


def take(path, t, ch, st, dur, lp=None):
    r = 2 ** (st / 12)
    x = C.load(path, sr=int(round(C.SR / r)), mono=False, start=max(0.0, t - 0.03), dur=(dur + 0.03) * r + 0.05)[:, ch]
    x = C.ff(x, 'highpass=f=45:poles=2,highpass=f=45:poles=2' + (f',lowpass=f={lp}:poles=2,lowpass=f={lp}:poles=2' if lp else ''))
    end = C.tail_end(x, -75.0)
    x = x[:min(end, int(dur * C.SR))]
    x = C.fade(x, 0.001, min(0.5, len(x) / C.SR * 0.4), 2.0)
    return C.norm(x, -1.2)


def write(key, x, meta, rate, quality):
    """Encode one master into the pack, true peak capped; returns (gain trim dB, true peak dBTP)"""
    with tempfile.TemporaryDirectory() as tmp:
        wav = pathlib.Path(tmp) / f'{key}.wav'
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(C.SR), '-ac', '1', '-i', '-',
                        '-c:a', 'pcm_s24le', str(wav)], check=True, input=x.astype(np.float32).tobytes())
        mp3 = encoder.OUT / PACK / f'{key}.mp3'
        trim = encode_capped(wav, mp3, rate, quality)
        meta['s'][key] = encoder.meta_of(wav)
    return trim, true_peak(mp3)


def main():
    src = pathlib.Path(sys.argv[1])
    ledger_path = encoder.OUT / 'credits.json'
    ledger = json.loads(ledger_path.read_text(encoding='utf-8'))
    meta_path = encoder.OUT / PACK / 'meta.json'
    meta = json.loads(meta_path.read_text())
    rate, quality = encoder.enc_of(PACK)
    shots_of, entries, rows = {}, [], []
    for bank, (gun, sts) in BANKS.items():
        for band, dur in BAND_LEN.items():
            files = TRACKS[gun][band]
            for f in files:
                if f not in shots_of: shots_of[f] = find_shots(src / gun / f'{f}.wav')
            # alternate the two tracks, loudest shots first: take 1 = track A shot 1, take 2 = track B shot 1, take 3 = A shot 2
            picks = [(files[k % 2], shots_of[files[k % 2]][k // 2]) for k in range(TAKES)]
            for k, (f, (t, ch, lev)) in enumerate(picks):
                key = f'g_{bank}_{band}-{k + 1}'
                nxt = [o[0] for o in shots_of[f] if o[0] > t + 0.1]
                r = 2 ** (sts[k] / 12)  # a take transposed up reads r seconds of the track per second of output
                dur_k = min(dur, (min(nxt) - t - 0.06) / r) if nxt else dur  # never reach into the track's next shot
                x = take(src / gun / f'{f}.wav', t, ch, sts[k], dur_k)
                trim, tp = write(key, x, meta, rate, quality)
                voie = 'canal gauche' if ch == 0 else 'canal droit'
                where = 'mid distance' if band == 'mid' else 'far distance'
                st = sts[k]
                detail = (f"prise « {where}, front of shooter », tir à {fr(t, 3)} s ({voie}) ; "
                          + (f"transposé de {fr(st, 1)} demi-ton(s) ; " if st else '')
                          + f"passe-haut 45 Hz, {fr(dur, 1)} s au plus, fin coupée sous -75 dB, fondu, crête -1,2 dBFS"
                          + (f", gain {fr(trim, 1)} dB après encodage (crête vraie)" if trim else ''))
                entries.append(dict(id=key, pack=PACK, source='ffsl_tirs', fichier=f'Master Tracks/{gun}/{f}.wav', detail=detail))
                rows.append(dict(key=key, bank=bank, band=band, gun=gun, track=f, shot_s=f'{t:.3f}', channel=ch, semitones=sts[k],
                                 seconds=f'{len(x) / C.SR:.3f}', true_peak_dbtp=f'{tp:.2f}', trim_db=f'{trim:.1f}'))
                print(f'{key:22s} {gun}/{f} @{t:7.3f}s ch{ch} {len(x) / C.SR:4.2f}s  TP {tp:6.2f}')
    for cls, picks in VFAR.items():
        for k, (gun, f, st) in enumerate(picks):
            if f not in shots_of: shots_of[f] = find_shots(src / gun / f'{f}.wav')
            t, ch, _ = shots_of[f][0]
            nxt = [o[0] for o in shots_of[f] if o[0] > t + 0.1]
            r = 2 ** (st / 12)
            dur = min(VFAR_LEN, (min(nxt) - t - 0.06) / r) if nxt else VFAR_LEN
            key = f'g_vfar_{cls}-{k + 1}'
            x = take(src / gun / f'{f}.wav', t, ch, st, dur, lp=VFAR_LP)
            trim, tp = write(key, x, meta, rate, quality)
            detail = (f"prise « far distance, front of shooter », tir à {fr(t, 3)} s ({'canal gauche' if ch == 0 else 'canal droit'}) ; "
                      + (f"transposé de {fr(st, 1)} demi-ton(s) ; " if st else '')
                      + f"passe-haut 45 Hz, passe-bas {VFAR_LP} Hz (air sur plusieurs centaines de mètres), {fr(dur, 1)} s au plus, "
                        "fin coupée sous -75 dB, fondu, crête -1,2 dBFS" + (f", gain {fr(trim, 1)} dB après encodage" if trim else ''))
            entries.append(dict(id=key, pack=PACK, source='ffsl_tirs', fichier=f'Master Tracks/{gun}/{f}.wav', detail=detail))
            rows.append(dict(key=key, bank=cls, band='vfar', gun=gun, track=f, shot_s=f'{t:.3f}', channel=ch, semitones=st,
                             seconds=f'{len(x) / C.SR:.3f}', true_peak_dbtp=f'{tp:.2f}', trim_db=f'{trim:.1f}'))
            print(f'{key:22s} {gun}/{f} @{t:7.3f}s  TP {tp:6.2f}')
    meta['s'] = dict(sorted(meta['s'].items()))
    meta_path.write_text(json.dumps(meta, separators=(',', ':')) + '\n')
    keys = {e['id'] for e in entries}
    ledger['sons'] = [e for e in ledger['sons'] if not (e['pack'] == PACK and e['id'] in keys)] + entries
    ledger_path.write_text(json.dumps(ledger, ensure_ascii=False, indent=1) + '\n', encoding='utf-8')
    out = encoder.ROOT / 'docs' / 'audio' / 'c21' / 'bands.csv'
    with open(out, 'w', newline='', encoding='utf-8') as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0])); w.writeheader(); w.writerows(rows)
    print(len(entries), 'takes; worst true peak', max(float(r['true_peak_dbtp']) for r in rows), 'dBTP')


if __name__ == '__main__':
    main()
