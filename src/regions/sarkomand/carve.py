"""Blender master in game coordinates, muzzle towards +Z."""
import bpy
import bmesh
import numpy as np
from math import cos, sin, tau, pi
from mathutils import Vector
from sys import argv

bpy.ops.wm.read_factory_settings(use_empty=True)
out = open(argv[-1], 'wb')
points, faces = [], []


def skin(rings):
    k = len(points)
    n = len(rings[0])
    faces.append(tuple(range(k, k+n)))
    for row in rings:
        if k != len(points):
            j = len(points)
            for i in range(n):
                a, b = j+i, j+(i+1)%n
                faces.append((a-n, b-n, b, a))
        points.extend(row)
    faces.append(tuple(range(len(points)-n, len(points))))


def oval(x, y, z, w, h, d, tilt=0, n=18):
    def at(t, a):
        u, v = w*cos(t)*sin(a), h*sin(t)
        return x+u*cos(tilt)-v*sin(tilt), y+v*cos(tilt)+u*sin(tilt), z+d*cos(t)*cos(a)
    skin([[at((i/n-.5)*.98*pi, j*tau/n) for j in range(n)] for i in range(n+1)])


def sweep(path, axis=(1,0,0), n=10):
    rings = []
    p = [Vector(row[:3]) for row in path]
    for i, (_, _, _, w, h) in enumerate(path):
        f = (p[min(i+1,len(p)-1)]-p[max(0,i-1)]).normalized()
        v = f.cross(Vector(axis)).normalized()
        u = v.cross(f)
        rings.append([p[i]+u*(w*cos(j*tau/n))+v*(h*sin(j*tau/n)) for j in range(n)])
    skin(rings)


def cast(fuse=False, sub=0):
    mesh = bpy.data.meshes.new('diorite')
    mesh.from_pydata(points, [], faces)
    points.clear()
    faces.clear()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new('guard', mesh)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    if fuse:
        remesh = ob.modifiers.new("union", "REMESH")
        remesh.mode = "SMOOTH"
        remesh.octree_depth = 7
        remesh.use_remove_disconnected = False
        smooth = ob.modifiers.new('stone', 'SMOOTH')
        smooth.iterations = 4
        smooth.factor = .75
    if sub:
        ob.modifiers.new('clay', 'SUBSURF').levels = sub
    obj = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = obj.data
    me.calc_loop_triangles()
    xyz = np.empty(len(me.vertices)*3, np.float32)
    index = np.empty(len(me.loop_triangles)*3, np.int32)
    me.vertices.foreach_get('co', xyz)
    me.loop_triangles.foreach_get('vertices', index)
    np.array([xyz.size, index.size], np.int32).tofile(out)
    xyz.tofile(out)
    index.tofile(out)
    bpy.data.objects.remove(ob, do_unlink=True)


def body():
    oval(0,1.64,-.23,1.05,1.02,2.11)
    oval(0,2.04,.76,1.19,1.27,1.32)
    oval(0,2.98,1.15,1.05,1.28,1)
    oval(0,1.32,-1.47,1.06,1.13,1.13)
    for s in (-1,1):
        oval(s*.84,1.18,-1.27,.64,1.19,1.03,-s*.11)
        oval(s*1.04,.39,-1.12,.41,.41,1.17)
        oval(s*1.08,.26,-.25,.37,.27,.56)
        sweep([(s*.75,2.83,.79,.28,.48),(s*.83,2.44,.82,.5,.64),
               (s*.85,1.68,1.12,.45,.59),(s*.74,1.15,1.54,.37,.42),
               (s*.78,.58,1.85,.29,.32),(s*.79,.16,1.98,.4,.42)], n=16)
        oval(s*.82,2.19,.84,.55,.82,.74)
        oval(s*.8,.26,2.15,.48,.31,.58)
        for i in range(4):
            oval(s*(.43+i*.25),.19,2.51-.04*(i-1)**2,.156,.196,.36)
            oval(s*(.78+i*.204),.17,.091-.042*(i-1)**2,.125,.17,.27)
    sweep([(0,1.36,-2.2,.21,.21),(.2,.99,-2.61,.177,.17),(.61,.35,-2.75,.15,.15),
           (1.4,.26,-2.54,.14,.14),(1.59,.29,-2.02,.13,.13),(1.54,.2,-1.32,.13,.14),
           (1.46,.17,-.78,.22,.19),(1.53,.12,-.23,.03,.03)], (0,1,0))
    cast(fuse=True)


def skull():
    oval(0,3.91,1.61,.987,.895,.86)
    oval(0,3.99,2.07,.72,.64,.51)
    sweep([(0,4.45,2.12,.28,.22),(0,4.23,2.42,.33,.24),
           (0,3.97,2.63,.23,.21),(0,3.77,2.85,.29,.23),(0,3.7,2.98,.35,.17)])
    oval(0,3.04,2.28,.53,.235,.56)
    oval(0,3.05,2.57,.447,.177,.38)
    for s in (-1,1):
        oval(s*.89,4.35,1.49,.29,.365,.185,-s*.59)
        oval(s*.60,3.73,2.12,.39,.28,.405,s*.24)
        oval(s*.32,3.562,2.715,.358,.248,.432,-s*.25)
        oval(s*.548,3.50,2.502,.215,.144,.38,s*.27)
        oval(s*.49,3.327,2.196,.29,.32,.38)
        sweep([(s*.08,4.142,2.512,.096,.097),(s*.28,4.185,2.546,.165,.151),
               (s*.58,4.343,2.35,.165,.167),(s*.786,4.366,2.173,.114,.129),
               (s*.936,4.32,1.934,.071,.08)], (0,1,0))
    cast(fuse=True)


def face():
    # Pinched inner canthi, lower lids drawn up to a sneer.
    for s in (-1,1):
        oval(s*.439,4.025,2.481,.204,.089,.12,s*.26,n=10)
        sweep([(s*.237,3.947,2.55,.04,.052),(s*.403,3.9,2.565,.084,.081),
               (s*.595,3.984,2.508,.089,.096),(s*.87,4.187,2.221,.031,.037)],(0,1,0))
        for i in range(3):
            sweep([(s*.14,4.15-i*.092,2.604+i*.101,.046,.041),
                   (s*.242,4.153-i*.092,2.659+i*.1,.053,.066),
                   (s*.33,4.216-i*.092,2.568+i*.096,.018,.018)],(0,1,0))
        sweep([(s*.124,3.389,3.026,.064,.057),(s*.381,3.321,2.953,.085,.085),
               (s*.587,3.285,2.797,.071,.086),(s*.725,3.475,2.491,.068,.065),
               (s*.81,3.614,2.374,.033,.055)],(0,1,0))
        sweep([(s*.38,3.42,2.903,.123,.118),(s*.39,3.282,2.946,.106,.098),
               (s*.414,3.142,2.92,.067,.058),(s*.405,3.039,2.843,.015,.013)])
        sweep([(s*.259,3.085,2.87,.076,.074),(s*.278,3.19,2.91,.065,.056),
               (s*.29,3.296,2.867,.012,.012)])
        for i in range(3):
            oval(s*(.045+.083*i),3.308+.018*i,3.005-i*.015,.06,.099,.069,n=6)
        sweep([(s*.02,3.89,3.087,.1,.097),(s*.22,3.914,3.084,.11,.117),
               (s*.372,3.861,3.083,.101,.109),(s*.362,3.765,3.112,.072,.063),
               (s*.282,3.767,3.166,.037,.034)],(0,1,0))
    cast(sub=1)
    # Inset stone in the mouth, nose leather and pupils.
    oval(0,3.293,2.594,.612,.209,.265)
    sweep([(0,3.982,3.031,.245,.086),(0,3.87,3.113,.363,.125),
           (0,3.712,3.141,.236,.113),(0,3.611,3.132,.06,.061)])
    for s in (-1,1):
        oval(s*.408,4.006,2.583,.052,.079,.036)
        oval(s*.962,4.43,1.622,.159,.209,.065,-s*.59)
    cast()


def mane():
    for s in (-1,1):
        for i in range(11):
            a = i*.287
            x, z = s*sin(a), cos(a)
            y = 4.58-.17*sin(a)
            for layer in range(3):
                h = y-.674*layer+.102*cos(i*3+layer)
                if i < 2:
                    h = 2.87-.43*layer+.17*i
                r = .62+.24*layer
                if i < 2:
                    r -= .21
                f = .88+.18*sin(8*i+layer)
                def lock(d, v, twist, w, t):
                    u = r+d
                    return (u*x+s*twist*z, h+v, 1.29+u*z-twist*abs(x),w,t)
                sweep([lock(-.16,.087,-.13,.112,.095),lock(.16,-.12,0,.255,.18),
                       lock(.392,-.433,.112,.285,.221),lock(.452,-.718,.022,.211,.17),
                       lock(.494,-.99*f,-.065,.139,.097),lock(.47,-1.306*f,.167,.012,.017)],
                      (s*z,0,-abs(x)),8)
        for i in range(4):
            y = 4.05-.19*i
            sweep([(s*.583,y,2.183,.209,.18),(s*.928,y-.1,2.03,.21,.212),
                   (s*1.13,y-.277,1.784,.213,.18),(s*1.181,y-.473,1.592,.133,.133),
                   (s*1.228,y-.51,1.201,.014,.013)],(0,1,0))
    cast(sub=1)


def wings():
    # Three overlapping ranks. Each rachis sweeps backwards from the wrist.
    for s in (-1,1):
        sweep([(s*.726,2.31,.68,.46,.53),(s*1.28,3.02,.35,.48,.632),
               (s*1.73,4.02,.054,.39,.513),(s*1.815,4.97,-.64,.373,.443),
               (s*2.421,5.59,-1.48,.342,.361),(s*2.83,6.03,-2.72,.211,.273),
               (s*2.66,7.01,-3.61,.024,.05)])
        for layer, n in enumerate((14,11,8)):
            for i in range(n):
                a = i/(n-1)
                w = (.33-.093*layer)*(.77+.33*sin(pi*a))
                x = 1.52-.65*a+.26*layer
                y = 4.81-2.871*a
                z = -.504+1.27*a
                reach = 1-.26*layer
                def point(u, dy, r):
                    f = reach*u
                    return (s*(x+f*(1.55-.623*a)+.34*sin(u*pi)),
                            y+f*(1.21-1.50*a)+f**3*(1.19-2.16*a)+dy,
                            z-f*(3.04+1.16*sin(pi*a)-1.37*a), w*r,.172*r)
                sweep([point(-.16,-.041,.41),point(.12,.064,1.08),point(.43,.111,1.2),
                       point(.733,.01,1.04),point(.942,-.046,.51),point(1.05,.083,.03)],(0,1,-.35),8)
    cast(sub=1)


def sphinx():
    # The six smaller guardians wear a folded hood and a human face.
    oval(0,3.71,1.437,.79,1.132,.911)
    oval(0,3.414,2.058,.574,.714,.416)
    sweep([(0,4.12,2.237,.19,.151),(0,3.53,2.443,.11,.188),
           (0,3.39,2.58,.208,.162),(0,3.32,2.474,.136,.112)])
    for s in (-1,1):
        oval(s*.322,3.929,2.289,.35,.106,.16,s*.153)
        oval(s*.473,3.433,2.113,.207,.187,.297)
    for h in [3.136,3.055]:
        oval(0,h,2.412,.283,.064,.09)
    cast(fuse=True)
    for s in (-1,1):
        sweep([(0,4.95,1.521,.47,.667),(s*.71,4.803,1.566,.55,.838),
               (s*.981,4.124,1.515,.31,.86),(s*1.15,3.34,1.38,.46,.99),
               (s*1.19,2.38,1.002,.588,1.16),(s*1.39,2.018,.831,.133,.64)],(0,0,1))
        for i in range(4):
            sweep([(s*(.33+.125*i),4.627,2.195,.131,.12),
                   (s*(.72+.153*i),4.026,2.236,.081,.12),
                   (s*(.776+.159*i),3.173,2.213,.093,.133),
                   (s*(.841+.182*i),2.26,1.997,.166,.15)])
    cast(sub=1)


body()
skull()
face()
mane()
wings()
sphinx()
out.close()
