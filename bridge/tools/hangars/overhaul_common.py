"""Blender 4.5 modelling and export utilities for the three service stands.

All control points are expressed in deck metres, +Y up, +Z facing the
hangar aisle. Objects are built as editable indexed cages. Only the runtime
export evaluates the bevels and combines meshes by moving part. The hidden
distance collection previews the parked scene in deck space. Both exports
use the same axes and a common zero-height datum.

From this directory, substitute shop-craft, overhaul or racers for NAME.
  python3 overhaul_sheets.py NAME /tmp/ship-paint
  blender -b -t 4 --python NAME.py -- /tmp/ship-paint
  blender -b --python NAME.py -- --verify
The first step uses Pillow and NumPy. A Python environment with bpy 4.5
can instead run NAME.py directly, with the same final argument.
"""
from math import sin, cos, pi, radians, copysign
from pathlib import Path
import json
import struct
import bpy
import bmesh
from mathutils import Vector

BRIDGE = Path(__file__).resolve().parents[2]
OUT = BRIDGE/'client/assets/hangar'
DOC = BRIDGE/'docs/hangars/ships'
TAU = 2*pi
SIDES = (-1, 1)
PEARL, SLATE, RUBBER, STEEL, COPPER, ORANGE, TEAL, HIDE = range(8)
SCREEN, VENT, CAUTION, ENGINE, BOLT, GRILLE, LIGHT, LATCH = range(8,16)


def editor(p):
    x,y,z=p
    return (x,-z,y)


def rect(key):
    if not isinstance(key,int):
        return key
    x,y=256*(key%8),1520+264*(key//8)
    k=32 if key<8 else 7
    return (x+k,y+k,x+256-k,y+264-k)


def pixel(key,u,v):
    x,y,x2,y2=rect(key)
    return x+(x2-x)*u,y+(y2-y)*v


def power(x, p):
    return copysign(abs(x)**p,x)


def ringx(x,y,z,r,h=None,n=16,s=1):
    if h is None:h=r
    return [(x, y+h*power(cos(TAU*j/n),s),z+r*power(sin(TAU*j/n),s)) for j in range(n)]


def ringz(x,y,z,r,h=None,n=16,s=1):
    if h is None:h=r
    return [(x+r*power(cos(TAU*j/n),s),y+h*power(sin(TAU*j/n),s),z) for j in range(n)]


class Cage:
    def __init__(self):
        self.points=[]
        self.faces=[]
        self.uv=[]

    def verts(self,points):
        i=len(self.points)
        self.points.extend(points)
        return i

    def face(self,indices,tex=SLATE,uv=None):
        self.faces.append(indices)
        if uv is None:
            uv=[pixel(tex,a,b) for a,b in [(0,1),(1,1),(1,0),(0,0)][:len(indices)]]
        assert len(indices)==len(uv)
        self.uv.extend(uv)

    def plate(self,points,tex,uv=None):
        start=self.verts(points)
        self.face(list(range(start,start+len(points))),tex,uv)

    def loft(self,rings,texture=SLATE,uv=None,closed=True,caps=True,skip=None,flip=False):
        """Connect rings in order. The last ring's winding faces outwards."""
        n=len(rings[0])
        count=n if closed else n-1
        start=self.verts([p for row in rings for p in row])
        def add(ids,mapping):
            if flip: ids,mapping=ids[::-1],mapping[::-1]
            self.face(ids,uv=mapping)
        for i in range(len(rings)-1):
            for j in range(count):
                if skip and skip(i,j):continue
                a=start+n*i+j
                b=start+n*i+((j+1)%n)
                if uv: mapping=uv(i,j)
                else:
                    mapping=[pixel(texture,u/(len(rings)-1),v/count) for u,v in
                             [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
                add([a,b,b+n,a+n],mapping)
        if caps:
            for k in [0,len(rings)-1]:
                order=list(range(n)) if k else list(reversed(range(n)))
                mapping=[pixel(texture,.5+.47*cos(TAU*j/n),.5-.47*sin(TAU*j/n)) for j in order]
                add([start+k*n+j for j in order],mapping)

    def box(self,x,y,z,w,h,d,tex=SLATE,front=None):
        i=self.verts([(x+u*w/2,y+v*h/2,z+t*d/2) for t in SIDES for u,v in
                      [(-1,-1),(1,-1),(1,1),(-1,1)]])
        for k,s in enumerate([(4,5,6,7),(1,0,3,2),(0,4,7,3),(5,1,2,6),(3,7,6,2),(0,1,5,4)]):
            self.face([i+j for j in s],front if not k and front is not None else tex)

    def rod(self,a,b,r,tex=STEEL,q=None,n=6,caps=True):
        p,v=Vector(a),Vector(b)
        direction=(v-p).normalized()
        axis=Vector((0,1,0)) if abs(direction.y)<.9 else Vector((1,0,0))
        u=direction.cross(axis).normalized()
        w=direction.cross(u)
        rings=[[tuple(center+rad*(cos(j*TAU/n)*u+sin(j*TAU/n)*w)) for j in range(n)]
            for center,rad in [(p,r),(v,q if q is not None else r)]]
        self.loft(rings,tex,caps=caps)

    def turn(self,x,y,steps,n=12,flip=False):
        """Lathe one stepped nose or nozzle, with just one visible end.

        Each (depth,radius,paint) row owns the shoulder to the next row.
        The last row owns the end cap. Adjacent bands need no hidden discs.
        """
        def coords(i,j):
            return [pixel(steps[i][2],u,v/n) for u,v in [(0,j),(0,j+1),(1,j+1),(1,j)]]
        rings=[ringz(x,y,d,r,n=n) for d,r,_ in steps]
        self.loft(rings,uv=coords,caps=False,flip=flip)
        order=list(range(n))[::-1] if flip else list(range(n))
        self.plate([rings[-1][j] for j in order],steps[-1][2],
            [pixel(steps[-1][2],.5+.46*cos(TAU*j/n),.5-.46*sin(TAU*j/n)) for j in order])

    def mesh(self,name):
        m=bpy.data.meshes.new(name)
        m.from_pydata([editor(p) for p in self.points],[],self.faces)
        m.update()
        uv=m.uv_layers.new(name='Paint')
        assert len(uv.data)==len(self.uv),name
        for elem,(u,v) in zip(uv.data,self.uv):
            elem.uv=(u/2048,1-v/2048)
        for f in m.polygons:f.use_smooth=True
        m.set_sharp_from_angle(angle=radians(39))
        return m


def shader(name):
    m=bpy.data.materials.new(name)
    m.use_nodes=True
    m.use_backface_culling=False
    p=m.node_tree.nodes.get('Principled BSDF')
    return m,p


def paint(folder,name):
    m,p=shader(name+' / ceramic armour')
    nodes,links=m.node_tree.nodes,m.node_tree.links
    p.location=(200,200)
    def connect(a,b):
        links.new(a,b)
    def image(suffix,y,space='Non-Color'):
        ext='png' if suffix=='Light' else 'jpg'
        im=bpy.data.images.load(str(folder/f'{name}-{suffix}.{ext}'))
        im.colorspace_settings.name=space
        im.pack()
        im.filepath='//textures/'+im.name
        node=nodes.new('ShaderNodeTexImage')
        node.image=im
        node.location=(-720,y)
        return node.outputs['Color']
    connect(image('Base',500,'sRGB'),p.inputs['Base Color'])
    normal=nodes.new('ShaderNodeNormalMap')
    normal.location=(-221,-180)
    normal.inputs['Strength'].default_value=.79
    connect(image('Normal',-200),normal.inputs['Color'])
    connect(normal.outputs['Normal'],p.inputs['Normal'])
    orm=nodes.new('ShaderNodeSeparateColor')
    orm.location=(-260,199)
    connect(image('ORM',153),orm.inputs['Color'])
    connect(orm.outputs['Green'],p.inputs['Roughness'])
    connect(orm.outputs['Blue'],p.inputs['Metallic'])
    # Use the same packed data for baked cavity occlusion in glTF.
    settings=bpy.data.node_groups.new('glTF Material Output','ShaderNodeTree')
    settings.interface.new_socket(name='Occlusion',in_out='INPUT',socket_type='NodeSocketFloat')
    occ=nodes.new('ShaderNodeGroup')
    occ.node_tree=settings
    occ.location=(170,448)
    connect(orm.outputs['Red'],occ.inputs['Occlusion'])
    p.inputs['Emission Strength'].default_value=1.32
    connect(image('Light',-555,'sRGB'),p.inputs['Emission Color'])
    nodes.active=p.inputs['Base Color'].links[0].from_node
    return m


class Yard:
    def __init__(self,name,folder,parked_scene=None):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        self.name=name
        self.folder=folder
        self.parked_scene=parked_scene
        self.scene=bpy.context.scene
        self.scene.unit_settings.system='METRIC'
        self.scene.world=bpy.data.worlds.new('Dock fill')
        self.scene.world.color=(.026,.044,.076)
        self.scene.frame_end=144
        self.scene.render.fps=24
        self.scene.render.engine='CYCLES'
        self.scene.cycles.samples=16
        self.paint=paint(folder,name)
        self.glass,p=shader('Canopy / blue smoked laminates')
        self.glass.surface_render_method='BLENDED'
        p.inputs['Base Color'].default_value=(.025,.084,.132,1)
        p.inputs['Metallic'].default_value=.34
        p.inputs['Roughness'].default_value=.137
        p.inputs['Alpha'].default_value=.67
        self.groups={}
        self.collections={}
        self.entries=[]


    def tint(self,key,colour):
        # Multiply the neutral paint by one editable shop colour. Blender's
        # glTF exporter carries this as the baseColorFactor, so every livery
        # can share the same packed images.
        mat=self.paint.copy()
        mat.name=key+' / baked enamel'
        nodes=mat.node_tree.nodes
        links=mat.node_tree.links
        base=next(n for n in nodes if n.type=='BSDF_PRINCIPLED').inputs['Base Color']
        image=base.links[0].from_socket
        mul=nodes.new('ShaderNodeMixRGB')
        mul.blend_type='MULTIPLY'
        mul.location=(-214,569)
        mul.inputs[0].default_value=1
        mul.inputs[2].default_value=(*colour,1)
        links.new(image,mul.inputs[1])
        links.new(mul.outputs[0],base)
        mat.diffuse_color=(*colour,1)
        self.groups[key]=mat

    def collection(self,key,offset=(0,0,0)):
        if key not in self.collections:
            c=bpy.data.collections.new(key)
            self.scene.collection.children.link(c)
            self.collections[key]=c
        self.current=self.collections[key]
        self.offset=Vector(offset)

    def add(self,title,key,cage,bevel=0,origin=(0,0,0),mat=None,segments=2):
        if not cage.faces:return
        mesh=cage.mesh(title)
        obj=bpy.data.objects.new(title,mesh)
        self.current.objects.link(obj)
        obj.location=editor(self.offset+Vector(origin))
        obj['part']=key
        material=mat or self.groups.get(key,self.paint)
        if not isinstance(material,str):mesh.materials.append(material)
        else:mesh.materials.append(self.groups[material])
        if bevel:
            modifier=obj.modifiers.new('Polished breaks','BEVEL')
            modifier.width=bevel
            modifier.limit_method='ANGLE'
            modifier.angle_limit=radians(34)
            modifier.segments=segments
            modifier.harden_normals=True
            mod=obj.modifiers.new('Face weighted normals','WEIGHTED_NORMAL')
            mod.keep_sharp=True
        self.entries.append(obj)
        return obj

    def handle(self,title,parts,parent=None):
        # Blender-native animation on local pivots is editable directly
        # in the timeline. The web export uses these axes with its own clock.
        if isinstance(parts,str):parts=[parts]
        objs=[o for o in self.entries if o['part'] in parts]
        origin=objs[0].location.copy()
        self.collection('Motion controls')
        pivot=bpy.data.objects.new(title,None)
        pivot.empty_display_type='ARROWS'
        pivot.empty_display_size=.38 if self.name!='overhaul' else 2.3
        self.current.objects.link(pivot)
        pivot['Deck origin']=list(origin)
        pivot['Moving parts']=', '.join(parts)
        pivot.parent=parent
        pivot.location=origin if not parent else origin-Vector(parent['Deck origin'])
        for obj in objs:
            assert not obj.parent and (obj.location-origin).length<.0001,obj.name
            obj.parent=pivot
            obj.location=(0,0,0)
        return pivot

    def pose(self,pivot,keys,rotation=None,travel=None):
        start=pivot.location.copy()
        for frame,factor in keys:
            if rotation:
                pivot.rotation_euler=Vector(editor(rotation))*factor
                pivot.keyframe_insert(data_path='rotation_euler',frame=frame)
            if travel:
                pivot.location=start+Vector(editor(travel))*factor
                pivot.keyframe_insert(data_path='location',frame=frame)
        pivot.animation_data.action.name=pivot.name+' · preview'

    def studio(self,target,eye,dimension):
        self.scene.frame_set(1)
        self.collection('Preview · camera and lights')
        for name,v,energy,tint in [
                ('Softbox',(-.79,.91,.8),43,(1,.91,.81)),
                ('Engine fill',(.87,.44,.62),21,(.59,.74,1)),
                ('Rim',(.11,.72,-.96),36,(.75,.94,1))]:
            lamp=bpy.data.lights.new(name,'AREA')
            lamp.energy=energy*dimension**2
            lamp.color=tint
            lamp.shape='DISK'
            lamp.size=dimension*.8
            obj=bpy.data.objects.new(name,lamp)
            self.current.objects.link(obj)
            obj.location=Vector(editor(target))+Vector(editor(v))*dimension
            obj.rotation_euler=(Vector(editor(target))-obj.location).to_track_quat('-Z','Y').to_euler()
        cam=bpy.data.objects.new('Full view',bpy.data.cameras.new('Full view'))
        self.current.objects.link(cam)
        cam.location=editor(eye)
        cam.rotation_euler=(Vector(editor(target))-cam.location).to_track_quat('-Z','Y').to_euler()
        self.scene.camera=cam
        self.scene.render.resolution_x=1600
        self.scene.render.resolution_y=1000
        self.scene.render.resolution_percentage=100
        # Frame the actual mesh extents with a margin, even in the wider
        # two-variant scenes. Leave both ships visible when the lids lift.
        bpy.context.view_layer.update()
        view=cam.matrix_world.inverted()
        aspect=self.scene.render.resolution_x/self.scene.render.resolution_y
        extent=0
        for obj in self.entries:
            transform=view@obj.matrix_world
            for vertex in obj.data.vertices:
                p=transform@vertex.co
                extent=max(extent,abs(p.x)/-p.z,aspect*abs(p.y)/-p.z)
        cam.data.lens=.437*cam.data.sensor_width/extent
        for screen in bpy.data.screens:
            for area in screen.areas:
                if area.type!='VIEW_3D':continue
                space=area.spaces.active
                space.overlay.show_overlays=False
                space.clip_end=max(1000,dimension*15)
                space.shading.color_type='TEXTURE'
                space.shading.light='STUDIO'
                space.shading.type='MATERIAL'
                rv=space.region_3d
                rv.view_distance=dimension*1.38
                rv.view_location=editor(target)
                rv.view_rotation=cam.rotation_euler.to_quaternion()

    def distance(self):
        from overhaul_far import parked
        mat,p=shader(self.name+' / distant apron')
        im=bpy.data.images.load(str(self.folder/(self.name+'-Far.jpg')))
        im.pack()
        im.filepath='//textures/'+im.name
        tex=mat.node_tree.nodes.new('ShaderNodeTexImage')
        tex.location=(-411,224)
        tex.image=im
        mat.node_tree.links.new(tex.outputs['Color'],p.inputs['Base Color'])
        p.inputs['Roughness'].default_value=.79
        batches={}
        for variant,cages in (self.parked_scene or parked)(self.name).items():
            self.collection('Distance · '+variant)
            batches[variant]=[]
            for part,cage in cages.items():
                mesh=cage.mesh(part+' · distant silhouette')
                mesh.materials.append(mat)
                obj=bpy.data.objects.new(part,mesh)
                self.current.objects.link(obj)
                obj['variant']=variant
                self.current.hide_render=self.current.hide_viewport=True
                batches[variant].append(obj)
        return batches

    def finish(self):
        blend=DOC/(self.name+'.blend')
        glb=OUT/(self.name+'.glb')
        distant=self.distance()
        bpy.context.view_layer.update()
        bpy.ops.wm.save_as_mainfile(filepath=str(blend),compress=True)
        graph=bpy.context.evaluated_depsgraph_get()
        batches={}
        for obj in self.entries:
            batch=obj['part']
            if batch not in batches:
                batches[batch]=(bmesh.new(),obj.matrix_world.copy(),obj.data.materials[0])
            bm,pose,mat=batches[batch]
            assert mat==obj.data.materials[0] and obj.matrix_world==pose,batch
            evaluated=obj.evaluated_get(graph)
            m=evaluated.to_mesh()
            bm.from_mesh(m)
            evaluated.to_mesh_clear()
        bpy.ops.object.select_all(action='DESELECT')
        for key,(bm,pose,mat) in batches.items():
            data=bpy.data.meshes.new(key+' geometry')
            bm.to_mesh(data)
            bm.free()
            data.update()
            data.materials.append(mat)
            obj=bpy.data.objects.new(key,data)
            self.scene.collection.objects.link(obj)
            obj.matrix_world=pose
            obj.select_set(True)
            assert obj.name==key,(obj.name,key)
        def export(path):
            bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
                export_apply=False,export_animations=False,export_materials='EXPORT',export_image_format='AUTO',
                export_yup=True,export_normals=True,export_texcoords=True,export_cameras=False,export_lights=False)
        export(glb)
        for variant,objects in distant.items():
            bpy.ops.object.select_all(action='DESELECT')
            coll=objects[0].users_collection[0]
            coll.hide_render=coll.hide_viewport=False
            bpy.context.view_layer.update()
            for obj in objects:obj.select_set(True)
            export(OUT/(variant+'.glb'))
        verify(self.name)


def verify(name):
    blend,glb=DOC/(name+'.blend'),OUT/(name+'.glb')
    bpy.ops.wm.open_mainfile(filepath=str(blend))
    objs=[m for m in bpy.context.scene.objects if m.type=='MESH' and 'part' in m]
    assert len(objs)>5
    scene=bpy.context.scene
    moving={o:o.matrix_world.copy() for o in objs if o.parent}
    scene.frame_set(68)
    assert moving and any(o.matrix_world!=pose for o,pose in moving.items())
    scene.frame_set(1)
    print('Motion',len(bpy.data.actions),'preview actions and',len(moving),'controlled meshes')
    assert all(o.data.uv_layers and len(o.data.polygons)>0 for o in objs)
    imgs=[im for im in bpy.data.images if im.source=='FILE']
    assert len(imgs)==5 and all(im.packed_file and im.size[0]>0 for im in imgs)
    with glb.open('rb') as f:
        magic,version,size,length,typ=struct.unpack('<4sIIII',f.read(20))
        assert magic==b'glTF' and version==2 and size==glb.stat().st_size
        doc=json.loads(f.read(length))
    nodes={o['name'] for o in doc['nodes']}
    assert {o['part'] for o in objs}<=nodes
    assert all('bufferView' in i for i in doc['images'])
    print('Reloaded',name,len(objs),'source meshes,',sum(len(o.data.polygons) for o in objs),'editable faces')
    print('Packed',[(im.name,im.packed_file.size) for im in imgs])
    print('GLB',size,'bytes, Blender',blend.stat().st_size,'bytes')
    print('Nodes',sorted(nodes))
    print('Textures',[(i['mimeType'],doc['bufferViews'][i['bufferView']]['byteLength']) for i in doc['images']])
    batches={}
    for obj in bpy.context.scene.objects:
        if 'variant' not in obj:continue
        assert obj.users_collection[0].hide_render and obj.users_collection[0].hide_viewport
        assert obj.data.uv_layers and not obj.modifiers and not obj.parent
        batches.setdefault(obj['variant'],{})[obj.name]=len(obj.data.loop_triangles)
    assert name+'-far' in batches
    for variant,parts in batches.items():
        path=OUT/(variant+'.glb')
        with path.open('rb') as f:
            magic,version,size,length,typ=struct.unpack('<4sIIII',f.read(20))
            assert magic==b'glTF' and version==2 and size==path.stat().st_size
            doc=json.loads(f.read(length))
        assert len(doc['nodes'])==len(doc['meshes'])==len(parts)<=3
        assert len(doc['materials'])==len(doc['images'])==1 and 'bufferView' in doc['images'][0]
        assert doc['materials'][0].get('alphaMode','OPAQUE')=='OPAQUE'
        for node in doc['nodes']:
            assert not {'matrix','translation','rotation','scale'}.intersection(node)
            primitive,=doc['meshes'][node['mesh']]['primitives']
            triangles=doc['accessors'][primitive['indices']]['count']//3
            assert triangles==parts[node['name']]
        print(variant,size,'bytes,',sum(parts.values()),'triangles, deck origin',parts)
