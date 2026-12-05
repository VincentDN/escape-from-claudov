"""C21-3 gore and impact bank audit: objective measures for every take of the old body banks next to the C21 references.
Prints one CSV row per take: bank, take, length, peak dBFS, spectral centroid, tonality (how much of the energy sits in the
strongest 40 Hz band: high values mean a pitched thunk or clink, the cartoon sound the plan rejects) and the 60 dB decay time.
Usage: python3 tools/sfx/c21_gore_audit.py > docs/audio/c21/gore-audit.csv"""
import csv, glob, os, subprocess, sys
import numpy as np

SR = 48000
BANKS = [('impacts', b) for b in ('i_flesh', 'i_head', 'b_fall', 'h_head', 'h_kill')] + \
        [('foley', b) for b in ('p_hurt', 'p_down', 'f_knife_hit')] + \
        [('realism_body', b) for b in ('c21_c1', 'c21_c2', 'c21_c3', 'c21_c6', 'c21_c7')]

def load(path):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def measure(x):
    peak = 20 * np.log10(np.max(np.abs(x)) + 1e-9)
    spec = np.abs(np.fft.rfft(x * np.hanning(len(x)))) ** 2; f = np.fft.rfftfreq(len(x), 1 / SR)
    cent = float((spec * f).sum() / (spec.sum() + 1e-12))
    band = np.convolve(spec, np.ones(max(1, int(40 / (f[1] - f[0])))), 'same')
    tonal = float(band.max() / (spec.sum() + 1e-12))
    env = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, 'same')); e = 20 * np.log10(env + 1e-9); i0 = int(np.argmax(e))
    below = np.nonzero(e[i0:] < e[i0] - 60)[0]
    decay = (below[0] if len(below) else len(e) - i0) / SR
    return len(x) / SR, peak, cent, tonal, decay

def main():
    root = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'sfx')
    w = csv.writer(sys.stdout); w.writerow(['bank', 'take', 'length_s', 'peak_dbfs', 'centroid_hz', 'tonality', 'decay60_s'])
    for pack, bank in BANKS:
        files = sorted(glob.glob(os.path.join(root, pack, bank + '.mp3')) + glob.glob(os.path.join(root, pack, bank + '-*.mp3')))
        for p in files:
            L, pk, c, t, d = measure(load(p))
            w.writerow([bank, os.path.basename(p)[:-4], f'{L:.2f}', f'{pk:.1f}', f'{c:.0f}', f'{t:.3f}', f'{d:.2f}'])

if __name__ == '__main__':
    main()
