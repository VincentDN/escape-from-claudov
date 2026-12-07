"""Builds the RPK Custom furniture in Blender (bpy 5.x, headless) from the traced concept outlines (rpkc-outlines.json, made by
rpkc_trace.py) and writes assets/guns/rpkc.glb: handguard with its rail riser, side-folding stock with cheek riser and buttpad, pistol
grip, hinge block and the tube red dot on its bracket. Model frame: metres, barrel to -z, y up, centred on x = 0 (the game adds the
RPK's centre line). In Blender: X = x, Y = -z, Z = y; the glTF export turns it back to y up. One mesh per material role (tan, tanDark,
tanOptic, black, rubber, knob); the game gives each role its own material.
Usage: python3 tools/blender/rpkc_build.py [out.glb] [--blend out.blend] [--render out.png]"""
import json, math, os, sys
import bpy, bmesh
from shapely.geometry import Polygon
from mathutils import Matrix

HERE = os.path.dirname(os.path.abspath(__file__))
S = 0.00053
def M(px, py, dy=0.0):  # concept pixel -> model [z, y] (same anchor as rpkc_trace.py)
    return [0.32 - (px - 480) * S, 0.056 + (415 - py) * S + dy]

ROLES = {'tan': (0.33, 0.25, 0.13), 'tanDark': (0.26, 0.2, 0.11), 'tanOptic': (0.29, 0.23, 0.15), 'black': (0.03, 0.03, 0.035),
         'rubber': (0.015, 0.015, 0.016), 'knob': (0.22, 0.21, 0.12)}
MATS = {}
def mat(role):
    if role not in MATS:
        m = bpy.data.materials.new(role); m.diffuse_color = (*ROLES[role], 1); m.use_nodes = True
        b = m.node_tree.nodes.get('Principled BSDF')
        if b: b.inputs['Base Color'].default_value = (*ROLES[role], 1); b.inputs['Roughness'].default_value = 0.6
        MATS[role] = m
    return MATS[role]

def link(ob):
    bpy.context.scene.collection.objects.link(ob); return ob

def to_mesh(ob):
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.convert(target='MESH'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob = bpy.context.view_layer.objects.active
    bm = bmesh.new(); bm.from_mesh(ob.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(ob.data); bm.free()  # welded: booleans need a closed mesh
    return ob

def curve2d(name, polys, depth, bev, frame, res=2):
    """Filled 2D curve (first poly the outline, the rest holes), extruded +-depth about its plane, edges rounded by bev"""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '2D'; cu.fill_mode = 'BOTH'
    cu.extrude = max(depth - bev, 1e-5); cu.bevel_depth = bev; cu.bevel_resolution = res if bev > 0 else 0
    cu.offset = -bev if bev > 0 else 0  # keep the outline where it was traced: the bevel rounds inward
    for p in polys:
        sp = cu.splines.new('POLY'); sp.points.add(len(p) - 1)
        for i, (u, v) in enumerate(p): sp.points[i].co = (u, v, 0, 1)
        sp.use_cyclic_u = True
    ob = link(bpy.data.objects.new(name, cu)); ob.matrix_world = frame
    return to_mesh(ob)

def side(name, polys, hw, bev, role, x=0.0, res=2):
    """A side-view part: [z, y] outlines extruded across x (half width hw) about x"""
    fr = Matrix(((0, 0, 1, x), (1, 0, 0, 0), (0, 1, 0, 0), (0, 0, 0, 1)))
    ob = curve2d(name, [[(-z, y) for z, y in p] for p in polys], hw, bev, fr, res)
    ob.data.materials.append(mat(role)); return ob

def front(name, polys, z0, z1, role='tan', bev=0.0):
    """A front-view part: [x, y] outlines extruded along z from z0 to z1"""
    zc, hl = (z0 + z1) / 2, abs(z0 - z1) / 2
    fr = Matrix(((1, 0, 0, 0), (0, 0, -1, -zc), (0, 1, 0, 0), (0, 0, 0, 1)))
    ob = curve2d(name, polys, hl, bev, fr)
    ob.data.materials.append(mat(role)); return ob

def rrect(x0, x1, y0, y1, rt, rb, n=6):
    """Rounded rectangle in [x, y], top corners rt, bottom corners rb, counter-clockwise"""
    pts = []
    for cx, cy, r, a0 in ((x1 - rb, y0 + rb, rb, -90), (x1 - rt, y1 - rt, rt, 0), (x0 + rt, y1 - rt, rt, 90), (x0 + rb, y0 + rb, rb, 180)):
        for i in range(n + 1):
            a = math.radians(a0 + 90 * i / n); pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def soft(poly, r, simp=0.0003):
    """Rounds every corner of a polygon by r (convex and concave) and drops noise below simp; returns the outer ring"""
    P = Polygon(poly).buffer(0)
    if r > 0: P = P.buffer(r, quad_segs=4).buffer(-2 * r, quad_segs=4).buffer(r, quad_segs=4)
    if P.geom_type != 'Polygon': P = max(P.geoms, key=lambda g: g.area)
    return list(P.simplify(simp).exterior.coords)[:-1]

def inset(poly, d, r=0.0):
    P = Polygon(poly).buffer(0).buffer(-d, quad_segs=4)
    if P.geom_type != 'Polygon': P = max(P.geoms, key=lambda g: g.area)
    return soft(list(P.exterior.coords)[:-1], r) if r else list(P.exterior.coords)[:-1]

def stadium(z0, z1, yc, h, n=5):
    r = h / 2; zr, zf = max(z0, z1) - r, min(z0, z1) + r; pts = []
    for i in range(n + 1): a = -math.pi / 2 + math.pi * i / n; pts.append((zr + r * math.cos(a), yc + r * math.sin(a)))
    for i in range(n + 1): a = math.pi / 2 + math.pi * i / n; pts.append((zf + r * math.cos(a), yc + r * math.sin(a)))
    return pts

def lens(z0, z1, yc, h, n=6):
    """Almond: two arcs meeting in points at z0 and z1"""
    L = abs(z1 - z0) / 2; zc = (z0 + z1) / 2; pts = []
    for i in range(n): t = -1 + 2 * i / n; pts.append((zc + t * L, yc - h / 2 * (1 - t * t)))
    for i in range(n): t = 1 - 2 * i / n; pts.append((zc + t * L, yc + h / 2 * (1 - t * t)))
    return pts

def octa(hw, y0, y1, c):
    """Octagon in [x, y]: a box of half width hw from y0 to y1 with its corners chamfered c"""
    return [(-hw + c, y0), (hw - c, y0), (hw, y0 + c), (hw, y1 - c), (hw - c, y1), (-hw + c, y1), (-hw, y1 - c), (-hw, y0 + c)]

def circle(cx, cy, r, n=20):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]

def cyl(name, role, c, r, h, axis, n=20):
    """Cylinder centred at model point c (x, y, z), axis 'x', 'y' or 'z'"""
    x, y, z = c
    bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(x, -z, y))
    ob = bpy.context.active_object; ob.name = name
    if axis == 'x': ob.rotation_euler = (0, math.pi / 2, 0)
    elif axis == 'z': ob.rotation_euler = (math.pi / 2, 0, 0)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.append(mat(role)); return ob

def box(name, role, c, size):
    x, y, z = c
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y)); ob = bpy.context.active_object; ob.name = name
    ob.scale = (size[0], size[2], size[1]); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.append(mat(role)); return ob

def boolean(ob, other, op, keep=False):
    m = ob.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.object = other; m.solver = 'EXACT'
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
    bpy.ops.object.modifier_apply(modifier=m.name)
    if not keep: bpy.data.objects.remove(other, do_unlink=True)
    return ob

def union(objs):
    first = objs[0]
    for o in objs[1:]: boolean(first, o, 'UNION')
    return first

def screw(role, z, y, r, xs, proud=0.0008, cap=None):
    """Screw heads on both faces at |x| = xs: a dark head, an optional lighter centre"""
    out = []
    for sx in (-1, 1):
        out.append(cyl('screw', role, (sx * (xs + proud / 2), y, z), r, proud + 0.002, 'x', 14))
        if cap: out.append(cyl('screwc', cap, (sx * (xs + proud + 0.0002), y, z), r * 0.55, 0.0008, 'x', 10))
    return out

# ---------------------------------------------------------------------------------------------------------------- parts
# Bulk (owner 7 Dec: "the rifle feels too thin, bulk it up by 30 to 40 percent", "note the barrel to handguard ratio"): every
# furniture width x WX; the handguard x HY taller about the bore, so the barrel (not ours) reads thinner beside it; what sits on
# the handguard (riser, optic) rises with its top by DY.
WX, HY, BORE = 1.35, 1.3, 0.095
def hy(y): return BORE + (y - BORE) * HY
HG = dict(yB=round(hy(0.0674), 4), yT=round(hy(0.1165), 4), hw=round(0.023 * WX, 4), zF=-0.2955, zR=0.045)  # handguard body
DY = HG['yT'] - 0.1165
RISER_TOP = 0.1365 + DY  # the riser's rail top: the red dot's bracket stands on it

def handguard(D):
    """Clean shapes at the concept's places: outline with a rounded nose, five M-LOK slots, almond cuts along the top, a lattice of
    filleted triangles along the bottom (positions read off the traced holes in rpkc-outlines.json)"""
    zF, zR, yB, yT = HG['zF'], HG['zR'], HG['yB'], HG['yT']
    out = soft([(zR, yB), (zR, yT), (zF + 0.016, yT), (zF + 0.004, yT - 0.007), (zF, yT - 0.02), (zF + 0.002, yB + 0.01), (zF + 0.012, yB)], 0.006)
    holes = [stadium(z0, z1, 0.0937, 0.0082) for z0, z1 in ((0.009, -0.028), (-0.061, -0.100), (-0.133, -0.174), (-0.183, -0.224), (-0.234, -0.275))]
    z = 0.010
    while z - 0.021 > zF + 0.012: holes.append(lens(z, z - 0.021, 0.1088, 0.0052)); z -= 0.0256
    y0, y1, L, z0 = 0.0688, 0.0830, 0.0322, 0.017
    k = 0
    while z0 - (k + 1.5) * L > zF + 0.02:
        B = lambda i: (z0 - i * L, y0); T = lambda i: (z0 - (i + 0.5) * L, y1)
        for tri in ((B(k), T(k), B(k + 1)), (T(k), B(k + 1), T(k + 1))):
            holes.append(soft(inset(tri, 0.0017), 0.0014, 0.0001))
        k += 1
    holes = [[(z, hy(y)) for z, y in h[::-1]] for h in holes]
    slab = side('handguard', [out], HG['hw'], 0.0012, 'tan')
    sect = front('hg_sect', [octa(HG['hw'], yB - 0.001, yT, 0.0095)], zF - 0.01, zR + 0.01)  # octagon, as the Magnific sheet's cross-section
    boolean(slab, sect, 'INTERSECT')
    inner = front('hg_in', [octa(HG['hw'] - 0.004, yB + 0.0035, yT - 0.004, 0.007)], zF + 0.006, zR + 0.02)
    boolean(slab, inner, 'DIFFERENCE')
    bore = cyl('bore', 'tan', (0, 0.095, zF), 0.0108, 0.03, 'z', 24)
    boolean(slab, bore, 'DIFFERENCE')
    cut = side('hg_cut', holes, HG['hw'] + 0.01, 0, 'tan')  # every cut through both walls at once
    boolean(slab, cut, 'DIFFERENCE')
    parts = [slab]
    for z in (-0.0445, -0.1175, -0.2285):  # screw heads between the slots: dark rim, tan centre
        parts += screw('black', z, hy(0.0937), 0.0046, HG['hw'], 0.0006, 'tanDark')
    return parts

def riser():
    z0, z1 = -0.0145, -0.1345
    out = [(z0, HG['yT'] - 0.002), (z0, 0.1395), (z0 - 0.004, 0.1437), (-0.029, 0.1437), (-0.033, RISER_TOP), (-0.1085, RISER_TOP),
           (-0.1125, 0.1437), (-0.1275, 0.1437), (z1 + 0.001, 0.1385), (z1, 0.13), (z1 + 0.004, 0.1225), (z1 + 0.012, HG['yT'] - 0.002)]
    slot = [(-0.056, 0.1235), (-0.093, 0.1235), (-0.0945, 0.127), (-0.093, 0.1302), (-0.056, 0.1302), (-0.0545, 0.127)]
    out = [(z, y + (DY if y > 0.1215 else 0)) for z, y in out]; slot = [(z, y + DY) for z, y in slot]
    rw = 0.0142 * WX
    r = side('riser', [out, slot[::-1]], rw, 0.0016, 'tan')
    parts = [r]
    for z in (-0.0388, -0.1101): parts += screw('black', z, 0.1245 + DY, 0.0042, rw, 0.0006, 'tanDark')
    for z in [-0.038 - 0.0095 * i for i in range(8)]:  # rail teeth along the middle
        parts.append(box('tooth', 'tanDark', (0, RISER_TOP + 0.0011, z), (0.0225 * WX, 0.0022, 0.0045)))
    return parts

STOCK_PX = [(406, 347), (385, 346), (383, 343), (383, 328), (376, 328), (376, 332), (370, 340), (369, 349), (363, 350), (358, 355), (182, 357),
    (152, 360), (143, 365), (128, 366), (124, 363), (117, 364), (110, 361), (90, 362), (87, 351), (87, 341), (90, 338), (75, 333), (72, 337),
    (72, 366), (81, 362), (86, 363), (97, 373), (98, 377), (87, 388), (80, 389), (73, 385), (70, 389), (71, 463), (75, 466), (76, 482), (74, 487),
    (70, 487), (71, 525), (76, 526), (77, 532), (87, 532), (95, 528), (99, 530), (105, 525), (105, 504), (101, 501), (103, 461), (96, 459),
    (94, 452), (110, 435), (142, 434), (166, 412), (194, 413), (202, 424), (202, 431), (211, 434), (234, 412), (409, 409), (405, 399), (406, 391),
    (409, 388), (409, 371), (406, 368)]  # the concept's arm and butt frame, closed over its drawn lines (cv2 colour mask, 9 px closing)

def stock(D):
    so = soft([M(*p) for p in STOCK_PX], 0.0016, 0.0003)
    through = [circle(*M(82, y), 0.0024 if y not in (372, 442) else 0.0001, 14)[::-1] for y in (352, 395, 415, 465, 485, 505)]
    pockets = [soft([M(*p) for p in P], 0.0015, 0.0002)[::-1] for P in (
        [(205, 368), (214, 360), (312, 360), (318, 366), (300, 388), (222, 388)],
        [(318, 396), (350, 364), (396, 364), (400, 370), (400, 392), (394, 396)])]
    frame = side('stock', [so] + through + pockets, 0.0125 * WX, 0.0022, 'tan')
    core = side('stock_core', [so] + through, 0.0072 * WX, 0.0006, 'tanDark')
    parts = [frame, core]
    for (px, py), r in (((82, 372), 0.0045), ((82, 442), 0.0045), ((120, 410), 0.0064), ((360, 358), 0.0042)):  # knobs and bolts
        z, y = M(px, py)
        for sx in (-1, 1):
            parts.append(cyl('knob', 'black', (sx * (0.0125 * WX + 0.0017), y, z), r, 0.004, 'x'))
            parts.append(cyl('knobc', 'knob', (sx * (0.0125 * WX + 0.0043), y, z), r * 0.7, 0.0022, 'x'))
    for px, py in ((235, 384), (265, 393)):  # small screws in the pockets
        z, y = M(px, py); parts += screw('black', z, y, 0.002, 0.0072 * WX, 0.0006)
    cheek = [M(*p) for p in [(95, 352), (88, 342), (92, 334), (110, 330), (370, 300), (388, 296), (396, 302), (396, 322), (386, 326), (378, 326), (374, 344), (352, 348), (110, 354)]]
    parts.append(side('cheek', [soft(cheek, 0.002)], 0.0135 * WX, 0.005, 'black', res=3))
    pad = [M(*p) for p in [(38, 322), (55, 318), (72, 322), (76, 332), (74, 520), (68, 545), (55, 550), (36, 545), (28, 520), (26, 370)]]
    parts.append(side('buttpad', [soft(pad, 0.003)], 0.0165 * WX, 0.005, 'rubber', res=3))
    lug = [M(*p) for p in [(155, 420), (175, 412), (210, 412), (222, 422), (215, 438), (160, 440)]]
    parts.append(side('lug', [lug], 0.006 * WX, 0.0015, 'black'))
    return parts

def hinge(D):
    """Hinge block between the receiver and the arm, two knobs on each face"""
    o = soft([M(*p) for p in [(404, 338), (470, 338), (477, 345), (477, 405), (470, 412), (404, 412)]], 0.0015)
    hw = 0.0165 * WX
    parts = [side('hinge', [o], hw, 0.0026, 'tan')]
    for px, py in ((440, 352), (447, 380)):
        z, y = M(px, py)
        for sx in (-1, 1):
            parts.append(cyl('hknob', 'black', (sx * (hw + 0.001), y, z), 0.0058, 0.003, 'x'))
            parts.append(cyl('hknobc', 'knob', (sx * (hw + 0.003), y, z), 0.0042, 0.0024, 'x'))
    return parts

def grip(D):
    d = D['grip']
    o = soft(d['outline'], 0.0025, 0.0004)
    g = side('grip', [o], 0.0148 * WX, 0.0075, 'tan', res=4)
    P = Polygon(inset(o, 0.0045)).intersection(Polygon([(0.2, -0.036), (0.4, -0.036), (0.4, 0.04), (0.2, 0.04)]))
    panel = soft(list(P.exterior.coords)[:-1], 0.003)
    return [g, side('grip_panel', [panel], 0.0148 * WX + 0.0003, 0.0006, 'tanDark')]

OPT = dict(z=-0.0555, y=0.166 + DY, r=0.0157, len=0.072)
def optic(D):
    d = D['bracket']
    br = side('bracket', [[(z, y + DY) for z, y in d['outline']]] + [[(z, y + DY) for z, y in h['pts']] for h in d['holes'] if h['kind'] == 'cut'], 0.0115 * 1.15, 0.0014, 'tan')
    parts = [br]
    for h in d['holes']:
        if h['kind'] == 'round': parts += screw('black', h['c'][0], h['c'][1] + DY, h['r'], 0.0115 * 1.15, 0.0006)
    O = OPT; zF, zR, r, ri = O['z'] - O['len'] / 2, O['z'] + O['len'] / 2, O['r'], O['r'] - 0.0024
    ring = lambda nm, ro, z0, z1, role='tanOptic': front(nm, [circle(0, O['y'], ro, 32), circle(0, O['y'], ri, 32)[::-1]], z0, z1, role, 0.0008)
    parts += [ring('tube', r - 0.0012, zF + 0.008, zR - 0.006), ring('ringR', r + 0.0006, zR - 0.0075, zR), ring('ringF', r, zF, zF + 0.0095),
              ring('rimR', ri + 0.0012, zR - 0.0008, zR + 0.0006, 'black')]
    # big side turret (right) with an accent cap and a slot, small knob behind it, top turret
    parts.append(cyl('turret', 'tanOptic', (r * 0.55 + 0.004, 0.1688 + DY, -0.0616), 0.0128, 0.012, 'x', 28))
    parts.append(cyl('turretc', 'knob', (r * 0.55 + 0.0112, 0.1688 + DY, -0.0616), 0.0108, 0.0028, 'x', 28))
    parts.append(box('turrets', 'black', (r * 0.55 + 0.0128, 0.1688 + DY, -0.0616), (0.001, 0.0012, 0.017)))
    parts.append(cyl('knob2', 'tanOptic', (r * 0.6 + 0.003, 0.1696 + DY, -0.0351), 0.0064, 0.009, 'x'))
    parts.append(cyl('knob2c', 'knob', (r * 0.6 + 0.0078, 0.1696 + DY, -0.0351), 0.0052, 0.002, 'x'))
    parts.append(cyl('top', 'tanOptic', (0, O['y'] + r + 0.004, -0.0377), 0.0066, 0.01, 'y'))
    parts.append(cyl('topc', 'knob', (0, O['y'] + r + 0.0098, -0.0377), 0.0056, 0.002, 'y'))
    parts.append(box('tops', 'black', (0, O['y'] + r + 0.0109, -0.0377), (0.009, 0.0008, 0.0012)))
    # housing under the tube, into the bracket
    parts.append(side('housing', [[(zR - 0.012, O['y'] - r - 0.005), (zF + 0.012, O['y'] - r - 0.005), (zF + 0.012, O['y'] - 0.006), (zR - 0.012, O['y'] - 0.006)]], 0.0105, 0.0012, 'tanOptic'))
    return parts

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    D = json.load(open(os.path.join(HERE, 'rpkc-outlines.json')))
    parts = handguard(D) + riser() + stock(D) + hinge(D) + grip(D) + optic(D)
    # join by material role
    by = {}
    for o in parts:
        if o.name in bpy.data.objects: by.setdefault(o.data.materials[0].name, []).append(o)
    out = []
    for role, objs in by.items():
        bpy.ops.object.select_all(action='DESELECT')
        for o in objs: o.select_set(True)
        bpy.context.view_layer.objects.active = objs[0]
        bpy.ops.object.join(); ob = bpy.context.active_object; ob.name = role; ob.data.name = role
        bpy.ops.object.shade_auto_smooth(angle=math.radians(35)) if hasattr(bpy.ops.object, 'shade_auto_smooth') else None
        out.append(ob)
    tris = 0
    for ob in out:
        me = ob.data; me.calc_loop_triangles(); tris += len(me.loop_triangles); print(ob.name, len(me.loop_triangles), 'tris')
    print('total', tris, 'tris')
    return out

def render(path):
    sc = bpy.context.scene
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); link(cam)
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = 1984 * S; cam.location = (1.0, -(0.32 - 512 * S), 0.056 + 25 * S);  # framed like the concept (1984 x 780)
    cam.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    sc.camera = cam
    for rot, e in (((0.9, 0.0, 1.9), 3.0), ((0.5, 0.0, -1.2), 0.8)):
        L = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); L.data.energy = e; link(L); L.rotation_euler = rot
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.25, 0.26, 0.27, 1)
    sc.render.engine = 'CYCLES'; sc.cycles.samples = 24; sc.cycles.device = 'CPU'
    sc.render.resolution_x, sc.render.resolution_y = 1984, 780; sc.render.filepath = path
    sc.view_settings.view_transform = 'Standard'; sc.render.film_transparent = True
    bpy.ops.render.render(write_still=True)

if __name__ == '__main__':
    args = sys.argv[1:]
    out = args[0] if args and not args[0].startswith('--') else os.path.join(HERE, '..', '..', 'assets', 'guns', 'rpkc.glb')
    objs = build()
    if '--blend' in args: bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(args[args.index('--blend') + 1]))
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.abspath(out), export_format='GLB', use_selection=True, export_yup=True,
                              export_apply=True, export_normals=True, export_texcoords=False, export_materials='EXPORT')
    print('wrote', out, os.path.getsize(out) // 1024, 'KB')
    if '--render' in args: render(os.path.abspath(args[args.index('--render') + 1]))
