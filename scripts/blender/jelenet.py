"""Workbench scene: modelled objects for the first model (scripts/modellek/asztal.glb).

Needs Blender's Python module: python -m venv bpyenv && bpyenv/bin/pip install bpy pillow
(bpy 5.3 wants Python 3.13). Make the textures first (textura.py), then export the model:

  bpyenv/bin/python jelenet.py -- --muszer tex/muszer.png --oszlop tex/oszlop.png --alatet tex/alatet.png \
      --kinezet valos --kepernyo <laptop-screen.png> --ki /dev/null \
      --elrendezes rajz --glb asztal.glb

--ki <png> renders a Cycles still instead (concept pictures); --kinezet marka adds Freestyle lines.
The laptop screen picture is scripts/modellek/forras/kepek/kep-weboldal.webp converted to PNG.
"""
import argparse
import math
import sys

import bpy
import bmesh
from mathutils import Vector

ap = argparse.ArgumentParser()
ap.add_argument('--kinezet', default='valos')
ap.add_argument('--kepernyo', required=True)
ap.add_argument('--muszer', required=True)
ap.add_argument('--oszlop', required=True)
ap.add_argument('--alatet', required=True)
ap.add_argument('--ki', required=True)
ap.add_argument('--minta', type=int, default=96)
ap.add_argument('--meret', default='1600x900')
ap.add_argument('--kamera', default='asztal')
ap.add_argument('--blend', default='')
ap.add_argument('--glb', default='')
ap.add_argument('--elrendezes', default='')
args = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])

ARANY = (0.949, 0.722, 0.294)
CIAN = (0.435, 0.827, 0.910)
PAPIR = (0.047, 0.039, 0.031)


def srgb(c):
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# ---------------------------------------------------------------- materials
def mat(name, base=(0.1, 0.1, 0.1), metal=0.0, rough=0.5, emit=None, strength=0.0, img=None, coat=0.0, spec=0.5):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(base), 1)
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough
    if 'Coat Weight' in b.inputs:
        b.inputs['Coat Weight'].default_value = coat
    if img:
        t = nt.nodes.new('ShaderNodeTexImage')
        t.image = bpy.data.images.load(img)
        t.extension = 'CLIP'
        nt.links.new(t.outputs['Color'], b.inputs['Emission Color'])
        nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        b.inputs['Emission Strength'].default_value = strength
        b.inputs['Roughness'].default_value = 0.4
        b.inputs['Specular IOR Level'].default_value = 0.15
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
    elif emit:
        b.inputs['Emission Color'].default_value = (*srgb(emit), 1)
        b.inputs['Emission Strength'].default_value = strength
    return m


M = {
    'grafit': mat('grafit', (0.17, 0.17, 0.18), metal=1.0, rough=0.32),
    'grafit_s': mat('grafit_s', (0.09, 0.09, 0.10), metal=0.9, rough=0.45),
    'billentyu': mat('billentyu', (0.035, 0.035, 0.04), rough=0.55),
    'keret': mat('keret', (0.01, 0.01, 0.012), rough=0.25, coat=1.0),
    'muszer_test': mat('muszer_test', (0.16, 0.17, 0.18), rough=0.55),
    'muszer_elo': mat('muszer_elo', (0.05, 0.055, 0.06), rough=0.4),
    'gomb': mat('gomb', (0.03, 0.03, 0.03), rough=0.35),
    'gomb_fem': mat('gomb_fem', (0.75, 0.75, 0.77), metal=1.0, rough=0.25),
    'bnc': mat('bnc', (0.85, 0.8, 0.65), metal=1.0, rough=0.2),
    'oszlop': mat('oszlop', (0.025, 0.026, 0.028), rough=0.35, coat=0.6),
    'gumi': mat('gumi', (0.02, 0.02, 0.02), rough=0.7),
    'fa': mat('fa', (0.035, 0.024, 0.016), rough=0.6),
    'jegyzet': mat('jegyzet', (0.22, 0.12, 0.06), rough=0.65),
    'lap_szel': mat('lap_szel', (0.75, 0.70, 0.60), rough=0.9),
    'pcb': mat('pcb', (0.03, 0.06, 0.07), rough=0.4, coat=0.8),
    'pad': mat('pad', (0.9, 0.75, 0.4), metal=1.0, rough=0.25),
    'chip': mat('chip', (0.02, 0.02, 0.02), rough=0.5),
    'arany_fény': mat('arany_feny', emit=ARANY, strength=1.1),
    'cian_fény': mat('cian_feny', emit=CIAN, strength=1.1),
    'led_a': mat('led_a', emit=ARANY, strength=40.0),
    'led_c': mat('led_c', emit=CIAN, strength=8.0),
    'led_z': mat('led_z', emit=(0.48, 0.85, 0.69), strength=3.0),
    'jelveny': mat('jelveny', (0.85, 0.62, 0.25), metal=1.0, rough=0.3),
}
M['kepernyo'] = mat('kepernyo', img=args.kepernyo, strength=0.9)
M['muszer_kep'] = mat('muszer_kep', img=args.muszer, strength=1.8)
M['oszlop_kep'] = mat('oszlop_kep', img=args.oszlop, strength=1.6)

# cutting mat: texture image (dots) mixed into a dark rubber
alatet = mat('alatet', (0.03, 0.035, 0.033), rough=0.85)
nt = alatet.node_tree
t = nt.nodes.new('ShaderNodeTexImage')
t.image = bpy.data.images.load(args.alatet)
nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
M['alatet'] = alatet


# ---------------------------------------------------------------- helpers
def kocka(name, size, loc, m, bevel=0.0, seg=3, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = size
    bpy.ops.object.transform_apply(scale=True)
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = seg
        b.limit_method = 'ANGLE'
        bpy.ops.object.shade_smooth()
        o.data.shade_smooth()
        w = o.modifiers.new('wn', 'WEIGHTED_NORMAL')
        w.keep_sharp = True
    o.data.materials.append(m)
    return o


def henger(name, r, h, loc, m, rot=(0, 0, 0), v=48, bevel=0.0):
    bpy.ops.mesh.primitive_cylinder_add(radius=r, depth=h, location=loc, rotation=rot, vertices=v)
    o = bpy.context.object
    o.name = name
    if bevel:
        b = o.modifiers.new('bevel', 'BEVEL')
        b.width = bevel
        b.segments = 2
        b.limit_method = 'ANGLE'
    bpy.ops.object.shade_smooth()
    o.data.materials.append(m)
    return o


def sik(name, w, h, loc, rot, m):
    bpy.ops.mesh.primitive_plane_add(size=1, location=loc, rotation=rot)
    o = bpy.context.object
    o.name = name
    o.scale = (w, h, 1)
    bpy.ops.object.transform_apply(scale=True)
    o.data.materials.append(m)
    return o


def szulo(gyerekek, nev, loc=(0, 0, 0), rot=(0, 0, 0)):
    bpy.ops.object.empty_add(location=(0, 0, 0))
    e = bpy.context.object
    e.name = nev
    for g in gyerekek:
        g.parent = e
    e.location = loc
    e.rotation_euler = rot
    return e


def gyujtemeny(nev):
    c = bpy.data.collections.new(nev)
    scene.collection.children.link(c)
    return c


def athelyez(objs, c):
    for o in objs:
        for old in list(o.users_collection):
            old.objects.unlink(o)
        c.objects.link(o)


# ---------------------------------------------------------------- desk and mat
asztal = kocka('asztal', (4.2, 3.2, 0.05), (0, 0.6, -0.025), M['fa'], bevel=0.004)
mat_o = sik('alatet', 2.2, 0.95, (0, 0.05, 0.0012), (0, 0, 0), M['alatet'])
mat_o.data.uv_layers.new()
asztal_tagok = [asztal, mat_o]

# ---------------------------------------------------------------- laptop (the Weboldal door)
L = []
W, D = 0.34, 0.235
L.append(kocka('l_also', (W, D, 0.011), (0, 0, 0.0055), M['grafit'], bevel=0.004, seg=4))
# keyboard well and keys
L.append(kocka('l_mely', (W * 0.86, D * 0.44, 0.0012), (0, 0.035, 0.0108), M['grafit_s'], bevel=0.0006))
kx, ky = 14, 5
kw = W * 0.84 / kx
for j in range(ky):
    for i in range(kx):
        if j == 4 and 3 < i < 10:
            continue
        x = -W * 0.42 + kw * (i + 0.5)
        y = 0.035 + D * 0.2 - j * (D * 0.4 / ky) - D * 0.04
        L.append(kocka(f'l_b{j}_{i}', (kw * 0.86, D * 0.4 / ky * 0.84, 0.0018), (x, y, 0.0118), M['billentyu'], bevel=0.0007, seg=2))
L.append(kocka('l_space', (kw * 5.6, D * 0.4 / ky * 0.84, 0.0018), (0, 0.035 + D * 0.2 - 4 * (D * 0.4 / ky) - D * 0.04, 0.0118), M['billentyu'], bevel=0.0007, seg=2))
L.append(kocka('l_trackpad', (W * 0.36, D * 0.26, 0.0004), (0, -D * 0.3, 0.0112), M['grafit_s'], bevel=0.003, seg=4))
# hinge and lid (opened 108 deg)
L.append(henger('l_zsanér', 0.005, W * 0.9, (0, D / 2 - 0.004, 0.011), M['grafit_s'], rot=(0, math.radians(90), 0)))
fedel = [
    kocka('l_fedel', (W, 0.007, D), (0, 0, D / 2), M['grafit'], bevel=0.004, seg=4),
    kocka('l_keret', (W * 0.985, 0.0012, D * 0.975), (0, -0.0039, D / 2), M['keret'], bevel=0.003),
    sik('l_kepernyo', W * 0.93, D * 0.885, (0, -0.0047, D / 2 + 0.002), (math.radians(90), 0, 0), M['kepernyo']),
]
L += fedel
fed = szulo(fedel, 'laptop_fedel', loc=(0, D / 2 - 0.004, 0.011), rot=(math.radians(-18), 0, 0))
L.append(fed)
for o in L:
    if o.name.startswith('l_kepernyo'):
        uv = o.data.uv_layers.active
laptop = szulo([o for o in L if o.parent is None], 'laptop', loc=(-0.47, 0.0, 0.0), rot=(0, 0, math.radians(12)))

# ---------------------------------------------------------------- bench instrument (the Mérnöki door)
I = []
IW, ID, IH = 0.36, 0.22, 0.17
I.append(kocka('m_test', (IW, ID, IH), (0, 0, IH / 2 + 0.012), M['muszer_test'], bevel=0.008, seg=4))
I.append(kocka('m_elo', (IW * 0.96, 0.006, IH * 0.9), (0, -ID / 2 - 0.001, IH / 2 + 0.012), M['muszer_elo'], bevel=0.003))
I.append(sik('m_kepernyo', IW * 0.55, IH * 0.62, (-IW * 0.17, -ID / 2 - 0.0062, IH * 0.56 + 0.012), (math.radians(90), 0, 0), M['muszer_kep']))
I.append(kocka('m_kep_keret', (IW * 0.58, 0.002, IH * 0.67), (-IW * 0.17, -ID / 2 - 0.0045, IH * 0.56 + 0.012), M['keret'], bevel=0.002))
for r_i, (x, z) in enumerate([(0.105, 0.135), (0.15, 0.135), (0.105, 0.095), (0.15, 0.095)]):
    I.append(henger(f'm_gomb{r_i}', 0.013, 0.014, (x, -ID / 2 - 0.01, z), M['gomb'], rot=(math.radians(90), 0, 0), bevel=0.002))
    I.append(kocka(f'm_jel{r_i}', (0.0018, 0.002, 0.008), (x, -ID / 2 - 0.0175, z + 0.006), M['gomb_fem']))
for k in range(5):
    I.append(kocka(f'm_btn{k}', (0.014, 0.006, 0.008), (-IW * 0.41 + k * 0.032, -ID / 2 - 0.006, 0.03), M['gomb'], bevel=0.0015))
for k, x in enumerate([0.085, 0.125, 0.165]):
    I.append(henger(f'm_bnc{k}', 0.007, 0.016, (x, -ID / 2 - 0.01, 0.04), M['bnc'], rot=(math.radians(90), 0, 0)))
    I.append(henger(f'm_bnc_b{k}', 0.0035, 0.018, (x, -ID / 2 - 0.011, 0.04), M['gumi'], rot=(math.radians(90), 0, 0)))
I.append(kocka('m_led', (0.004, 0.002, 0.004), (0.17, -ID / 2 - 0.005, 0.165), M['led_c']))
for sx in (-1, 1):
    for sy in (-1, 1):
        I.append(kocka('m_lab', (0.03, 0.02, 0.012), (sx * IW * 0.4, sy * ID * 0.38, 0.006), M['gumi'], bevel=0.003))
# carry handle
bpy.ops.mesh.primitive_torus_add(major_radius=0.1, minor_radius=0.006, location=(0, 0, IH + 0.012), rotation=(math.radians(90), 0, 0))
fogo = bpy.context.object
fogo.scale = (1.3, 0.18, 1)
fogo.data.materials.append(M['grafit_s'])
bpy.ops.object.shade_smooth()
bm = bmesh.new()
bm.from_mesh(fogo.data)
bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < 0], context='VERTS')
bm.to_mesh(fogo.data)
fogo.location = (0, 0.02, IH + 0.01)
fogo.rotation_euler = (math.radians(-60), 0, 0)
I.append(fogo)
muszer = szulo(I, 'muszer', loc=(0.5, 0.08, 0.0), rot=(0, 0, math.radians(-12)))

# a bare board with a probe in front of the instrument
P = []
P.append(kocka('p_lap', (0.16, 0.1, 0.0016), (0, 0, 0.004), M['pcb'], bevel=0.0006))
for k in range(6):
    P.append(kocka(f'p_pad{k}', (0.006, 0.01, 0.0004), (-0.06 + k * 0.012, 0.035, 0.0051), M['pad']))
P.append(kocka('p_chip', (0.03, 0.03, 0.003), (-0.02, -0.005, 0.0062), M['chip'], bevel=0.0008))
P.append(kocka('p_chip2', (0.018, 0.012, 0.0025), (0.035, -0.02, 0.0059), M['chip'], bevel=0.0006))
P.append(kocka('p_led', (0.003, 0.002, 0.0015), (0.06, 0.035, 0.0055), M['led_c']))
for sx in (-1, 1):
    for sy in (-1, 1):
        P.append(henger('p_lyuk', 0.003, 0.0018, (sx * 0.072, sy * 0.042, 0.0042), M['pad'], v=16))
panel = szulo(P, 'panel', loc=(0.36, -0.24, 0.0), rot=(0, 0, math.radians(8)))

# ---------------------------------------------------------------- charging post (the Egyedi door), a desk-scale model
O = []
OH = 0.3
O.append(kocka('o_test', (0.085, 0.06, OH), (0, 0, OH / 2 + 0.008), M['oszlop'], bevel=0.008, seg=5))
O.append(kocka('o_talp', (0.13, 0.1, 0.008), (0, 0, 0.004), M['grafit_s'], bevel=0.003))
O.append(sik('o_kijelzo', 0.064, 0.11, (0, -0.0302, OH * 0.66), (math.radians(90), 0, 0), M['oszlop_kep']))
O.append(kocka('o_csik', (0.004, 0.002, OH * 0.82), (-0.036, -0.0301, OH * 0.47), M['led_z']))
O.append(henger('o_aljzat', 0.011, 0.01, (0, -0.032, OH * 0.28), M['gumi'], rot=(math.radians(90), 0, 0), bevel=0.002))
O.append(kocka('o_teto', (0.087, 0.062, 0.004), (0, 0, OH + 0.009), M['led_z'], bevel=0.002))
oszlop = szulo(O, 'oszlop', loc=(0.02, 0.2, 0.0), rot=(0, 0, math.radians(-4)))

# ---------------------------------------------------------------- the "Rólam" notebook with a pencil
N = []
N.append(kocka('n_lapok', (0.145, 0.205, 0.012), (0, 0, 0.0075), M['lap_szel'], bevel=0.001))
N.append(kocka('n_borito', (0.15, 0.21, 0.0016), (0, 0, 0.0145), M['jegyzet'], bevel=0.0012))
N.append(kocka('n_hat', (0.15, 0.21, 0.0016), (0, 0, 0.0008), M['jegyzet'], bevel=0.0012))
N.append(kocka('n_gumi', (0.006, 0.212, 0.0158), (0.055, 0, 0.0076), M['gumi']))
N.append(kocka('n_jel', (0.03, 0.012, 0.0004), (-0.02, 0.05, 0.0155), M['jelveny']))
N.append(henger('n_ceruza', 0.0035, 0.17, (0.0, -0.13, 0.0035), M['jelveny'], rot=(0, math.radians(90), math.radians(8)), v=6))
jegyzet = szulo(N, 'jegyzet', loc=(-0.6, -0.33, 0.0), rot=(0, 0, math.radians(-28)))


# ---------------------------------------------------------------- cables with a glowing signal
def kabel(nev, pontok, m, vastag=0.0032):
    cu = bpy.data.curves.new(nev, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = vastag
    cu.bevel_resolution = 4
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pontok) - 1)
    for bp, p in zip(sp.bezier_points, pontok):
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new(nev, cu)
    scene.collection.objects.link(o)
    o.data.materials.append(m)
    return o


k1 = kabel('kabel1', [(-0.3, 0.1, 0.004), (-0.2, -0.06, 0.003), (-0.08, 0.05, 0.003), (-0.01, 0.17, 0.02)], M['gumi'])
k2 = kabel('kabel2', [(0.05, 0.17, 0.02), (0.14, 0.0, 0.003), (0.26, -0.03, 0.003), (0.34, 0.03, 0.03)], M['gumi'])
f1 = kabel('jel1', [(-0.2, -0.06, 0.0035), (-0.14, -0.03, 0.0035), (-0.08, 0.05, 0.0035)], M['arany_fény'], vastag=0.0036)
f2 = kabel('jel2', [(0.14, 0.0, 0.0035), (0.2, -0.025, 0.0035), (0.26, -0.03, 0.0035)], M['cian_fény'], vastag=0.0036)

# ---------------------------------------------------------------- light and world
world = bpy.data.worlds.new('ej')
scene.world = world
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (*srgb((0.018, 0.015, 0.012)), 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6


def fény(nev, tipus, loc, rot, energia, szin, meret=1.0):
    ld = bpy.data.lights.new(nev, tipus)
    ld.energy = energia
    ld.color = srgb(szin)
    if tipus == 'AREA':
        ld.size = meret
    if tipus == 'SPOT':
        ld.spot_size = math.radians(70)
        ld.spot_blend = 0.6
        ld.shadow_soft_size = meret
    o = bpy.data.objects.new(nev, ld)
    scene.collection.objects.link(o)
    o.location = loc
    o.rotation_euler = rot
    return o


fény('lampa', 'SPOT', (-0.9, -0.2, 1.1), (math.radians(20), math.radians(-25), 0), 160, (1.0, 0.78, 0.5), meret=0.12)
fény('hideg', 'AREA', (1.2, -0.9, 0.7), (math.radians(55), math.radians(35), math.radians(30)), 35, (0.6, 0.85, 1.0), meret=0.6)
fény('perem', 'AREA', (0.0, 1.4, 0.9), (math.radians(-60), 0, 0), 6, (0.9, 0.85, 0.8), meret=1.5)

# ---------------------------------------------------------------- camera
cam_d = bpy.data.cameras.new('kam')
cam_d.lens = 50
cam_d.dof.use_dof = True
cam_d.dof.aperture_fstop = 2.8
cam = bpy.data.objects.new('kam', cam_d)
scene.collection.objects.link(cam)
scene.camera = cam
if args.kamera == 'asztal':
    cam.location = (0.0, -1.9, 1.0)
    cel = Vector((0.0, 0.02, 0.07))
    cam_d.lens = 42
elif args.kamera == 'laptop':
    cam.location = (-0.7, -0.62, 0.33)
    cel = Vector((-0.47, 0.06, 0.1))
    cam_d.lens = 45
else:
    cam.location = (0.62, -0.75, 0.32)
    cel = Vector((0.66, 0.08, 0.1))
    cam_d.lens = 45
cam.rotation_euler = (cel - cam.location).to_track_quat('-Z', 'Y').to_euler()
fokusz = bpy.data.objects.new('fokusz', None)
scene.collection.objects.link(fokusz)
fokusz.location = cel
cam_d.dof.focus_object = fokusz

# ---------------------------------------------------------------- look: brand lines (Freestyle) by part
if args.kinezet == 'marka':
    scene.render.use_freestyle = True
    scene.render.line_thickness_mode = 'ABSOLUTE'
    scene.render.line_thickness = 1.3
    vl = scene.view_layers[0]
    vl.use_freestyle = True
    fs = vl.freestyle_settings
    fs.crease_angle = math.radians(140)
    for ls in list(fs.linesets):
        fs.linesets.remove(ls)
    reszek = {
        'web': ([laptop], ARANY),
        'mernoki': ([muszer, panel], CIAN),
        'egyedi': ([oszlop], ((ARANY[0] + CIAN[0]) / 2, (ARANY[1] + CIAN[1]) / 2, (ARANY[2] + CIAN[2]) / 2)),
        'rolam': ([jegyzet], (0.95, 0.92, 0.86)),
    }
    for nev, (gyokerek, szin) in reszek.items():
        c = gyujtemeny('fs_' + nev)
        objs = []
        for g in gyokerek:
            objs += [g] + list(g.children_recursive)
        for o in objs:
            if o.type in ('MESH', 'CURVE'):
                c.objects.link(o)
        ls = fs.linesets.new(nev)
        ls.select_by_collection = True
        ls.collection = c
        ls.select_by_visibility = True
        ls.select_silhouette = True
        ls.select_border = True
        ls.select_crease = True
        ls.linestyle.color = srgb(szin)
        ls.linestyle.thickness = 1.6 if nev != 'rolam' else 1.1
        ls.linestyle.alpha = 0.95

# ---------------------------------------------------------------- render
scene.render.engine = 'CYCLES'
scene.cycles.device = 'CPU'
scene.cycles.samples = args.minta
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 6
w, h = (int(x) for x in args.meret.split('x'))
scene.render.resolution_x = w
scene.render.resolution_y = h
scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Khronos PBR Neutral'
scene.render.filepath = args.ki
scene.render.image_settings.file_format = 'PNG'
if args.elrendezes == 'rajz':
    # The Rajzlap layout (pillar behind, laptop front-left, instrument front-right, the board in front), as in the web scene; no notebook, desk or cables (three.js draws the cables).
    for nev, (x, y, fok) in {'laptop': (-0.24, -0.12, 18), 'oszlop': (0.02, 0.42, -10), 'muszer': (0.42, 0.0, -24), 'panel': (0.14, -0.3, -12)}.items():
        o = bpy.data.objects[nev]
        o.location = (x, y, 0)
        o.rotation_euler = (0, 0, math.radians(fok))
    for nev in ['jegyzet']:
        for o in [bpy.data.objects[nev]] + list(bpy.data.objects[nev].children_recursive):
            bpy.data.objects.remove(o, do_unlink=True)
    for nev in ['asztal', 'alatet', 'kabel1', 'kabel2', 'jel1', 'jel2', 'o_teto']:
        if nev in bpy.data.objects:
            bpy.data.objects.remove(bpy.data.objects[nev], do_unlink=True)
if args.glb:
    for o in scene.objects:
        o.select_set(o.type in ('MESH', 'CURVE', 'EMPTY') and o.name not in ('fokusz',))
    bpy.ops.export_scene.gltf(filepath=args.glb, export_format='GLB', use_selection=True, export_apply=True, export_yup=True, export_extras=True, export_image_format='WEBP', export_image_quality=82)
    print('GLB', args.glb)
    sys.exit(0)
if args.blend:
    bpy.ops.wm.save_as_mainfile(filepath=args.blend)
bpy.ops.render.render(write_still=True)
print('KESZ', args.ki)
