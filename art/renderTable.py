"""Render a table's hardware from its layout.json, the same file the game's physics reads.

Run headless with Blender 5.x:
    blender -b -P art/renderTable.py -- --table abyssalLighthouse [--samples 64]

It builds the table's solid parts in 3D (steel rails and lane guides, rubber posts, slingshot
plastics, ramp pockets, pop bumpers, scoop rims, the shooter-lane gate) at their exact layout
positions, lights them, and renders them from an orthographic camera straight above, onto a
shadow catcher, so the image is the hardware and its shadows on a transparent background:
    game/assets/<table>/hardware.webp  (700 x 1400, 1.4 px per table unit)
A second pass renders the clear plastic ramps alone (drawn above the balls in the game):
    game/assets/<table>/ramps.webp
Everything is built from primitives and procedural materials; nothing is downloaded.
"""
import bpy
import json
import math
import os
import sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
TABLES = os.path.join(ROOT, 'game', 'tables')
S = 0.001          # one table unit is one millimetre
RES = 1.4          # pixels per table unit, as the game's perspectiveTable.js RES


def arg(name, default=None):
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return argv[argv.index('--' + name) + 1] if '--' + name in argv else default


def load_layout(table_id):
    with open(os.path.join(TABLES, table_id, 'layout.json'), encoding='utf8') as f:
        own = json.load(f)
    if own.get('include'):
        with open(os.path.join(TABLES, own['include'] + '.json'), encoding='utf8') as f:
            base = json.load(f)
        merged = dict(base)
        merged.update(own)
        for k, v in base.items():
            if isinstance(v, list) and isinstance(own.get(k), list):
                merged[k] = v + own[k]
        return merged
    return own


def hex_rgb(h):
    h = h.lstrip('#')
    srgb = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4 for c in srgb) + (1.0,)


def P(x, y, z=0.0):
    return Vector((x * S, -y * S, z * S))


def wall_points(w):
    if 'pts' in w:
        return w['pts']
    cx, cy, r, a0, a1 = w['arc']
    n = w.get('seg', 16)
    return [[cx + math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r,
             cy + math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r] for i in range(n + 1)]


# ---------------------------------------------------------------- materials

def principled(name, color, metallic=0.0, rough=0.4, transmission=0.0, emission=None, strength=0.0, alpha=1.0, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['Alpha'].default_value = alpha
    b.inputs['Coat Weight'].default_value = coat
    if emission:
        b.inputs['Emission Color'].default_value = emission
        b.inputs['Emission Strength'].default_value = strength
    return m


def shadow_only(name, alpha):
    """A see-through stand-in: casts a soft shadow where the clear ramp will be, not seen itself."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    mix = nt.nodes.new('ShaderNodeMixShader')
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    di = nt.nodes.new('ShaderNodeBsdfDiffuse')
    mix.inputs[0].default_value = alpha
    nt.links.new(tr.outputs[0], mix.inputs[1])
    nt.links.new(di.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    return m


# ---------------------------------------------------------------- builders

def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def tube(name, pts, radius, mat, z=None, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius * S
    cu.bevel_resolution = 4
    cu.use_fill_caps = True
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        zz = p[2] if len(p) > 2 else (radius if z is None else z)
        v = P(p[0], p[1], zz)
        sp.points[i].co = (v.x, v.y, v.z, 1)
    sp.use_cyclic_u = closed
    ob = bpy.data.objects.new(name, cu)
    ob.data.materials.append(mat)
    return link(ob)


def cylinder(name, x, y, r, h, mat, z0=0.0, verts=48):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r * S, depth=h * S, location=P(x, y, z0 + h / 2))
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def torus(name, x, y, major, minor, z, mat):
    bpy.ops.mesh.primitive_torus_add(major_radius=major * S, minor_radius=minor * S, location=P(x, y, z),
                                     major_segments=48, minor_segments=12)
    ob = bpy.context.active_object
    ob.name = name
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def dome(name, x, y, r, z, mat, squash=0.45):
    bpy.ops.mesh.primitive_uv_sphere_add(radius=r * S, location=P(x, y, z), segments=48, ring_count=24)
    ob = bpy.context.active_object
    ob.name = name
    ob.scale.z = squash
    ob.data.materials.append(mat)
    bpy.ops.object.shade_smooth()
    return ob


def prism(name, pts, h, mat, z0=0.0, bevel=1.5):
    me = bpy.data.meshes.new(name)
    n = len(pts)
    verts = [P(x, y, z0) for x, y in pts] + [P(x, y, z0 + h) for x, y in pts]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    link(ob)
    if bevel:
        mod = ob.modifiers.new('bevel', 'BEVEL')
        mod.width = bevel * S
        mod.segments = 3
    return ob


def strip_wall(name, pts, thick, h, mat):
    """A vertical plastic or steel wall along a polyline."""
    obs = []
    for i in range(len(pts) - 1):
        a = Vector(pts[i])
        b = Vector(pts[i + 1])
        d = (b - a).normalized()
        nrm = Vector((-d.y, d.x)) * (thick / 2)
        quad = [a + nrm, b + nrm, b - nrm, a - nrm]
        obs.append(prism(f'{name}{i}', [(q.x, q.y) for q in quad], h, mat, bevel=0.6))
    return obs


# ---------------------------------------------------------------- the ramp track

def smooth_path(path, step=6.0):
    """Resample a ramp's path (x, y, z) at even spacing with a light Chaikin smoothing."""
    pts = [Vector(p) for p in path]
    for _ in range(2):
        out = [pts[0]]
        for i in range(len(pts) - 1):
            out.append(pts[i] * 0.75 + pts[i + 1] * 0.25)
            out.append(pts[i] * 0.25 + pts[i + 1] * 0.75)
        out.append(pts[-1])
        pts = out
    res = [pts[0]]
    for i in range(1, len(pts)):
        a, b = res[-1], pts[i]
        dist = (b - a).length
        while dist >= step:
            a = a + (b - a).normalized() * step
            res.append(a)
            dist = (b - a).length
    res.append(pts[-1])
    return res


def ramp_mesh(name, path, mat, half=15.0, wall=14.0, lift=0.35, height=1.6):
    """A U-shaped clear track following the ramp, drawn with the game's own lift (y - z*lift)."""
    pts = smooth_path(path)
    me = bpy.data.meshes.new(name)
    verts, faces = [], []
    for i, p in enumerate(pts):
        q = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
        t = Vector((q.x, q.y)).normalized()
        n = Vector((-t.y, t.x))
        w = half * (1 + p.z / 140)
        cx, cy = p.x, p.y - p.z * lift
        zf = 6 + p.z * height
        for side, up in ((1, 1), (1, 0), (-1, 0), (-1, 1)):
            verts.append(P(cx + n.x * w * side, cy + n.y * w * side, zf + wall * up))
        if i:
            b = (i - 1) * 4
            c = i * 4
            for k in range(3):
                faces.append([b + k, b + k + 1, c + k + 1, c + k])
    me.from_pydata([tuple(v) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new(name, me)
    ob.data.materials.append(mat)
    link(ob)
    sol = ob.modifiers.new('thick', 'SOLIDIFY')
    sol.thickness = 2.2 * S
    for poly in ob.data.polygons:
        poly.use_smooth = True
    rails = []
    for side in (1, -1):
        rp = []
        for i, p in enumerate(pts):
            q = pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]
            t = Vector((q.x, q.y)).normalized()
            n = Vector((-t.y, t.x))
            w = half * (1 + p.z / 140)
            rp.append((p.x + n.x * w * side, p.y - p.z * lift + n.y * w * side, 6 + p.z * height + wall))
        rails.append(rp)
    return ob, rails


# ---------------------------------------------------------------- scene

def setup_scene(samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences
        for kind in ('OPTIX', 'CUDA'):
            try:
                prefs.compute_device_type = kind
                prefs.get_devices()
                if any(d.type == kind for d in prefs.devices):
                    for d in prefs.devices:
                        d.use = d.type == kind
                    sc.cycles.device = 'GPU'
                    break
            except TypeError:
                continue
    except Exception as e:  # CPU is fine, only slower
        print('GPU setup skipped:', e)
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x = int(500 * RES)
    sc.render.resolution_y = int(1000 * RES)
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = True
    sc.cycles.film_transparent_glass = True
    sc.view_settings.view_transform = 'Standard'
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.image_settings.quality = 88

    cam_data = bpy.data.cameras.new('cam')
    cam_data.type = 'ORTHO'
    cam_data.ortho_scale = 1.0
    cam = bpy.data.objects.new('cam', cam_data)
    cam.location = (0.25, -0.5, 2.0)
    link(cam)
    sc.camera = cam

    world = bpy.data.worlds.new('world')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    sky = world.node_tree.nodes.new('ShaderNodeTexGradient')
    ramp = world.node_tree.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = (0.05, 0.05, 0.06, 1)
    ramp.color_ramp.elements[1].color = (0.9, 0.85, 0.75, 1)
    coord = world.node_tree.nodes.new('ShaderNodeTexCoord')
    world.node_tree.links.new(coord.outputs['Generated'], sky.inputs[0])
    world.node_tree.links.new(sky.outputs[0], ramp.inputs[0])
    world.node_tree.links.new(ramp.outputs[0], bg.inputs[0])
    bg.inputs[1].default_value = 0.45
    sc.world = world

    def area(name, loc, size, energy, color):
        ld = bpy.data.lights.new(name, 'AREA')
        ld.size = size
        ld.energy = energy
        ld.color = color
        ob = bpy.data.objects.new(name, ld)
        ob.location = loc
        link(ob)
        direction = Vector((0.25, -0.5, 0)) - Vector(loc)
        ob.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return ob

    area('key', (0.02, 0.05, 0.75), 0.5, 95, (1.0, 0.93, 0.82))
    area('fill', (0.55, -1.05, 0.6), 0.6, 35, (0.8, 0.88, 1.0))

    bpy.ops.mesh.primitive_plane_add(size=1, location=(0.25, -0.5, 0))
    catcher = bpy.context.active_object
    catcher.scale = (0.5, 1.0, 1)
    catcher.is_shadow_catcher = True
    return sc


def build(layout, hw, ramps_visible):
    steel = principled('steel', hex_rgb(hw.get('rail', '#c8d0d6')), metallic=1.0, rough=0.22)
    wood_rail = principled('woodRail', hex_rgb(hw.get('railWood', '#7a5634')), metallic=0.0, rough=0.45, coat=0.6)
    rubber = principled('rubber', hex_rgb(hw.get('rubber', '#202020')), rough=0.55)
    post_metal = principled('postMetal', (0.85, 0.86, 0.88, 1), metallic=1.0, rough=0.15)
    plastic = principled('plastic', hex_rgb(hw.get('plastic', '#1f8aa1')), rough=0.12, transmission=0.55, coat=1.0,
                         emission=hex_rgb(hw.get('plastic', '#1f8aa1')), strength=0.35)
    bumper_body = principled('bumperBody', hex_rgb(hw.get('bumperBody', '#13697d')), rough=0.25, coat=1.0)
    cap_rgb = hex_rgb(hw.get('bumperCap', '#ffd27a'))
    bumper_cap = principled('bumperCap', tuple(c * 0.55 for c in cap_rgb[:3]) + (1.0,), rough=0.3, coat=1.0)
    bumper_base = principled('bumperBase', (0.02, 0.02, 0.02, 1), rough=0.4)
    pocket = principled('pocket', hex_rgb(hw.get('pocket', '#d0d8de')), metallic=1.0, rough=0.3)

    for w in layout.get('walls', []):
        if w.get('id') == 'plungerFloor':
            continue
        pts = wall_points(w)
        r = w.get('r', 4)
        if w.get('mat') == 'plastic':
            strip_wall(w.get('id', 'wall'), pts, r * 1.6, 22, pocket)
        elif w.get('mat') == 'rubber':
            strip_wall(w.get('id', 'wall'), pts, r * 1.2, 12, post_metal)
            tube(w.get('id', 'wall') + 'Rubber', pts, r * 0.9, rubber, z=10)
        elif w.get('mat') == 'wood':
            tube(w.get('id', 'wall'), pts, r * 1.2, wood_rail)
        else:
            tube(w.get('id', 'wall'), pts, r * 0.8, steel, z=r * 0.8)
            tube(w.get('id', 'wall') + 'Top', pts, r * 0.65, steel, z=r * 2.6)
    for g in layout.get('oneWay', []):
        tube('gate', [g['a'], g['b']], 1.6, steel, z=12)

    def rubber_post(x, y, r):
        cylinder('post', x, y, max(2.5, r * 0.5), 26, post_metal)
        torus('postRubber', x, y, r, 2.6, 10, rubber)
        dome('postNut', x, y, max(2.6, r * 0.55), 26, post_metal, squash=0.6)

    for p in layout.get('posts', []):
        rubber_post(p['x'], p['y'], p['r'])

    for s in layout.get('slings', []):
        a, b, c = s['a'], s['b'], s['c']
        cen = [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3]
        shrink = [[cen[0] + (p[0] - cen[0]) * 0.86, cen[1] + (p[1] - cen[1]) * 0.86] for p in (a, b, c)]
        prism('slingPlastic', shrink, 6, plastic, z0=24, bevel=2.0)
        tube('slingRubber', [a, c], 4.2, rubber, z=10)
        tube('slingRubberBack', [a, b, c], 3.0, rubber, z=10)
        for p in (a, b, c):
            rubber_post(p[0], p[1], 6)

    for bmp in layout.get('bumpers', []):
        x, y, r = bmp['x'], bmp['y'], bmp['r']
        cylinder('bumperBase', x, y, r + 2.5, 3, bumper_base)
        cylinder('bumperSkirt', x, y, r - 1.5, 16, bumper_body, z0=3)
        torus('bumperRing', x, y, r - 4, 1.6, 21, post_metal)
        cylinder('bumperCap', x, y, r * 0.72, 6, bumper_cap, z0=19)
        dome('bumperDome', x, y, r * 0.7, 25, bumper_cap, squash=0.35)

    for sc_ in layout.get('scoops', []):
        torus('scoopRim', sc_['x'], sc_['y'], sc_['r'] + 2, 2.2, 2.5, steel)

    # Chrome trim round the round inserts, as the playfield's lamp holes have.
    chrome = principled('chrome', (0.9, 0.9, 0.92, 1), metallic=1.0, rough=0.12)
    for ins in layout.get('inserts', []):
        if ins.get('kind') == 'round':
            torus('insertRing', ins['x'], ins['y'], ins['size'] + 1.6, 1.0, 0.8, chrome)
        elif ins.get('kind') == 'ladder':
            for i in range(13):
                a = -math.pi / 2 + i / 13 * math.tau
                torus('ladderRing', ins['x'] + math.cos(a) * ins['size'], ins['y'] + math.sin(a) * ins['size'], 8.2, 0.9, 0.8, chrome)

    ramp_mat = {}
    shadow_mat = shadow_only('rampShadow', 0.32)
    for rp in layout.get('ramps', []):
        col = hex_rgb(rp.get('color', '#9fe8ff'))
        m = principled('ramp_' + rp['id'], col, rough=0.03, transmission=1.0, coat=0.6, alpha=0.16, emission=col, strength=0.4)
        ramp_mat[rp['id']] = m
        ob, rails = ramp_mesh('ramp_' + rp['id'], rp['path'], m if ramps_visible else shadow_mat)
        for k, rail in enumerate(rails):
            tob = tube(f'rampRail_{rp["id"]}{k}', rail, 1.8, steel)
            if not ramps_visible:
                tob.visible_camera = False
        if not ramps_visible:
            ob.visible_camera = False


def render(table_id, samples, which):
    layout = load_layout(table_id)
    hw = layout.get('hardware', {})
    out_dir = os.path.join(ROOT, 'game', 'assets', table_id)
    os.makedirs(out_dir, exist_ok=True)
    if which in ('hardware', 'both'):
        sc = setup_scene(samples)
        build(layout, hw, ramps_visible=False)
        sc.render.filepath = os.path.join(out_dir, 'hardware.webp')
        bpy.ops.render.render(write_still=True)
    if which in ('ramps', 'both'):
        sc = setup_scene(samples)
        build(layout, hw, ramps_visible=True)
        sc.render.film_transparent = True
        # Only the ramps (and their rails) are seen in this pass; every other part is held out.
        for ob in sc.objects:
            if ob.type in ('MESH', 'CURVE') and not ob.name.startswith('ramp') and ob.name != 'Plane':
                ob.visible_camera = False
                ob.visible_shadow = False
        for ob in sc.objects:
            if ob.name == 'Plane':
                ob.is_shadow_catcher = False
                ob.visible_camera = False
        sc.render.filepath = os.path.join(out_dir, 'ramps.webp')
        bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    render(arg('table', 'abyssalLighthouse'), int(arg('samples', '64')), arg('pass', 'both'))
