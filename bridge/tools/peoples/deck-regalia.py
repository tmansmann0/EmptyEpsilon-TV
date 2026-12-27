"""Author and bake the deck regalia. Blender 4.5 (or its bpy wheel).

    python tools/peoples/deck-regalia.py --out client/space/cast/deck/regalia-forms.js
    blender --background --factory-startup --python tools/peoples/deck-regalia.py -- --blend /tmp/regalia.blend

Each object is a reusable sculpt in joint space. The board groups the positive
side masters for inspection. Painting lives in the Pigment point attribute,
with separate Dye (species/tint selector), Weave (surface class) and Gain for
recoloring. The game reflects the masters and binds them to the existing rig.
Y is up and +Z forward in design space. Blender uses -Y forward and Z up.
"""
import argparse
import base64
import math
import struct
import sys
from math import sin, cos, tau, pi
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector


# All distances below are millimetres. The board uses metre units.
# Preview palette. The game takes pigments from the selected NPC and duty.
swatches = {
    "sun": "251528 693151 9a3938 cb6040 ec8b3b f2b04d ffda83 fff3b2 fff7d4 ffd183 451f3d 813949 843432 fde6c7 54d0c6 b93616",
    "hive": "131c22 252d21 405833 54713e 829448 a0b75b ecd770 ffe598 ffb851 b6d858 293037 293b29 597048 e7bc63 f49133 281e16",
    "relay": "0b131c 162932 203c40 34615f 5e827f 6e8f96 cfac74 f0d49a c7f8f4 32efc0 182637 3e5261 708897 c2d3cd f77c32 261b15",
}
# Bare, chitin, cloth, spun metal, enamel, lamp.
finish = "BSFMEL"
scene = bpy.context.scene
masters = {}
group = None


def board(key):
    global group, species
    species = key
    group = bpy.data.collections.new(key.title())
    scene.collection.children.link(group)


def begin(name):
    global label, verts, faces, pigments
    label, verts, faces, pigments = name, [], [], []


def put(p, tone, gain, uv):
    x, y, z = p
    verts.append((x / 1000, -z / 1000, y / 1000))
    pigments.append((finish.index(tone[0]), int(tone[1], 16), gain, *uv))
    return len(verts) - 1


def finish_mesh():
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    assert len(verts) == len(mesh.vertices)
    assert not mesh.validate(), label
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()
    mat = bpy.data.materials.get("Dye master")
    if mat is None:
        mat = bpy.data.materials.new("Dye master")
        mat.use_nodes = True
        nodes = mat.node_tree.nodes
        pigment = nodes.new("ShaderNodeVertexColor")
        pigment.layer_name = "Pigment"
        pigment.location = (-370, 390)
        mat.node_tree.links.new(pigment.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    mesh.materials.append(mat)
    mesh.attributes.new(name="Dye", type="INT", domain="POINT")
    mesh.attributes.new(name="Weave", type="INT", domain="POINT")
    mesh.attributes.new(name="Gain", type="FLOAT", domain="POINT")
    mesh.color_attributes.new(name="Pigment", type="FLOAT_COLOR", domain="POINT")
    uv = mesh.uv_layers.new(name="Swatch")
    for i, (kind, slot, gain, u, v) in enumerate(pigments):
        mesh.attributes["Dye"].data[i].value = slot
        mesh.attributes["Weave"].data[i].value = kind
        mesh.attributes["Gain"].data[i].value = gain
        c = bytes.fromhex(swatches[species].split()[slot])
        mesh.color_attributes["Pigment"].data[i].color = (*[(k / 255) ** 2.2 * gain for k in c], 1)
    for loop in mesh.loops:
        uv.data[loop.index].uv = pigments[loop.vertex_index][-2:]
    obj = bpy.data.objects.new(label, mesh)
    group.objects.link(obj)
    obj.location = (len(group.objects) * .87, 0, -list(swatches).index(species) * 1.3)
    obj["mirror"] = "X"
    masters[label] = obj
    for poly in mesh.polygons:
        poly.use_smooth = True


def bake(path):
    # Export evaluated meshes, including edits in Blender. The paint keys are
    # quantised separately to allow independent per-faction pigments.
    graph = bpy.context.evaluated_depsgraph_get()
    text = ["// Generated from tools/peoples/deck-regalia.py. Joint-space masters.", "export default {"]
    for key, obj in masters.items():
        ob = obj.evaluated_get(graph)
        mesh = ob.to_mesh(preserve_all_data_layers=True, depsgraph=graph)
        mesh.calc_loop_triangles()
        uv = mesh.uv_layers["Swatch"]
        buf = bytearray(struct.pack("<H", len(mesh.vertices)))
        coords = [None] * len(mesh.vertices)
        for loop in mesh.loops:
            t = tuple(uv.data[loop.index].uv)
            assert coords[loop.vertex_index] in (None, t), "split UV seams before baking"
            coords[loop.vertex_index] = t
        for i, p in enumerate(mesh.vertices):
            x, z, y = p.co
            k, d, gain = [mesh.attributes[a].data[i].value for a in ("Weave", "Dye", "Gain")]
            u, v = coords[i]
            buf += struct.pack("<hhhBBBB", round(x * 10000), round(y * 10000), -round(z * 10000),
                               k * 16 + d, min(255, round(gain * 120)), round(255 * u), round(255 * v))
        for face in mesh.loop_triangles:
            assert len({mesh.attributes["Weave"].data[j].value for j in face.vertices}) == 1
            buf += struct.pack("<HHH", *face.vertices)
        print(key, len(mesh.vertices), len(mesh.loop_triangles))
        text.append("  " + key + ":'" + base64.b64encode(buf).decode() + "',")
        ob.to_mesh_clear()
    path.write_text("\n".join([*text, "}", ""]))


def join(rows, closed=True, cap=False):
    n = len(rows[0])
    for a, b in zip(rows, rows[1:]):
        for j in range(n if closed else n-1):
            k = (j+1) % n
            faces.append([a[j], a[k], b[k], b[j]])
    if cap:
        faces.extend((list(reversed(rows[0])), rows[-1]))


def section(a, p):
    return math.copysign(abs(a) ** p, a)


def lathe(tone, path, n=10, power=1, axis="y", at=(0, 0, 0), cap=True, paint=None):
    """Axial loft. Stations: elevation, half-width, half-depth, drift, sweep, value, dye."""
    rows = []
    for i, ring in enumerate(path):
        y, w, d = ring[:3]
        x, z, value, c = [*ring, *[0, 0, 1, tone][len(ring)-3:]][3:]
        row = []
        for j in range(n):
            a = j * tau / n
            u, v = sin(a), cos(a)
            p = (x+w*section(u, power), y, z+d*section(v, power))
            if axis == "z":
                p = p[0], p[2], p[1]
            if axis == "x":
                p = p[1], p[0], p[2]
            hue, factor = paint(i, j, a, c) if paint else (c, 1)
            row.append(put(Vector(p)+Vector(at), hue, value*factor*(.935+.065*v),
                           (.5+.48*u, i/(len(path)-1))))
        rows.append(row)
    join(rows, cap=cap)


def sweep(tone, path, n=6):
    """Continuous swept stalk with a transported frame."""
    normal, rows = Vector((0, 0, 1)), []
    for i, knot in enumerate(path):
        p = Vector(knot[:3])
        r = knot[3]
        tangent = (Vector(path[min(i+1, len(path)-1)][:3])-Vector(path[max(0, i-1)][:3])).normalized()
        if abs(tangent.dot(normal)) > .995:
            normal = Vector((1, 0, 0)) if abs(tangent.x) < .85 else Vector((0, 1, 0))
        side = tangent.cross(normal).normalized()
        normal = side.cross(tangent)
        row = []
        value = knot[4] if len(knot)>4 else 1
        c = knot[5] if len(knot)>5 else tone
        for j in range(n):
            a = j*tau/n
            row.append(put(p+r*(sin(a)*side+cos(a)*normal), c, value*(.86+.14*cos(a)),
                           (.5+.48*sin(a), i/(len(path)-1))))
        rows.append(row)
    join(rows, cap=True)


def inlay(tone, rim, rise=4, lip=.84, center=None, high=1.32):
    """Forged edge and raised face. Convex perimeter."""
    center = Vector(center) if center else sum((Vector(p) for p in rim), Vector())/len(rim)
    rows = []
    for v, (inset, dz, k) in enumerate([(1, 0, .54), (lip, rise*.73, high)]):
        row = []
        for i, p in enumerate(rim):
            point = center.lerp(Vector(p), inset) + Vector((0, 0, dz))
            row.append(put(point, tone, k, (.5+.47*sin(i*tau/len(rim)), .25+v*.5)))
        rows.append(row)
    join(rows)
    tip = put(center+Vector((0, 0, rise)), tone, .95, (.5, .5))
    for i in range(len(rim)):
        faces.append((rows[1][i-1], rows[1][i], tip))


def jewel(c, x, y, z, w, h, d):
    inlay(c, [(x-w,y,z), (x,y+h,z), (x+w,y,z), (x,y-h,z)], d, .68)


def vane(path, profile, back=None):
    """Raked, arched feather. Path: x, y, z, horizontal and vertical spans, camber, value.
    Profile: span fraction, camber fraction, dye and brightness. A folded reverse
    can be given for pieces visible from both sides."""
    for cross in (profile, back):
        if not cross:
            continue
        rows = []
        for i, (x, y, z, wx, wy, bow, k) in enumerate(path):
            row = []
            for u, v, tone, light in cross:
                row.append(put((x+wx*u,y+wy*u,z+v*bow), tone, light*k, ((1+u)/2,i/(len(path)-1))))
            rows.append(row)
        join(rows, closed=False)


def solar():
    board("sun")
    # Swept enameled plumes form a layered fan, reminiscent of the
    # refraction shards around the temples. Gold channels change width
    # towards the shoulder, framing a warm, faceted cabochon.
    begin("plume")
    path = [(15,-118,9,4,-2,4,.49), (52,-78,12,46,-20,20,.78),
            (93,-31,11,78,-36,37,.97), (128,22,7,88,-41,44,1),
            (159,91,0,72,-39,41,1.05), (187,145,-10,44,-29,29,1.14),
            (213,189,-25,18,-15,12,1.1), (243,246,-46,1,-1,1,1.29)]
    vane(path, [(-1,0,"E6",.57),(-.91,.23,"E7",1.27),(-.79,.33,"E2",.52),
                (-.48,.69,"Ec",.89),(-.11,.91,"E3",.81),(0,1.06,"E6",1.39),
                (.13,.93,"E3",1),(.61,.54,"E2",.74),(.81,.32,"Ea",.68),
                (.91,.24,"E5",1.29),(1,0,"E6",.7)],
         [(-1,0,"E5",.78),(-.8,-.19,"E7",1),(-.71,-.25,"Ea",.73),
          (0,-.6,"E2",1.13),(.69,-.26,"Ec",.94),(.81,-.19,"E4",1.23),(1,0,"E6",.73)])
    inlay("M6", [(64,-53,39),(114,50,49),(194,137,21),(151,17,42)], 12, .83)
    inlay("L9", [(85,-29,52),(119,42,58),(172,98,41),(139,22,57)], 5, .7)
    finish_mesh()

    begin("aureole")
    path = [(27,-131,0,1,-.4,1,.72),(52,-82,17,35,-16,24,.9),
            (86,-29,24,49,-27,39,1.03),(116,47,14,46,-26,36,.98),
            (143,114,2,32,-21,23,1.12),(155,168,-10,14,-10,13,1.2),
            (172,220,-32,1,-1,1,1.23)]
    vane(path, [(-1,0,"M3",.76),(-.8,.25,"M6",1.14),(-.32,.78,"M5",.74),
                (-.08,.96,"M7",1.46),(.18,.91,"M6",.89),(.62,.54,"M4",1.04),
                (.84,.27,"M7",1.32),(1,0,"M3",.61)],
         [(-1,0,"M3",.76),(-.5,-.55,"M5",.8),(0,-.74,"M7",.91),(1,0,"M3",.64)])
    inlay("E1",[(60,-62,53),(92,30,51),(141,97,39),(122,18,58)],10,.85)
    inlay("L8",[(71,-43,61),(96,24,63),(132,74,55),(115,18,67)],6)
    finish_mesh()

    begin("cascade")
    blade = [(0,46,0,1,0,1,.54),(0,2,24,36,-1,20,.8),
             (0,-85,59,53,-3,31,.86),(0,-175,83,60,-5,46,1.08),
             (0,-232,91,55,-5,53,1.02),(0,-293,98,40,-2,43,.98),
             (0,-355,105,26,-1,31,.91),(0,-419,112,10,0,13,.8),
             (0,-460,110,1,0,1,1.21)]
    vane(blade, [(-1,0,"E4",.72),(-.88,.22,"E7",1.23),(-.76,.34,"E1",.66),
                 (-.4,.76,"E2",.89),(0,1,"E3",1.23),(.38,.73,"Ec",1.01),
                 (.78,.32,"Ea",.57),(.91,.16,"E5",1.27),(1,0,"E4",.7)],
         [(-1,0,"E4",.72),(-.63,-.62,"E2",.73),(0,-1,"Ea",.71),(.67,-.56,"E1",.81),(1,0,"E4",.7)])
    inlay("M7",[(0,-51,82),(-31,-202,126),(0,-353,141),(31,-202,127)],19,.87)
    inlay("E1",[(0,-95,109),(-22,-208,144),(0,-319,151),(22,-208,144)],9,.79)
    inlay("L8",[(0,-139,129),(-13,-213,155),(0,-279,159),(13,-213,155)],7,.79)
    jewel("M6",0,-360,138,11,29,8)
    for s in [-1,1]:
        sweep("M6",[(s*9,-105,95,1),(s*25,-151,117,2.3,1.17,"M7"),
                    (s*36,-199,120,3),(s*34,-228,123,2.5),
                    (s*26,-263,127,2),(s*18,-310,134,1)],4)
    finish_mesh()

    begin("stole")
    path = [(0,-481,77,75,0,27,.71),(0,-381,77,91,0,35,.85),
            (0,-315,90,113,0,39,.91),(0,-264,100,129,0,40,1),
            (0,-188,107,149,0,41,.98),(0,-88,122,162,0,46,1),
            (0,-30,112,161,0,42,1.08),(0,6,102,135,0,29,.86),
            (0,31,86,84,0,11,.63)]
    front = [(-1,-1.48,"F0",.52),(-.83,-.54,"Fb",.84),(-.63,.12,"Fa",.71),
             (-.56,.32,"F3",.98),(-.51,.36,"F6",1.16),(-.45,.36,"Fa",.75),
             (-.21,.85,"Fb",.91),(0,1,"F1",1),(.21,.85,"Fb",.91),
             (.45,.36,"Fa",.75),(.51,.36,"F6",1.16),(.56,.32,"F3",.98),
             (.63,.12,"Fa",.71),(.83,-.54,"Fb",.84),(1,-1.48,"F0",.52)]
    vane(path, front)
    finish_mesh()

    begin("cincture")
    # Pivoted central jewel and collar.
    lathe("M3",[(-11,43,64,0,0,.69),(0,51,79,0,0,.88,"M6"),(6,49,77,0,0,1.33,"M7"),
                (11,44,71,0,0,.71,"M5"),(13,40,67,0,0,.66,"M0"),
                (20,35,62,0,0,1.19,"M1"),(23,28,54,0,0,.72,"M0"),
                (25,25,50,0,0,1.23,"M7"),(27,20,41,0,0,.76,"M3")],4,axis="z")
    jewel("L8",0,0,26,17,36,9)
    finish_mesh()

    begin("sunSeal")
    # Traced shoulder sash, separated from the outer crystal beneath.
    sweep("M5",[(4,-129,181,2),(41,-95,171,4),(79,-42,162,5,1.27,"M7"),
                (111,21,140,4),(126,63,122,2)],6)
    sweep("M5",[(72,-110,155,2),(105,-71,153,4),(125,-29,140,3),
                (132,32,123,1)],5)
    finish_mesh()

    begin("sunCowl")
    lathe("F1", [(-41,116,101,0,4,.48),(-19,99,96,0,0,.92),
                 (6,96,90,0,0,.81),(34,101,88,0,-3,1.2,"F3"),
                 (52,105,89,0,-5,.74,"Fa")],16,.84)
    lathe("M6",[(40,105,91,0,-2,.89),(48,109,94,0,-4,1.29),
                (56,107,91,0,-4,.73)],16,cap=False)
    # Embrace the face from behind. Leave the eyes and floating shards clear.
    for s in [-1,1]:
        sweep("M5",[(s*8,-37,103,5),(s*61,11,83,7,1.29),
                    (s*92,43,44,8,1.12),(s*107,85,-16,6),
                    (s*122,117,-58,2,1.35)],5)
    finish_mesh()

    begin("coronet")
    path = [(58,-106,-32,2,0,2,.78),(81,-58,-43,16,-9,19,.93),
            (88,-14,-45,25,-11,25,1.1),(86,38,-39,25,-8,24,1.15),
            (80,91,-43,18,-6,19,.91),(87,132,-58,11,-4,14,1.1),
            (104,184,-78,1,0,1,1.3)]
    vane(path, [(-1,0,"M3",.8),(-.73,.41,"M7",1.2),(-.38,.67,"M3",.73),
                (0,1,"M6",1.26),(.68,.4,"M7",.93),(1,0,"M3",.71)],
         [(-1,0,"M3",.8),(-.6,-.66,"M6",1),(0,-1,"M4",.89),(.58,-.71,"M7",1.22),(1,0,"M3",.71)])
    # Crescent at the temple, tapering to the jaw.
    sweep("M5",[(42,-91,59,1),(64,-58,51,4),(77,-21,39,6),
                (82,13,33,7),(81,41,29,6),(69,84,20,4),(56,107,22,1)],6)
    jewel("M7",82,15,35,12,40,9)
    jewel("L8",82,16,43,6,21,4)
    finish_mesh()

    begin("sunRerebrace")
    lathe("S4",[(-315,28,29,0,0,.57),(-285,34,36,0,0,.8),(-244,43,41,0,0,1,"S5"),
                (-198,51,55,0,0,1.14,"S6"),(-147,59,59,0,0,1.21,"S4"),
                (-80,65,63,0,0,1.07,"S5"),(-45,53,57,0,0,.62,"S3")],8)
    lathe("M3",[(-168,54,59),(-163,61,62,0,0,1.28,"M7"),(-147,62,64,0,0,.97,"M5"),
                (-144,60,61,0,0,.71,"M4")],10,.93,cap=False)
    # Raised, arched shoulder guard. A four-tone glaze picks out the ribs.
    def lobes(i,j,a,c):
        return ("E6",1.19) if j%4==2 and 1<i<8 else (c, .97+.09*cos(a*3))
    lathe("E1",[(-126,67,67,0,0,.7),(-116,82,81,0,0,.91,"E2"),
                (-107,84,86,0,0,1.19,"E6"),(-85,91,89,1,-3,.98,"E2"),
                (-42,103,93,3,-1,.97,"Ea"),(6,98,87,11,-4,1.06,"Eb"),
                (41,77,68,19,-5,1.11,"E2"),(63,43,46,30,-5,1.06,"E3"),
                (71,21,24,34,-5,.92,"E4"),(82,3,5,39,-5,.95,"E6")],16,paint=lobes)
    lathe("M6",[(-132,66,65,0,0,.72),(-127,77,78,0,0,1.3,"M7"),
                (-119,80,82,0,0,.86,"M5")],12,cap=False)
    jewel("M7",7,-39,90,22,44,12)
    jewel("L9",7,-39,101,10,21,5)
    sweep("L9",[(1,-187,54,4),(1,-211,51,3),(1,-276,40,1)],6)
    finish_mesh()

    begin("sunPauldron")
    # Gold sunburst, forged over the outside shoulder. The two opposing
    # arcs split around the luminous center. Each ring has actual relief.
    lathe("M0",[(81,38,37,0,0,.73),(95,38,37,0,0,.94,"M3"),
                (109,36,35,0,0,1.14,"M7"),(112,33,32,0,0,.96,"M5"),
                (111,27,27,0,0,.68,"M1"),(110,23,23,0,0,.9,"M0")],10,
          axis="x", at=(0,-41,0))
    lathe("L9",[(110,18,18),(116,11,11)],8,axis="x",at=(0,-41,0))
    for i in range(10):
        a=tau*i/10
        end = 61 if i%2==0 else 47
        path = [(107,-41+31*sin(a),31*cos(a),3.9,.93),
                (102,-41+43*sin(a),43*cos(a),4.1,1.3,"M7"),
                (91,-41+end*sin(a),end*cos(a),1)]
        sweep("M5",path,4)
    finish_mesh()

    begin("sunBracer")
    lathe("S3",[(-277,27,28),(-249,31,34),(-41,49,48),
                (-16,49,44,0,0,1.21,"S5"),(18,39,39,0,0,.95,"S4"),
                (38,11,12,0,0,1,"S6")],9)
    lathe("E3",[(-269,39,42,0,0,.62),(-248,47,51,0,0,.93,"E6"),
                (-232,43,48,0,0,.93,"E1"),(-180,47,49),
                (-110,59,61,0,0,1.23,"E4"),(-66,67,62,3,0,1,"E5"),
                (-40,65,58,7,0,.97,"E1"),(-24,43,39,6,0,.62)],10,.86)
    path = [(0,-265,39,2,0,3,.76),(3,-201,41,27,1,22,1),
            (7,-133,48,47,2,34,1.03),(10,-72,47,58,3,42,1.01),
            (15,-33,42,52,3,41,.93),(19,12,29,29,2,34,1.02),
            (24,67,17,2,0,3,1.32)]
    vane(path,[(-1,0,"E4",.86),(-.79,.38,"E7",1.3),(-.59,.54,"Ea",.95),
               (0,1,"E2",1.25),(.66,.46,"E1",.91),(.85,.27,"E7",1.36),(1,0,"E4",.84)],
          [(-1,0,"E5",.81),(0,-.54,"E3",1.21),(1,0,"E5",.81)])
    inlay("M7",[(3,-207,66),(-12,-78,81),(17,13,64),(33,-64,81)],14)
    inlay("L8",[(4,-166,81),(-2,-80,93),(16,-20,87),(22,-70,94)],5)
    lathe("M7",[(-254,48,53,0,0,.84),(-247,50,55,0,0,1.25),(-239,48,53,0,0,.74)],10,cap=False)
    finish_mesh()



def chitin():
    board("hive")
    begin("elytron")
    # Section of a beetle wing case. The underside and root are occluded
    # by the gaster. Follow the dorsal ridge all the way to the stern.
    contours = [(155,114,129,-52,.7),(106,168,196,-73,.85),
                (32,210,236,-84,1),(-78,243,254,-127,1.09),
                (-191,256,257,-147,1.14),(-314,251,244,-161,1.1),
                (-423,229,215,-159,1.04),(-520,176,153,-121,.94),
                (-576,112,97,-102,.87),(-603,57,32,-65,.72),(-618,7,-13,-27,.65)]
    curve = [(0,1,"S1",.5),(.044,1,"S6",1),(.11,.99,"S3",.64),
             (.27,.97,"S4",1.1),(.46,.91,"S4",1.15),(.55,.86,"S2",.8),
             (.65,.8,"S2",.73),(.72,.74,"S5",1.14),(.84,.59,"S3",.97),
             (.94,.43,"S3",.83),(1,.19,"S2",.73),(.99,-.14,"S6",1.09),
             (.93,-.43,"S1",.8),(.78,-.78,"S2",.69),(.58,-1,"S1",.6)]
    rows = []
    for i, (z, w, top, bottom, value) in enumerate(contours):
        row = []
        for j, (u,v,tone,k) in enumerate(curve):
            if j==7 and i%3==2:
                k *= .24
            if (i,j) in [(3,8),(5,9),(6,4),(1,5),(4,4),(8,5)]:
                tone,k = "S1",.45
            if i in (7,8) and j in (4,6):
                tone,k = "S6",1.32
            x = 3 + u*w
            y = top*v if v>=0 else -bottom*v
            row.append(put((x,y,z),tone,k*value,(u*.96,i/10)))
        rows.append(row)
    join(rows, False)
    # Copper tracer lines. These break up the long arc behind the forebody.
    sweep("M6",[(67,118,144,1),(116,158,98,4),(164,162,26,6),
                (197,164,-70,5),(209,161,-189,3),(204,149,-314,1)],5)
    sweep("S5",[(44,95,-573,1),(113,122,-536,5,1.19),(162,125,-486,8,1.1),
                (195,127,-429,5),(211,136,-367,2)],5)
    finish_mesh()

    begin("scute")
    # A shallow interlocking breastplate: an ochre flange and a deep
    # jade center, with side returns under the arm.
    path = [(0,66,117,149,0,36,.48),(0,44,115,191,0,62,.87),
            (0,24,109,204,0,82,1),(0,9,108,206,0,87,1.1),
            (0,-4,106,200,0,88,.96),(0,-21,96,182,0,94,.86),
            (0,-38,94,158,0,101,.75)]
    profile = [(-1,-.75,"S1",.51),(-.86,.1,"S3",.68),(-.58,.57,"S3",.87),
               (-.26,.88,"S2",.72),(-.09,.96,"S4",1),(0,1.06,"S5",1.07),
               (.09,.96,"S4",1),(.26,.88,"S2",.72),(.58,.57,"S3",.87),
               (.86,.1,"S3",.68),(1,-.75,"S1",.51)]
    rows = []
    for i,(x,y,z,wx,dy,bow,v) in enumerate(path):
        row = []
        for j,(u,hue,c,k) in enumerate(profile):
            p = (x+wx*u, y-68*(1-abs(u))**1.36, z+bow*hue)
            factor = .61 if i==6 else 1
            row.append(put(p,"S6" if i==4 else c,v*k*factor,((u+1)/2,i/6)))
        rows.append(row)
    join(rows,False)
    finish_mesh()

    begin("gorget")
    # Interlocking throat guard and rank insignia.
    lathe("F1",[(-23,177,126,0,5,.63),(-9,178,132,0,3,.88,"Fb"),
                (19,171,139,0,4,.97,"Fa"),(49,156,136,0,0,.96,"Fb"),
                (67,138,129,0,0,.77,"F2")],14,.8)
    lathe("M6",[(55,152,137,0,2,.77),(64,150,135,0,1,1.21,"M7"),
                (71,137,128,0,1,.8,"M5")],14,.84,cap=False)
    for s in [-1,1]:
        sweep("M6",[(s*140,35,82,3),(s*109,22,123,6),(s*75,5,146,7),
                    (s*39,-8,166,7,1.1,"M7"),(s*11,-24,178,5)],6)
    jewel("E0",0,-14,173,49,39,11)
    jewel("M6",0,-14,184,33,26,9)
    jewel("L8",0,-14,193,17,12,3)
    finish_mesh()

    begin("sensillum")
    sweep("S2", [(-12,-16,0,12,.78),(-4,-6,0,17),(10,8,-4,15,1.16,"S5"),
                 (20,26,-8,10),(30,43,-10,7),(44,61,-11,7),
                 (59,76,-10,8,1.05,"S6"),(77,89,-7,6),(91,96,-3,5)],7)
    lathe("S1",[(-18,19,23,0,0,.71),(-9,21,25,0,0,.84,"S3"),
                (3,17,20,1,0,1.27,"S5"),(9,13,15,4,-2,.74,"S2")],8)
    finish_mesh()

    begin("flagellum")
    sweep("S2", [(-6,-3,-2,6),(0,0,0,8,1.14,"S6"),(9,4,3,6),
                 (29,11,9,5),(59,13,23,4),(77,8,35,5,1.22,"S5"),(91,0,44,6),
                 (101,-9,52,8,1,"S6"),(105,-15,55,6,1.33,"S6"),(108,-22,60,2)],6)
    lathe("L8",[(-24,1,1,108,60),(-17,5,6,106,59),(-12,3,4,105,59)],6)
    finish_mesh()

    begin("kneeFin")
    path = [(24,-196,42,1,0,2,.74),(17,-128,45,19,0,18,.91),
            (8,-56,47,42,1,25,1),(0,4,45,65,1,37,1),
            (3,44,17,56,1,47,1.1),(9,78,-1,35,0,32,1.18),
            (18,116,-17,2,0,3,1.14)]
    vane(path,[(-1,0,"S1",.81),(-.73,.54,"S4",.94),(-.3,.84,"S2",.73),
               (0,1,"S6",1.18),(.35,.78,"S4",1.06),(.84,.19,"S3",.87),(1,0,"S1",.72)],
         [(-1,0,"S1",.81),(0,-.8,"S3",1),(1,0,"S1",.81)])
    jewel("M6",1,10,81,14,41,7)
    for s in [-1,1]:
        inlay("S5",[(s*7,14,78),(s*42,30,57),(s*36,18,65),(s*9,4,81)],3)
    finish_mesh()

    begin("tibialCuff")
    lathe("E2",[(0,31,31,0,0,.61),(6,34,33,0,0,1.22,"E6"),
                (23,32,32,0,0,1,"Ea"),(50,32,34,0,0,.92,"Ea"),
                (61,31,32,0,0,1.25,"E6"),(66,30,28,0,0,.51)],7,cap=False)
    finish_mesh()

    begin("hiveBracer")
    path = [(0,-259,43,3,0,5,.72),(-2,-230,44,33,0,20,.88),
            (-1,-168,51,45,0,22,1.01),(0,-97,64,53,0,31,1.07),
            (4,-39,69,56,0,34,1.15),(3,3,54,37,0,22,1),
            (0,35,39,2,0,3,1)]
    vane(path,[(-1,-.28,"E1",.81),(-.83,.16,"E6",1.19),(-.52,.62,"Ea",.77),
               (0,1,"E4",1.27),(.54,.56,"E2",.98),(.82,.19,"E6",1.26),(1,-.28,"E1",.82)],
         [(-1,-.28,"E1",.81),(0,-.89,"E3",1),(1,-.28,"E1",.81)])
    jewel("M6",3,-65,99,22,47,11)
    jewel("L8",3,-65,109,8,23,3)
    finish_mesh()

    begin("coxa")
    # A raised mantle fitted over the socket.
    path = [(48,-142,29,4,0,4,.66),(59,-114,45,53,1,50,.9),
            (61,-54,47,70,4,62,1),(53,-1,33,79,0,62,1.11),
            (55,44,13,63,2,56,1.05),(81,84,-9,39,0,31,1.12),
            (119,121,-38,2,0,2,1.14)]
    vane(path,[(-1,0,"S2",.78),(-.8,.49,"S5",1.24),(-.46,.78,"S2",.71),
               (-.06,1,"S6",.83),(.28,.92,"S4",.94),(.62,.7,"S2",1),
               (.91,.26,"S6",1.29),(1,0,"S1",.9)],
         [(-1,0,"S2",.78),(-.63,-.74,"S3",.84),(0,-1.51,"S2",.76),
          (.54,-.78,"S3",1),(.94,-.26,"S6",.98),(1,0,"S1",.9)])
    inlay("M6",[(35,-22,103),(61,14,93),(92,-11,96),(60,-51,113)],8)
    jewel("E1",61,-13,108,14,14,5)
    finish_mesh()


def optical():
    board("relay")
    begin("focusingRing")
    # Nine station camera bezel, with raised grip, lip and chamfered
    # graduated lens ring. Drawing zero is the front of the projection stack.
    lathe("M0",[(-41,97,97,0,0,.48),(-33,103,103,0,0,.52,"M1"),
                (-20,107,107,0,0,.98,"Mc"),(-15,108,108,0,0,1.23,"Md"),
                (-8,108,108,0,0,.84,"Mb"),(6,109,109,0,0,1.2,"M0"),
                (9,111,111,0,0,.85,"M6"),(13,111,111,0,0,1.2,"M7"),
                (16,109,109,0,0,.63,"M0"),(28,108,108,0,0,1.02,"M1"),
                (35,105,105,0,0,.94,"M5"),(37,102,102,0,0,1.26,"Md"),
                (37,91,91,0,0,.81,"M1"),(35,87,87,0,0,1.04,"M6"),
                (32,86,86,0,0,.62,"M0")],32,axis="z",cap=False)
    for j in range(40):
        a = tau*j/40
        sa,ca = sin(a),cos(a)
        large = j%5==0
        width = 2.4 if large else 1.25
        rim = [(ca*r+sa*l,sa*r-ca*l,37.4) for r,l in
               [(92 if large else 97,-width),(101,-width),(101,width),(92 if large else 97,width)]]
        faces.append([put(p,"L9" if large else "Md",1.01,(.5,.2)) for p in rim])
    finish_mesh()

    begin("iris")
    # Reflector vanes around the inner aperture. Leave the center and
    # shutter path free. Rotate independently from the outer index.
    lathe("M1",[(9,85,85,0,0,.8),(13,85,85,0,0,1.15,"M5"),
                (14,82,82,0,0,1,"M6"),(14,73,73,0,0,.89,"M1"),
                (14,71,71,0,0,.98,"Mb"),(12,70,70,0,0,.48,"M0")],32,axis="z",cap=False)
    for j in range(16):
        a = tau*j/16
        points = [(r*cos(a+t),r*sin(a+t),z) for t,r,z in
                  [(0,81,15),(.15,81,15),(.29,73,15),(.19,73,15)]]
        faces.append([put(p,"Mc" if j%4 else "M6",.89 if j%4 else 1.13,(.5,.65)) for p in points])
    finish_mesh()

    begin("rangeArm")
    # Second dial, indexed independently of the shutter.
    inlay("E0",[(-18,108,14),(-14,116,23),(14,116,23),(18,108,14),
                (15,102,39),(-15,102,39)],7,.91)
    inlay("Le",[(-9,110,43),(9,110,43),(0,96,43)],2)
    finish_mesh()

    begin("cameraHood")
    # Compound, split shell with running rebates. Leave most of the painted
    # portrait housing exposed in the front quadrant.
    rows = []
    for i, (z,r,k) in enumerate([(-125,.39,.57),(-110,.6,.9),(-96,.708,1.03),
                                     (-71,.813,1),(-34,.967,1),(-23,.978,1.18),
                                     (4,1.016,1.05),(23,1.016,.97),(52,.95,1.11),
                                     (73,.882,.98),(88,.809,.63)]):
        row = []
        for j in range(10):
            t = j/9
            a = -.73+.075*i+.065*sin(i*.96)+1.19*t
            curve = r-.041*(j in [0,9])
            jet = "E0" if j in [0,9] else "E3" if i<7 else "E4"
            if i in [4,6]:
                jet = "Ec" if j<=3 else "E2"
            if i==5:
                jet = "E9" if j<=3 else "E0"
            if i>=7 and j in [1,8]:
                jet = "E2"
            row.append(put((160*curve*sin(a),150*curve*cos(a),z),jet,
                           k*(.66 if j in [0,9] else .92 if j in [1,8] else 1.04),(t,i/10)))
        rows.append(row)
    join(rows,False)
    finish_mesh()

    begin("trunnion")
    # The X-axis bearing links the sensor housing to the moving fin.
    lathe("M0",[(-15,47,47),(0,50,50,0,0,.81,"Mb"),(4,49,49,0,0,1.17,"Md"),
                (8,41,41,0,0,.66,"M0"),(18,42,42,0,0,1.02,"M1"),
                (23,39,39,0,0,.93,"M6"),(25,34,34,0,0,1.24,"M7"),
                (25,29,29,0,0,.61,"M0"),(17,25,25,0,0,.91,"M1")],
          16,axis="x",cap=False)
    lathe("L9",[(19,24,24),(22,24,24),(22,19,19)],14,axis="x",cap=False)
    lathe("M0",[(18,19,19),(22,18,18),(24,12,12,0,0,1.1,"Mb")],12,axis="x")
    finish_mesh()

    begin("deflector")
    path = [(1,-24,-19,3,0,4,.67), (5,-12,-27,17,0,11,.86),
            (8,17,-42,19,0,24,.98),(13,33,-68,16,0,36,1.03),
            (21,45,-107,12,0,39,1.04),(29,64,-151,9,0,28,1.05),
            (34,80,-195,5,0,9,1.12),(35,84,-202,2,0,3,.82)]
    vane(path,[(-1,0,"E0",.71),(-.87,.66,"E5",.93),(-.57,.96,"Ed",1.15),
               (.46,.92,"E3",1.03),(.92,.69,"E2",.94),(1,0,"E0",.6)],
         [(-1,0,"E0",.71),(-.64,-.89,"E2",.71),(.75,-.73,"E5",.98),(1,0,"E0",.6)])
    sweep("M6",[(17,24,-53,2),(26,40,-88,3),(33,50,-123,3),(39,70,-168,2)],5)
    sweep("L9",[(34,71,-165,4),(35,78,-183,5),(36,83,-196,3)],5)
    finish_mesh()

    begin("rearDiopter")
    lathe("Mb",[(-119,82,82,0,0,.74),(-127,78,78,0,0,1.06,"Md"),
                (-130,73,73,0,0,.56,"M0"),(-146,72,72,0,0,.97,"M1"),
                (-150,70,70,0,0,1.24,"M5"),(-151,62,62,0,0,1.21,"Md"),
                (-149,56,56,0,0,.8,"M0"),(-154,53,53,0,0,1.04,"Mb"),
                (-157,48,48,0,0,1.12,"M6"),(-156,43,43,0,0,.74,"M1"),
                (-149,34,34,0,0,.66,"M0")],20,axis="z",cap=False)
    for j in range(6):
        a = j*tau/6
        lathe("M0",[(-151,5,5),(-154,5,5,0,0,1,"M5")],6,axis="z",
              at=(65*cos(a),65*sin(a),0))
    finish_mesh()

    begin("relayArm")
    # Stacked bearing and dual hydraulic lines. A hinged yellow latch
    # differences the service seam from the position readout.
    lathe("M1",[(-224,46,49),(-217,53,54,0,0,1,"M5"),(-206,53,54,0,0,1.1,"Md"),
                (-201,48,49,0,0,.8,"M0"),(-117,45,45),(-69,48,48),(-36,45,45)],10)
    lathe("E2",[(-191,61,62,0,0,.74),(-185,65,66,0,0,.96,"E4"),
                (-163,66,68,0,0,1.04,"E3"),(-113,72,73,0,0,1.12,"E3"),
                (-76,76,73,0,0,.99,"E2"),(-67,73,70,0,0,.83,"E1"),
                (-61,60,61,0,0,.65,"E0")],10,.79)
    for s in [-1,1]:
        sweep("Mb",[(s*28,-221,-32,6),(s*28,-187,-65,6),
                    (s*27,-116,-74,6,1.21,"Md"),(s*26,-69,-72,6,1.14,"M5"),
                    (s*21,-24,-52,6,.8)],6)
    inlay("E0",[(-21,-181,64),(-22,-87,73),(-16,-76,73),(16,-76,73),
                (22,-87,73),(21,-181,64)],8)
    inlay("L9",[(-6,-163,73),(-6,-92,83),(6,-92,83),(6,-163,73)],3)
    jewel("Me",0,-178,74,9,8,4)
    # Protective copper ties on the rear pair of oil lines.
    for y,z in [(-153,-72),(-104,-77)]:
        sweep("M6",[(-38,y,z+13,3),(-27,y,z-5,4),(-17,y,z-4,4,1.3,"M7"),
                    (19,y,z-4,4),(28,y,z-5,4),(36,y,z+13,3)],4)
    finish_mesh()

    begin("shoulderMotor")
    lathe("M0",[(-69,39,39),(-63,57,58,0,0,1,"M5"),(-39,66,66,0,0,.73,"M1"),
                (5,71,71,0,0,.89,"Mb"),(48,74,74,0,0,1.1,"M5"),
                (56,72,72,0,0,.66,"M0"),(59,67,67,0,0,.87,"M1"),
                (76,68,68,0,0,1.11,"M6"),(82,65,65,0,0,1.18,"Md"),
                (84,56,56,0,0,.78,"M1"),(74,42,42,0,0,.61,"M0")],14,axis="x",cap=False)
    lathe("L9",[(76,46,46),(81,46,46),(81,38,38)],12,axis="x",cap=False)
    lathe("M0",[(72,38,38),(82,34,34,0,0,.96,"M5"),(88,26,26,0,0,1.25,"Mc")],10,axis="x")
    finish_mesh()

    begin("engineNacelle")
    lathe("E0",[(-236,55,76),(-215,67,91,0,0,.79,"E2"),
                (-200,74,99,0,0,1.03,"E4"),(-181,77,103,0,0,.72,"E1"),
                (-152,79,106,0,0,.96,"E3"),(-72,87,117,0,0,1.12,"E4"),
                (-1,86,113,0,0,1.04,"E3"),(53,75,102,0,0,1.09,"E2"),
                (88,66,88,0,0,1.04,"E4"),(118,45,56,0,0,.87,"E2"),
                (132,28,37,0,0,1.27,"Ec"),(135,20,29,0,0,.75,"E1")],12,.88)
    for y,w,d in [(-198,78,105),(23,87,114)]:
        lathe("M1",[(y-12,w-4,d-4),(y-8,w,d,0,0,1.24,"Md"),
                    (y+5,w,d,0,0,.91,"Mb"),(y+9,w-4,d-4,0,0,.81,"M1")],12,.88,cap=False)
    lathe("M1",[(-286,66,66),(-280,68,68,0,0,1.09,"M5"),(-271,67,67,0,0,1.15,"M6"),
                (-263,61,61,0,0,.69,"M0"),(-247,56,56,0,0,.95,"M5"),(-228,51,57)],12)
    inlay("E0",[(-32,-174,106),(-39,-15,111),(0,15,114),(39,-15,111),
                (32,-174,106),(0,-197,107)],13)
    inlay("L9",[(-6,-128,128),(-8,-7,128),(8,-7,128),(6,-128,128)],2)
    jewel("M6",0,-148,125,12,16,5)
    for j in range(4):
        x,y = 83-j*1.7,-42-j*35
        sweep("M1",[(x-5,y+14,-45,3),(x+2,y,0,6),(x-5,y-14,45,3)],5)
    for i in range(3):
        z = (i-1)*14
        sweep("Me",[(75,-153,z-2,2),(80,-169,z+3,2)],4)
    finish_mesh()

    begin("fieldCan")
    # Reactor bell, anodised cap, throttle ring. Profile follows the jets.
    lathe("E1",[(-309,113,117,0,0,.76),(-278,145,149,0,0,1.02,"E2"),
                (-245,161,158,0,0,1.03,"E3"),(-217,174,167,0,0,1.1,"E4"),
                (-194,181,171,0,0,.8,"E2"),(-179,184,172,0,0,.94,"E3"),
                (-111,189,176,0,0,1.12,"E3"),(-63,195,179,0,0,1.16,"E4"),
                (-41,191,177,0,0,.79,"E1"),(-18,192,175,0,0,.95,"E2"),
                (23,191,169,0,0,1.11,"E3"),(58,171,158,0,0,1.08,"E4"),
                (89,139,130,0,0,1,"E3"),(104,112,103,0,0,.92,"E2")],16,.85)
    for y,w,d in [(-32,195,182),(-187,189,176),(-270,155,157)]:
        lathe("M0",[(y-13,w-9,d-9),(y-8,w,d,0,0,1,"M1"),(y-6,w+3,d+3,0,0,1.2,"Mc"),
                    (y+4,w+3,d+3,0,0,.87,"M5"),(y+16,w,d,0,0,.76,"M1")],16,.85,cap=False)
    for s in [-1,1]:
        for i in range(3):
            lathe("M0",[(172,8,8),(181,8,8,0,0,1.29,"Md"),(181,4,4,0,0,1.02,"Mb")],6,
                  at=(s*90,-65-i*41,0),axis="z")
    finish_mesh()

    begin("turbine")
    lathe("M1",[(-432,121,121,0,0,.81),(-426,125,125,0,0,1.23,"Md"),
                (-407,119,119,0,0,.86,"Mb"),(-371,99,99,0,0,.89,"M0"),
                (-356,94,94,0,0,1.11,"M6"),(-342,96,96,0,0,1.18,"M7"),
                (-329,103,103,0,0,.68,"M1"),(-308,118,118,0,0,.89,"M5")],16)
    for j in range(12):
        a=tau*j/12
        sweep("M5",[(119*sin(a),-411,119*cos(a),3),
                    (107*sin(a+.076),-386,107*cos(a+.076),7,1.24,"Mc"),
                    (96*sin(a+.161),-359,96*cos(a+.161),4)],5)
    finish_mesh()

    begin("collarMotor")
    lathe("M1",[(12,74,74),(56,78,78,0,0,.84,"M5"),(75,88,88,0,0,1.16,"Mc"),
                (80,85,85,0,0,.71,"M1"),(86,68,68,0,0,.65,"M0"),(117,58,58),
                (122,71,71,0,0,1.19,"Md"),(151,69,69,0,0,.77,"M1")],14)
    lathe("L9",[(95,66,66),(103,66,66)],14,cap=False)
    finish_mesh()

    begin("bridgePanel")
    # Inclined bridge for the hexagonal processor insignia.
    path = [(0,-231,102,59,0,17,.59),(0,-207,113,95,0,27,.78),
            (0,-194,117,126,0,31,.94),(0,-146,120,159,0,41,1),
            (0,-69,120,175,0,43,1.06),(0,-24,119,183,0,44,1.08),
            (0,6,126,171,0,28,1.03),(0,38,108,125,0,24,.89),
            (0,53,81,90,0,20,.78)]
    vane(path,[(-1,-1,"E0",.71),(-.93,.02,"E4",1.09),(-.79,.49,"E3",1),
               (-.55,.71,"E1",.71),(-.47,.82,"E5",.97),(-.4,.93,"E4",.99),
               (0,1,"E2",.98),(.4,.93,"E4",.99),(.47,.82,"E5",.97),
               (.55,.71,"E1",.71),(.79,.49,"E3",1),(.93,.02,"E4",1.09),(1,-1,"E0",.71)])
    lathe("M1",[(141,79,79),(166,82,82,0,0,1.07,"Mb"),
                (176,75,75,0,0,1.25,"Md"),(178,66,66,0,0,.61,"M0"),
                (175,60,60,0,0,1,"M1")],6,axis="z",at=(0,-109,0))
    lathe("M6",[(175,50,50),(181,54,54,0,0,1.35,"M7"),(181,50,50)],12,
          axis="z",at=(0,-109,0),cap=False)
    for s in [-1,1]:
        rim = [(s*x,y,z) for x,y,z in [(76,-175,143),(94,-67,153),(133,-30,146),
                                         (132,-95,146),(106,-174,143)]]
        inlay("E0",rim,15)
        rim = [(s*x,y,z) for x,y,z in [(90,-154,162),(108,-71,172),(118,-72,172),(99,-154,162)]]
        inlay("L9",rim,2)
        inlay("M6",[(s*91,-36,157),(s*136,-9,147),(s*142,5,143),(s*93,-7,155)],8)
    finish_mesh()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--blend", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--")+1:] if "--" in sys.argv else sys.argv[1:])
    if not (args.out or args.blend):
        parser.error("specify --out or --blend")
    if not bpy.app.background:
        parser.error("run in a background Blender session")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    solar()
    chitin()
    optical()
    if args.out:
        bake(args.out)
    if args.blend:
        bpy.ops.wm.save_as_mainfile(filepath=str(args.blend.resolve()))


if __name__ == "__main__":
    main()
