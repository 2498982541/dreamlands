"""Quick pictures of a cast without the game."""
import math
import bpy
import numpy as np
from mathutils import Vector
from figure import solid

COLOURS = [(.30, .16, .09), (.85, .52, .14), (.75, .72, .80), (1, .75, .3), (.8, .78, .7), (.55, .36, .12), (.35, .30, .62), (.12, .12, .13), (.02, .02, .02)]


def look(cast, folder, views=None, size=2.6):
    sc = bpy.context.scene
    for k, p in enumerate(cast.parts):
        ob = solid(f'p{k}', p['xyz'], p['tri'])
        ob.data.normals_split_custom_set_from_vertices(np.stack([p['normal'][:, 0], -p['normal'][:, 2], p['normal'][:, 1]], 1).tolist())
        ob.data.use_auto_smooth = True
        m = bpy.data.materials.new('m')
        m.use_nodes = True
        b = m.node_tree.nodes['Principled BSDF']
        b.inputs['Base Color'].default_value = (*COLOURS[p['ink']], 1)
        b.inputs['Roughness'].default_value = .42
        b.inputs['Metallic'].default_value = .8 if p['ink'] in (1, 5) else 0
        ob.data.materials.append(m)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_denoising = 20, False
    sc.render.threads_mode, sc.render.threads = 'FIXED', 3
    w = bpy.data.worlds.new('w')
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.06, .07, .10, 1)
    s = size / 2.6
    for loc, e, wide, c in (((-3, -4, 4), 420, 1.2, (1, .93, .85)), ((4, -1.5, 2), 90, 2, (.7, .8, 1)), ((1.5, 3.5, 3.5), 260, 1, (1, 1, 1))):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size, l.color = e * s * s, wide * s, c
        o = bpy.data.objects.new('l', l)
        o.location = Vector(loc) * s
        o.rotation_euler = (Vector((0, 0, 1.6 * s)) - o.location).to_track_quat('-Z', 'Y').to_euler()
        sc.collection.objects.link(o)
    cam = bpy.data.cameras.new('c')
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    sc.camera = co
    for name, (turn, high, at, lens, dist, wx, wy) in (views or dict(
            whole=(0, 1.7, 1.55, 60, 7.2, 560, 1000), side=(75, 1.7, 1.55, 60, 7.2, 560, 1000), rear=(155, 2, 1.55, 60, 7.2, 560, 1000), three=(-32, 1.5, 1.55, 60, 7.2, 560, 1000),
            bust=(-24, 2.15, 2.42, 75, 3.0, 800, 1000), hand=(-50, 1.3, 1.25, 110, 3.0, 560, 700))).items():
        a = math.radians(turn)
        aim = Vector((-.33 if name == 'hand' else 0, 0, at * s))
        co.location = aim + Vector((math.sin(a) * dist * s, -math.cos(a) * dist * s, (high - at) * s))
        co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
        cam.lens = lens
        sc.render.resolution_x, sc.render.resolution_y = wx, wy
        sc.render.filepath = f'{folder}/{name}.png'
        bpy.ops.render.render(write_still=True)
