"""Create the shared line-maintenance jack with Blender 4.5 bpy.

Run landing_shoe_paint.py OUT with Pillow and NumPy, then run this script
with OUT using Python with bpy. To edit the packed source, move vertices
in the linked display models in Edit Mode and run this script with --export.
Foot is at deck level. Seat's origin is the measured hull hit. Stretch
Piston between these parts, or Low between ground and hull at distance.
"""
import json
from math import cos, sin, pi
from pathlib import Path
import sys
import bpy

base = Path(__file__).resolve().parents[2]
source = base/'docs/hangars/ships/landing-shoe.blend'
target = base/'client/assets/hangar/landing-shoe.glb'
kit = '01 • Landing shoe parts'
parts = {}
charts = {}


def surface(folder):
    charts.update(json.loads((folder/'shoe.json').read_text()))
    mat = bpy.data.materials.new('Keeper • enamel, chrome and elastomer')
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    plug = mat.node_tree.links.new
    pbr = nodes.get('Principled BSDF')
    pbr.location = (348,422)
    nodes.get('Material Output').location = (696,422)

    def texture(name, y, data=False):
        image = bpy.data.images.load(str(folder/('Shoe_'+name)))
        if data:
            image.colorspace_settings.name = 'Non-Color'
        image.pack()
        image.filepath = '//textures/'+image.name
        node = nodes.new('ShaderNodeTexImage')
        node.image = image
        node.label = name
        node.location = (-384,y)
        return node.outputs[0]

    plug(texture('enamel.jpg',671),pbr.inputs['Base Color'])
    orm = nodes.new('ShaderNodeSeparateColor')
    orm.location = (21,301)
    plug(texture('orm.png',359,True),orm.inputs[0])
    plug(orm.outputs[1],pbr.inputs['Roughness'])
    plug(orm.outputs[2],pbr.inputs['Metallic'])
    normal = nodes.new('ShaderNodeNormalMap')
    normal.location = (21,11)
    normal.inputs['Strength'].default_value = .73
    plug(texture('normal.jpg',56,True),normal.inputs['Color'])
    plug(normal.outputs[0],pbr.inputs['Normal'])
    plug(texture('lamps.png',-252),pbr.inputs['Emission Color'])
    pbr.inputs['Emission Strength'].default_value = 1.91
    return mat


def outline(y,w,d,nose=0,rear=None):
    # Eight stations, coincident at any square corner. Degenerate faces
    # are discarded as each shoulder crosses onto the narrower section.
    k = nose if rear is None else rear
    return [(-w+nose,y,d),(w-nose,y,d),(w,y,d-nose),(w,y,-d+k),
            (w-k,y,-d),(-w+k,y,-d),(-w,y,-d+k),(-w,y,d-nose)]


def ram(y,r):
    return [(r*cos((2-i)*pi/3),y,r*sin((2-i)*pi/3)) for i in range(6)]


def overhead(w,d):
    return lambda p: (.5+p[0]/(2*w), .5+p[2]/(2*d))


def art(key,u,v):
    x,y,x1,y1 = charts[key]
    return ((x+(x1-x)*u)/512,1-(y+(y1-y)*v)/512)


class Part:
    def __init__(self, name):
        self.name = name
        self.vertices = {}
        self.faces = []
        self.uv = []

    def face(self, points, key, coords):
        unique = dict(zip(points,coords))
        if len(unique)<3:
            return
        self.faces.append([self.vertices.setdefault(p,len(self.vertices)) for p in unique])
        for uv in unique.values():
            self.uv.append(art(key,*uv))

    def cover(self, ring, key='pad', bottom=False):
        width = max(abs(p[0]) for p in ring)
        depth = max(abs(p[2]) for p in ring)
        points = list(reversed(ring)) if bottom else ring
        project = overhead(.73,1.075) if key=='shoe' else overhead(width,depth)
        self.face(points,key,[project(p) for p in points])

    def skirt(self, a, b, key, limits=(0,1), wrap=True):
        for i in range(len(a)):
            j = (i+1)%len(a)
            points = [a[i],a[j],b[j],b[i]]
            if key=='shoe':
                coords = [overhead(.73,1.075)(p) for p in points]
            elif key=='ram':
                u,v = (i/6,(i+1)/6) if wrap else (.125*i,.125*i+.23)
                lo,hi = limits
                coords = [(u,1-lo),(v,1-lo),(v,1-hi),(u,1-hi)]
            else:
                coords = [(0,1),(1,1),(1,0),(0,0)]
            self.face(points,key,coords)

    def finish(self):
        mesh = bpy.data.meshes.new('Keeper • '+self.name)
        # Right-handed game metres to Blender's Z-up coordinate system.
        mesh.from_pydata([(x,-z,y) for x,y,z in self.vertices],[],self.faces)
        layer = mesh.uv_layers.new(name='Paint')
        for loop,uv in zip(layer.data,self.uv):
            loop.uv = uv
        mesh.materials.append(enamel)
        assert not mesh.validate(verbose=True)
        if self.name=='Piston':
            for face in mesh.polygons:
                face.use_smooth = len(face.vertices)==4
            for edge in mesh.edges:
                a,b = (mesh.vertices[i].co.z for i in edge.vertices)
                edge.use_edge_sharp = abs(a-b)<1e-6
        mesh.update()
        mesh.calc_loop_triangles()
        print(self.name, len(mesh.loop_triangles),'triangles')
        ob = bpy.data.objects.new(self.name,mesh)
        bpy.data.collections[kit].objects.link(ob)
        parts[self.name] = ob


def jack():
    m = Part('Foot')
    a = outline(0,.73,1.075,.233)
    b = outline(.198,.73,1.075,.233)
    c = outline(.56,.519,.642)
    m.cover(a,bottom=True)
    m.skirt(a,b,'tread')
    m.skirt(b,c,'shoe')
    m.cover(c,'shoe')
    m.finish()

    m = Part('Piston')
    stations = [(0,.46),(.319,.425),(.374,.307),(1,.271)]
    rings = [ram(y,r) for y,r in stations]
    m.cover(rings[0],bottom=True)
    for i in range(3):
        m.skirt(rings[i],rings[i+1],'ram',(stations[i][0],stations[i+1][0]))
    m.cover(rings[-1])
    m.finish()

    m = Part('Seat')
    a,b = outline(-.22,.464,.511),outline(0,.53,.595,.112,0)
    m.cover(a,bottom=True)
    m.skirt(a,b,'saddle')
    m.cover(b)
    m.finish()

    m = Part('Low')
    a,b = outline(0,.73,1.075),outline(.189,.504,.631)
    m.cover(a,bottom=True)
    m.skirt(a,b,'shoe')
    m.cover(b,'shoe')
    m.skirt(outline(.189,.328,.328),outline(.913,.195,.195),'ram',wrap=False)
    a,b = outline(.913,.464,.511),outline(1,.53,.595)
    m.cover(a,bottom=True)
    m.skirt(a,b,'saddle')
    m.cover(b)
    m.finish()


def studio():
    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.frame_end = 144
    scene.render.fps = 24
    lineup = bpy.data.collections.new('00 • Stroke study')
    scene.collection.children.link(lineup)

    def place(name,x,y):
        part = parts[name].copy()
        part.name = 'Study • '+name
        part.location = (x,0,y)
        lineup.objects.link(part)
        return part

    for x,stroke in ((-2.42,.3),(0,2.43),(2.42,12)):
        place('Foot',x,0)
        piston = place('Piston',x,.56)
        seat = place('Seat',x,.78)
        if x==0:
            for frame,h in ((1,.3),(18,.3),(61,stroke),(84,stroke),(127,.3),(144,.3)):
                piston.scale.z = h
                seat.location.z = .78+h
                piston.keyframe_insert(data_path='scale',index=2,frame=frame)
                seat.keyframe_insert(data_path='location',index=2,frame=frame)
        else:
            piston.scale.z = stroke
            seat.location.z = .78+stroke
    place('Low',4.532,0).scale.z = 3.21
    for ob in parts.values():
        ob.hide_set(True)
        ob.hide_render = True
    scene.frame_set(72)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view = area.spaces.active
                view.shading.color_type = 'TEXTURE'
                view.overlay.show_overlays = False
                view.region_3d.view_distance = 17.8
                view.region_3d.view_location = (1,0,5.67)


def export():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in bpy.data.collections[kit].objects:
        ob.hide_set(False)
        ob.hide_render = False
        ob.select_set(True)
        assert ob.matrix_world.is_identity
    assert len(bpy.context.selected_objects)==4
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
        export_cameras=False,export_lights=False,export_animations=False)


if __name__=='__main__':
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version = 0
        enamel = surface(Path(sys.argv[1]))
        bpy.context.scene.collection.children.link(bpy.data.collections.new(kit))
        jack()
        studio()
        bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    export()
