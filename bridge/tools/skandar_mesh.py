"""Mesh construction in the orthographic reference's units, 500 pixels per metre."""
from math import sin, cos, pi, exp
from pathlib import Path
import numpy as np
import bpy
import bmesh
from mathutils import Vector as V

ROOT = Path(__file__).resolve().parents[1]
ATLAS = ROOT/'client/assets/portraits/skandar.webp'
# Shared pigment names are also the dye channels in the web actor.
PIGMENTS = dict(skin='bd6746', crest='91402b', fur='b65b39', lid='b96544', wrist='592e49', mane='984931', throat='a45538', iris='e8bc43', ink='1d1114',
                shine='fff4d9', lip='621f1e', mouth='250d17', tongue='a14b4a', enamel='e4caab',
                coat='603851', trim='779587', sash='dc8c33', leather='644132', boot='482f2a',
                pants='3e2c40', gold='ecac4b', sole='2e2127', hem='41243b', palm='c27653', spot='e6a672', cuff='548779',
                braid='537970',edge='739789', nail='955034', border='392037',weave='713954', clasp='bc7742')
PAINTED = {'iris','skin','crest','lid','wrist','fur','mane','throat','coat','trim','sash','pants','leather','boot','hem'}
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

def pigment(name):
    """Tileable body pigment, pigment on the moving lids and woven cuffs.
    Generate in the material's own coordinates with a stable random seed.
    The two sides of the longitudinal UV seam share one noise lattice.
    """
    w,h=(256,640) if name in ('fur','mane') else (256,128)
    rng=np.random.default_rng(206)
    v,u=np.mgrid[:h,:w].astype(float)
    u=(u+.5)/w
    v=(v+.5)/h
    def noise(nx,ny):
        z=rng.uniform(-1,1,(ny+1,nx))
        x=u*nx
        y=v*ny
        i=x.astype(int)
        j=y.astype(int)
        a=x-i
        b=y-j
        a=a*a*(3-2*a)
        b=b*b*(3-2*b)
        return ((1-b)*((1-a)*z[j,i]+a*z[j,(i+1)%nx])+
                b*((1-a)*z[j+1,i]+a*z[j+1,(i+1)%nx]))
    grain=rng.normal(0,1,u.shape)
    if name in ('fur','mane','throat'):
        ripple=.063*noise(7,13)+.063*noise(16,31)+.066*noise(23,52)+.037*noise(45,115)+.02*noise(114,188)
        tone=np.round(ripple*22)/22+.019*grain+.02*noise(84,48)
        tone+=.044*np.sin(v*TAU*1.6)-.09*np.exp(-((v-.52)/.05)**2)
        mottle=np.clip((noise(18,33)+.35*noise(28,53)-.63)*3,0,1)
        rgb=np.array([185,98,62])*(1+tone[:,:,None])+np.array([32,34,20])*mottle[:,:,None]
        if name=='mane':
            rgb=rgb*np.array([.82,.83,.86])
            rgb*=1+.05*np.sin(9*v[:,:,None])
            # Paired nape markings follow the arc of the cranial surface.
            for k in range(5):
                for j in range(6-k//2):
                    cx=.094+.052*j+.01*k
                    cy=.37+.078*k+.048*np.sin(j*.66+k*.32)
                    q=(np.minimum(u,1-u)-cx)/(.017-.00142*j)
                    t=(v-cy)/(.019-.0015*j)
                    d=np.square(q)+np.square(t-.19*q)
                    rgb+=np.array([60,61,38])*np.clip(3.2*(1-d),0,1)[:,:,None]
        if name=='throat':
            rgb*=.59+.32*v[:,:,None]
    elif name=='lid':
        tone=.055*noise(12,7)+.04*noise(30,16)+.019*grain-.29*(1-v)**3+.055*np.cos((v-.63)*5)
        rgb=np.array([162,82,56])*(1+tone[:,:,None])
    else:
        weave=.056*np.sin(TAU*(u*49+v*5))+.035*np.sin(TAU*(u*52-v*6))
        tone=.08*noise(14,4)+weave+.035*grain-.26*(2*v-1)**6
        rgb=np.array([92,49,76])*(1+tone[:,:,None])
    rgba=np.ones((h,w,4),np.float32)
    rgba[:,:,:3]=np.clip(rgb/255,0,1)
    image=bpy.data.images.new(name+' • seamless',width=w,height=h,alpha=False)
    image.pixels.foreach_set(rgba.ravel())
    image.pack()
    return image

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
            tex.image=pigment(name) if name in ('fur','lid','wrist','mane','throat') else image
            tex.location=(-450,200)
            n.links.new(tex.outputs[0],shader.inputs['Base Color'])
        else:
            shader.inputs['Base Color'].default_value=mat.diffuse_color
        if name=='iris':
            n.links.new(tex.outputs[0],shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=.52
        if name in ('gold','clasp'):
            shader.inputs['Metallic'].default_value=.36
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
        # Split the longitudinal seam in UV space only. Skinning and
        # normals remain continuous around the whole circumference.
        for poly in data.polygons:
            if slots[poly.material_index] not in ('fur','wrist','throat'):continue
            uv=[data.uv_layers[0].data[k].uv for k in poly.loop_indices]
            if max(t.x for t in uv)-min(t.x for t in uv)>.5:
                for t in uv:
                    if t.x<.5:t.x+=1
        # Recalculate normals before creating shape keys. Keep vertex order stable.
        bm=bmesh.new()
        bm.from_mesh(data)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(data)
        bm.free()
        # Keep the planes in the painted atlas, temper the seams where
        # highlights travel over the muzzle, wrists, ankles and shoulders.
        for poly in data.polygons:
            if slots[poly.material_index] in ('fur','mane','throat','skin','palm','lip','iris','spot','braid','edge','lid','wrist','cuff','sash'):
                poly.use_smooth=True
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
