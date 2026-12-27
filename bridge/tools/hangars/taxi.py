"""Kite, two-seat sky taxi. Blender 4.5, metres.

Build from bridge with:
    python3 tools/hangars/taxi_paint.py /tmp/kite
    /path/to/bpy/python tools/hangars/taxi.py /tmp/kite
After editing the packed .blend use only:
    /path/to/bpy/python tools/hangars/taxi.py --export
Local Three coordinates below are (X, height, Z aft).
"""
import sys
import json
from math import pi, cos, sin, atan2
from pathlib import Path

import bpy
from mathutils import Vector

bridge=Path(__file__).resolve().parents[2]
source=bridge/'docs/hangars/ships/taxi.blend'
model=bridge/'client/assets/hangar/taxi.glb'
HATCH=(0,2.092,1.311)
SILL=(1.502,.772,-.62)
hinge=pi/2+atan2(.515,.56)
pivots={'Chassis':(0,0,0),'Fairings':(0,0,0),'Canopy':HATCH,'Glass':HATCH,'Boarding':SILL}
groups={}
parents={}
materials={}
sides=[-1,1]


def xyz(v):
    return Vector((v[0],-v[2],v[1]))


def shader(label,tint=False,glazed=False,distant=False):
    mat=bpy.data.materials.new(label)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.location=(260,256)
    nodes.get('Material Output').location=(632,256)
    link=mat.node_tree.links.new
    def tex(name,y):
        n=nodes.new('ShaderNodeTexImage')
        n.location=(-534,y)
        n.image=textures[name]
        n.label=n.image.name.split('.')[0]
        return n.outputs['Color']
    if distant:
        link(tex('far',504),shader.inputs['Base Color'])
        shader.inputs['Roughness'].default_value=.55
        shader.inputs['Metallic'].default_value=.153
        if not tint:
            link(tex('lamps',128),shader.inputs['Emission Color'])
            shader.inputs['Emission Strength'].default_value=1.96
        return mat
    color=tex('hull',504)
    if tint:
        mul=nodes.new('ShaderNodeMix')
        mul.data_type='RGBA'
        mul.blend_type='MULTIPLY'
        mul.location=(-166,535)
        mul.inputs[0].default_value=1.0
        link(color,mul.inputs[6])
        mul.inputs[7].default_value=(.932,.316,.045,1)
        color=mul.outputs[2]
    link(color,shader.inputs['Base Color'])
    if glazed:
        shader.inputs['Roughness'].default_value=.169
        shader.inputs['Metallic'].default_value=.157
        shader.inputs['Alpha'].default_value=.374
        mat.surface_render_method='BLENDED'
        return mat
    split=nodes.new('ShaderNodeSeparateColor')
    split.location=(-143,106)
    link(tex('ORM',187),split.inputs[0])
    link(split.outputs[1],shader.inputs['Roughness'])
    link(split.outputs[2],shader.inputs['Metallic'])
    normal=nodes.new('ShaderNodeNormalMap')
    normal.location=(-138,-154)
    normal.inputs['Strength'].default_value=.715
    link(tex('normal',-146),normal.inputs['Color'])
    link(normal.outputs[0],shader.inputs['Normal'])
    if not tint:
        link(tex('light',-449),shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=2.18
    return mat


def prepare():
    global textures,regions
    path=Path(sys.argv[1])
    regions=json.loads((path/'regions.json').read_text())
    textures={}
    for key,fmt in [('hull','jpg'),('normal','jpg'),('light','png'),('ORM','png'),('far','jpg'),('lamps','png')]:
        image=bpy.data.images.load(str(path/('Kite_'+key+'.'+fmt)))
        if key in ('normal','ORM'): image.colorspace_settings.name='Non-Color'
        image.pack()
        image.filepath='//textures/'+image.name
        textures[key]=image
    structural=shader('Kite • anodised metal and leather')
    for name,v in pivots.items():
        materials[name]=structural
        col=bpy.data.collections.new(name)
        scene.collection.children.link(col)
        groups[name]=col
        p=bpy.data.objects.new('Pivot | '+name,None)
        p.location=xyz(v)
        p.empty_display_size=.069
        p.empty_display_type='PLAIN_AXES'
        col.objects.link(p)
        parents[name]=p
    materials['Fairings']=shader('Kite • operator enamel',tint=True)
    materials['Glass']=shader('Kite • blue insulated glass',glazed=True)
    materials['FarChassis']=shader('Kite • distant shell',distant=True)
    materials['FarFairings']=shader('Kite • distant enamel',tint=True,distant=True)
    groups['Distance']=bpy.data.collections.new('Distance')
    scene.collection.children.link(groups['Distance'])


def ring(n):
    return [(cos(j*2*pi/n),sin(j*2*pi/n)) for j in range(n)]


def flange(w,h,k):
    return [(w,h-k),(w-k,h),(-w+k,h),(-w,h-k),(-w,-h+k),(-w+k,-h),(w-k,-h),(w,-h+k)]


class Skin:
    def __init__(self,label,assembly='Chassis',sharp=.653):
        self.label=label
        self.kind=assembly
        self.verts={}
        self.faces=[]
        self.uv=[]
        self.sharp=sharp

    def panel(self,key,p,normal=None,coords=None):
        a,b,c,d=regions[key]
        if not coords:
            coords=[(0,0),(1,0),(1,1),(0,1)] if len(p)==4 else [(.5+.496*x,.5+.496*y) for x,y in ring(len(p))]
        f=[]
        uv=[]
        for point,(s,t) in zip(p,coords):
            idx=self.verts.setdefault(tuple(round(v,7) for v in point),len(self.verts))
            if idx in f:continue
            f.append(idx)
            uv.extend([(a+s*(c-a))/1024,1-(b+t*(d-b))/1024])
        if len(f)<3:return
        if normal is not None:
            p0,p1,p2=map(Vector,p[:3])
            if (p1-p0).cross(p2-p0).dot(normal)<0:
                f.reverse()
                uv=[n for i in range(len(uv)-2,-1,-2) for n in uv[i:i+2]]
        self.faces.append(f)
        self.uv.extend(uv)

    def band(self,key,first,second,closed=True):
        n=len(first)
        for i in range(n if closed else n-1):
            j=(i+1)%n
            self.panel(key,[first[i],first[j],second[j],second[i]],
                       coords=[(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)])

    def skin(self,key,point,lons,lats,out):
        for a,b in zip(lons,lons[1:]):
            for c,d in zip(lats,lats[1:]):
                params=[(a,c),(b,c),(b,d),(a,d)]
                self.panel(key,[point(x,y) for x,y in params],out((a+b)/2,(c+d)/2),
                           [((x-lons[0])/(lons[-1]-lons[0]),(y-lats[0])/(lats[-1]-lats[0])) for x,y in params])

    def axle(self,key,p,q,r,r2=None,n=8):
        if r<.067:n=min(n,6)
        p,q=Vector(p),Vector(q)
        axis=(q-p).normalized()
        i=axis.orthogonal().normalized()
        j=axis.cross(i)
        a=[p+r*(i*c+j*s) for c,s in ring(n)]
        b=[q+(r2 or r)*(i*c+j*s) for c,s in ring(n)]
        self.band(key,a,b)
        if r<.04 and self.kind!='Boarding':return
        self.panel(key,a,-axis)
        self.panel(key,b,axis)

    def block(self,key,x,y,z,w,h,d,k=0):
        shape=flange(w*.5,d*.5,k) if k and min(w,d)>.324 else [(w*.5,d*.5),(-w*.5,d*.5),(-w*.5,-d*.5),(w*.5,-d*.5)]
        lower,upper=[[(x+u,y+s*h/2,z+v) for u,v in shape] for s in sides]
        self.band(key,upper,lower)
        if key not in ('leather','sand','buckle','hinge','grip','void','mint'):
            self.panel(key,lower,(0,-1,0))
        self.panel(key,upper,(0,1,0))

    def finish(self):
        mesh=bpy.data.meshes.new(self.label)
        mesh.from_pydata([xyz(v) for v in self.verts],[],self.faces)
        mesh.update()
        mesh.uv_layers.new(name='Kite').data.foreach_set('uv',self.uv)
        if mesh.validate(verbose=True,clean_customdata=False):
            raise ValueError(f'Invalid control mesh in {self.label}')
        mesh.materials.append(materials[self.kind])
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=self.sharp)
        obj=bpy.data.objects.new(self.label,mesh)
        if self.kind.startswith('Far'):
            obj.name=self.kind
            groups['Distance'].objects.link(obj)
            obj.hide_set(True)
            obj.hide_render=True
            return
        groups[self.kind].objects.link(obj)
        obj.parent=parents[self.kind]
        obj.location=-xyz(pivots[self.kind])


def section(rows,t):
    for p,q in zip(rows,rows[1:]):
        if t<=q[0]+1e-6:break
    u=(t-p[0])/(q[0]-p[0])
    return [a+(b-a)*u for a,b in zip(p,q)]


def span(a,b,points):
    return [a]+[t for t in points if a<t<b]+[b]

# Waterline, tumblehome and the exact cutout at the starboard sill.
stations=[(-3.962,.459,.717,1.018),(-3.903,.726,.613,1.098),(-3.763,.992,.518,1.154),
          (-3.487,1.197,.451,1.237),(-2.973,1.377,.397,1.346),(-2.453,1.447,.352,1.478),
          (-2.221,1.478,.323,1.519),(-1.748,1.497,.298,1.521),(-1.269,1.502,.289,1.522),
          (.029,1.502,.289,1.522),(.672,1.528,.284,1.56),(1.334,1.531,.313,1.622),
          (1.869,1.476,.366,1.758),(2.6,1.326,.442,1.739),(3.298,1.167,.527,1.472),
          (3.588,1.031,.601,1.409),(3.711,.926,.672,1.258)]
zset=[row[0] for row in stations]
loft=[(0,0,.006),(1,.422,.012),(2,.74,.067),(3,.913,.173),(4,.979,.268),
      (5,1,.392),(6,1,.754),(7,.989,.926),(8,.968,1)]

def side(z,k,s,delta=0):
    _,w,h,t=section(stations,z)
    _,a,b=section(loft,k)
    return (s*(w*a+delta),h+b*(t-h),z)


def shell():
    frame=Skin('Monocoque • keel, sidewalls and aft deck')
    cheek=Skin('Swept cheek panels and bonnet','Fairings')
    edge=Skin('Brush guards')
    for s in sides:
        normal=lambda z,k:(s*min(1,k*.4),min(0,.23*k-1),0)
        for i,(a,b) in enumerate(zip(zset,zset[1:])):
            for j in range(8):
                if i==8 and s>0 and j>=5:continue
                tile='keel' if j<4 else 'hull'
                part=frame if j<5 or j>=7 else cheek
                st=[(a,j),(b,j),(b,j+1),(a,j+1)]
                coords=[((z+3.962)/7.673,(8-k)/4 if k>=4 else (4-k)/4) for z,k in st]
                frame_points=[side(z,k,s) for z,k in st]
                part.panel(tile,frame_points,normal((a+b)*.5,j+.5),coords)
        runs=[zset[:9],zset[9:]] if s==1 else [zset]
        for run in runs:
            edge.skin('ink',lambda z,k:side(z,k,s,.008),run,[5.016,5.147],normal)
        edge.skin('steel',lambda z,k:side(z,k,s,.012),zset,[4.271,4.471],normal)
        for z,direction in [(zset[0],-1),(zset[-1],1)]:
            frame.panel('ink',[side(z,k,s) for k in range(9)]+[(0,side(z,8,s)[1],z)],(0,0,direction))
    for part,tile,spanz in [(cheek,'bonnet',zset[:7]),(frame,'boot',zset[11:])]:
        def cap(z,u):
            _,w,h,t=section(stations,z)
            camber=.116 if z<0 else section([(1.334,.495),(1.869,.344),(2.6,.268),(3.298,.102),(3.711,.042)],z)[1]
            return (u*w*.968,t+(1-u*u)*camber,z)
        part.skin(tile,lambda u,z:cap(z,u),[-1,-.81,-.53,-.209,0,.209,.53,.81,1],spanz,lambda u,z:(0,1,0))
        if tile=='bonnet':
            for s in sides:
                edge.skin('cream',lambda z,u:Vector(cap(z,u))+Vector((0,.006,0)),spanz,[s*.663,s*.722],
                          lambda z,u:(0,1,0))
    frame.finish()
    edge.finish()
    cheek.finish()

# A pressure shell rolls over both seats. Its aft trunnions sit at the
# fixed high point of the turtle deck so the roof can rotate clear.
canopy=[(-2.221,1.431,1.519,1.635),(-2.118,1.437,1.519,1.708),(-1.832,1.444,1.521,1.968),
        (-1.466,1.45,1.522,2.318),(-1.071,1.455,1.522,2.583),(-.652,1.455,1.522,2.738),
        (-.231,1.455,1.522,2.816),(.168,1.459,1.531,2.818),(.609,1.471,1.555,2.719),
        (.878,1.482,1.575,2.561),(1.128,1.485,1.595,2.336),(1.334,1.482,1.622,2.117)]
hood=[row[0] for row in canopy]
arcs=[-1,-.987,-.939,-.857,-.74,-.582,-.406,-.18,0,.18,.406,.582,.74,.857,.939,.987,1]


def roof(z,u,raise_by=0):
    _,w,lo,hi=section(canopy,z)
    edge=max(0,1-u*u)
    fillet=min(1,(z+2.221)*2,(1.334-z)*2.6)
    h=edge+(edge**.435-edge)*fillet
    return (u*(w+raise_by),lo+(hi-lo)*h+raise_by*(1-abs(u)),z)


def hatch():
    glass=Skin('Laminated bubble • single curved windscreen','Glass',.97)
    arch=Skin('Satin hoop and canopy gaskets','Canopy',.817)
    latch=Skin('Edge grip and trunnions','Canopy',.572)
    normal=lambda z,u:(u,max(.05,1-abs(u)),-.4 if z<-1 else 0)
    layers=[-1,-.987,-.939,-.74,-.406,0,.406,.74,.939,.987,1]
    glass.skin('canopy',roof,hood,layers,normal)
    for s in sides:
        for offset,tile,delta in [(0,'ink',.021),(.048,'alloy',.035)]:
            f=lambda z,k: (s*(section(canopy,z)[1]+delta),section(canopy,z)[2]+k,z)
            arch.skin(tile,f,hood,[offset,offset+.046],lambda z,k:(s,0,0))
        for j,k in zip(hood,hood[1:]):
            def end(z,v):
                _,w,y,_=section(canopy,z)
                return (s*(w+v),y,z)
            arch.panel('ink',[end(j,-.082),end(k,-.082),end(k,.032),end(j,.032)],(0,-1,0))
        latch.axle('alloy',(s*1.484,1.671,-1.047),(s*1.484,1.671,-.579),.029,n=8)
        for z in (-1.047,-.579):
            latch.axle('ink',(s*1.485,1.612,z),(s*1.484,1.676,z),.031,n=6)
        latch.axle('alloy',(.36*s,2.102,1.308),(.458*s,2.102,1.308),.093,n=10)
    latch.axle('gun',(-.416,2.102,1.308),(.416,2.102,1.308),.079,n=10)
    for z,q,tile,depth in [(-2.224,-2.111,'ink',.026),(-2.139,-2.072,'alloy',.033),
                           (.751,.828,'carbon',.021),(.825,.876,'steel',.026),
                           (1.174,1.336,'ink',.043),(1.219,1.31,'alloy',.048)]:
        arch.skin(tile,lambda z,u:roof(z,u,depth),span(z,q,hood),layers,normal)
    arch.skin('gun',lambda z,u:roof(z,u,.018),hood,[-.022,0,.022],normal)
    for p in (glass,arch,latch):p.finish()


def stairs():
    # The folded door itself forms the angled stair stringer. Its bowed
    # outer panel wraps around both treads. One hinge drives everything.
    pan=Skin('Starboard • folding stair and flush door','Boarding',.625)
    x,y,z=SILL
    shape=[(0,0),(.072,.054),(.141,.129),(.215,.231),(.343,.252),
           (.477,.261),(.607,.253),(.669,.173),(.748,.007)]
    def outer(u,w):
        _,v=section(shape,u)
        return (x+sin(hinge)*u+cos(hinge)*v,y+cos(hinge)*u-sin(hinge)*v,z+w)
    pan.skin('door',lambda w,u:outer(u,w),[-.622,.622],[i[0] for i in shape],lambda w,u:(-.7,-.7,0))
    # Recessed release strip and twin status lights, visible when closed.
    def surround(u,w,d):
        return Vector(outer(u,w))+Vector((cos(hinge)*d,-sin(hinge)*d,0))
    for key,offset,a,b,lo,hi in [('carbon',.007,.357,.471,-.317,.317),
                               ('steel',.013,.398,.439,-.194,.198),
                               ('mint',.017,.393,.442,-.261,-.223),
                               ('mint',.017,.393,.442,.223,.261)]:
        pan.skin(key,lambda w,u:surround(u,w,offset),[lo,hi],[a,b],lambda w,u:(-.7,-.7,0))
    for s in sides:
        w=s*.622
        pan.panel('gun',[outer(u,w) for u,v in shape],(0,0,s))
        pan.axle('cream',outer(.018,w),outer(.746,w),.027,n=7)
        inset=Vector((.035,0,0))
        pan.axle('gun',inset+Vector(outer(.071,w)),inset+Vector(outer(.201,w)),.038,n=7)
    for i in range(2):
        a=x+.134+.27*i
        h=y-.257*(i+1)
        pan.block('alloy',a,h-.033,z,.271,.061,1.155,.019)
        pan.panel('tread',[(a-.123,h,z-.559),(a-.123,h,z+.559),(a+.119,h,z+.559),(a+.119,h,z-.559)],
                  (0,1,0))
        pan.block('amber',a+.134,h-.016,z,.014,.016,.986)
        for side in sides:
            pan.axle('steel',(a-.121,h-.029,z+side*.487),(a-.119,h+.246,z+side*.487),.026,n=6)
    pan.axle('carbon',(x,y,z-.642),(x,y,z+.642),.031,n=8)
    pan.finish()

def seats():
    tub=Skin('Twin tub • footwells and console',sharp=.47)
    shell=Skin('Seats • stitched leather, bolsters and harnesses',sharp=.527)
    dials=Skin('Autopilot • route screens and yoke')
    tub.block('ink',0,.734,-.23,2.996,.076,2.637,.132)
    for z in (-1.265,.025):
        tub.block('ink',1.465,1.142,z,.075,.756,.047,.018)
    # Sloping upholstered rear bulkhead follows the hinge arc. A straight
    # high luggage bin here would poke through the canopy as it swings.
    tub.block('gun',0,1.153,1.166,2.874,.715,.402,.102)
    def bulkhead(u,v):
        return (u*1.421,1.463+(.563-.451*u*u)*v,.939+.232*v)
    xs=[-1,-.858,-.633,-.37,0,.37,.633,.858,1]
    tub.skin('carbon',bulkhead,xs,[0,.49,.79,1],lambda u,v:(0,.31,-1))
    tub.skin('ink',lambda u,z:(bulkhead(u,1)[0],bulkhead(u,1)[1],z),
             xs,[1.17,1.382],lambda u,v:(0,1,0))
    tub.axle('gun',(0,1.856,1.258),(0,2.064,1.309),.159,.106,n=8)
    for s in sides:
        tub.block('ink',s*.838,1.496,1.013,.527,.321,.228,.06)
        tub.block('chrome',s*.842,1.563,.892,.396,.019,.047,.019)
    tub.block('ink',0,.885,-.239,.337,.304,1.722,.083)
    tub.block('alloy',0,1.052,-.183,.304,.053,1.569,.102)
    tub.block('ink',0,1.096,-.494,.252,.051,.766,.042)
    for j in range(4):
        tub.block('mint' if j==1 else 'gun',0,1.134,-.677+.088*j,.162,.027,.052)
    for s in sides:
        x=.661*s
        tub.block('ink',x,.926,.042,.66,.318,.639,.118)
        tub.block('hinge',x,1.067,.003,.787,.093,.752,.09)
        tub.block('carbon',x,.791,-.881,.83,.031,.955,.078)
        row=[(-.403,1.166,.302,.035),(-.336,1.185,.39,.079),(-.227,1.194,.404,.098),
             (.147,1.175,.384,.108),(.297,1.198,.329,.106)]
        def cushion(z,u):
            _,h,w,r=section(row,z)
            return (x+w*u,h+r*(1-u*u)**.4,z)
        shell.skin('leather',cushion,[p[0] for p in row],[-1,-.79,0,.79,1],lambda z,u:(0,1,0))
        tub.block('sand',x,1.124,-.007,.758,.112,.723,.091)
        back=[(1.139,.291,.298,.104),(1.228,.317,.329,.143),(1.503,.39,.358,.168),
              (1.721,.456,.374,.181),(1.842,.486,.333,.148),(1.903,.514,.183,.127)]
        for t in sides:
            def support(h,u):
                _,z,w,r=section(back,h)
                return (x+w*u,h,z+t*r*(1-u*u)**.428)
            shell.skin('leather' if t<0 else 'carbon',support,[p[0] for p in back],
                       [-1,-.836,0,.836,1],lambda h,u:(0,0,t))
            a=x+t*.312
            shell.axle('sand',(a,1.277,.248),(a,1.816,.412),.075,.078,n=7)
            shell.axle('carbon',(x+t*.145,1.815,.489),(x+t*.145,2.024,.511),.031,n=6)
            shell.axle('ink',(x+t*.369,1.254,.127),(x+t*.369,1.273,-.266),.057,.041,n=8)
        shell.block('sand',x,2.029,.516,.442,.248,.192,.065)
        shell.block('leather',x,2.032,.427,.393,.17,.063,.028)
        def belt(y,u):
            _,z,w,r=section(back,y)
            v=s*(.216-(y-1.315)*.954)+u*.037
            return (x+v,y,z-r*(1-(v/w)**2)**.428-.012)
        shell.skin('belt',belt,[1.314,1.39,1.481,1.58,1.66,1.725,1.789,1.83],[-1,1],lambda y,u:(0,0,-1))
        shell.block('buckle',x+s*.201,1.343,.147,.124,.083,.057,.026)
        # One rimmed multifunction screen in front of each seat.
        dials.block('ink',x,1.343,-1.539,1.231,.422,.603,.213)
        dials.block('gun',x,1.527,-1.406,1.121,.149,.347,.116)
        def screen(u,v):
            return (x+u,1.46+v,-1.155-v*.563)
        dials.panel('console',[screen(-.431,.199),screen(.431,.199),screen(.431,-.19),screen(-.431,-.19)],(0,.581,1))
        for side in sides:
            dials.axle('gun',screen(side*.442,.22),screen(side*.442,-.211),.027,n=6)
        dials.axle('steel',(x,1.28,-1.404),(x,1.401,-.893),.044,n=8)
        dials.axle('ink',(x-.237,1.423,-.863),(x+.237,1.423,-.863),.037,n=8)
        dials.block('alloy',x,1.422,-.862,.169,.096,.084,.018)
        for side in sides:
            dials.axle('grip',(x+side*.226,1.351,-.858),(x+side*.26,1.535,-.876),.044,n=8)
            dials.axle('amber',(x+side*.26,1.531,-.876),(x+side*.261,1.554,-.877),.028,n=6)
    cowl=[(-2.221,1.423,1.528),(-1.9,1.435,1.53),(-1.612,1.442,1.47),(-1.386,1.451,1.29)]
    def dash(z,u):
        _,w,h=section(cowl,z)
        return (w*u,h+.089*(1-u*u),z)
    tub.skin('carbon',dash,[r[0] for r in cowl],[-1,-.69,-.36,0,.36,.69,1],lambda z,u:(0,1,0))
    for part in (tub,shell,dials):part.finish()


def fan(s):
    label='Right' if s==1 else 'Left'
    fair=Skin(label+' • duct moulding','Fairings',.484)
    duct=Skin(label+' • annular fan and guide vanes',sharp=.46)
    x,z=2.144*s,1.789
    n=18
    def surround(w,h,rake=0):
        return [(x+w*a,h+rake*b,z+1.156*w*b) for a,b in ring(n)]
    sections=[('gun',.587,.532),('carbon',.781,.718),('ink',.931,.932),
              ('paint',.955,1.104),('paint',.937,1.361),('duct',.814,1.494),
              ('duct',.724,1.501),('steel',.627,1.431),('rubber',.591,1.344),
              ('aqua',.562,.896),('ink',.568,.818)]
    for i,(tile,w,h) in enumerate(sections):
        nxt=sections[(i+1)%len(sections)]
        inner=surround(w,h,.065)
        outer=surround(nxt[1],nxt[2],.065)
        obj=fair if tile=='paint' else duct
        key={'paint':'trim','rubber':'void'}.get(tile,tile)
        for j in range(n):
            k=(j+1)%n
            points=[inner[j],outer[j],outer[k],inner[k]]
            coords=[(.5+(u-x)*.502,.5+(v-z)*.432) for u,_,v in points]
            dx=(inner[j][0]-x)
            dz=(inner[j][2]-z)
            obj.panel(key,points,(dx*(nxt[2]-h),w-nxt[1],dz*(nxt[2]-h)),coords)
    for i in range(9):
        def vane(theta,r,h):
            a=(i+theta)*2*pi/9
            return (x+s*r*cos(a),h,z+1.156*r*sin(a))
        duct.panel('steel',[vane(.411,.125,1.294),vane(.931,.168,1.16),
                            vane(.384,.597,1.133),vane(.031,.577,1.226)],(0,1,0))
        duct.panel('gun',[vane(.931,.168,1.16),vane(.824,.144,1.077),
                          vane(.367,.58,1.081),vane(.384,.597,1.133)],(0,1,0))
    duct.axle('carbon',(x,.786,z),(x,1.259,z),.169,.196,8)
    duct.axle('alloy',(x,1.251,z),(x,1.406,z),.197,.094,9)
    duct.axle('mint',(x,1.405,z),(x,1.443,z),.092,.061,8)
    duct.axle('void',(x,.684,z),(x,.728,z),.573,.541,12)
    duct.axle('ultra',(x,.658,z),(x,.686,z),.294,.329,8)
    for z0,key in [(1.285,'mint' if s>0 else 'red'),(1.492,'cool')]:
        duct.axle(key,(s*3.041,1.144,z0),(s*3.099,1.148,z0+.177),.034,.041,6)
    # Cambered bridge and a swept fairwater from the passenger shoulder
    # to the grille behind the fan, with a clear lane beside the door.
    # The inner edge of each ring follows an ellipse. Wrap the bridge
    # round that lip, leaving a clear circular rotor disc viewed from above.
    lip=[(.137,1.339),(.411,1.611),(.768,1.965),(.956,1.758),
         (1.29,1.55),(1.789,1.483),(2.29,1.55),(2.711,1.742),
         (2.823,2.044),(3.061,1.679),(3.306,1.04)]
    def foil(z,u,t):
        x=1.011+u*(section(lip,z)[1]-1.011)
        wave=sin(pi*(z-.137)/(3.306-.137))**.58
        return (s*x,1.006+wave*(.081+t*(.351-.205*u)),z)
    zs=[r[0] for r in lip]
    for t in sides:
        duct.skin('cream' if t>0 else 'gun',lambda z,u:foil(z,u,t),zs,[0,.67,1],lambda z,u:(0,t,0))
    duct.skin('steel',lambda z,t:foil(z,1,t),zs,[-1,1],lambda z,t:(s,0,0))
    fair.finish()
    duct.finish()


def hardware():
    body=Skin('Lights • rear grille, braking strips and bow cluster',sharp=.479)
    feet=Skin('Undercarriage • three sprung feet',sharp=.446)
    accents=Skin('Curved running boards','Fairings')
    for s in sides:
        # Navigator lamp and polished bezel faired into each bow chine.
        for a,b,key in [(5.36,6.96,'carbon'),(5.539,6.79,'chrome'),(5.653,6.61,'ink')]:
            body.skin(key,lambda z,v:side(z,v,s,.043+(a-5.36)*.053),span(-3.942,-3.043,zset),[a,b],
                     lambda z,v:(s,.03,-.6))
        for i in range(3):
            z=-3.803+i*.188
            body.skin('lamp' if i!=2 else 'amber',lambda z,v:side(z,v,s,.086),span(z,z+.125,zset),
                      [5.79,6.435],lambda z,v:(s,0,-1))
        # Wrap the running light into the cheeks. The lower intake has
        # a shallow recurved lip instead of a rectangular nose block.
        def nose(u,v,dz=0):
            z=-4.041+.159*u*u+.053*(.52-v)**2+dz
            y=.727+.27*v+.037*u*u
            return (s*.768*u,y,z)
        us=[0,.083,.29,.581,.797,.94,1]
        body.skin('carbon',nose,us,[0,.31,.76,1],lambda u,v:(s*u,0,-1))
        for key,start,end,umin,umax,dz in [('chrome',.955,1.034,0,1,-.004),
                  ('alloy',.044,.111,0,1,-.005),('aqua',.697,.829,.067,.87,-.008),
                  ('aqua',.691,.835,.895,1,-.008),('gun',.239,.33,0,.71,-.006),
                  ('gun',.413,.491,0,.74,-.006)]:
            body.skin(key,lambda u,v:nose(u,v,dz),span(umin,umax,us),[start,end],lambda u,v:(s*u,0,-1))
        for v in (0,1):
            body.skin('ink' if v==0 else 'steel',lambda u,d:nose(u,v,d),us,[0,.15],
                       lambda u,d:(0,2*v-1,0))
        body.skin('ink',lambda v,d:nose(1,v,d),[0,1],[0,.102],lambda v,d:(s,0,0))
        body.block('gun',s*.758,1.027,3.701,.503,.416,.177,.068)
        body.block('red',s*.767,1.122,3.792,.359,.084,.037,.012)
        for y in [.928,1.025]:
            body.block('wire',s*.779,y,3.799,.354,.045,.048)
        # A raised shoulder forms an inlet below the bonnet and
        # continues as a short aero strake just clear of the step.
        contour=[(-3.014,1.322,.721,.104,.116),(-2.813,1.441,.765,.164,.177),
                 (-2.421,1.542,.796,.217,.229),(-1.923,1.558,.829,.221,.194),
                 (-1.566,1.522,.857,.162,.106),(-1.379,1.464,.907,.062,.05)]
        def shoulder(z,t):
            _,x,y,w,h=section(contour,z)
            return (s*(x+w*cos(t)),y+h*sin(t),z)
        zs=[p[0] for p in contour]
        for a,b,obj,key in [(-2.32,-.541,body,'gun'),(-.541,.178,body,'ink'),
                            (.178,2.214,accents,'trim')]:
            obj.skin(key,shoulder,zs,[a+(b-a)*j/4 for j in range(5)],lambda z,t:(s*cos(t),sin(t),0))
        for i in range(3):
            # More tightly spaced intake fences above the running board.
            a=-2.565+i*.126
            def intake(z,t):
                return Vector(shoulder(z,t))+Vector((s*cos(t)*.006,sin(t)*.006,0))
            body.skin('gun',intake,[a,a+.038],[.463,.863,1.223,1.548],lambda z,t:(s*cos(t),sin(t),0))
            a=-2.391+i*.179
            body.skin('steel',lambda z,t:Vector(shoulder(z,t))+Vector((s*.011,0,0)),
                      [a,a+.078],[-.397,.114],lambda z,t:(s,0,0))
    for z,direction,bottom,h in [(-3.962,-1,1.018,.117),(3.711,1,1.258,.042)]:
        w=section(stations,z)[1]*.968
        (accents if direction<0 else body).panel('trim' if direction<0 else 'gun',[(w*u,bottom+h*(1-u*u),z) for u in [-1,-.81,-.53,-.209,0,.209,.53,.81,1]],(0,0,direction))
    body.panel('runner',[(u,v,3.754) for u,v in [(-.55,1.217),(.55,1.217),(.55,.742),(-.55,.742)]],(0,0,1))
    body.block('void',0,.978,3.703,1.172,.544,.092,.034)
    for x,z in [(0,-2.62),(-1.034,1.87),(1.034,1.87)]:
        feet.block('grip',x,.051,z,.363,.102,.567)
        feet.block('steel',x,.107,z,.468,.077,.701,.121)
        feet.axle('ink',(x-.151,.204,z),(x+.151,.204,z),.113,n=8)
        feet.axle('chrome',(x,.162,z),(x,.615,z-.106),.081,.11,n=8)
        feet.axle('gun',(x,.368,z-.047),(x,.689,z-.139),.144,.196,n=8)
        feet.axle('wire',(x,.312,z-.031),(x,.403,z-.066),.126,.143,n=8)
        for t in sides:
            feet.axle('alloy',(x,.146,z+t*.269),(x,.326,z-.04),.032,n=6)
    body.finish()
    feet.finish()
    accents.finish()


def animate():
    scene.render.fps=24
    scene.frame_start,scene.frame_end=1,168
    for frame,lift,extension in [(1,0,0),(24,0,0),(43,.453,0),(68,1,.841),(74,1,1),
                                 (101,1,1),(107,1,.841),(132,.453,0),(151,0,0),(168,0,0)]:
        for part in ['Glass','Canopy','Boarding']:
            obj=parents[part]
            if part=='Boarding':obj.rotation_euler.y=-hinge*(1-extension)
            else:obj.rotation_euler.x=.927*lift
            obj.keyframe_insert(data_path='rotation_euler',frame=frame)
    scene.frame_set(88)
    for frame,label in [(1,'Taxi'),(24,'Canopy release'),(74,'Board'),(151,'Ready')]:
        scene.timeline_markers.new(label,frame=frame)
    studio=bpy.data.collections.new('Studio • authoring only')
    scene.collection.children.link(studio)
    scene.world=bpy.data.worlds.new('Apron')
    scene.world.color=(.083,.111,.152)
    cam=bpy.data.objects.new('Kite preview',bpy.data.cameras.new('Kite'))
    studio.objects.link(cam)
    cam.data.lens=42
    cam.location=xyz((8.7,6.7,-9.2))
    cam.rotation_euler=(xyz((0,1.654,-.02))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.camera=cam
    cam.hide_set(True)
    for title,pos,p,c in [('Key',(4,7,-5),1340,(1,.836,.674)),('Bounce',(-4,2,-3),585,(.6,.837,1)),
                          ('Edge',(1,6,5),1120,(.56,.867,1))]:
        light=bpy.data.lights.new(title,'AREA')
        light.energy=p
        light.color=c
        light.size=5.2
        ob=bpy.data.objects.new(title,light)
        ob.location=xyz(pos)
        ob.rotation_euler=(xyz((0,1.2,0))-ob.location).to_track_quat('-Z','Y').to_euler()
        studio.objects.link(ob)
        ob.hide_set(True)
    for scr in bpy.data.screens:
        for area in scr.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.overlay.show_overlays=False
                view.shading.color_type='TEXTURE'
                view.region_3d.view_distance=11
                view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
                view.region_3d.view_location=xyz((0,1.879,0))
    bpy.data.texts.new('Boarding guide').write(
        'Kite  •  two-seat taxi\n\nFrame 1 travels closed. Frame 88 is ready to board. '
        'The canopy and glazing share the aft hinge. The two-step stair forms the '
        'starboard door. Keep all five pivot names when editing.\n\n'
        'Use taxi.py --export to flatten the assemblies for the web model. All maps are packed.')


def export():
    scene.frame_set(88)
    graph=bpy.context.evaluated_depsgraph_get()
    objects=[]
    for name in pivots:
        pivot=parents[name]
        meshlist=[]
        for piece in sorted(pivot.children_recursive,key=lambda o:o.name):
            if piece.type!='MESH': continue
            m=bpy.data.meshes.new_from_object(piece.evaluated_get(graph))
            m.transform(pivot.matrix_world.inverted()@piece.matrix_world)
            obj=bpy.data.objects.new('Shipping',m)
            scene.collection.objects.link(obj)
            meshlist.append(obj)
        bpy.ops.object.select_all(action='DESELECT')
        for obj in meshlist:obj.select_set(True)
        part=meshlist[0]
        bpy.context.view_layer.objects.active=part
        if len(meshlist)>1:bpy.ops.object.join()
        part.name=name
        part.data.name=name
        part.matrix_world=pivot.matrix_world
        objects.append(part)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(model),export_format='GLB',use_selection=True,
                              export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
                              export_cameras=False,export_lights=False,export_animations=False)
    far=model.with_name('taxi-far.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for obj in objects:obj.name='Baked '+obj.name
    for obj in bpy.data.collections['Distance'].objects:
        obj.hide_set(False)
        obj.hide_render=False
        obj.name=obj.name.removeprefix('Far')
        obj.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(far),export_format='GLB',use_selection=True,
                              export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
                              export_cameras=False,export_lights=False,export_animations=False)
    print('Kite • packed Blender',source.stat().st_size,'GLB',model.stat().st_size,far.stat().st_size)


if __name__=='__main__':
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
        scene=bpy.context.scene
        parents={name:bpy.data.objects['Pivot | '+name] for name in pivots}
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        scene=bpy.context.scene
        scene.unit_settings.system='METRIC'
        scene.name='Kite • terminal tender'
        prepare()
        shell()
        hatch()
        stairs()
        seats()
        for s in sides:fan(s)
        hardware()
        sys.dont_write_bytecode=True
        from taxi_lod import build
        build(sys.modules[__name__])
        animate()
        source.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    model.parent.mkdir(exist_ok=True,parents=True)
    export()
