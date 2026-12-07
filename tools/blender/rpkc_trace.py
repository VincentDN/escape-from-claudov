"""Traces the RPK Custom concept side view (owner, 7 Dec 2026; the image stays in the private project files, never in this repo)
into outlines in the RPK model frame: [z, y] metres, barrel to -z. The tan parts are found by colour; each outline keeps its holes,
classed as round (screws, knobs, round holes: centre and radius), thin (engraved lines: cut as shallow grooves) or cut (through).
Usage: python3 tools/blender/rpkc_trace.py <concept.png> tools/blender/rpkc-outlines.json"""
import json, math, sys
import cv2, numpy as np

S = 0.00053  # metres per pixel: the concept's receiver length and height onto the RPK receiver
def M(px, py, dy=0.0):  # concept pixel -> model [z, y]; anchor: receiver rear-bottom (480, 415) = (0.32, 0.056)
    return [round(0.32 - (px - 480) * S, 5), round(0.056 + (415 - py) * S + dy, 5)]

def poly(c, dy, eps=0.8):
    a = cv2.approxPolyDP(c, eps, True)[:, 0, :]
    return [M(float(x), float(y), dy) for x, y in a]

def main(src, out):
    im = cv2.imread(src); hsv = cv2.cvtColor(im, cv2.COLOR_BGR2HSV)
    tan = ((hsv[..., 0] >= 8) & (hsv[..., 0] <= 26) & (hsv[..., 1] >= 38) & (hsv[..., 2] >= 105)).astype(np.uint8) * 255
    tan = cv2.morphologyEx(tan, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    cs, h = cv2.findContours(tan, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE)
    parts = {  # part: (bounding box test on the outer contour, dy: the front parts sit 5 mm higher, on the RPK bore)
        'handguard': (lambda b: b[0] > 950 and b[2] > 500, 0.005),
        'grip': (lambda b: 440 < b[0] < 480 and b[3] > 150, 0.0),
        'stock': (lambda b: b[0] < 100 and b[2] > 300, 0.0),
        'hinge': (lambda b: 400 < b[0] < 420 and b[2] > 50, 0.0),
        'bracket': (lambda b: 1120 < b[0] < 1140 and 30 < b[3] < 45, 0.005),
    }
    res = {}
    for i, c in enumerate(cs):
        if h[0][i][3] >= 0 or cv2.contourArea(c) < 800: continue
        b = cv2.boundingRect(c)
        for name, (test, dy) in parts.items():
            if not test(b) or name in res: continue
            holes = []
            k = h[0][i][2]
            while k >= 0:
                hc = cs[k]; a = cv2.contourArea(hc); p = cv2.arcLength(hc, True)
                if a >= 6:
                    circ = 4 * math.pi * a / (p * p) if p else 0
                    (cx, cy), r = cv2.minEnclosingCircle(hc)
                    if circ > 0.62 and r < 16: holes.append({'kind': 'round', 'c': M(cx, cy, dy), 'r': round(r * S, 5)})
                    elif a / p < 1.6: holes.append({'kind': 'thin', 'pts': poly(hc, dy, 0.6)})
                    else: holes.append({'kind': 'cut', 'pts': poly(hc, dy, 0.6)})
                k = h[0][k][0]
            res[name] = {'outline': poly(c, dy), 'holes': holes, 'box': b}
    json.dump(res, open(out, 'w'), separators=(',', ':'))
    for k, v in res.items(): print(k, len(v['outline']), 'points', len(v['holes']), 'holes', {t: sum(1 for x in v['holes'] if x['kind'] == t) for t in ('round', 'thin', 'cut')})

if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
