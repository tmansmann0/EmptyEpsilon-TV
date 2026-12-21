"""Mesh construction in the orthographic reference's units, 500 pixels per metre."""
from math import sin, cos, pi, exp
from pathlib import Path
import bpy
import bmesh
from mathutils import Vector as V

ROOT = Path(__file__).resolve().parents[1]
ATLAS = ROOT/'client/assets/portraits/skandar.webp'
# Shared pigment names are also the dye channels in the web actor.
PIGMENTS = dict(skin='bd6746', crest='91402b', fur='b65b39', iris='e8bc43', ink='1d1114',
                shine='fff4d9', lip='621f1e', mouth='250d17', tongue='a14b4a', enamel='e4caab',
                coat='603851', trim='779587', sash='dc8c33', leather='644132', boot='482f2a',
                pants='3e2c40', gold='ecac4b', sole='2e2127', hem='41243b', palm='db8659')
PAINTED = {'iris','skin','crest','fur','coat','trim','sash','pants','leather','boot','hem'}
MATERIALS = {}
TAU = 2*pi

def scene(p):
    return V((p[0],-p[2],995-p[1]))*.002

def offset(p):
    return V((p[0],-p[2],-p[1]))*.002

def game(p):
    return [round(x,2) for x in (p.x*905,(1.958-p.z)*905,-p.y*905)]

def lerp(a,b,t):
    return a+(b-a)*t

def clamp(t):
    return max(0,min(1,t))

def bell(x,s):
    return exp(-(x/s)**2)

def interp(rows,x):
    if x <= rows[0][0]: return rows[0][1:]
    for a,b in zip(rows,rows[1:]):
        if x<=b[0]:
            return tuple(lerp(lo,hi,(x-a[0])/(b[0]-a[0])) for lo,hi in zip(a[1:],b[1:]))
    return rows[-1][1:]

def blend(a,b,m):
    t=clamp(m)
    return {key:w for key,w in ((a,1-t),(b,t)) if w>0}

def make_materials():
    image=bpy.data.images.load(str(ATLAS))
    image.pack()
    for name,hexcode in PIGMENTS.items():
        mat=bpy.data.materials.new(name)
        mat.use_nodes=True
        mat.diffuse_color=tuple((int(hexcode[i:i+2],16)/255)**2.2 for i in (0,2,4))+(1,)
        n=mat.node_tree
        shader=n.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value=.42 if name in ('gold','iris','shine') else .87
        if name in PAINTED:
            tex=n.nodes.new('ShaderNodeTexImage')
            tex.image=image
            tex.location=(-450,200)
            n.links.new(tex.outputs[0],shader.inputs['Base Color'])
        else:
            shader.inputs['Base Color'].default_value=mat.diffuse_color
        MATERIALS[name]=mat

class Surface:
    def __init__(self,name,space='body'):
        self.name=name
        self.space=space
        self.points=[]
        self.faces=[]
        self.uv=[]
        self.bones=[]
        self.keys={}
        self.slots=[]

    def v(self,point,bone,slot,uv=None,keys=None):
        i=len(self.points)
        self.points.append(V(point))
        self.bones.append({bone:1} if isinstance(bone,str) else bone)
        self.slots.append(slot)
        assert uv or slot not in PAINTED,slot
        x,y=uv or (0,0)
        self.uv.append((x/1536,1-y/1024))
        for name,d in (keys or {}).items():
            if V(d).length>.0001: self.keys.setdefault(name,{})[i]=V(d)
        return i

    def face(self,*ids):
        ids=tuple(dict.fromkeys(ids))
        if len(ids)>=3: self.faces.append(ids)

    def strip(self,rows,loop=False,cap=False):
        for a,b in zip(rows,rows[1:]):
            assert len(a)==len(b)
            for j in range(0 if loop else 1,len(a)):
                self.face(a[j-1],a[j],b[j],b[j-1])
        if cap:
            self.face(*reversed(rows[0]))
            self.face(*rows[-1])

    def build(self,rig):
        if not self.faces: return
        data=bpy.data.meshes.new(self.name)
        data.from_pydata([scene(p) for p in self.points],[],self.faces)
        assert not data.validate(verbose=True),self.name
        ob=bpy.data.objects.new(self.name,data)
        ob['hail_part']=self.space
        bpy.context.collection.objects.link(ob)
        slots=list(dict.fromkeys(self.slots))
        for key in slots:data.materials.append(MATERIALS[key])
        for p in data.polygons:p.material_index=slots.index(self.slots[p.vertices[0]])
        data.uv_layers.new(name='Skandar')
        for l in data.loops:data.uv_layers[0].data[l.index].uv=self.uv[l.vertex_index]
        # Recalculate normals before creating shape keys. Keep vertex order stable.
        bm=bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        for i,weights in enumerate(self.bones):
            assert abs(sum(weights.values())-1)<.0001, weights
            for bone,w in weights.items():
                assert bone in rig.data.bones,bone
                group=ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone)
                group.add([i],w,'REPLACE')
        if self.keys:
            ob.shape_key_add(name='Basis')
            for name,delta in self.keys.items():
                key=ob.shape_key_add(name=name,from_mix=False)
                if name.startswith(('Look','Track','Ear','Jawline','Width','Snout','Tuft','Length','Cheek','Tilt','Smile','Dilate','Lip width')):
                    key.slider_min=-1
                for i,d in delta.items():key.data[i].co+=offset(d)
        ob.parent=rig
        mod=ob.modifiers.new('S2 armature','ARMATURE')
        mod.object=rig
        mod.use_deform_preserve_volume=True
        return ob

# A moving frame along each limb keeps the seams on the same meridian.
def tube(surface,stations,slot,uv=None,count=12,closed=False,axis=(0,0,1),cap=True):
    rows=[]
    direction=V(axis)
    stations=list(stations)
    for j,(p,r,w,*more) in enumerate(stations):
        p=V(p)
        start=V(stations[j-1][0]) if j or closed else p
        end=V(stations[(j+1)%len(stations)][0]) if closed or j<len(stations)-1 else p
        tangent=(end-start).normalized()
        if abs(tangent.dot(direction))>.985: direction=tangent.orthogonal()
        side=tangent.cross(direction).normalized()
        direction=side.cross(tangent).normalized()
        row=[]
        for k in range(count):
            t=k*TAU/count
            v=p+side*(r*cos(t))+direction*((more[0] if more else r)*sin(t))
            row.append(surface.v(v,w,slot,uv(v,j,t) if uv else None))
        rows.append(row)
    if closed:rows.append(rows[0])
    surface.strip(rows,True,cap and not closed)
    return rows
