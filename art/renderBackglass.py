"""Render a table's backglass illustration: a small 3D scene built from primitives and
procedural materials (nothing downloaded), lit and rendered with Cycles.

    blender -b -P art/renderBackglass.py -- --table abyssalLighthouse [--samples 96]

Writes game/assets/<table>/backglass.webp at 380 x 720, the size of the backglass panel.
The game draws its title, plaque and lamp effects over it.
"""
import bpy
import math
import os
import random
import sys
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)


def arg(name, default=None):
    argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    return argv[argv.index('--' + name) + 1] if '--' + name in argv else default


def srgb(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (a,)


# ---------------------------------------------------------------- scene basics

def reset(samples, width=380, height=720):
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
    except Exception as e:
        print('GPU setup skipped:', e)
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.cycles.volume_step_rate = 4.0
    sc.render.resolution_x = width
    sc.render.resolution_y = height
    sc.render.resolution_percentage = 100
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Punchy'
    sc.render.image_settings.file_format = 'WEBP'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.quality = 90
    return sc


def link(ob):
    bpy.context.scene.collection.objects.link(ob)
    return ob


def camera(loc, target, lens=32):
    cd = bpy.data.cameras.new('cam')
    cd.lens = lens
    cam = link(bpy.data.objects.new('cam', cd))
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    bpy.context.scene.camera = cam
    return cam


def mat(name, color, metallic=0.0, rough=0.5, emission=None, strength=0.0, transmission=0.0, coat=0.0, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = color
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Roughness'].default_value = rough
    b.inputs['Transmission Weight'].default_value = transmission
    b.inputs['Coat Weight'].default_value = coat
    b.inputs['Alpha'].default_value = alpha
    if emission:
        b.inputs['Emission Color'].default_value = emission
        b.inputs['Emission Strength'].default_value = strength
    return m


def emit_mat(name, color, strength):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = color
    em.inputs[1].default_value = strength
    nt.links.new(em.outputs[0], out.inputs[0])
    return m


def noisy_mat(name, c1, c2, scale=6.0, rough=0.8, bump=0.4, metallic=0.0):
    """A mottled material (rock, stone, bark): two colours mixed by noise, with matching bump."""
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 8
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].color = c1
    ramp.color_ramp.elements[1].color = c2
    nt.links.new(noise.outputs['Fac'], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
    bm = nt.nodes.new('ShaderNodeBump')
    bm.inputs['Strength'].default_value = bump
    nt.links.new(noise.outputs['Fac'], bm.inputs['Height'])
    nt.links.new(bm.outputs['Normal'], b.inputs['Normal'])
    return m


def add(prim, name, material=None, smooth=True, **kw):
    getattr(bpy.ops.mesh, prim)(**kw)
    ob = bpy.context.active_object
    ob.name = name
    if material:
        ob.data.materials.append(material)
    if smooth:
        bpy.ops.object.shade_smooth()
    return ob


def displace(ob, strength, scale, subdiv=3):
    sub = ob.modifiers.new('sub', 'SUBSURF')
    sub.levels = subdiv
    sub.render_levels = subdiv
    tex = bpy.data.textures.new(ob.name + 'Noise', 'CLOUDS')
    tex.noise_scale = scale
    d = ob.modifiers.new('disp', 'DISPLACE')
    d.texture = tex
    d.strength = strength
    return ob


def tube(name, pts, radius, material, taper=None):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = radius
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER')
    sp.bezier_points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        bp = sp.bezier_points[i]
        bp.co = p
        bp.handle_left_type = bp.handle_right_type = 'AUTO'
    if taper is not None:
        for i, bp in enumerate(sp.bezier_points):
            bp.radius = taper[i]
    ob = link(bpy.data.objects.new(name, cu))
    ob.data.materials.append(material)
    return ob


def light(kind, name, loc, energy, color=(1, 1, 1), size=0.5, target=None, spot=None):
    ld = bpy.data.lights.new(name, kind)
    ld.energy = energy
    ld.color = color[:3]
    if kind == 'AREA':
        ld.size = size
    if kind in ('POINT', 'SPOT'):
        ld.shadow_soft_size = size
    if kind == 'SPOT' and spot:
        ld.spot_size = math.radians(spot)
        ld.spot_blend = 0.4
    ob = link(bpy.data.objects.new(name, ld))
    ob.location = loc
    if target is not None:
        ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    return ob


def night_sky(zenith, horizon, stars=1.0, nebula=None, strength=1.0):
    w = bpy.data.worlds.new('sky')
    w.use_nodes = True
    nt = w.node_tree
    bg = nt.nodes['Background']
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    grad = nt.nodes.new('ShaderNodeValToRGB')
    grad.color_ramp.elements[0].position = 0.0
    grad.color_ramp.elements[0].color = horizon
    grad.color_ramp.elements[1].position = 0.6
    grad.color_ramp.elements[1].color = zenith
    nt.links.new(sep.outputs['Z'], grad.inputs[0])
    vor = nt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = 420
    nt.links.new(coord.outputs['Generated'], vor.inputs['Vector'])
    star_ramp = nt.nodes.new('ShaderNodeValToRGB')
    star_ramp.color_ramp.elements[0].position = 0.0
    star_ramp.color_ramp.elements[0].color = (stars * 3, stars * 3, stars * 2.6, 1)
    star_ramp.color_ramp.elements[1].position = 0.085
    star_ramp.color_ramp.elements[1].color = (0, 0, 0, 1)
    nt.links.new(vor.outputs['Distance'], star_ramp.inputs[0])
    addc = nt.nodes.new('ShaderNodeMix')
    addc.data_type = 'RGBA'
    addc.blend_type = 'ADD'
    addc.inputs['Factor'].default_value = 1.0
    nt.links.new(grad.outputs[0], addc.inputs['A'])
    nt.links.new(star_ramp.outputs[0], addc.inputs['B'])
    last = addc.outputs['Result']
    if nebula:
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = 2.2
        n.inputs['Detail'].default_value = 10
        nt.links.new(coord.outputs['Generated'], n.inputs['Vector'])
        nr = nt.nodes.new('ShaderNodeValToRGB')
        nr.color_ramp.elements[0].position = 0.45
        nr.color_ramp.elements[0].color = (0, 0, 0, 1)
        nr.color_ramp.elements[1].position = 0.8
        nr.color_ramp.elements[1].color = nebula
        nt.links.new(n.outputs['Fac'], nr.inputs[0])
        add2 = nt.nodes.new('ShaderNodeMix')
        add2.data_type = 'RGBA'
        add2.blend_type = 'ADD'
        add2.inputs['Factor'].default_value = 1.0
        nt.links.new(last, add2.inputs['A'])
        nt.links.new(nr.outputs[0], add2.inputs['B'])
        last = add2.outputs['Result']
    nt.links.new(last, bg.inputs['Color'])
    bg.inputs['Strength'].default_value = strength
    bpy.context.scene.world = w
    return w


def haze(center, size, density, color=(0.8, 0.85, 1.0, 1)):
    """A box of thin scattering medium so lamps and beams show their light in the air."""
    m = bpy.data.materials.new('haze')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.remove(nt.nodes['Principled BSDF'])
    vol = nt.nodes.new('ShaderNodeVolumePrincipled')
    vol.inputs['Density'].default_value = density
    vol.inputs['Color'].default_value = color
    nt.links.new(vol.outputs[0], nt.nodes['Material Output'].inputs['Volume'])
    box = add('primitive_cube_add', 'haze', m, smooth=False, location=center)
    box.scale = size
    return box


# ---------------------------------------------------------------- ABYSSAL LIGHTHOUSE

def scene_lighthouse():
    random.seed(4)
    night_sky(srgb('#060c22'), srgb('#1d3c5c'), stars=1.2, strength=0.9)
    camera((0.4, -9.5, 1.5), (0.9, 6.0, 4.4), lens=30)

    # The sea: a real ocean surface with dark glossy water.
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
    sea = bpy.context.active_object
    sea.name = 'sea'
    oc = sea.modifiers.new('ocean', 'OCEAN')
    oc.geometry_mode = 'GENERATE'
    oc.size = 2.5
    oc.spatial_size = 60
    oc.resolution = 14
    oc.wave_scale = 2.6
    oc.choppiness = 1.4
    oc.wind_velocity = 14
    oc.random_seed = 7
    sea.data.materials.append(mat('water', srgb('#02141c'), rough=0.06, coat=1.0))
    bpy.ops.object.shade_smooth()

    # The reef and the lighthouse.
    rock = noisy_mat('rock', srgb('#0a0d10'), srgb('#2a3036'), scale=3, rough=0.9, bump=0.6)
    for i, (x, y, s) in enumerate([(2.6, 12, 2.6), (4.6, 12.8, 1.8), (0.4, 13.2, 1.9), (3.4, 10.6, 1.4), (1.3, 11.4, 1.2)]):
        r = add('primitive_ico_sphere_add', f'rock{i}', rock, subdivisions=3, radius=s, location=(x, y, -0.4 * s))
        r.scale = (1.4, 1.0, 0.75)
        displace(r, 0.55 * s, 0.6)
    tx, ty, z0 = 2.6, 12.0, 1.0
    cream = mat('cream', srgb('#f6ead2'), rough=0.5)
    rust = mat('rust', srgb('#c0442a'), rough=0.45)
    height = 7.2
    add('primitive_cone_add', 'tower', cream, vertices=64, radius1=1.05, radius2=0.66, depth=height,
        location=(tx, ty, z0 + height / 2))
    for k, (a, b) in enumerate([(0.18, 0.32), (0.5, 0.64), (0.82, 0.94)]):
        za, zb = z0 + a * height, z0 + b * height
        ra = 1.05 + (0.66 - 1.05) * a + 0.01
        rb = 1.05 + (0.66 - 1.05) * b + 0.01
        add('primitive_cone_add', f'band{k}', rust, vertices=64, radius1=ra, radius2=rb, depth=zb - za,
            location=(tx, ty, (za + zb) / 2))
    iron = mat('iron', srgb('#1c1c1c'), metallic=0.8, rough=0.4)
    top = z0 + height
    add('primitive_cylinder_add', 'gallery', iron, vertices=64, radius=0.98, depth=0.12, location=(tx, ty, top + 0.06))
    add('primitive_torus_add', 'rail', iron, major_radius=0.92, minor_radius=0.025, location=(tx, ty, top + 0.42))
    for i in range(20):
        a = i / 20 * math.tau
        add('primitive_cylinder_add', f'post{i}', iron, smooth=False, vertices=8, radius=0.02, depth=0.36,
            location=(tx + math.cos(a) * 0.92, ty + math.sin(a) * 0.92, top + 0.24))
    glass = bpy.data.materials.new('glass')
    glass.use_nodes = True
    gnt = glass.node_tree
    gnt.nodes.remove(gnt.nodes['Principled BSDF'])
    gb = gnt.nodes.new('ShaderNodeBsdfGlass')
    gb.inputs['Color'].default_value = (1, 0.95, 0.85, 1)
    gb.inputs['Roughness'].default_value = 0.05
    gnt.links.new(gb.outputs[0], gnt.nodes['Material Output'].inputs['Surface'])
    add('primitive_cylinder_add', 'lantern', glass, vertices=32, radius=0.52, depth=0.9, location=(tx, ty, top + 0.6))
    add('primitive_uv_sphere_add', 'lamp', emit_mat('lampGlow', srgb('#fff1c8'), 60), radius=0.24, location=(tx, ty, top + 0.6))
    roof = mat('roof', srgb('#5a1d12'), metallic=0.6, rough=0.35)
    add('primitive_cone_add', 'roof', roof, vertices=48, radius1=0.68, radius2=0.04, depth=0.7, location=(tx, ty, top + 1.4))
    add('primitive_uv_sphere_add', 'finial', roof, radius=0.08, location=(tx, ty, top + 1.8))
    light('POINT', 'lampLight', (tx, ty, top + 0.6), 900, srgb('#ffd9a0'), size=0.2)
    # The turning beam, shown by the haze.
    light('SPOT', 'beam', (tx, ty, top + 0.6), 250000, srgb('#ffe2b0'), size=0.05, target=(-22, 2, top + 2.5), spot=7)
    light('SPOT', 'beam2', (tx, ty, top + 0.6), 120000, srgb('#ffe2b0'), size=0.05, target=(18, 30, top + 4), spot=6)
    haze((0, 8, 7), (34, 22, 14), 0.0065)

    # The moon behind a veil of cloud.
    add('primitive_uv_sphere_add', 'moon', emit_mat('moonGlow', srgb('#e8f0ff'), 8), radius=3.2, location=(16, 70, 36))

    # The anglerfish surfacing in the foreground, jaws open, its lure lit.
    skin = noisy_mat('angler', srgb('#050b0e'), srgb('#183038'), scale=5, rough=0.32, bump=0.9)
    head = add('primitive_uv_sphere_add', 'anglerHead', skin, radius=1.0, location=(-1.6, 1.2, -0.75), segments=64, ring_count=32)
    head.scale = (3.0, 2.0, 1.55)
    displace(head, 0.1, 0.35, subdiv=2)
    maw = add('primitive_uv_sphere_add', 'maw', mat('maw', srgb('#120204'), rough=0.6), radius=1.0, location=(-1.6, 0.0, 0.05))
    maw.scale = (2.3, 0.6, 0.42)
    tooth = mat('tooth', srgb('#f4f1e6'), rough=0.25, coat=0.8)
    for row, (zt, flip, n) in enumerate([(0.42, 180, 14), (-0.28, 0, 12)]):
        for i in range(n):
            u = i / (n - 1)
            x = -3.75 + u * 4.3
            y = -0.25 - math.sin(u * math.pi) * 0.25
            h = 0.28 + 0.26 * math.sin(u * math.pi) + random.uniform(-0.05, 0.08)
            t = add('primitive_cone_add', f'tooth{row}_{i}', tooth, vertices=10, radius1=0.085, radius2=0.0, depth=h,
                    location=(x, y, zt - (h / 2 if flip else -h / 2) * 0.9))
            t.rotation_euler = (math.radians(flip + random.uniform(-10, 10)), math.radians(random.uniform(-8, 8)), 0)
    eye = emit_mat('eye', srgb('#ff7a2a'), 40)
    for ex in (-3.1, -0.4):
        add('primitive_uv_sphere_add', 'eye', eye, radius=0.2, location=(ex, 0.05, 0.62))
    dots = emit_mat('spots', srgb('#6ff0ff'), 18)
    for i in range(22):
        a = random.uniform(0.2, math.pi - 0.2)
        add('primitive_uv_sphere_add', 'spot', dots, radius=random.uniform(0.03, 0.06),
            location=(-1.6 + math.cos(a) * 2.9, 1.2 - math.sin(a) * 1.2 * random.uniform(0.6, 1.0), 0.15 + math.sin(a) * random.uniform(0.3, 1.0)))
    stalk = mat('stalk', srgb('#24464e'), rough=0.4)
    tube('lureStalk', [(-1.8, 1.0, 0.75), (-1.9, 0.2, 2.4), (-1.2, -0.6, 3.1), (-0.6, -1.0, 2.7)], 0.07, stalk, taper=[1.4, 1.0, 0.8, 0.6])
    add('primitive_uv_sphere_add', 'lure', emit_mat('lureGlow', srgb('#b8fff4'), 90), radius=0.24, location=(-0.55, -1.05, 2.42))
    light('POINT', 'lureLight', (-0.55, -1.3, 2.42), 380, srgb('#9ffff0'), size=0.25)
    light('AREA', 'rimDeep', (-1.6, 6.0, 1.5), 900, srgb('#3fd8ff'), size=4, target=(-1.6, 1.2, 0.2))
    light('AREA', 'moonFill', (-6, -4, 9), 700, srgb('#a8c0ff'), size=5, target=(2.6, 12, 5))


# ---------------------------------------------------------------- BRASS OBSERVATORY

def gear_mesh(name, radius, teeth, depth, material, location, rotation=(0, 0, 0)):
    me = bpy.data.meshes.new(name)
    verts = []
    n = teeth * 4
    for i in range(n):
        a = i / n * math.tau
        r = radius if (i % 4) in (1, 2) else radius * 0.84
        verts.append((math.cos(a) * r, math.sin(a) * r, -depth / 2))
    verts += [(x, y, depth / 2) for x, y, _ in verts]
    faces = [list(range(n))[::-1], list(range(n, 2 * n))]
    for i in range(n):
        j = (i + 1) % n
        faces.append([i, j, n + j, n + i])
    me.from_pydata(verts, [], faces)
    me.update()
    ob = link(bpy.data.objects.new(name, me))
    ob.data.materials.append(material)
    ob.location = location
    ob.rotation_euler = rotation
    bev = ob.modifiers.new('bev', 'BEVEL')
    bev.width = depth * 0.12
    bev.segments = 2
    hole = add('primitive_cylinder_add', name + 'Hub', material, vertices=32, radius=radius * 0.28, depth=depth * 1.4, location=location)
    hole.rotation_euler = rotation
    return ob


def scene_observatory():
    night_sky(srgb('#0a0626'), srgb('#3a1f5c'), stars=1.4, nebula=srgb('#5a2a8a'), strength=1.0)
    camera((0, -12, 3.0), (0.2, 6, 6.2), lens=30)
    ground = noisy_mat('mountain', srgb('#0c0818'), srgb('#241a38'), scale=2, rough=0.95, bump=0.8)
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 10, 0))
    mt = bpy.context.active_object
    mt.data.materials.append(ground)
    displace(mt, 3.0, 2.2, subdiv=6)
    # Peak under the observatory.
    peak = add('primitive_ico_sphere_add', 'peak', ground, subdivisions=4, radius=5, location=(0, 8, -2.2))
    peak.scale = (1.6, 1.2, 0.9)
    displace(peak, 0.7, 0.8)
    stone = noisy_mat('stone', srgb('#4a3a52'), srgb('#7a6478'), scale=12, rough=0.8, bump=0.3)
    add('primitive_cylinder_add', 'drum', stone, vertices=64, radius=2.2, depth=2.6, location=(0, 8, 3.1))
    brass = mat('brass', srgb('#e2b45a'), metallic=1.0, rough=0.25)
    dome = add('primitive_uv_sphere_add', 'dome', brass, radius=2.3, location=(0, 8, 4.4), segments=64, ring_count=32)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='DESELECT')
    bpy.ops.object.mode_set(mode='OBJECT')
    for v in dome.data.vertices:
        v.select = v.co.z < -0.02
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.delete(type='VERT')
    bpy.ops.object.mode_set(mode='OBJECT')
    slit = mat('slit', srgb('#05030a'), rough=0.9)
    s = add('primitive_cube_add', 'slit', slit, smooth=False, location=(0, 8 - 2.32 * math.cos(0.8), 4.4 + 2.32 * math.sin(0.8)))
    s.scale = (0.36, 0.04, 1.05)
    s.rotation_euler = (-0.8 + math.pi / 2 - math.pi / 2 + 0.77, 0, 0)
    tube_mat = mat('telescope', srgb('#f0c46a'), metallic=1.0, rough=0.18)
    t = add('primitive_cylinder_add', 'telescope', tube_mat, vertices=48, radius=0.32, depth=4.6, location=(-0.9, 6.3, 6.6))
    t.rotation_euler = (math.radians(55), math.radians(-28), 0)
    e = add('primitive_cylinder_add', 'telescopeEnd', tube_mat, vertices=48, radius=0.42, depth=0.6, location=(-1.9, 5.0, 7.95))
    e.rotation_euler = t.rotation_euler
    win = emit_mat('window', srgb('#ffc56a'), 18)
    for i in range(5):
        a = math.radians(-60 + i * 30)
        w = add('primitive_cube_add', f'win{i}', win, smooth=False, location=(math.sin(a) * 2.21, 8 - math.cos(a) * 2.21, 2.6))
        w.scale = (0.18, 0.04, 0.34)
        w.rotation_euler = (0, 0, -a)
    light('POINT', 'interior', (0, 6.6, 2.8), 400, srgb('#ffb85a'), size=0.6)
    # The ringed planet and its moons.
    pm = bpy.data.materials.new('planet')
    pm.use_nodes = True
    pnt = pm.node_tree
    pb = pnt.nodes['Principled BSDF']
    wave = pnt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'Z'
    wave.inputs['Scale'].default_value = 3.2
    wave.inputs['Distortion'].default_value = 6
    wave.inputs['Detail'].default_value = 4
    pr = pnt.nodes.new('ShaderNodeValToRGB')
    pr.color_ramp.elements[0].color = srgb('#6a2e2a')
    pr.color_ramp.elements[1].color = srgb('#ffd9a0')
    pnt.links.new(wave.outputs['Fac'], pr.inputs[0])
    pnt.links.new(pr.outputs[0], pb.inputs['Base Color'])
    pb.inputs['Roughness'].default_value = 0.7
    planet = add('primitive_uv_sphere_add', 'planet', pm, radius=6, location=(5, 40, 22), segments=96, ring_count=48)
    planet.rotation_euler = (math.radians(14), math.radians(-18), 0)
    ring_m = bpy.data.materials.new('rings')
    ring_m.use_nodes = True
    rnt = ring_m.node_tree
    rb = rnt.nodes['Principled BSDF']
    rb.inputs['Roughness'].default_value = 0.6
    rwave = rnt.nodes.new('ShaderNodeTexWave')
    rwave.wave_type = 'RINGS'
    rwave.inputs['Scale'].default_value = 1.1
    rwave.inputs['Detail'].default_value = 3
    rcol = rnt.nodes.new('ShaderNodeValToRGB')
    rcol.color_ramp.elements[0].color = srgb('#6a4a3a')
    rcol.color_ramp.elements[1].color = srgb('#fff0d0')
    rnt.links.new(rwave.outputs['Fac'], rcol.inputs[0])
    rnt.links.new(rcol.outputs[0], rb.inputs['Base Color'])
    rb.inputs['Alpha'].default_value = 0.8
    ring = add('primitive_torus_add', 'ring', ring_m, major_radius=9.0, minor_radius=1.7, location=(5, 40, 22),
               major_segments=160, minor_segments=24)
    ring.scale = (1, 1, 0.02)
    ring.rotation_euler = (math.radians(14), math.radians(-16), 0)
    for i, (x, y, z, r) in enumerate([(-9, 45, 30, 1.2), (14, 48, 14, 0.8), (-4, 42, 12, 0.5)]):
        add('primitive_uv_sphere_add', f'moon{i}', mat(f'moonMat{i}', srgb('#c8c8e8'), rough=0.8), radius=r, location=(x, y, z))
    light('SUN', 'starlight', (0, 0, 10), 2.2, srgb('#ffe2c0'), target=(5, 40, 22))
    light('AREA', 'rim', (-12, 30, 18), 3000, srgb('#a07aff'), size=10, target=(0, 8, 4))
    light('AREA', 'front', (5, -6, 9), 2600, srgb('#ffd8a0'), size=6, target=(0, 6, 3))
    light('AREA', 'gearLight', (-4, -8, 3), 900, srgb('#ffcf80'), size=4, target=(0, -2.5, 0.5))
    # Brass gears in the foreground.
    for i, (x, y, z, r, rot) in enumerate([(-3.4, -2.5, 0.6, 1.5, 0.2), (3.2, -2.0, 0.4, 1.9, 0.5), (0.4, -3.5, -0.4, 1.0, 0.0)]):
        gear_mesh(f'gear{i}', r, 16 if r > 1.2 else 12, 0.3, brass, (x, y, z), (math.radians(80), 0, rot))
    haze((0, 10, 6), (24, 20, 10), 0.004, color=(0.8, 0.7, 1.0, 1))


# ---------------------------------------------------------------- JADE SERPENT TEMPLE

def scene_temple():
    random.seed(11)
    night_sky(srgb('#1a0a30'), srgb('#e8783a'), stars=0.5, strength=1.0)
    camera((0, -13, 2.2), (0, 6, 5.0), lens=30)
    ground = noisy_mat('jungleFloor', srgb('#040c05'), srgb('#0e2410'), scale=4, rough=0.95, bump=0.5)
    bpy.ops.mesh.primitive_plane_add(size=80, location=(0, 10, 0))
    bpy.context.active_object.data.materials.append(ground)
    stone = noisy_mat('templeStone', srgb('#3c3a2a'), srgb('#7e7658'), scale=9, rough=0.85, bump=0.5)
    for i in range(6):
        s = 7.0 - i * 1.0
        b = add('primitive_cube_add', f'step{i}', stone, smooth=False, location=(0, 10, 0.45 + i * 0.9))
        b.scale = (s, s * 0.8, 0.45)
        bev = b.modifiers.new('bev', 'BEVEL')
        bev.width = 0.06
    shrine = add('primitive_cube_add', 'shrine', stone, smooth=False, location=(0, 10, 6.2))
    shrine.scale = (1.4, 1.2, 0.85)
    door = add('primitive_cube_add', 'door', emit_mat('doorGlow', srgb('#ffb04a'), 14), smooth=False, location=(0, 8.78, 6.0))
    door.scale = (0.38, 0.05, 0.55)
    light('POINT', 'doorLight', (0, 8.4, 6.0), 300, srgb('#ffa040'), size=0.3)
    # Stairs up the front.
    for i in range(12):
        st = add('primitive_cube_add', f'stair{i}', stone, smooth=False, location=(0, 4.6 + i * 0.36, 0.2 + i * 0.46))
        st.scale = (0.9, 0.2, 0.08)
    # The jade serpent coiling round the temple.
    jade = bpy.data.materials.new('jade')
    jade.use_nodes = True
    jnt = jade.node_tree
    jb = jnt.nodes['Principled BSDF']
    jb.inputs['Base Color'].default_value = srgb('#1fae6e')
    jb.inputs['Roughness'].default_value = 0.18
    jb.inputs['Coat Weight'].default_value = 1.0
    jb.inputs['Subsurface Weight'].default_value = 0.3
    vor = jnt.nodes.new('ShaderNodeTexVoronoi')
    vor.inputs['Scale'].default_value = 28
    bump = jnt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    jnt.links.new(vor.outputs['Distance'], bump.inputs['Height'])
    jnt.links.new(bump.outputs['Normal'], jb.inputs['Normal'])
    coil = []
    for i in range(40):
        u = i / 39
        a = u * math.tau * 1.55 + 0.4
        r = 6.3 - u * 3.2
        coil.append((math.cos(a) * r, 10 + math.sin(a) * r * 0.85, 0.5 + u * 6.3))
    coil.append((1.6, 6.6, 7.8))
    tube('serpent', coil, 0.42, jade, taper=[0.5 + 0.5 * min(1, (i / 8)) for i in range(len(coil))])
    head = add('primitive_uv_sphere_add', 'serpentHead', jade, radius=0.6, location=(1.9, 6.2, 8.05))
    head.scale = (1.0, 1.6, 0.6)
    head.rotation_euler = (math.radians(-20), 0, math.radians(-25))
    ruby = emit_mat('rubyEye', srgb('#ff2a1a'), 40)
    for ex in (1.55, 2.3):
        add('primitive_uv_sphere_add', 'eye', ruby, radius=0.1, location=(ex, 5.6, 8.32))
    fang = mat('fang', srgb('#f4f0e2'), rough=0.3)
    for fx in (1.7, 2.15):
        f = add('primitive_cone_add', 'fang', fang, vertices=8, radius1=0.06, depth=0.3, location=(fx, 5.35, 7.8))
        f.rotation_euler = (math.radians(180), 0, 0)
    # Braziers with fire on the terrace.
    fire = emit_mat('fire', srgb('#ff7a1a'), 40)
    bronze = mat('bronze', srgb('#7a4a1a'), metallic=1.0, rough=0.35)
    for bx in (-4.4, 4.4):
        add('primitive_cylinder_add', 'brazier', bronze, vertices=24, radius=0.5, depth=0.5, location=(bx, 5.0, 1.45))
        add('primitive_cylinder_add', 'stand', bronze, vertices=12, radius=0.12, depth=1.2, location=(bx, 5.0, 0.6))
        for k in range(6):
            fl = add('primitive_cone_add', 'flame', fire, vertices=12, radius1=0.28 - k * 0.03, depth=0.9 - k * 0.08,
                     location=(bx + random.uniform(-0.15, 0.15), 5.0 + random.uniform(-0.15, 0.15), 2.0 + k * 0.05))
        light('POINT', 'fireLight', (bx, 4.6, 2.3), 700, srgb('#ff8a2a'), size=0.4)
    # Jungle trees framing the temple.
    leaf = noisy_mat('leaf', srgb('#020a04'), srgb('#0e3414'), scale=6, rough=0.7, bump=0.3)
    bark = mat('bark', srgb('#1a120a'), rough=0.9)
    for i in range(16):
        side = -1 if i % 2 == 0 else 1
        x = side * random.uniform(5.5, 13)
        y = random.uniform(3, 22)
        h = random.uniform(4, 9)
        add('primitive_cylinder_add', 'trunk', bark, vertices=10, radius=0.18, depth=h, location=(x, y, h / 2))
        for k in range(3):
            c = add('primitive_ico_sphere_add', 'crown', leaf, subdivisions=2, radius=random.uniform(1.2, 2.2),
                    location=(x + random.uniform(-0.8, 0.8), y + random.uniform(-0.6, 0.6), h + random.uniform(-0.4, 0.8)))
            displace(c, 0.5, 0.5, subdiv=1)
    sun = add('primitive_uv_sphere_add', 'sun', emit_mat('sunDisk', srgb('#ffcf7a'), 9), radius=6.5, location=(-2, 70, 25))
    light('AREA', 'templeFront', (2, -6, 7), 1800, srgb('#ffc890'), size=6, target=(0, 9, 3))
    for i, (x, y, z, r) in enumerate([(-5.2, -4.5, 0.4, 2.0), (5.6, -4.0, 0.2, 2.3), (-6.5, -1.0, 1.4, 1.6), (6.8, -0.5, 1.6, 1.8)]):
        bush = add('primitive_ico_sphere_add', f'bush{i}', leaf, subdivisions=3, radius=r, location=(x, y, z))
        displace(bush, 0.6, 0.45, subdiv=1)
    light('AREA', 'sunset', (0, 50, 8), 5000, srgb('#ff9a4a'), size=20, target=(0, 10, 4))
    light('AREA', 'cool', (-14, -6, 10), 1200, srgb('#6a8aff'), size=8, target=(0, 10, 4))
    haze((0, 10, 5), (30, 26, 10), 0.0025, color=(1.0, 0.85, 0.7, 1))


# ---------------------------------------------------------------- KOI LANTERN GARDEN

def flared_roof(name, material, loc, width, depth=0.35):
    """A pagoda roof: a flattened four-sided cone whose corners turn up."""
    r = add('primitive_cone_add', name, material, smooth=False, vertices=4, radius1=width, radius2=width * 0.18,
            depth=depth, location=loc, rotation=(0, 0, math.radians(45)))
    return r


def scene_koi():
    random.seed(21)
    night_sky(srgb('#05061c'), srgb('#1c2a5a'), stars=1.1, strength=0.8)
    camera((0, -10.5, 1.6), (0.2, 6.0, 4.0), lens=30)
    moon = add('primitive_uv_sphere_add', 'moon', emit_mat('moonGlow', srgb('#f4f0dc'), 6), radius=2.3, location=(1.6, 40, 15))
    ml = light('AREA', 'moonLight', (2, 34, 16), 2500, srgb('#c8d8ff'), size=10, target=(0, 6, 0))
    ml.visible_glossy = False

    # The pond: a gently rippled dark mirror.
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, 0))
    pond = bpy.context.active_object
    pond.name = 'pond'
    oc = pond.modifiers.new('ripples', 'OCEAN')
    oc.geometry_mode = 'GENERATE'
    oc.size = 1.0
    oc.spatial_size = 50
    oc.resolution = 12
    oc.wave_scale = 0.35
    oc.choppiness = 0.4
    oc.wind_velocity = 4
    oc.random_seed = 3
    pond.data.materials.append(mat('pondWater', srgb('#03101c'), rough=0.04, coat=1.0))
    bpy.ops.object.shade_smooth()

    # The red lacquer moon bridge arching over the water.
    lacquer = mat('lacquer', srgb('#b81a2a'), rough=0.25, coat=0.8)
    bridge = add('primitive_torus_add', 'bridge', lacquer, major_radius=3.2, minor_radius=0.22, major_segments=64,
                 minor_segments=12, location=(0.4, 9.0, -0.6), rotation=(math.radians(90), 0, 0))
    deck = add('primitive_torus_add', 'deck', mat('deckWood', srgb('#3a1a10'), rough=0.7), major_radius=3.0,
               minor_radius=0.12, location=(0.4, 9.0, -0.75), rotation=(math.radians(90), 0, 0))
    deck.scale = (1, 1, 6)
    for k in range(11):
        a = math.radians(20 + k * 14)
        x, z = 0.4 + math.cos(a) * 3.2, -0.6 + math.sin(a) * 3.2
        post = add('primitive_cylinder_add', 'rail', lacquer, vertices=8, radius=0.06, depth=0.7, location=(x, 9.0, z + 0.35))
    rail = []
    for k in range(24):
        a = math.radians(18 + k * 6.2)
        rail.append((0.4 + math.cos(a) * 3.2, 9.0, -0.6 + math.sin(a) * 3.2 + 0.7))
    tube('handrail', rail, 0.05, lacquer)

    # The pagoda on the far bank.
    wall = mat('pagodaWall', srgb('#2a1a14'), rough=0.8)
    roof = mat('pagodaRoof', srgb('#141a22'), metallic=0.3, rough=0.4)
    window = emit_mat('pagodaWindow', srgb('#ffb060'), 10)
    px, py = -3.2, 15.0
    z = 0.0
    for i in range(5):
        w = 1.5 - i * 0.2
        body = add('primitive_cube_add', f'tier{i}', wall, smooth=False, location=(px, py, z + 0.55))
        body.scale = (w * 0.7, w * 0.7, 0.55)
        win = add('primitive_cube_add', f'win{i}', window, smooth=False, location=(px, py - w * 0.7 - 0.01, z + 0.55))
        win.scale = (w * 0.35, 0.02, 0.28)
        flared_roof(f'roof{i}', roof, (px, py, z + 1.25), w * 1.45)
        z += 1.35
    add('primitive_cone_add', 'spire', mat('gold', srgb('#d8a84a'), metallic=1.0, rough=0.3), vertices=12, radius1=0.12, depth=1.4, location=(px, py, z + 0.6))
    light('POINT', 'pagodaGlow', (px, py - 2.0, 2.5), 400, srgb('#ffa050'), size=0.6)

    # Cherry trees in blossom.
    bark = mat('cherryBark', srgb('#1a0c0c'), rough=0.9)
    blossom = noisy_mat('blossom', srgb('#e85a9a'), srgb('#ffc8e0'), scale=8, rough=0.6, bump=0.3)
    blossom.node_tree.nodes['Principled BSDF'].inputs['Emission Color'].default_value = srgb('#ff6aa8')
    blossom.node_tree.nodes['Principled BSDF'].inputs['Emission Strength'].default_value = 0.35
    for (x, y, h) in [(5.6, 12.0, 4.2), (-6.2, 8.0, 3.6), (7.0, 18.0, 5.0), (3.8, 20.0, 3.8)]:
        add('primitive_cylinder_add', 'trunk', bark, vertices=10, radius=0.16, depth=h, location=(x, y, h / 2))
        for k in range(4):
            c = add('primitive_ico_sphere_add', 'bloom', blossom, subdivisions=2, radius=random.uniform(0.9, 1.5),
                    location=(x + random.uniform(-1.0, 1.0), y + random.uniform(-0.6, 0.6), h + random.uniform(-0.3, 0.8)))
            displace(c, 0.45, 0.4, subdiv=1)

    # Paper lanterns strung across the garden.
    paper = emit_mat('lanternPaper', srgb('#ff7a2a'), 9)
    cap = mat('lanternCap', srgb('#1a0a08'), rough=0.6)
    string = []
    for k, x in enumerate([-4.4, -2.6, -0.8, 1.0, 2.8, 4.6]):
        y = 3.8 + (k % 2) * 0.6
        z = 4.3 - 0.35 * math.cos((x / 4.6) * math.pi / 2) - abs(x) * 0.05
        string.append((x, y, z + 0.9 + 0.36))
        z += 0.9
        lan = add('primitive_uv_sphere_add', f'lantern{k}', paper, radius=0.22, location=(x, y, z))
        lan.scale = (1, 1, 1.3)
        add('primitive_cylinder_add', 'lanternCap', cap, vertices=12, radius=0.11, depth=0.06, location=(x, y, z + 0.31))
        light('POINT', f'lanternLight{k}', (x, y - 0.1, z), 60, srgb('#ff8a3a'), size=0.3)
    tube('lanternString', string, 0.012, cap)

    # Lily pads and the koi, one leaping out under the moon.
    pad = mat('lilyPad', srgb('#1a5a24'), rough=0.5)
    flower = emit_mat('lotus', srgb('#ffb8d0'), 2.5)
    for k in range(14):
        x, y = random.uniform(-4.5, 4.5), random.uniform(0.5, 9)
        p = add('primitive_cylinder_add', 'pad', pad, vertices=24, radius=random.uniform(0.25, 0.5), depth=0.03, location=(x, y, 0.06))
        if k % 3 == 0:
            add('primitive_uv_sphere_add', 'lotus', flower, radius=0.1, location=(x, y, 0.15))
    koiSkin = mat('koiOrange', srgb('#ff6a1a'), rough=0.3, coat=1.0)
    koiWhite = mat('koiWhite', srgb('#f6f0e6'), rough=0.3, coat=1.0)
    # The leaping koi: an arched body in profile, orange with a white saddle, fins and a forked tail.
    kx, ky, kz = -0.9, 1.6, 1.15
    spine = [(kx - 1.0, ky, kz - 0.55), (kx - 0.5, ky, kz - 0.05), (kx, ky, kz + 0.12), (kx + 0.5, ky, kz + 0.0), (kx + 0.95, ky, kz - 0.35)]
    tube('koiBody', spine, 0.3, koiSkin, taper=[0.35, 0.85, 1.0, 0.85, 0.55])
    saddle = add('primitive_uv_sphere_add', 'koiSaddle', koiWhite, radius=0.24, location=(kx + 0.05, ky - 0.08, kz + 0.22))
    saddle.scale = (1.6, 0.9, 0.6)
    for side in (-1, 1):
        fin = add('primitive_cone_add', 'koiFin', koiSkin, vertices=3, radius1=0.22, depth=0.05, location=(kx + 0.35, ky + side * 0.28, kz - 0.18))
        fin.rotation_euler = (math.radians(90), 0, math.radians(side * 30))
    for k, ang in enumerate((-35, 35)):
        tf = add('primitive_cone_add', 'koiTail', koiSkin, vertices=3, radius1=0.32, depth=0.5,
                 location=(kx - 1.25, ky, kz - 0.65 + k * 0.1), rotation=(0, math.radians(200 + ang), 0))
        tf.scale = (1, 0.15, 1)
    for k in range(10):
        add('primitive_ico_sphere_add', 'splash', mat('splash', srgb('#d8eeff'), rough=0.1, transmission=0.6), subdivisions=1,
            radius=random.uniform(0.03, 0.08), location=(kx - 1.0 + random.uniform(-0.5, 0.5), ky + random.uniform(-0.3, 0.3), random.uniform(0.05, 0.6)))
    ring = add('primitive_torus_add', 'splashRing', mat('splashRing', srgb('#cfe8ff'), rough=0.1), major_radius=0.6, minor_radius=0.03, location=(kx - 1.05, ky, 0.03))
    light('POINT', 'koiKey', (kx + 0.8, ky - 1.6, kz + 1.2), 90, srgb('#ffd0a0'), size=0.4)
    for k in range(5):
        x, y = random.uniform(-3.5, 3.5), random.uniform(1.5, 7)
        kb = add('primitive_uv_sphere_add', 'swimmingKoi', koiSkin if k % 2 else koiWhite, radius=0.25, location=(x, y, -0.08))
        kb.scale = (1.8, 0.6, 0.4)
        kb.rotation_euler = (0, 0, random.uniform(0, math.pi))
    light('AREA', 'warmFill', (0, -5, 5), 600, srgb('#ff9a6a'), size=6, target=(0, 6, 2))
    haze((0, 8, 4), (16, 14, 6), 0.004, color=(0.9, 0.85, 1.0, 1))


# ---------------------------------------------------------------- AURORA GLACIER

def aurora_curtain(name, x0, x1, y, z, height, color, strength, phase):
    """A curtain of the northern lights: a tall rippling sheet that glows at its foot and fades upward."""
    import bmesh
    me = bpy.data.meshes.new(name)
    bm = bmesh.new()
    cols = 60
    rows = []
    for i in range(cols + 1):
        u = i / cols
        x = x0 + (x1 - x0) * u
        yy = y + math.sin(u * 7 + phase) * 2.2 + math.sin(u * 17 + phase) * 0.6
        rows.append((bm.verts.new((x, yy, z)), bm.verts.new((x, yy + 1.2, z + height))))
    for i in range(cols):
        a, b = rows[i]
        c, d = rows[i + 1]
        bm.faces.new((a, c, d, b))
    bm.to_mesh(me)
    bm.free()
    ob = link(bpy.data.objects.new(name, me))
    m = bpy.data.materials.new(name + 'Mat')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    out = nt.nodes.new('ShaderNodeOutputMaterial')
    em = nt.nodes.new('ShaderNodeEmission')
    em.inputs[0].default_value = color
    em.inputs[1].default_value = strength
    tr = nt.nodes.new('ShaderNodeBsdfTransparent')
    mix = nt.nodes.new('ShaderNodeMixShader')
    coord = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(coord.outputs['Generated'], sep.inputs[0])
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.05
    ramp.color_ramp.elements[0].color = (0.0, 0.0, 0.0, 1)
    ramp.color_ramp.elements[1].position = 0.85
    ramp.color_ramp.elements[1].color = (1, 1, 1, 1)
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 9
    nt.links.new(coord.outputs['Generated'], noise.inputs['Vector'])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'ADD'
    nt.links.new(sep.outputs['Z'], mul.inputs[0])
    sc = nt.nodes.new('ShaderNodeMath')
    sc.operation = 'MULTIPLY'
    sc.inputs[1].default_value = 0.35
    nt.links.new(noise.outputs['Fac'], sc.inputs[0])
    nt.links.new(sc.outputs[0], mul.inputs[1])
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.wave_type = 'BANDS'
    wave.bands_direction = 'X'
    wave.inputs['Scale'].default_value = 7
    wave.inputs['Distortion'].default_value = 1.5
    nt.links.new(coord.outputs['Generated'], wave.inputs['Vector'])
    streak = nt.nodes.new('ShaderNodeMath')
    streak.operation = 'MULTIPLY_ADD'
    streak.inputs[1].default_value = 0.45
    nt.links.new(wave.outputs['Fac'], streak.inputs[0])
    nt.links.new(mul.outputs[0], streak.inputs[2])
    clamp = nt.nodes.new('ShaderNodeClamp')
    nt.links.new(streak.outputs[0], clamp.inputs[0])
    nt.links.new(clamp.outputs[0], ramp.inputs[0])
    nt.links.new(ramp.outputs[0], mix.inputs[0])
    nt.links.new(em.outputs[0], mix.inputs[1])
    nt.links.new(tr.outputs[0], mix.inputs[2])
    nt.links.new(mix.outputs[0], out.inputs[0])
    ob.data.materials.append(m)
    return ob


def scene_glacier():
    random.seed(33)
    night_sky(srgb('#020514'), srgb('#0a2034'), stars=1.4, strength=0.7)
    camera((0, -11.0, 1.4), (0, 8.0, 6.2), lens=28)
    aurora_curtain('auroraGreen', -26, 26, 30, 13, 20, srgb('#3affa0'), 4, 0.0)
    aurora_curtain('auroraTeal', -24, 24, 38, 18, 16, srgb('#3ac8ff'), 3, 1.7)
    aurora_curtain('auroraViolet', -22, 22, 46, 22, 14, srgb('#b070ff'), 2.5, 3.1)
    al = light('AREA', 'auroraLight', (0, 30, 18), 1200, srgb('#5affc0'), size=30, target=(0, 8, 2))
    al.visible_glossy = False

    ice = bpy.data.materials.new('glacierIce')
    ice.use_nodes = True
    ib = ice.node_tree.nodes['Principled BSDF']
    ib.inputs['Base Color'].default_value = srgb('#a8dcf4')
    ib.inputs['Roughness'].default_value = 0.22
    ib.inputs['Subsurface Weight'].default_value = 0.6
    ib.inputs['Subsurface Radius'].default_value = (0.3, 0.7, 1.4)
    ib.inputs['Coat Weight'].default_value = 0.5
    snow = noisy_mat('snow', srgb('#cfe0ee'), srgb('#ffffff'), scale=5, rough=0.85, bump=0.3)
    # The mountain range: one height-field mesh, sharp peaks with snow above the ice line.
    import bmesh
    peaks = [(0.6, 22, 13, 4.2), (-6.8, 25, 9.5, 3.6), (7.4, 26, 10.5, 3.8), (-3.4, 19, 6.0, 2.6), (4.2, 19.5, 5.4, 2.4), (-12, 27, 7, 4), (12, 27, 7.5, 4)]
    def height(x, y):
        h = 0.0
        for (px, py, ph, pr) in peaks:
            d = math.hypot((x - px) / pr, (y - py) / (pr * 1.1))
            h = max(h, ph * max(0.0, 1 - d) ** 1.25)
        h += 0.35 * math.sin(x * 2.3 + y * 1.7) * math.sin(x * 1.1 - y * 2.9) * min(1, h / 3)
        return h
    me = bpy.data.meshes.new('range')
    bm = bmesh.new()
    nx, ny = 160, 60
    grid = [[bm.verts.new((-22 + 44 * i / nx, 14 + 18 * j / ny, height(-22 + 44 * i / nx, 14 + 18 * j / ny) - 0.2)) for j in range(ny + 1)] for i in range(nx + 1)]
    for i in range(nx):
        for j in range(ny):
            bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
    bm.to_mesh(me)
    bm.free()
    rng_ob = link(bpy.data.objects.new('range', me))
    for poly in me.polygons:
        poly.use_smooth = True
    rm = bpy.data.materials.new('rangeMat')
    rm.use_nodes = True
    rnt = rm.node_tree
    rb = rnt.nodes['Principled BSDF']
    rb.inputs['Roughness'].default_value = 0.35
    rb.inputs['Subsurface Weight'].default_value = 0.3
    geo = rnt.nodes.new('ShaderNodeNewGeometry')
    sepz = rnt.nodes.new('ShaderNodeSeparateXYZ')
    rnt.links.new(geo.outputs['Position'], sepz.inputs[0])
    nz = rnt.nodes.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 3
    addz = rnt.nodes.new('ShaderNodeMath')
    addz.operation = 'MULTIPLY_ADD'
    addz.inputs[1].default_value = 2.2
    rnt.links.new(nz.outputs['Fac'], addz.inputs[0])
    rnt.links.new(sepz.outputs['Z'], addz.inputs[2])
    mapz = rnt.nodes.new('ShaderNodeMapRange')
    mapz.inputs['From Min'].default_value = 3.5
    mapz.inputs['From Max'].default_value = 6.5
    rnt.links.new(addz.outputs[0], mapz.inputs['Value'])
    cr = rnt.nodes.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = srgb('#3a7aa8')
    cr.color_ramp.elements[1].color = srgb('#f2f8ff')
    rnt.links.new(mapz.outputs['Result'], cr.inputs[0])
    rnt.links.new(cr.outputs[0], rb.inputs['Base Color'])
    rng_ob.data.materials.append(rm)
    light('SUN', 'starlight', (0, 0, 20), 2.2, srgb('#b8d0ff'), target=(0.4, 1, -0.6))

    # The ground: rolling snow.
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 10, 0))
    ground = bpy.context.active_object
    ground.data.materials.append(snow)
    bpy.ops.object.shade_smooth()
    displace(ground, 0.35, 3.0, subdiv=6)

    # The ice cave: a dark arch of ice glowing blue inside, with icicles hanging from its lip.
    cave = add('primitive_uv_sphere_add', 'caveMound', ice, radius=2.6, location=(-2.6, 7.0, 0.2))
    cave.scale = (1.3, 1.0, 0.9)
    displace(cave, 0.3, 0.8, subdiv=2)
    mouth = add('primitive_uv_sphere_add', 'caveMouth', emit_mat('caveGlow', srgb('#3ac8ff'), 6), radius=1.1, location=(-2.6, 4.65, 0.55))
    mouth.scale = (1.0, 0.25, 0.85)
    light('POINT', 'caveLight', (-2.6, 4.0, 0.9), 450, srgb('#4ad8ff'), size=0.6)
    for k in range(9):
        x = -3.6 + k * 0.25
        c = add('primitive_cone_add', 'icicle', ice, vertices=8, radius1=0.08, depth=random.uniform(0.35, 0.8),
                location=(x, 4.5, 1.45 - random.uniform(0, 0.15)), rotation=(math.radians(180), 0, 0))

    # The snow lodge on the right, its windows warm.
    logs = mat('lodgeLogs', srgb('#3a2214'), rough=0.85)
    lodge = add('primitive_cube_add', 'lodge', logs, smooth=False, location=(3.2, 8.0, 0.8))
    lodge.scale = (1.3, 1.0, 0.8)
    rf = add('primitive_cone_add', 'lodgeRoof', snow, smooth=False, vertices=4, radius1=2.1, depth=1.2, location=(3.2, 8.0, 2.2), rotation=(0, 0, math.radians(45)))
    rf.scale = (1.0, 0.75, 1.0)
    for wx in (2.7, 3.7):
        w = add('primitive_cube_add', 'lodgeWindow', emit_mat('lodgeWindow', srgb('#ffb060'), 12), smooth=False, location=(wx, 6.98, 0.85))
        w.scale = (0.22, 0.02, 0.22)
    light('POINT', 'lodgeLight', (3.2, 6.4, 1.0), 220, srgb('#ffa050'), size=0.4)

    # Pines dusted with snow.
    pine = noisy_mat('pine', srgb('#03100c'), srgb('#123a2a'), scale=6, rough=0.8, bump=0.3)
    for k in range(14):
        side = -1 if k % 2 == 0 else 1
        x, y = side * random.uniform(5.5, 12), random.uniform(2, 16)
        h = random.uniform(2.4, 4.4)
        for j in range(3):
            add('primitive_cone_add', 'pineTier', pine if j < 2 else snow, vertices=10, radius1=h * (0.32 - j * 0.07), depth=h * 0.5,
                location=(x, y, h * (0.3 + j * 0.25)))
    light('AREA', 'coldFill', (-6, -6, 6), 900, srgb('#8ab8ff'), size=8, target=(0, 8, 2))
    haze((0, 8, 2), (14, 8, 3), 0.004, color=(0.8, 0.95, 1.0, 1))


SCENES = {
    'abyssalLighthouse': scene_lighthouse,
    'brassObservatory': scene_observatory,
    'jadeSerpentTemple': scene_temple,
    'koiLanternGarden': scene_koi,
    'auroraGlacier': scene_glacier,
}

if __name__ == '__main__':
    table = arg('table', 'abyssalLighthouse')
    sc = reset(int(arg('samples', '96')))
    SCENES[table]()
    out = os.path.join(ROOT, 'game', 'assets', table, arg('name', 'backglass.webp'))
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
