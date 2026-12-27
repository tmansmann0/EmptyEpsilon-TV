"""Compact smooth ducts and flat plates for the four service robots.
Coordinates are local game metres. Object positions are absolute bind poses
until build() converts them to Blender's local, Z-up hierarchy.
"""
from math import sin,cos,pi
from pathlib import Path
import json
import bpy
from mathutils import Vector as V

tau=2*pi
X,Y,Z=V((1,0,0)),V((0,1,0)),V((0,0,1))
def point(p):return V((p[0],-p[2],p[1]))
def mat(name,tracks=False):
    d=bpy.data.materials.new(name)
    d.use_nodes=True
    tr=d.node_tree
    def node(kind,x,y):
        n=tr.nodes.new('ShaderNode'+kind)
        n.location=(x,y)
        return n
    br=tr.nodes['Principled BSDF']
    br.location=(400,540)
    tr.nodes['Material Output'].location=(756,540)
    link=tr.links.new
    def tex(file,y,data=False):
        im=bpy.data.images.load(str(path/file))
        if data:im.colorspace_settings.name='Non-Color'
        im.pack()
        im.filepath='//textures/'+im.name
        n=node('TexImage',-353,y)
        n.image=im
        return n.outputs[0]
    link(tex('belt.jpg' if tracks else 'Apron_enamel.jpg',759),br.inputs['Base Color'])
    normal=node('NormalMap',37,-13)
    normal.inputs['Strength'].default_value=.91 if tracks else .82
    link(tex('belt_n.jpg' if tracks else 'Apron_normal.jpg',14,True),normal.inputs['Color'])
    link(normal.outputs['Normal'],br.inputs['Normal'])
    if tracks:
        br.inputs['Metallic'].default_value=.28
        br.inputs['Roughness'].default_value=.61
    else:
        orm=node('SeparateColor',39,312)
        link(tex('Apron_orm.png',377,True),orm.inputs[0])
        link(orm.outputs[1],br.inputs['Roughness'])
        link(orm.outputs[2],br.inputs['Metallic'])
        link(tex('Apron_lamps.png',-327),br.inputs['Emission Color'])
        br.inputs['Emission Strength'].default_value=1.98
    return d
def start(folder):
    global paint,belt,path,charts,studio
    path=Path(folder)
    charts=json.loads((path/'islands.json').read_text())
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    studio=bpy.data.collections.new('01 • Game parts')
    bpy.context.scene.collection.children.link(studio)
    paint=mat('Yard enamel')
    belt=mat('Travel belt',True)

def family(kind):
    global parts,prefix
    parts={}
    prefix=kind+'-'
    M(kind)

def part(name):
    return parts[name]

def build():
    triangles={name:item.build() for name,item in parts.items()}
    print(prefix,sum(triangles.values()),triangles)
    return triangles

def uv(key,u,v):
    if key=='belt':return (u,1-v)
    x,y,a,b=charts[key]
    return ((x+u*(a-x))/2048,1-(y+v*(b-y))/2048)
def basis(n):
    n=V(n).normalized()
    u=(X if abs(n.x)<.83 else Y).cross(n).normalized()
    v=n.cross(u).normalized()
    return u,v
def ident(k):
    return tuple(round(c,6) for c in k)
class M:
    def __init__(self,name,p=(0,0,0),parent=None):
        self.name=(prefix+name if parts else name)
        if parent is None and parts and name!='far':
            parent=parts[prefix[0]]
        assert name not in parts
        parts[name]=self
        self.p=V(p)
        self.parent=parent
        self.pts={}
        self.faces=[]
        self.maps=[]
        self.smooth=[]
    def face(self,pts,key,n=None,coords=None,smooth=False):
        if key is False: return
        pts=[V(p) for p in pts]
        normal=V()
        for p,q in zip(pts,pts[1:]+pts[:1]):
            normal+=p.cross(q)
        if normal.length<1e-8:
            raise ValueError((self.name,key,pts))
        if coords is None:
            a=max(range(3),key=lambda j:abs(normal[j]))
            u,v=[(2,1),(0,2),(0,1)][a]
            us=[p[u] for p in pts]
            vs=[p[v] for p in pts]
            x,y=min(us),min(vs)
            w,h=max(us)-x,max(vs)-y
            coords=[((p[u]-x)/w,(max(vs)-p[v])/h) for p in pts]
        if n is not None and normal.dot(V(n))<0:
            pts.reverse()
            coords.reverse()
        self.faces.append(tuple(self.pts.setdefault(ident(p-self.p),len(self.pts)) for p in pts))
        self.maps.extend(uv(key,*p) for p in coords)
        self.smooth.append(smooth)
    def build(self):
        if self.faces:
            mesh=bpy.data.meshes.new(self.name)
            mesh.from_pydata([point(v) for v in self.pts],[],self.faces)
            channel=mesh.uv_layers.new(name='Paint')
            for l,c in zip(channel.data,self.maps):l.uv=c
            for poly,sm in zip(mesh.polygons,self.smooth):poly.use_smooth=sm
            assert not mesh.validate(verbose=True),self.name
            mesh.update()
            mesh.calc_loop_triangles()
            assert min(t.area for t in mesh.loop_triangles)>0,self.name
            mesh.materials.append(belt if self.name.startswith('B-Belt') else paint)
        else:mesh=None
        ob=bpy.data.objects.new(self.name,mesh)
        self.ob=ob
        studio.objects.link(ob)
        if self.parent:
            ob.parent=self.parent.ob
            ob.location=point(self.p-self.parent.p)
        else:ob.location=point(self.p)
        if not mesh:ob.empty_display_size=.08
        return len(mesh.loop_triangles) if mesh else 0
    def cub(self,p,d,k,front=None,side=None,top=None,back=None,base=None):
        x,y,z=p
        u,v,w=d
        for i,n in enumerate((X,Y,Z)):
            for t in [-1,1]:
                c=V(p)+n*(d[i]*.5*t)
                b=(i+1)%3
                a=(i+2)%3
                j=(X,Y,Z)[b]*(d[b]*.5)
                h=(X,Y,Z)[a]*(d[a]*.5)
                key=[front if t>0 else back,top if t>0 else base,side][i]
                if key is None: key=k
                self.face([c+j+h,c+j-h,c-j-h,c-j+h],key,n*t)
        return self
    def loft(self,levels,k,front=None,side=None,top=None,back=None,base=None):
        # x y z length width corner. CCW when seen from below.
        def section(row):
            x,y,z,a,b,r=row
            a,b=a*.5,b*.5
            r=min(r,a*.87,b*.87)
            return [(x+s,y,z+t) for s,t in [(-a+r,-b),(a-r,-b),(a,-b+r),(a,b-r),(a-r,b),(-a+r,b),(-a,b-r),(-a,-b+r)]]
        rings=[section(v) for v in levels]
        self.face(rings[0],'iron' if base is None else base,-Y)
        self.face(rings[-1],(k[-1] if isinstance(k,list) else k) if top is None else top,Y)
        for j,(a,b) in enumerate(zip(rings,rings[1:])):
            for i in range(8):
                l=(i+1)%8
                key=[side,None,front,None,side,None,back,None][i]
                if isinstance(key,list):key=key[j]
                v=a[i]
                n=V(a[l])-V(v)
                self.face([a[i],a[l],b[l],b[i]],(k[j] if isinstance(k,list) else k) if key is None else key,(n.z,0,-n.x))
        return self
    def case(self,p,d,k,r=.018,front=None,side=None,top=None,back=None,lip=0):
        x,y,z=p
        a,b,c=d
        rows=[(x,y-b/2,z,a,c,r),(x,y+b/2-lip,z,a,c,r)]
        if lip:rows.append((x,y+b/2,z,a-1.6*lip,c-1.6*lip,r*.74))
        return self.loft(rows,k,*[[v,None] if v and lip else v for v in (front,side)],top,[back,None] if lip and back else back)
    def plate(self,outline,z1,z2,k,edge=None,inside=None):
        # Profile in XY extruded along Z.
        ring=[V((x,y,z1)) for x,y in outline]
        outer=[V((x,y,z2)) for x,y in outline]
        s=1 if z2>z1 else -1
        self.face(ring,k if inside is None else inside,-s*Z)
        self.face(outer,k,s*Z)
        sign=1 if sum(a.cross(b).z for a,b in zip(ring,ring[1:]+ring[:1]))<0 else -1
        for i,a in enumerate(ring):
            j=(i+1)%len(ring)
            d=ring[j]-a
            e=edge[i] if isinstance(edge,list) else edge
            self.face([a,ring[j],outer[j],outer[i]],e or k,(-sign*d.y,sign*d.x,0))
        return self
    def revolve(self,p,axis,sections,k,n=12,cap=None,base=None,smooth=True,phase=0):
        t=V(axis).normalized()
        u,v=basis(t)
        circle=[u*cos(phase+i*tau/n)+v*sin(phase+i*tau/n) for i in range(n)]
        ends=[(.5+.489*cos(phase+i*tau/n),.5-.489*sin(phase+i*tau/n)) for i in range(n)]
        rings=[[V(p)+t*a+c*r for c in circle] for a,r in sections]
        if base!=False:self.face(rings[0],base or (k[0] if isinstance(k,list) else k),-t,ends.copy())
        if cap!=False:self.face(rings[-1],cap or (k[-1] if isinstance(k,list) else k),t,ends.copy())
        for l,(a,b) in enumerate(zip(rings,rings[1:])):
            key=k[l] if isinstance(k,list) else k
            for i in range(n):
                j=(i+1)%n
                c=[(0,i/n),(0,(i+1)/n),(1,(i+1)/n),(1,i/n)]
                if key=='tire':
                    # The rolling tread tiles three times per revolution.
                    repeats=3 if n%3==0 else 2
                    aa=i%(n//repeats)*repeats/n
                    bb=aa+repeats/n
                    c=[(0,aa),(0,bb),(1,bb),(1,aa)]
                self.face([a[i],a[j],b[j],b[i]],key,None,c,smooth and sections[l][0]!=sections[l+1][0])
        return self
    def rod(self,p,q,r,k,n=6,cap=None,base=None,smooth=True):
        a=V(p); b=V(q); axis=(b-a)
        return self.revolve(a,axis,[(0,r),(axis.length,r)],k,n,cap,base,smooth)
    def pin(self,p,axis,r,d,k,n=6,cap=None):
        return self.rod(V(p)-V(axis)*d*.5,V(p)+V(axis)*d*.5,r,k,n,cap)
    def hose(self,points,r,k='hose',n=4):
        # Parallel-transport frames avoid a twist at the end of each elbow.
        path=[V(p) for p in points]
        seg=[(b-a).normalized() for a,b in zip(path,path[1:])]
        tang=[seg[0]]+[(f+h).normalized() for f,h in zip(seg,seg[1:])]+[seg[-1]]
        u,v=basis(tang[0])
        rows=[]
        for i,(p,t) in enumerate(zip(path,tang)):
            v=t.cross(u).normalized()
            u=v.cross(t).normalized()
            rows.append([p+r*(u*cos(a*tau/n)+v*sin(a*tau/n)) for a in range(n)])
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            for i in range(n):
                t=(i+1)%n
                self.face([a[i],a[t],b[t],b[i]],k,None,[(j/len(seg),i/n),(j/len(seg),(i+1)/n),((j+1)/len(seg),(i+1)/n),((j+1)/len(seg),i/n)],True)
        return self
    def beam(self,p,q,thick,width,k,side=None):
        p,q=V(p),V(q)
        t=(q-p).normalized()
        u=t.cross(Z).normalized()*thick*.5
        self.plate([(a.x,a.y) for a in (p+u,q+u,q-u,p-u)],p.z-width/2,p.z+width/2,side or k,k)
        return self
