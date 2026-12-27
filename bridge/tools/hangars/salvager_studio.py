"""Small Blender 4.5 shipyard. Dimensions are metres with Y up, converted
to Blender Z up here and back to Y up by Blender's glTF exporter.
"""
from math import sin,cos,pi,radians,atan2,hypot,sqrt
from pathlib import Path
import random
import sys
import bpy
import bmesh
from mathutils import Vector, Matrix

# UV trim cells, one shared PBR shader for every moving member of a ship.
STONE,OXIDE,TEAL,DARK,ALLOY,SLATE,BONE,CAUTION,VENT,RUBBER,GLASS,ICE,RED,AMBER,GOLD,RIBS=range(16)
BOX_FACE,TREAD,THROAT,WINDLASS=16,23,24,25
S=(-1,1)
ROOT=Path(__file__).resolve().parents[2]
C=Matrix.Rotation(pi/2,4,'X')
def xyz(v): return C @ Vector(v)
def rot(v): return (C @ Matrix.Rotation(v,4,'X') @ C.inverted()).to_euler()

def paint(directory):
    mat=bpy.data.materials.new('Dockyard | coated alloy')
    mat.use_nodes=True
    mat.use_backface_culling=False
    tree=mat.node_tree
    connect=tree.links.new
    p=tree.nodes.get('Principled BSDF')
    def node(kind,x,y):
        n=tree.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    for i,name in enumerate(('pigment','surface','normal','radiance')):
        image=bpy.data.images.load(str(directory/(name+'.jpg')))
        if i in (1,2): image.colorspace_settings.name='Non-Color'
        image.pack()
        image.filepath_raw='//'+name+'.jpg'
        tex=node('TexImage',-980,340-i*320)
        tex.label=name.title()
        tex.image=image
        if i==0:
            connect(tex.outputs['Color'],p.inputs['Base Color'])
        if i==1:
            sep=node('SeparateColor',-462,94)
            connect(tex.outputs['Color'],sep.inputs['Color'])
            connect(sep.outputs[1],p.inputs['Roughness'])
            connect(sep.outputs[2],p.inputs['Metallic'])
        if i==2:
            norm=node('NormalMap',-462,-197)
            norm.inputs['Strength'].default_value=.77
            connect(tex.outputs['Color'],norm.inputs['Color'])
            connect(norm.outputs['Normal'],p.inputs['Normal'])
        if i==3:
            connect(tex.outputs['Color'],p.inputs['Emission Color'])
            p.inputs['Emission Strength'].default_value=2.25
    return mat


class Part:
    """A named, editable set of hard surface features. Contiguous lofts
    keep their quads in the .blend, the export applies silhouette bevels."""
    def __init__(self,studio,name,rig,bevel,steps):
        self.name,self.rig,self.studio=name,rig,studio
        self.verts,self.faces,self.tiles=[],[],[]
        self.bevel,self.steps=bevel,steps

    def loft(self,c,rings,caps=True):
        n,start=len(rings[0]),len(self.verts)
        for r in rings:
            assert len(r)==n
            self.verts.extend(r)
        for j in range(len(rings)-1):
            u=start+n*j
            for i in range(n):
                v=(i+1)%n
                self.faces.append((u+i,u+v,u+n+v,u+n+i))
                self.tiles.append(c(i,j) if callable(c) else c)
        if caps:
            self.faces.extend([tuple(reversed(range(start,start+n))),
                               tuple(range(len(self.verts)-n,len(self.verts)))])
            self.tiles.extend([c(0,-1),c(0,-2)] if callable(c) else [c,c])

    def plate(self,c,path,z,d,axis='z'):
        make={'x':lambda u,v,a:(a,v,u),'z':lambda u,v,a:(u,v,a),'y':lambda u,v,a:(u,a,v)}[axis]
        self.loft(c,[[make(u,v,z+s*d/2) for u,v in path] for s in S])

    def box(self,c,x,h,z,w,l,d):
        self.plate(c,[(x-w/2,h-l/2),(x+w/2,h-l/2),(x+w/2,h+l/2),(x-w/2,h+l/2)],z,d)

    def panel(self,c,x,h,z,w,d,axis='z'):
        # A painted trim or shallow inset in an existing rigid surface.
        self.faces.append(tuple(range(len(self.verts),len(self.verts)+4)))
        self.tiles.append(c)
        for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]:
            u,v=i*w/2,j*d/2
            self.verts.append({'x':(x,h+v,z+u),'y':(x+u,h,z-v),'z':(x+u,h+v,z)}[axis])

    def hull(self,c,*stations,axis='x'):
        """Each station is fore, height, lateral offset, half-height,
        half-width, and an independent top and bottom shoulder radius."""
        rings=[]
        for x,h,z,a,b,k,*other in stations:
            j=other[0] if other else k
            path=[(-b+k,a),(b-k,a),(b,a-k),(b,-a+j),(b-j,-a),(-b+j,-a),(-b,-a+j),(-b,a-k)]
            rings.append([(x,h+v,z+u) if axis=='x' else (z+u,h+v,x) for u,v in path])
        self.loft(c,rings)

    def tube(self,c,p,q,r,t=None,n=10):
        p,q=Vector(p),Vector(q)
        a=(q-p).normalized()
        b=a.cross(Vector((0,1,0)) if abs(a[1])<.975 else Vector((1,0,0))).normalized()
        f=a.cross(b)
        def ring(k,d):
            return [tuple(k+d*(b*cos(2*pi*i/n)+f*sin(2*pi*i/n))) for i in range(n)]
        self.loft(c,[ring(p,r),ring(q,t if t is not None else r)])

    def lathe(self,c,x,h,z,rings,axis='z',n=24,cap=True):
        def point(a,r,t):
            if axis=='x': return (x+a,h+r*cos(t),z+r*sin(t))
            if axis=='y': return (x+r*cos(t),h+a,z+r*sin(t))
            return (x+r*cos(t),h+r*sin(t),z+a)
        self.loft(c,[[point(a,r,2*pi*i/n) for i in range(n)] for a,r in rings],cap)

    def build(self):
        if not self.faces:return
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata([xyz(v) for v in self.verts],[],self.faces)
        mesh.update()
        mesh.materials.append(self.studio.shader)
        obj=bpy.data.objects.new(self.name,mesh)
        self.studio.context.objects.link(obj)
        obj.parent=self.studio.control(self.rig)
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        for edge in bm.edges:
            edge.smooth=edge.calc_face_angle(0)<radians(42)
        for f in bm.faces:f.smooth=True
        bm.to_mesh(mesh)
        bm.free()
        uv=mesh.uv_layers.new(name='Plate UV')
        rand=self.studio.rng.random
        for face in mesh.polygons:
            n=face.normal
            axis=max(range(3),key=lambda j:abs(n[j]))
            a,b=[(1,2),(0,2),(0,1)][axis]
            pos=[mesh.vertices[i].co for i in face.vertices]
            x=min(p[a] for p in pos)
            y=min(p[b] for p in pos)
            w=max(p[a] for p in pos)-x
            h=max(p[b] for p in pos)-y
            tile=self.tiles[face.index]
            repeat=self.studio.repeat*(1 if tile not in (7,8,10,15) else .34)
            u=min(.92,max(.078,w/repeat))
            v=min(.92,max(.078,h/repeat))
            offset_x=.04+rand()*(.92-u)
            offset_y=.04+rand()*(.92-v)
            if tile==GLASS:
                v=.923
                offset_y=.034
            if tile in (RUBBER,ICE,AMBER,RIBS):
                v*=.124
                offset_y=.031+offset_y*.12
            if BOX_FACE<=tile<=TREAD:
                row=tile-BOX_FACE
                tile=9 if row<4 else 11
                u,v=486/512,90/512
                offset_x,offset_y=13/512,1-(99+104*(row%4))/512
            elif tile in (THROAT,WINDLASS):
                tile=13 if tile==THROAT else 15
                u=v=388/512
                offset_x,offset_y=62/512,1-403/512
            for i,p in zip(face.loop_indices,pos):
                uv.data[i].uv=((tile%4+offset_x+(p[a]-x)*u/max(w,1e-6))/4,
                               (3-tile//4+offset_y+(p[b]-y)*v/max(h,1e-6))/4)
        if self.bevel:
            b=obj.modifiers.new('Dressed edges','BEVEL')
            b.width=self.bevel
            b.segments=self.steps
            b.harden_normals=True
            b.angle_limit=radians(34)
            b.use_clamp_overlap=True
            wn=obj.modifiers.new('Fair plate normals','WEIGHTED_NORMAL')
            wn.keep_sharp=True
            wn.weight=55
        self.studio.objects[self.rig].append(obj)


class Studio:
    def __init__(self,name,trim,repeat=9):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        self.name,self.rng,self.repeat=name,random.Random(761),repeat
        self.scene=bpy.context.scene
        self.scene.unit_settings.system='METRIC'
        self.context=self.scene.collection
        self.objects,self.controls,self.parts={},{},[]
        self.shader=paint(Path(trim))

    def control(self,name):
        if name not in self.controls:
            node=bpy.data.objects.new(name,None)
            node.empty_display_size=.47
            self.scene.collection.objects.link(node)
            self.controls[name]=node
            self.objects[name]=[]
        return self.controls[name]

    def part(self,name,rig='Hull',bevel=0,steps=1):
        p=Part(self,name,rig,bevel,steps)
        self.parts.append(p)
        return p

    def pose(self,name,p=(0,0,0),angle=0,scale=(1,1,1),key=False):
        node=self.controls[name]
        node.location=xyz(p)
        node.rotation_euler=rot(angle)
        node.scale=(scale[0],scale[2],scale[1])
        if key:
            for prop in ['location','rotation_euler','scale']:
                node.keyframe_insert(prop,frame=self.scene.frame_current)

    def finish(self):
        for part in self.parts:part.build()
        bpy.context.view_layer.update()

    def tint(self,group,rgb):
        """Independent paint factor on the shared texture set. glTF reads
        this multiply as baseColorFactor, editable per shipping line."""
        mat=self.shader.copy()
        mat.name='Dockyard | '+group
        tree=mat.node_tree
        color=tree.nodes.get('Principled BSDF').inputs['Base Color']
        pigment=color.links[0].from_socket
        scale=tree.nodes.new('ShaderNodeMix')
        scale.data_type='RGBA'
        scale.blend_type='MULTIPLY'
        scale.location=(-462,396)
        scale.inputs[0].default_value=1
        sockets={s.identifier:s for s in scale.inputs}
        tree.links.new(pigment,sockets['A_Color'])
        sockets['B_Color'].default_value=(*rgb,1.)
        tree.links.new(next(s for s in scale.outputs if s.type=='RGBA'),color)
        for ob in self.objects[group]:ob.data.materials[0]=mat

    def animate(self,duration,pose,open_frame,stride=12):
        self.scene.render.fps=24
        self.scene.frame_start=1
        self.scene.frame_end=round(duration*24)+1
        for f in range(1,self.scene.frame_end+1,stride):
            self.scene.frame_current=f
            pose((f-1)/24)
        self.scene.frame_set(1+round(open_frame*24))
        bpy.context.view_layer.update()

    def inspection(self,eye,target,span,scale=1):
        """Render-ready inspection bay, separate from the export hierarchy."""
        scene=self.scene
        rig=bpy.data.collections.new('Inspection studio | render only')
        scene.collection.children.link(rig)
        scene.world=bpy.data.worlds.new('Inspection bay')
        scene.world.color=(.178,.206,.267)
        scene.view_settings.view_transform='AgX'
        scene.view_settings.look='AgX - Medium High Contrast'
        scene.render.engine='CYCLES'
        scene.cycles.samples=32
        scene.cycles.use_denoising=True
        scene.cycles.max_bounces=2
        scene.render.resolution_x,scene.render.resolution_y=1440,840
        scene.render.resolution_percentage=100
        scene.render.filepath='//'+self.name+'-'
        def place(obj,at):
            rig.objects.link(obj)
            obj.location=xyz(at)
            obj.rotation_euler=(xyz(target)-obj.location).to_track_quat('-Z','Y').to_euler()
            return obj
        scene.camera=place(bpy.data.objects.new('Inspection',bpy.data.cameras.new('Inspection')),eye)
        scene.camera.data.lens=span
        for i,(at,power,width,rgb) in enumerate([((25,43,29),42500,33,(1,.876,.709)),
                ((-30,20,31),17800,22,(.592,.785,1.)),((-21,34,-31),66100,27,(.659,.812,1.))]):
            lamp=bpy.data.lights.new('Hangar %d'%i,'AREA')
            lamp.color=rgb
            lamp.energy=power*scale**2
            lamp.shape='DISK'
            lamp.size=width*scale
            place(bpy.data.objects.new(lamp.name,lamp),[v*scale for v in at])
        # The ceiling work lights are represented by their actual emitting
        # apertures in glTF. Give them a diffuse source for Cycles renders.
        at,size,power={'salvager':((0,13.832,1.33),7.8,1340),
                       'liner':((0,24.161,4.714),15.475,5650),
                       'cargo-launch':((0,3.167,-2.015),1.69,72)}[self.name]
        work=bpy.data.lights.new('Bay soft light','AREA')
        work.color=(1.,.69,.394)
        work.energy=power
        work.size=size
        emitter=bpy.data.objects.new(work.name,work)
        emitter.location=xyz(at)
        rig.objects.link(emitter)
        # Seamless sweep meets the floor behind the ship. Keep this and
        # the lighting rig out of the editable hull's normal viewport.
        mesh=bpy.data.meshes.new('Stage')
        forward=xyz(target)-xyz(eye)
        forward.z=0
        forward.normalize()
        right=forward.cross(Vector((0,0,1)))
        path=[(-125,0)]
        for i in range(19):
            a=pi*i/36
            path.append((42+29*sin(a),29*(1-cos(a))))
        path.append((71,150))
        vertices=[(forward*z+right*(118*s)+Vector((0,0,y-.005)))*scale for z,y in path for s in S]
        mesh.from_pydata(vertices,[],[(i,i+1,i+3,i+2) for i in range(0,len(vertices)-2,2)])
        for face in mesh.polygons:face.use_smooth=True
        rig.objects.link(bpy.data.objects.new('Stage',mesh))
        mat=bpy.data.materials.new('Backdrop')
        mat.diffuse_color=(.042,.058,.081,1)
        mat.roughness=.59
        mesh.materials.append(mat)
        rig.hide_viewport=True
        bpy.context.view_layer.update()

    def preview(self,path):
        scene=self.scene
        scene.cycles.samples=5
        scene.render.threads_mode='FIXED'
        scene.render.threads=5
        scene.render.filepath=str(path)
        bpy.ops.render.render(write_still=True)

    def deliver(self,args,min_bevel=.07):
        if '--publish' in args:self.save()
        if '--preview' in args:self.preview(args[args.index('--preview')+1])
        if '--publish' in args:self.export(min_bevel)

    def save(self):
        path=ROOT/'docs/hangars/ships'/(self.name+'.blend')
        path.parent.mkdir(exist_ok=True,parents=True)
        # Open in the material viewport with all geometry in the frame.
        from mathutils import Euler
        for area in bpy.context.screen.areas:
            if area.type!='VIEW_3D':continue
            viewport=area.spaces.active
            viewport.shading.type='MATERIAL'
            viewport.overlay.show_overlays=False
            viewport.region_3d.view_rotation=Euler((1.285,0,.535)).to_quaternion()
            viewport.region_3d.view_distance={'salvager':75,'liner':272,'cargo-launch':15}[self.name]
            viewport.region_3d.view_location=xyz({'salvager':(0,10,0),'liner':(0,22,-6),
                                               'cargo-launch':(0,2,-4)}[self.name])
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)

    def export(self,min_bevel=.07):
        # Apply modifiers in a disposable scene after saving the master.
        # Preserve pivot frames and consolidate rigid pieces into one draw.
        glb=ROOT/'client/assets/hangar'/(self.name+'.glb')
        glb.parent.mkdir(exist_ok=True,parents=True)
        bpy.ops.object.select_all(action='DESELECT')
        packed=[]
        # The authoring master keeps rounded detail down to the hinges.
        # At berth distances the sub-pixel rounds can dominate triangle
        # count. Retain bevels on the main silhouette and skiff only.
        for parts in self.objects.values():
            for src in parts:
                bevel=src.modifiers.get('Dressed edges')
                if bevel:
                    if bevel.width < min_bevel and bevel.segments==1:
                        for mod in src.modifiers:mod.show_viewport=False
                    else:
                        bevel.segments=1
        bpy.context.view_layer.update()
        graph=bpy.context.evaluated_depsgraph_get()
        for name,parts in self.objects.items():
            if not parts:continue
            ctrl=self.controls[name]
            ctrl.name='Source '+name
            for src in parts:
                mesh=bpy.data.meshes.new_from_object(src.evaluated_get(graph),depsgraph=graph)
                o=bpy.data.objects.new('Baked',mesh)
                self.scene.collection.objects.link(o)
                o.select_set(True)
            bpy.context.view_layer.objects.active=o
            if len(parts)>1:bpy.ops.object.join()
            o.name=name
            o.matrix_world=ctrl.matrix_world.copy()
            packed.append(o)
            bpy.ops.object.select_all(action='DESELECT')
        for obj in packed: obj.select_set(True)
        bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,
            export_animations=False,export_yup=True,export_image_format='AUTO',
            export_normals=True,export_materials='EXPORT',export_cameras=False,export_lights=False)
        print('Exported',glb,glb.stat().st_size)
