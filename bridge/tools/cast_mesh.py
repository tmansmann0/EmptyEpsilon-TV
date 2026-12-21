"""Shared scene, indexed sculpt, palette and relative key export for Blender 4.5."""
import json
from math import pi, exp
from pathlib import Path

import bpy
from mathutils import Vector

from cast_mouth import oral_colors

ROOT = Path(__file__).resolve().parents[1]

# Orthographic sculpt units in the game, metres, Z up in Blender.
def to_scene(p):
    x, y, z = p
    return Vector((x, -z, 171-y))*.01

def to_game(p):
    return [round(x, 2) for x in (100*p.x, 171-100*p.z, -100*p.y)]

def bell(x, r):
    return exp(-(x/r)**2)

def clamp(x):
    return min(1, max(0, x))

def mix(a, b, f):
    return a+(b-a)*f

# Slots 0–4 take their pigments from the editor. Others are fixed recesses,
# mouth lining, iris reflections and the shadows of the horn rolls.
palette = []
def set_colors(colors, extra=None):
    palette[:] = colors + ['211218','35151b','140d16','652a2e','8c3c36',
        '27100a','fff7cf','1d1211','482120'] + oral_colors + (extra or [])

def rgb(n):
    return [(int(palette[n][i:i+2],16)/255)**2.2 for i in (0,2,4)]

class Sculpt:
    def __init__(self):
        self.verts, self.faces, self.shades, self.uvs, self.keys = [], [], [], [], {}

    def point(self, p, slot, gain=1, uv=None, moves=None):
        i = len(self.verts)
        self.verts.append(p)
        self.shades.append((slot,gain))
        x,y = uv or p[:2]
        self.uvs.append(((416+x)/1664,1-y/932))
        for name,delta in (moves or {}).items():
            if max(map(abs,delta))>.002:
                self.keys.setdefault(name,{})[i] = delta
        return i

    def strip(self, rows, loop=False):
        for upper,lower in zip(rows,rows[1:]):
            assert len(upper)==len(lower)
            for j in range(0 if loop else 1,len(upper)):
                face = tuple(dict.fromkeys((upper[j-1],lower[j-1],lower[j],upper[j])))
                if len(face)>=3:
                    self.faces.append(face)

    def object(self, name, mat):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([to_scene(v) for v in self.verts], [], self.faces)
        assert not mesh.validate(verbose=True)
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        mesh.materials.append(mat)
        mesh.uv_layers.new(name='Call sheet')
        mesh.color_attributes.new(name='Tint',type='FLOAT_COLOR',domain='POINT')
        mesh.attributes.new(name='pigment',type='INT',domain='POINT')
        mesh.attributes.new(name='gain',type='FLOAT',domain='POINT')
        for i,(slot,k) in enumerate(self.shades):
            mesh.attributes['pigment'].data[i].value = slot
            mesh.attributes['gain'].data[i].value = k
            mesh.color_attributes['Tint'].data[i].color = [c*k for c in rgb(slot)] + [1.]
        for loop in mesh.loops:
            mesh.uv_layers.active.data[loop.index].uv = self.uvs[loop.vertex_index]
        obj.shape_key_add(name='Basis')
        for name,offsets in self.keys.items():
            key = obj.shape_key_add(name=name,from_mix=False)
            key.slider_min = -1 if name in ('Gaze X','Gaze Y','Brow tilt','Snout','Jaw width','Scutes','Crown') else 0
            for i,delta in offsets.items():
                key.data[i].co += to_scene(delta)-to_scene((0,0,0))
        return obj

def paint(image=None):
    mat = bpy.data.materials.new('Kraylor / mineral glaze' if image else 'Keratin and enamel')
    mat.use_nodes = True
    tree = mat.node_tree
    vertex = tree.nodes.new('ShaderNodeVertexColor')
    vertex.layer_name = 'Tint'
    vertex.location = (-620,-120)
    src = vertex.outputs[0]
    if image:
        shade = tree.nodes.new('ShaderNodeAttribute')
        shade.attribute_name = 'gain'
        shade.location = (-670,-320)
        src = shade.outputs['Fac']
        sample = tree.nodes.new('ShaderNodeTexImage')
        sample.image = image
        sample.location = (-780,260)
        mult = tree.nodes.new('ShaderNodeMixRGB')
        mult.blend_type = 'MULTIPLY'
        mult.inputs[0].default_value = 1
        mult.location = (-280,240)
        tree.links.new(sample.outputs[0],mult.inputs[1])
        tree.links.new(src,mult.inputs[2])
        src = mult.outputs[0]
    bsdf = tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value = .69
    tree.links.new(src,bsdf.inputs['Base Color'])
    return mat

def save(file, name, head, children):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    img = bpy.data.images.load(str(ROOT/'client/assets/portraits'/f'{name.lower()}.webp'))
    img.pack()
    base = paint(img)
    detail = paint()
    model = head.object(name,base)
    model.data.materials.append(detail)
    for face in model.data.polygons:
        if any(head.shades[i][0]!=0 for i in face.vertices):
            face.material_index=1
    for child,sculpt in children.items():
        sculpt.object(child,detail).parent=model
    # Preview in Blender with material colors or render with the packed sheet.
    model.select_set(True)
    bpy.context.view_layer.objects.active = model
    scene.render.resolution_x,scene.render.resolution_y = 820,820
    cam = bpy.data.cameras.new('Portrait')
    cam.type='ORTHO'
    cam.ortho_scale=3.82
    scene.camera=bpy.data.objects.new('Portrait',cam)
    scene.collection.objects.link(scene.camera)
    scene.camera.location=(0,-8,.06)
    scene.camera.rotation_euler=(pi/2,0,0)
    for pos,energy,col in [((-3,-5,4),620,(1,.81,.64)),((3,-4,1),360,(.62,.74,1)),((2,2,3),820,(1,.42,.23))]:
        lamp=bpy.data.lights.new('Bridge light',type='AREA')
        lamp.energy, lamp.color, lamp.size = energy,col,4
        light=bpy.data.objects.new(lamp.name,lamp)
        scene.collection.objects.link(light)
        light.location=pos
        light.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                space = area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.shading.color_type='VERTEX'
                space.overlay.show_overlays=False
            if area.type=='PROPERTIES':
                area.spaces.active.context='DATA'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(file),compress=True)

def export(file,module,names):
    meshes = {}
    for name in names:
        obj = bpy.data.objects[name]
        mesh = obj.data
        mesh.calc_loop_triangles()
        skin,gear = [],[]
        for tri in mesh.loop_triangles:
            face = skin if name==names[0] and tri.material_index==0 else gear
            face.extend(tri.vertices)
        uv = [None]*len(mesh.vertices)
        for loop in mesh.loops:
            u,v = mesh.uv_layers.active.data[loop.index].uv
            uv[loop.vertex_index] = [round(u*1664-416,2),round((1-v)*932,2)]
        keys = {}
        basis = mesh.shape_keys.reference_key
        for key in mesh.shape_keys.key_blocks[1:]:
            deltas = []
            for i,v in enumerate(key.data):
                x,y,z = (v.co-basis.data[i].co)*100
                delta = [round(n,2) for n in [x,-z,-y]]
                if any(delta):
                    deltas.extend([i,*delta])
            keys[key.name]=deltas
        points = [[*to_game(v.co),*uv[i],mesh.attributes['pigment'].data[i].value,
                  round(mesh.attributes['gain'].data[i].value,3)] for i,v in enumerate(basis.data)]
        meshes[name] = dict(points=points,skin=skin,gear=gear,keys=keys)
        print(name,len(points),'vertices,',(len(skin)+len(gear))//3,'triangles,',len(keys),'keys')
    body = json.dumps(dict(palette=palette,meshes=meshes),separators=(',',':'))
    body = body.replace('],[','],\n[').replace('],"','],\n"')
    module.write_text(f'// Blender export from docs/peoples/{file.name} via tools/{file.stem}.py\nexport default '+body+'\n')
