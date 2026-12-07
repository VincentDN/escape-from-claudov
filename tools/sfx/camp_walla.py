#!/usr/bin/env python3
"""Camp walla for the menu bench (owner, 6 Dec 2026): gruff Yantesian soldier banter heard round the camp under the workbench radio.
Input: the joined take file from the ElevenLabs sandbox (11 takes, 2 s silence between them, offsets below; flow ZTWEk1X6HgLOFIsB0Eos).
Each take is cut out, trimmed of silence, high-passed, set to -19 LUFS and packed back to back (0.25 s gap) into
assets/music/camp-walla.ogg (mono 24 kHz Ogg Vorbis). Prints the segment table for EFC_WALLA_SEGS in src/efc/56-efc-bench-radio.js.
Not used since 7 Dec 2026: the owner asked for the walla to be removed from the menu bench, and the file came out of assets/music.
Usage: python3 tools/sfx/camp_walla.py <claudov-camp-walla-joined.mp3>"""
import json, re, subprocess, sys, tempfile, os
import numpy as np

# start (s) in the joined file, length (s), voice slot (0 Jacob L., 1 Ronny R., 2 Jet G., 3 Philip)
TAKES = [(0, 15.36, 0), (17.36, 16.40, 0), (35.76, 11.92, 1), (49.68, 10.88, 1), (62.56, 14.00, 2), (78.56, 15.36, 2),
         (95.92, 10.80, 3), (108.72, 11.76, 3), (122.48, 10.48, 1), (134.96, 13.52, 1), (150.48, 12.32, 0)]
RATE, GAP, LUFS = 24000, 0.25, -19.0

def pcm(src, start, dur):
    out = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(max(0, start - 0.05)), '-t', str(dur + 0.6), '-i', src, '-ac', '1', '-ar', str(RATE),
                          '-af', 'highpass=f=90,silenceremove=start_periods=1:start_threshold=-50dB:stop_periods=-1:stop_duration=0.6:stop_threshold=-50dB',
                          '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).copy()

def lufs(x):
    with tempfile.NamedTemporaryFile(suffix='.f32') as f:
        f.write(x.tobytes()); f.flush()
        err = subprocess.run(['ffmpeg', '-nostats', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', f.name, '-af', 'ebur128', '-f', 'null', '-'],
                             capture_output=True, text=True).stderr
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', err)[-1])

def main(src):
    parts, segs, t = [], [], 0.0
    for start, dur, voice in TAKES:
        x = pcm(src, start, dur)
        x *= 10 ** ((LUFS - lufs(x)) / 20)
        x = np.clip(x, -0.98, 0.98)
        n = len(x); fade = int(0.02 * RATE); x[:fade] *= np.linspace(0, 1, fade); x[-fade:] *= np.linspace(1, 0, fade)
        segs.append([round(t, 3), round(n / RATE, 3), voice])
        parts += [x, np.zeros(int(GAP * RATE), np.float32)]; t += n / RATE + GAP
    y = np.concatenate(parts)
    dst = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'music', 'camp-walla.ogg')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libvorbis', '-q:a', '2', dst],
                   input=y.tobytes(), check=True)
    print(json.dumps(segs, separators=(',', ':')))
    print(f'{os.path.getsize(dst) // 1024} KB, {t:.1f} s', file=sys.stderr)

if __name__ == '__main__':
    main(sys.argv[1])
