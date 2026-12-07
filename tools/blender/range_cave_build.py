# Range hideout (BD-23): the shooting range as a militia hideout inside a mountain, built headless in Blender (bpy 5.3).
# python3 tools/blender/range_cave_build.py [out.glb] [--blend out.blend]
# Writes assets/scenery/range-cave.glb: one mesh per material role (rock, grass, stone, steel, wood, sand, tyre, bulb, lamp, net,
# shaft, tree) in game coordinates (three.js: y up, the range runs along +z), plus the far backdrop (meshes named bd_*: valley, the
# big snow cone of Yantis, the far ranges) that the game draws around the camera like a sky (src/efc/66-efc-range-cave.js).
# Layout numbers come from src/efc/66-efc-range.js (EFC_RANGE_W 6.5, EFC_RANGE_Z [-3, 46], firing line z 20) and EFC_RANGE_CAVE there.
import sys, math, random
import bpy, bmesh
from mathutils import Vector, noise

OUT = 'assets/scenery/range-cave.glb'
BLEND = None
a = sys.argv[1:]
if '--blend' in a: BLEND = a[a.index('--blend') + 1]; del a[a.index('--blend'):a.index('--blend') + 2]
if a: OUT = a[0]
random.seed(7)

W, Z0, Z1, LINE = 6.5, -3.0, 46.0, 20.0
PORTAL = dict(z0=14.2, z1=18.0, y0=0.7, y1=3.3, x_cliff=-9.4, x_end=-12.4)  # the balcony doorway off the shooting platform
SUN = Vector((0.45, 0.78, 0.35)).normalized()  # EFC_RANGE_ATMO.sun, game frame


def G(x, y, z):  # game (x, y up, z) -> Blender (x, -z, y); the glTF exporter turns it back
    return Vector((x, -z, y))


def fbm(p, oct=4, lac=2.0, gain=0.5):
    s, amp, f = 0.0, 1.0, 1.0
    for _ in range(oct):
        s += amp * noise.noise(Vector((p[0] * f, p[1] * f, p[2] * f)))
        amp *= gain; f *= lac
    return s


ROLES = {}  # role -> list of bmesh


def new_bm(role):
    bm = bmesh.new(); ROLES.setdefault(role, []).append(bm); bm.loops.layers.color.new('Col'); return bm


def colour_faces(bm, fn):
    lay = bm.loops.layers.color['Col']
    for f in bm.faces:
        c = fn(f)
        for l in f.loops: l[lay] = (c[0], c[1], c[2], 1.0)


def game_of(v):  # Blender vertex -> game coords
    return (v.co.x, v.co.z, -v.co.y)


def grid_surface(role, rows, cols, fn, flip=False):
    """fn(i, j) -> game point; quads between rows i and cols j, split along alternating diagonals (faceted look)."""
    bm = new_bm(role)
    V = [[bm.verts.new(G(*fn(i, j))) for j in range(cols)] for i in range(rows)]
    for i in range(rows - 1):
        for j in range(cols - 1):
            q = [V[i][j], V[i][j + 1], V[i + 1][j + 1], V[i + 1][j]]
            if flip: q.reverse()
            if (i + j) % 2: bm.faces.new((q[0], q[1], q[2])); bm.faces.new((q[0], q[2], q[3]))
            else: bm.faces.new((q[0], q[1], q[3])); bm.faces.new((q[1], q[2], q[3]))
    return bm


def rock_col(f, base=(0.46, 0.41, 0.35), var=0.32):
    c = f.calc_center_median(); r = 0.78 + var * (noise.noise(c * 0.9) * 0.5 + 0.5) + random.uniform(-0.06, 0.06)
    return tuple(min(1, k * r) for k in base)


# ---------------- The cave shell: a faceted vault over the range, never inside the range's walls ----------------
A, B, P = 7.0, 8.6, 0.42  # half width, height, squareness of the vault


def vault(u, z):
    th = math.pi * (1 - u); c, s = math.cos(th), math.sin(th)
    x = A * math.copysign(abs(c) ** P, c); y = -0.4 + B * max(s, 0) ** P
    n = Vector((x, (y - 2.5) * 0.8)).normalized()
    p = Vector((x * 0.31, y * 0.31, z * 0.21))
    d = 0.2 + 1.0 * max(0.0, fbm(p, 3) * 0.8 + 0.35) + 0.5 * max(0.0, noise.noise(p * 3.1))
    if y > 5.5: d *= 1.25
    zz = z + (0.35 * noise.noise(Vector((u * 9, 1.7, z * 0.3))) if Z0 - 0.5 < z < Z1 + 0.5 else 0)
    return (x + n.x * d, y + n.y * d, zz)


NU, ZS = 40, [Z0 - 0.6 + i * 1.3 for i in range(int((Z1 + 1.8 - Z0) / 1.3) + 1)]
shell = grid_surface('rock', len(ZS), NU + 1, lambda i, j: vault(j / NU, ZS[i]), flip=False)


def frustum(bm, rings, close_ends=False):
    """rings: lists of game points (same count, closed loops) joined into a tube facing inwards."""
    V = [[bm.verts.new(G(*p)) for p in r] for r in rings]
    n = len(rings[0])
    for i in range(len(V) - 1):
        for j in range(n):
            a1, b1, c1, d1 = V[i][j], V[i][(j + 1) % n], V[i + 1][(j + 1) % n], V[i + 1][j]
            bm.faces.new((a1, d1, c1, b1))
    return V


def portal_ring(x, grow, jit=0.0):
    """one ring of the balcony tunnel, walls and ceiling pushed outwards by grow plus rock noise; the floor stays flat on the platform level"""
    y0 = PORTAL['y0']; z0, z1, y1 = PORTAL['z0'] - grow, PORTAL['z1'] + grow, PORTAL['y1'] + grow
    pts = []
    for (za, ya), (zb, yb), n in [((z0, y0), (z0, y1), 4), ((z0, y1), (z1, y1), 5), ((z1, y1), (z1, y0), 4), ((z1, y0), (z0, y0), 3)]:
        for k in range(n):
            t = k / n; z = za + (zb - za) * t; y = ya + (yb - ya) * t
            j = jit * (noise.noise(Vector((x * 0.7, y * 0.9, z * 0.9))) * 0.5 + 0.5)
            if ya == y0 and yb == y0: pts.append((x, y0, z)); continue  # the floor
            nz = -1 if za == z0 and zb == z0 else (1 if za == z1 and zb == z1 else 0)
            ny = 1 if ya == y1 and yb == y1 else 0
            if k == 0 and ya == y1 and za == z0: nz, ny = -0.7, 0.7  # corners go out diagonally
            if k == 0 and ya == y1 and za == z1: nz, ny = 0.7, 0.7
            pts.append((x, y + ny * j + (0 if y <= y0 + 0.01 else 0), z + nz * j))
    return pts


def cutter(name, game_pts_min, game_pts_max):
    x0, y0, z0 = game_pts_min; x1, y1, z1 = game_pts_max
    bpy.ops.mesh.primitive_cube_add()
    o = bpy.context.object; o.name = name
    lo, hi = G(x0, y0, z1), G(x1, y1, z0)
    o.location = (lo + hi) / 2; o.scale = (hi - lo) / 2
    return o


# ---------------- The far wall: a rock curtain with a ragged daylight opening ----------------
def far_cap():
    bm = new_bm('rock'); zc = Z1 + 0.35; nx, ny = 46, 30
    V = {}
    def inside_profile(x, y):
        if y < -0.4: return False
        if abs(x) <= A + 1.3: return y <= -0.4 + (B + 1.3) * max(0, 1 - (abs(x) / (A + 1.3)) ** (1 / P)) ** P + 0.6
        return False
    def hole(x, y):
        dx, dy = (x - 0.6) / 3.8, (y - 6.0) / 2.5
        return dx * dx + dy * dy < 1 + 0.35 * noise.noise(Vector((x * 0.6, y * 0.6, 3.3)))
    for i in range(nx + 1):
        for j in range(ny + 1):
            x = -9 + 18 * i / nx; y = -0.5 + 11.5 * j / ny
            z = zc + 0.5 * max(0, fbm(Vector((x * 0.4, y * 0.4, 9.1)), 3)) + random.uniform(0, 0.15)
            V[i, j] = (x, y, z)
    made = {}
    def vert(i, j):
        if (i, j) not in made: made[i, j] = bm.verts.new(G(*V[i, j]))
        return made[i, j]
    for i in range(nx):
        for j in range(ny):
            cx, cy = -9 + 18 * (i + 0.5) / nx, -0.5 + 11.5 * (j + 0.5) / ny
            if not inside_profile(cx, cy) or hole(cx, cy): continue
            q = [vert(i, j), vert(i, j + 1), vert(i + 1, j + 1), vert(i + 1, j)]  # faces -z (towards the range)
            bm.faces.new((q[0], q[1], q[2])); bm.faces.new((q[0], q[2], q[3]))
far_cap()

# the spawn-end cap above the rooms' back wall (that wall is 4.6 m high and built by the game): a fan from the vault down to 4.3 m
def back_fan():
    bm = new_bm('rock'); ring = [vault(j / NU, Z0 - 0.5) for j in range(NU + 1)]
    ring = [(x, y, Z0 - 0.45) for (x, y, _) in ring if y > 4.2]
    base = [(x, 4.3, Z0 - 0.45) for (x, y, _) in ring]
    for k in range(len(ring) - 1):
        a1, b1 = bm.verts.new(G(*ring[k])), bm.verts.new(G(*ring[k + 1]))
        c1, d1 = bm.verts.new(G(*base[k + 1])), bm.verts.new(G(*base[k]))
        bm.faces.new((a1, b1, c1, d1))
back_fan()

# ---------------- Stalactites under the vault ----------------
def spike(bm, x, y, z, r, L, sides=5, down=True):
    top = []
    for k in range(sides):
        t = 2 * math.pi * k / sides + random.uniform(-0.3, 0.3)
        rr = r * random.uniform(0.7, 1.15)
        top.append(bm.verts.new(G(x + rr * math.cos(t), y, z + rr * math.sin(t))))
    tip = bm.verts.new(G(x + random.uniform(-0.1, 0.1), y - L if down else y + L, z + random.uniform(-0.1, 0.1)))
    for k in range(sides):
        f = (top[k], top[(k + 1) % sides], tip) if down else (top[(k + 1) % sides], top[k], tip)
        bm.faces.new(f)
sb = new_bm('rock')
for n in range(95):
    z = random.uniform(Z0 + 0.5, Z1 - 0.5); u = random.uniform(0.22, 0.78)
    x, y, zz = vault(u, z)
    if y < 6.2: continue
    L = random.uniform(0.5, 2.0) * (1.3 if abs(x) < 3 else 1)
    L = min(L, y + 0.3 - 4.6)  # the tips stay above 4.3 m: heads and the frame's lintels
    if L < 0.35: continue
    spike(sb, x, y + 0.3, zz, random.uniform(0.18, 0.45), L)

# ---------------- The balcony: a short rock tunnel off the shooting platform, a ledge on the cliff ----------------
tb = new_bm('rock2')  # rock2: same material, kept out of the doorway boolean
rings = [portal_ring(-6.45, 0.02, 0.1), portal_ring(-7.3, 0.08, 0.3), portal_ring(-8.4, 0.08, 0.3), portal_ring(PORTAL['x_cliff'] - 0.15, 0.12, 0.3), portal_ring(PORTAL['x_cliff'] - 0.6, 0.9, 0.5)]
frustum(tb, rings)


# the cliff outside: a rock face along the left side of the mountain, the ledge sticking out of it, terraces and grass below
CLIFF = [(-18, -34), (-17.5, -6), (-15, 2), (-11.5, 7), (PORTAL['x_cliff'], 11.5), (PORTAL['x_cliff'] - 0.2, 21), (-10.4, 30), (-12.5, 40),
         (-15, 50), (-12, 58), (-4, 62), (6, 63), (14, 58), (17, 46), (18, 20), (18, -10), (18, -34)]


def cliff_point(s):
    L = [0]
    for k in range(1, len(CLIFF)): L.append(L[-1] + math.hypot(CLIFF[k][0] - CLIFF[k - 1][0], CLIFF[k][1] - CLIFF[k - 1][1]))
    s *= L[-1]
    for k in range(1, len(CLIFF)):
        if s <= L[k] or k == len(CLIFF) - 1:
            t = (s - L[k - 1]) / max(1e-6, L[k] - L[k - 1]); a1, b1 = CLIFF[k - 1], CLIFF[k]
            x, z = a1[0] + (b1[0] - a1[0]) * t, a1[1] + (b1[1] - a1[1]) * t
            nx, nz = (b1[1] - a1[1]), -(b1[0] - a1[0]); Ln = math.hypot(nx, nz) or 1
            return x, z, -nx / Ln, -nz / Ln  # outward normal
    return CLIFF[-1][0], CLIFF[-1][1], -1, 0


YS = [-95, -70, -50, -36, -26, -18, -12, -7, -3.5, -1.0, 0.0, 1.4, 3.0, 4.6, 7, 10, 14, 19, 25, 31]
NS = 120


def cliff_fn(i, j):
    y = YS[i]; x, z, nx, nz = cliff_point(j / (NS - 1))
    p = Vector((x * 0.13, y * 0.13, z * 0.13))
    d = 1.4 * (fbm(p, 4) * 0.5 + 0.5) + 0.5 * noise.noise(p * 4)
    if y < -2: d += (-y) * 0.32 + 4 * max(0, noise.noise(Vector((x * 0.05, 3, z * 0.05))))  # the slope falls away below the ledge
    if y > 20: d -= (y - 20) * 0.9  # the top rolls back over the cave
    if abs(x - PORTAL['x_cliff']) < 1.0 and PORTAL['z0'] - 3 < z < PORTAL['z1'] + 3 and -1 < y < 6: d = max(d, 0.1) * 0.4
    return (x + nx * d, y, z + nz * d)


cliff = grid_surface('rock', len(YS), NS, cliff_fn, flip=True)

# the ledge: a rock slab at the platform's height, sticking out of the cliff
lb = new_bm('rock2')
LZ0, LZ1, LX = PORTAL['z0'] - 1.6, PORTAL['z1'] + 1.6, PORTAL['x_end']
top = [(PORTAL['x_cliff'] + 0.8, 0.7, LZ0), (LX, 0.7, LZ0 + 0.6), (LX - 0.3, 0.7, (LZ0 + LZ1) / 2), (LX, 0.7, LZ1 - 0.6), (PORTAL['x_cliff'] + 0.8, 0.7, LZ1)]
bot = [(x + (0.6 if k in (1, 2, 3) else 0), -3.5 - random.uniform(0, 1.5), z) for k, (x, y, z) in enumerate(top)]
tv = [lb.verts.new(G(*p)) for p in top]; bv = [lb.verts.new(G(*p)) for p in bot]
lb.faces.new(tv)
for k in range(len(top) - 1): lb.faces.new((tv[k + 1], tv[k], bv[k], bv[k + 1]))
bmesh.ops.subdivide_edges(lb, edges=lb.edges[:], cuts=2, use_grid_fill=True)
for v in lb.verts:
    gx, gy, gz = game_of(v)
    if gy < 0.6: v.co += Vector((random.uniform(-0.35, 0.35), random.uniform(-0.35, 0.35), random.uniform(-0.3, 0.3)))

# grass on the ledge top and stone terraces stepping down the spur below the balcony, with a few trees
gb = new_bm('grass')
def slab(bm, x0, x1, y0, y1, z0, z1, jit=0.0):
    r = bmesh.ops.create_cube(bm, size=1.0)
    for v in r['verts']:
        sx = x0 if v.co.x < 0 else x1; sy = y0 if v.co.z < 0 else y1; sz = z0 if v.co.y > 0 else z1
        v.co = G(sx + random.uniform(-jit, jit), sy + (random.uniform(-jit, jit) if v.co.z > 0 else 0), sz + random.uniform(-jit, jit))
    return r
TERR = [(-19, -13.5, -6, 4, 30), (-31, -18, -13, 0, 36), (-46, -30, -21, -4, 40), (-64, -45, -30, -8, 44)]
stb = new_bm('stone')
for (xa, xb, y, za, zb) in TERR:
    slab(stb, xa - 0.5, xb, y - 4, y, za, zb, 0.15)  # the dry-stone wall
    slab(gb, xa - 0.4, xb + 6, y, y + 0.08, za + 0.3, zb - 0.3, 0.1)  # its grass top
trb = new_bm('tree')
def tree(bm, x, y, z, h):
    rr = h * 0.3
    spike(bm, x, y + h * 0.3, z, rr, -h * 0.75, 6, down=False)  # crown as an upward cone
    r = bmesh.ops.create_icosphere(bm, subdivisions=1, radius=rr * 0.9)
    for v in r['verts']: v.co = v.co + G(x, y + h * 0.45, z)
for (xa, xb, y, za, zb) in TERR:
    for k in range(6):
        tree(trb, random.uniform(xa + 0.6, xb + 4), y, random.uniform(za + 1, zb - 1), random.uniform(3, 6.5))

# ---------------- The steel frame: I-beam portals across the cave, braces, the balcony's rail ----------------
stl = new_bm('steel')
def ibeam(bm, a1, b1, h=0.3, w=0.2, t=0.025):
    """an I-beam between game points a1 and b1, web vertical for horizontal beams, web along x for posts"""
    a1, b1 = Vector(a1), Vector(b1); d = (b1 - a1); L = d.length; d.normalize()
    up = Vector((0, 1, 0)) if abs(d.y) < 0.9 else Vector((0, 0, 1))
    side = d.cross(up).normalized(); up = side.cross(d).normalized()
    for (o_up, o_side, su, ss) in [(h / 2 - t / 2, 0, t, w), (-h / 2 + t / 2, 0, t, w), (0, 0, h - 2 * t, t * 1.2)]:
        c = (a1 + b1) / 2 + up * o_up + side * o_side
        r = bmesh.ops.create_cube(bm, size=1.0)
        for v in r['verts']:
            lx, ly, lz = v.co.x, v.co.y, v.co.z
            g = c + d * (lx * L) + side * (ly * ss) + up * (lz * su)
            v.co = G(g.x, g.y, g.z)
FRAMES = [5.6, 12.6, 27.6, 35.2, 42.4]
for z in FRAMES:
    for x in (-6.25, 6.25): ibeam(stl, (x, 0, z), (x, 4.62, z))
    ibeam(stl, (-6.45, 4.45, z), (6.45, 4.45, z), h=0.34)
    for s in (-1, 1): ibeam(stl, (s * 6.25, 3.5, z), (s * 5.1, 4.3, z), h=0.18, w=0.12)  # knee braces
for s in (-1, 1): ibeam(stl, (s * 6.0, 4.66, FRAMES[0]), (s * 6.0, 4.66, FRAMES[-1]), h=0.22, w=0.14)  # stringers along the walls
# floodlight post downrange on the right, two lamp heads aimed downrange
ibeam(stl, (6.1, 0, 22.4), (6.1, 3.4, 22.4), h=0.12, w=0.12)
lamp = new_bm('lamp'); lh = new_bm('steel')
for dx in (-0.22, 0.22):
    slab(lh, 6.1 + dx - 0.17, 6.1 + dx + 0.17, 3.25, 3.55, 22.3, 22.55)
    slab(lamp, 6.1 + dx - 0.14, 6.1 + dx + 0.14, 3.28, 3.52, 22.55, 22.58)
# the balcony rail: posts and two rails on the ledge's outer edge, sandbags at its foot
wd = new_bm('wood')
RX = LX + 0.25
for z in [LZ0 + 0.7 + k * (LZ1 - LZ0 - 1.4) / 4 for k in range(5)]:
    slab(wd, RX - 0.06, RX + 0.06, 0.7, 1.82, z - 0.06, z + 0.06, 0.01)
for y in (1.25, 1.72): slab(wd, RX - 0.05, RX + 0.05, y, y + 0.09, LZ0 + 0.6, LZ1 - 0.6, 0.01)
sand = new_bm('sand')
def sandbag(bm, x, y, z, yaw):
    r = bmesh.ops.create_cube(bm, size=1.0)
    c, s = math.cos(yaw), math.sin(yaw)
    for v in r['verts']:
        lx, lz, ly = v.co.x * 0.62, -v.co.y * 0.36, v.co.z * 0.17
        if abs(v.co.x) > 0.4: lz *= 0.7; ly *= 0.7
        v.co = G(x + lx * c - lz * s, y + 0.085 + ly, z + lx * s + lz * c)
    bmesh.ops.bevel(bm, geom=[e for e in r['verts'][0].link_edges][:0], offset=0)  # (kept simple: no bevel)
for k in range(9):
    for row in range(2):
        sandbag(sand, RX + 0.35, 0.7 + row * 0.17, LZ0 + 0.9 + k * 0.6 + row * 0.3, math.pi / 2 + random.uniform(-0.08, 0.08))
# the firing line: sandbag walls behind the booth shelves and tyre stacks downrange, the walk-through end booth kept clear
for x0, x1 in [(-6.4, -4.0), (-3.8, -1.4), (-1.2, 1.2), (1.4, 3.8)]:
    n = int((x1 - x0) / 0.62)
    for row in range(3):
        for k in range(n):
            sandbag(sand, x0 + 0.31 + k * (x1 - x0 - 0.62) / max(1, n - 1) + (0.15 if row % 2 else 0) * (1 if k < n - 1 else 0), row * 0.17, LINE + 0.4, random.uniform(-0.05, 0.05))
tyr = new_bm('tyre')
def tyre(bm, x, y, z):
    r = bmesh.ops.create_cone(bm, cap_ends=True, segments=10, radius1=0.36, radius2=0.36, depth=0.22)
    for v in r['verts']: v.co = v.co + G(x, y + 0.11, z)
for (x, z, n) in [(-5.6, 23.5, 4), (-4.9, 23.9, 3), (5.4, 27.0, 3), (4.7, 27.3, 2), (-5.8, 31.0, 5)]:
    for k in range(n): tyre(tyr, x + random.uniform(-0.04, 0.04), k * 0.22, z + random.uniform(-0.04, 0.04))

# ---------------- The floor: packed dirt, lit like the rock (the game's own floor box is only a collider now) ----------------
def floor_fn(i, j):
    x = -W + 2 * W * j / 26; z = Z0 + (Z1 - Z0) * i / 98
    return (x, 0.021, z)
fl = grid_surface('floor', 99, 27, floor_fn, flip=True)
def floor_col(f):
    c = f.calc_center_median(); x, z = c.x, -c.y
    n = fbm(Vector((x * 0.25, z * 0.25, 4.0)), 3); worn = max(0.0, 1 - abs(x) / 2.2) * 0.12  # a paler worn path down the middle
    k = 0.82 + 0.22 * n + worn + random.uniform(-0.03, 0.03)
    return (0.5 * k, 0.43 * k, 0.34 * k)
colour_faces(fl, floor_col)
# ---------------- Dressing: planks and grates on the dirt floor, crates on the left wall, nets, bulbs, light shafts ----------------
for (x0, x1, z0, z1) in [(-2.8, -1.2, 6.5, 9.8), (0.6, 2.2, 10.5, 13.0), (-0.8, 0.6, 15.0, 17.6), (-3.4, -0.6, 24.0, 25.4), (1.8, 3.4, 30.0, 33.5)]:
    for k in range(int((x1 - x0) / 0.24)):
        xa = x0 + k * 0.24
        slab(wd, xa, xa + 0.22, 0.0, 0.035 + random.uniform(0, 0.01), z0 + random.uniform(-0.2, 0.2), z1 + random.uniform(-0.2, 0.2), 0.01)
grate = new_bm('grate')
for (x0, x1, z0, z1) in [(-4.4, -2.6, 2.0, 5.6), (1.2, 3.4, 6.4, 8.4), (-3.0, -0.4, 11.0, 13.2)]:
    slab(grate, x0, x1, 0.0, 0.04, z0, z1)
crate = new_bm('crate')
for (x0, z0, w, d, h) in [(-6.4, 5.2, 1.1, 0.8, 0.7), (-6.4, 6.1, 1.0, 0.7, 0.55), (-6.3, 6.95, 0.6, 0.45, 0.4), (-6.4, 8.0, 1.2, 0.9, 0.75), (-6.35, 9.1, 0.8, 0.6, 0.5)]:
    slab(crate, x0, x0 + w, 0, h, z0, z0 + d)
slab(crate, -6.35, -5.35, 0.75, 1.3, 8.1, 8.8)
# camo nets: draped sheets with UVs in metres (the game gives them a net texture)
def net(x0, x1, y0, y1, z0, z1, sag, axis):
    bm = new_bm('net'); uv = bm.loops.layers.uv.new('UV'); n1, n2 = 14, 8
    V = []
    for i in range(n1 + 1):
        row = []
        for j in range(n2 + 1):
            s, t = i / n1, j / n2
            if axis == 'x':  # hangs from a line along x at y1, z0..z1 drop
                x = x0 + (x1 - x0) * s; y = y1 - (y1 - y0) * t - sag * math.sin(math.pi * s) * (1 - t * 0.4); z = z0 + (z1 - z0) * t
            else:  # along z, against a wall at x0, hanging
                z = z0 + (z1 - z0) * s; y = y1 - (y1 - y0) * t - sag * math.sin(math.pi * s); x = x0 + (x1 - x0) * t
            y += 0.12 * noise.noise(Vector((x, y, z)) * 1.3)
            row.append(bm.verts.new(G(x, y, z)))
        V.append(row)
    for i in range(n1):
        for j in range(n2):
            f = bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
            for l in f.loops:
                gx, gy, gz = game_of(l.vert); l[uv].uv = ((gx + gz) / 0.3, gy / 0.3)
net(-4.6, 5.2, 3.0, 4.4, Z1 - 1.2, Z1 - 1.0, 0.9, 'x')
net(-4.0, 3.5, 2.9, 4.3, 41.6, 41.8, 0.6, 'x')
net(-6.3, -6.0, 2.4, 4.4, 2.5, 9.5, 0.7, 'z')
net(6.3, 6.0, 2.6, 4.4, 30.0, 38.0, 0.8, 'z')
# canvas sheets strung against the rock that carry the range's wall texts (66-efc-range-script.js): the projected rules over the
# weapon table (right wall), the painted "THEY HAVE TAKEN YOUR LAND" (left wall, past the balcony) and "YANTIS IS YOUR HOME" (far wall)
def tarp(x0, x1, y0, y1, z0, z1, along):
    bm = new_bm('tarp'); n1, n2 = 24, 6; V = []
    for i in range(n1 + 1):
        row = []
        for j in range(n2 + 1):
            s, t = i / n1, j / n2
            y = y1 - (y1 - y0) * t - 0.12 * math.sin(math.pi * s) * (1 - t)
            w = 0.04 * noise.noise(Vector((s * 9, t * 5, 1.3)))
            if along == 'z': x, z = x0 + w, z0 + (z1 - z0) * s
            else: x, z = x0 + (x1 - x0) * s, z0 + w
            row.append(bm.verts.new(G(x, y, z)))
        V.append(row)
    for i in range(n1):
        for j in range(n2): bm.faces.new((V[i][j], V[i + 1][j], V[i + 1][j + 1], V[i][j + 1]))
tarp(6.47, 6.47, 1.15, 4.3, 1.6, 14.4, 'z')
tarp(-6.49, -6.49, 1.4, 4.3, 21.8, 40.2, 'z')
tarp(-5.6, 5.6, 0.9, 4.25, 45.97, 45.97, 'x')
# the doorway: an I-beam frame on the cave side hides the cut edge of the vault; a plank walkway runs out to the rail
for z in (PORTAL['z0'] - 0.1, PORTAL['z1'] + 0.1): ibeam(stl, (-6.55, PORTAL['y0'], z), (-6.55, PORTAL['y1'] + 0.2, z), h=0.24, w=0.16)
ibeam(stl, (-6.55, PORTAL['y1'] + 0.08, PORTAL['z0'] - 0.25), (-6.55, PORTAL['y1'] + 0.08, PORTAL['z1'] + 0.25), h=0.24, w=0.16)
for k in range(int((PORTAL['z1'] - PORTAL['z0'] - 0.2) / 0.26)):
    za = PORTAL['z0'] + 0.1 + k * 0.26
    slab(wd, PORTAL['x_end'] + 0.35, -6.4, 0.7, 0.735 + random.uniform(0, 0.008), za, za + 0.24, 0.01)
for x in (-8.0, -10.6): slab(wd, x - 0.06, x + 0.06, 0.66, 0.7, PORTAL['z0'] + 0.05, PORTAL['z1'] - 0.05)  # joists under the planks
# bulb strings between the frames, sagging, and short drops
blb = new_bm('bulb'); wire = new_bm('steel')
for x in (-3.0, 3.0):
    for a1, b1 in zip(FRAMES[:-1], FRAMES[1:]):
        n = max(2, int((b1 - a1) / 2.2))
        pts = [(x, 4.28 - 0.5 * math.sin(math.pi * k / n), a1 + (b1 - a1) * k / n) for k in range(n + 1)]
        for p, q in zip(pts[:-1], pts[1:]): ibeam(wire, p, q, h=0.012, w=0.012, t=0.006)
        for p in pts[1:-1]:
            ibeam(wire, p, (p[0], p[1] - 0.18, p[2]), h=0.01, w=0.01, t=0.005)
            r = bmesh.ops.create_icosphere(blb, subdivisions=1, radius=0.06)
            for v in r['verts']: v.co = v.co + G(p[0], p[1] - 0.24, p[2])
# lanterns on the crates
for (x, y, z) in [(-5.9, 1.3, 8.4), (-5.8, 0.75, 6.4), (-9.9, 0.7, PORTAL['z1'] + 0.9)]:
    r = bmesh.ops.create_cone(lamp, cap_ends=True, segments=6, radius1=0.07, radius2=0.06, depth=0.18)
    for v in r['verts']: v.co = v.co + G(x, y + 0.12, z)
# light shafts through the far opening (additive, fading: the game gives them a soft material)
shaft = new_bm('shaft')
for (x, w) in [(-0.6, 1.2), (1.6, 0.8), (0.2, 0.6)]:
    top = [(x - w, 7.8, Z1 + 0.2), (x + w, 7.8, Z1 + 0.2)]
    bot = [(x - w * 1.4 - 1.2, 0.0, Z1 - 7.5), (x + w * 1.4 - 1.2, 0.0, Z1 - 7.5)]
    vs = [shaft.verts.new(G(*p)) for p in (top[0], top[1], bot[1], bot[0])]
    f = shaft.faces.new(vs)
    lay = shaft.loops.layers.color['Col']
    for l in f.loops: c = 1.0 if game_of(l.vert)[1] > 4 else 0.0; l[lay] = (c, c, c, 1)

# ---------------- The far backdrop (drawn around the camera): valley, the snow cone of Yantis, the ranges around ----------------
HAZE = Vector((0.56, 0.7, 0.88)); YV = -60.0


def shade(col, n, amb=0.55, k=0.6):
    l = max(0.0, n.dot(SUN)); return Vector(col) * (amb + k * l)


def bd_disc():
    bm = new_bm('bd_valley'); rings, segs, R = 14, 72, 245
    V = []
    for i in range(rings + 1):
        r = R * (i / rings) ** 0.8; row = []
        for j in range(segs):
            t = 2 * math.pi * j / segs; x, z = r * math.cos(t), r * math.sin(t)
            row.append(bm.verts.new(G(x, YV + 2.5 * noise.noise(Vector((x * 0.03, 0, z * 0.03)) ), z)))
        V.append(row)
    for i in range(rings):
        for j in range(segs):
            bm.faces.new((V[i][j], V[i][(j + 1) % segs], V[i + 1][(j + 1) % segs], V[i + 1][j]) if i else (V[i][j], V[i + 1][(j + 1) % segs], V[i + 1][j]) if False else (V[i][j], V[i][(j + 1) % segs], V[i + 1][(j + 1) % segs], V[i + 1][j]))
    def col(f):
        c = f.calc_center_median(); x, z = c.x, -c.y; r = math.hypot(x, z)
        fields = noise.noise(Vector((x * 0.05, 1, z * 0.05)))
        base = Vector((0.3, 0.48, 0.16)) if fields > -0.1 else Vector((0.52, 0.5, 0.26))
        h = min(1, (r / 245) ** 1.5 * 1.1)
        return tuple(base.lerp(HAZE, h))
    colour_faces(bm, col)


def bd_peak(cx, cz, R, H, snow, seed):
    bm = new_bm('bd_peak'); rings, segs = 50, 160
    V = []
    for i in range(rings + 1):
        rr = R * i / rings; row = []
        for j in range(segs):
            t = 2 * math.pi * j / segs
            gully = noise.noise(Vector((math.cos(t) * 3.5 + seed, math.sin(t) * 3.5, rr * 0.012))) * 0.5 + 0.5
            h = H * (1 - i / rings) ** 1.3
            h -= (gully ** 3) * 26 * (i / rings) * (1 - i / rings) * 4 * 0.5
            h += 3 * noise.noise(Vector((rr * 0.05 * math.cos(t), seed, rr * 0.05 * math.sin(t))))
            if i == 0: h = H
            row.append(bm.verts.new(G(cx + rr * math.cos(t), YV + h, cz + rr * math.sin(t))))
        V.append(row)
    for i in range(rings):
        for j in range(segs):
            a1, b1, c1, d1 = V[i][j], V[i][(j + 1) % segs], V[i + 1][(j + 1) % segs], V[i + 1][j]
            if i == 0: bm.faces.new((a1, c1, d1))
            else: bm.faces.new((a1, b1, c1)); bm.faces.new((a1, c1, d1))
    bmesh.ops.remove_doubles(bm, verts=V[0], dist=0.01)
    def col(f):
        c = f.calc_center_median(); y = c.z; n = f.normal; ng = Vector((n.x, n.z, -n.y))
        gx, gz = c.x - cx, -c.y - cz; ang = math.atan2(gz, gx); r = math.hypot(gx, gz) / R
        # snow in long radial streaks down the gullies (as on a big volcanic cone in spring), bare blue rock between, haze at the foot
        streak = noise.noise(Vector((ang * 9.0 + seed, r * 1.2, 0.5))) + 0.5 * noise.noise(Vector((ang * 23.0, r * 3.0, seed)))
        sl = snow - 55 * max(0.0, streak) + 8 * noise.noise(Vector((c.x * 0.06, -c.y * 0.06, 7)))
        rel = (y - YV) / H
        rock = Vector((0.33, 0.4, 0.58)); white = Vector((0.9, 0.93, 0.98))
        cc = shade(white if y > sl else rock, ng, 0.66, 0.5)
        return tuple(cc.lerp(HAZE, max(0.0, 0.55 - rel * 0.75)))
    colour_faces(bm, col)


def bd_ranges():
    bm = new_bm('bd_range'); segs, R = 240, 238
    top, bot = [], []
    for j in range(segs):
        t = 2 * math.pi * j / segs
        h = 14 + 22 * (fbm(Vector((math.cos(t) * 2.2, math.sin(t) * 2.2, 0.5)), 5) * 0.5 + 0.5) ** 1.6 + 10 * abs(noise.noise(Vector((t * 6, 2, 0))))
        x, z = R * math.cos(t), R * math.sin(t)
        top.append(bm.verts.new(G(x, YV + 20 + h, z))); bot.append(bm.verts.new(G(x * 0.97, YV - 2, z * 0.97)))
    for j in range(segs):
        bm.faces.new((top[j], bot[j], bot[(j + 1) % segs], top[(j + 1) % segs]))
    bmesh.ops.subdivide_edges(bm, edges=[e for e in bm.edges if abs(e.verts[0].co.z - e.verts[1].co.z) > 5], cuts=2)
    for v in bm.verts:
        if YV + 3 < v.co.z: v.co += Vector((0, 0, 4 * noise.noise(v.co * 0.08)))
    def col(f):
        c = f.calc_center_median(); y = c.z - YV
        base = Vector((0.98, 1.0, 1.05)) if y > 44 + 6 * noise.noise(c * 0.1) else Vector((0.42, 0.52, 0.7))
        return tuple(base.lerp(HAZE, 0.55 if y < 44 else 0.35))
    colour_faces(bm, col)


# the snow cone of Yantis straight out from the balcony (towards -x), the far ranges in a ring, the valley under them
bd_disc()
bd_peak(-215, 2, 230, 150, 30, 1.7)
bd_peak(-120, -165, 95, 62, 20, 5.2)  # a lower shoulder off to the left of the view
bd_ranges()

# ---------------- Colours for the in-cave roles, objects per role, export ----------------
for bm in ROLES['rock'] + ROLES['rock2']:
    colour_faces(bm, lambda f: rock_col(f))
for role in ('grass', 'stone', 'tree'):
    base = {'grass': (0.33, 0.45, 0.17), 'stone': (0.55, 0.47, 0.37), 'tree': (0.2, 0.33, 0.14)}[role]
    for bm in ROLES.get(role, []): colour_faces(bm, lambda f, b=base: rock_col(f, b, 0.25))
for role, bms in ROLES.items():
    if role in ('rock', 'rock2', 'floor', 'grass', 'stone', 'tree', 'shaft') or role.startswith('bd_'): continue
    for bm in bms: colour_faces(bm, lambda f: (1, 1, 1))

coll = bpy.context.scene.collection
for o in list(bpy.data.objects): bpy.data.objects.remove(o, do_unlink=True)
objs = {}
for role, bms in ROLES.items():
    me = bpy.data.meshes.new(role); acc = bmesh.new(); acc.loops.layers.color.new('Col')
    if role == 'net': acc.loops.layers.uv.new('UV')
    for bm in bms:
        tmp = bpy.data.meshes.new('tmp'); bm.to_mesh(tmp); acc.from_mesh(tmp); bpy.data.meshes.remove(tmp)
    acc.normal_update()
    acc.to_mesh(me); acc.free()
    for p in me.polygons: p.use_smooth = False
    mat = bpy.data.materials.get(role) or bpy.data.materials.new(role)
    me.materials.append(mat)
    if me.color_attributes.get('Col'): me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = me.color_attributes.active_color_index
    o = bpy.data.objects.new(role, me); coll.objects.link(o); objs[role] = o

# the balcony doorway through the vault and the cliff (exact booleans against one box)
cut = cutter('cut', (PORTAL['x_end'] - 3, -1.5, PORTAL['z0']), (-6.0, PORTAL['y1'], PORTAL['z1']))  # down below the floor: no sill left in the doorway
for role in ('rock',):
    o = objs[role]; m = o.modifiers.new('cut', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = cut; m.solver = 'EXACT'
    bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='cut')
bpy.data.objects.remove(cut, do_unlink=True)

tris = 0
for o in objs.values():
    o.data.calc_loop_triangles(); tris += len(o.data.loop_triangles)
    print('%-10s %6d tris' % (o.name, len(o.data.loop_triangles)))
print('total', tris)
import os
os.makedirs(os.path.dirname(OUT) or '.', exist_ok=True)
bpy.ops.export_scene.gltf(filepath=OUT, export_format='GLB', export_apply=True, export_vertex_color='ACTIVE', export_all_vertex_colors=False,
                          export_normals=False, export_texcoords=True, export_materials='PLACEHOLDER', export_yup=True)  # flat shading: the game derives normals per pixel
print('wrote', OUT, os.path.getsize(OUT) // 1024, 'KB')
if BLEND: bpy.ops.wm.save_as_mainfile(filepath=BLEND)
