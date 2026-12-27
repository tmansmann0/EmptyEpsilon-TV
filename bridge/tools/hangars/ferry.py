"""Build the editable Lagoon passenger shuttle and its compact production GLB.

Run from bridge with Blender 4.5's Python after building the UV atlas.
    python3 tools/hangars/ferry_paint.py /tmp/ferry-paint
    /path/to/bpy/python tools/hangars/ferry.py /tmp/ferry-paint
To export after editing the packed Blender file, without regenerating it:
    /path/to/bpy/python tools/hangars/ferry.py --export
Grouped parts are flattened only on export. Three's metre coordinates
(X, height, Z aft) map to Blender (X,-Z,H).
"""
import json
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

sin,cos,pi=math.sin,math.cos,math.pi
base=Path(__file__).resolve().parents[2]
edit=sys.argv[1]=='--export'
paint=Path(sys.argv[1]).resolve()
source=base/'docs/hangars/ships/ferry.blend'
glb=base/'client/assets/hangar/ferry.glb'
tiles={} if edit else json.loads((paint/'regions.json').read_text())
source.parent.mkdir(exist_ok=True,parents=True)
glb.parent.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.name='Lagoon • Turnaround'
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='METERS'
scene.render.fps=24
scene.frame_start=1
scene.frame_end=240
sides=(-1,1)

def xyz(v):
    x,y,z=v
    return Vector((x,-z,y))


def remap(tile,u,v):
    l,t,r,b=tiles[tile]
    return ((l+u*(r-l))/2048, 1-(t+v*(b-t))/2048)


def image(name,noncolor=False):
    tex=bpy.data.images.load(str(paint/('Lagoon_'+name)))
    if noncolor:
        tex.colorspace_settings.name='Non-Color'
    tex.pack()
    tex.filepath='//textures/'+tex.name
    return tex


if not edit:
    diffuse=image('Color.jpg')
    normal=image('Normal.jpg',True)
    orm=image('ORM.jpg',True)
    lights=image('Lights.png')
    far_color=image('Distance.jpg')
    far_lights=image('Markers.png')

def finish(name,sash=False,distant=False):
    mat=bpy.data.materials.new(name)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    shader=nodes.get('Principled BSDF')
    shader.location=(320,200)
    nodes.get('Material Output').location=(710,200)
    connect=mat.node_tree.links.new
    def tex(pic,y):
        inst=nodes.new('ShaderNodeTexImage')
        inst.location=(-550,y)
        inst.image=pic
        inst.label=pic.name.split('.')[0]
        return inst.outputs['Color']
    if distant:
        connect(tex(far_color,529),shader.inputs['Base Color'])
        connect(tex(far_lights,183),shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=1.98
        shader.inputs['Roughness'].default_value=.576
        shader.inputs['Metallic'].default_value=.178
        return mat
    if sash:
        shader.inputs['Base Color'].default_value=(.778,.213,.032,1)
    else:
        connect(tex(diffuse,625),shader.inputs['Base Color'])
        connect(tex(lights,-383),shader.inputs['Emission Color'])
        shader.inputs['Emission Strength'].default_value=2.1
    packed=nodes.new('ShaderNodeSeparateColor')
    packed.location=(-132,218)
    connect(tex(orm,272),packed.inputs[0])
    connect(packed.outputs['Green'],shader.inputs['Roughness'])
    connect(packed.outputs['Blue'],shader.inputs['Metallic'])
    bump=nodes.new('ShaderNodeNormalMap')
    bump.location=(-134,-48)
    bump.inputs['Strength'].default_value=.74
    connect(tex(normal,-69),bump.inputs['Color'])
    connect(bump.outputs[0],shader.inputs['Normal'])
    return mat

if not edit:
    alloy=finish('Lagoon | marine enamel, glass and bare metal')
    accent=finish('Transit | pinstripe',True)
    far_alloy=finish('Lagoon | approach atlas',distant=True)
# Each named assembly has its own physical pivot in metres.
pivots={'Airframe':(0,0,0),'Livery':(0,0,0),'Beacon':(0,0,0),
        'Gear':(0,0,0),'FanPort':(-13.61,8.03,1.62),'FanStarboard':(13.61,8.03,1.62),
        'DoorFore':(0,0,-5),'DoorAft':(0,0,-5),'Ramp':(9,3.2,-5),'Rails':(9,3.2,-5)}
rig={}
pieces={k:[] for k in pivots}
collections={}
for name,point in (() if edit else pivots.items()):
    col=bpy.data.collections.new(name)
    scene.collection.children.link(col)
    obj=bpy.data.objects.new('Pivot | '+name,None)
    obj.empty_display_type='PLAIN_AXES'
    obj.empty_display_size=.37
    obj.location=xyz(point)
    col.objects.link(obj)
    collections[name]=col
    rig[name]=obj

U=((0,0),(1,0),(1,1),(0,1))

class Part:
    """Editable polygon cage. Continuous UV islands follow the mould lines."""
    def __init__(self,name,node='Airframe',bevel=0,smooth=.62):
        self.name=name
        self.node=node
        self.bevel=bevel
        self.angle=smooth
        self.verts=[]
        self.faces=[]
        self.uv=[]
        self.weld={}

    def index(self,p):
        k=tuple(round(v,6) for v in p)
        if k not in self.weld:
            self.weld[k]=len(self.verts)
            self.verts.append(xyz(p))
        return self.weld[k]

    def face(self,tile,pts,st=None,out=None):
        if st is None:
            st=U if len(pts)==4 else [(.5+.5*cos(i*2*pi/len(pts)),.5+.5*sin(i*2*pi/len(pts))) for i in range(len(pts))]
        ids=[]
        coords=[]
        for i,p in enumerate(pts):
            idx=self.index(p)
            if idx not in ids:
                ids.append(idx)
                coords.append(remap(tile,*st[i]))
        if len(ids)<3: return
        if out is not None:
            a,b,c=[self.verts[i] for i in ids[:3]]
            if (b-a).cross(c-a).dot(xyz(out))<0:
                ids.reverse()
                coords.reverse()
        self.faces.append(ids)
        self.uv.extend(coords)

    def box(self,tile,x,y,z,w,h,d):
        centre=Vector((x,y,z))
        for i in range(3):
            u,v=(i+1)%3,(i+2)%3
            for side in sides:
                pts=[]
                for a,b in U:
                    vec=Vector((0,0,0))
                    vec[i]=side*.5
                    vec[u]=a-.5
                    vec[v]=b-.5
                    pts.append(centre+Vector((vec.x*w,vec.y*h,vec.z*d)))
                self.face(tile,pts,out=sum(pts,Vector())-centre*4)

    def pipe(self,tile,p,q,r,end=None,n=10,cap=True):
        p,q=Vector(p),Vector(q)
        axis=(q-p).normalized()
        u=axis.orthogonal().normalized()
        v=axis.cross(u)
        rings=[[base+k*(u*cos(2*pi*i/n)+v*sin(2*pi*i/n)) for i in range(n)] for base,k in [(p,r),(q,end or r)]]
        self.join(tile,rings[0],rings[1])
        if cap:
            self.face(tile,rings[0],out=-axis)
            self.face(tile,rings[1],out=axis)

    def join(self,tile,p,q,closed=True):
        # First point to second along the ring, then advance down the axis.
        n=len(p)
        for i in range(n if closed else n-1):
            j=(i+1)%n
            self.face(tile,[p[i],p[j],q[j],q[i]],
                      [(i/n,0),((i+1)/n,0),((i+1)/n,1),(i/n,1)])

    def disc(self,tile,ring,axis):
        centre=sum((Vector(p) for p in ring),Vector())/len(ring)
        n=len(ring)
        for i,p in enumerate(ring):
            f=i*2*pi/n
            g=(i+1)*2*pi/n
            self.face(tile,[centre,p,ring[(i+1)%n]],[(.5,.5),(.5+.497*cos(f),.5+.497*sin(f)),
                                                   (.5+.497*cos(g),.5+.497*sin(g))],axis)

    def finish(self):
        if not self.faces: return
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.verts,[],self.faces)
        mesh.materials.append(far_alloy if self.node=='FarAirframe' else accent if self.node=='Livery' else alloy)
        mesh.update()
        layer=mesh.uv_layers.new(name='Lagoon')
        layer.data.foreach_set('uv',[n for pair in self.uv for n in pair])
        if self.angle:
            mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
            mesh.set_sharp_from_angle(angle=self.angle)
        ob=bpy.data.objects.new(self.name,mesh)
        if self.node=='FarAirframe':
            distance=bpy.data.collections.new('Distance')
            scene.collection.children.link(distance)
            distance.objects.link(ob)
            ob.name='FarAirframe'
            ob.hide_set(True)
            ob.hide_render=True
            return
        collections[self.node].objects.link(ob)
        ob.parent=rig[self.node]
        ob.location=-xyz(pivots[self.node])
        if self.bevel:
            mod=ob.modifiers.new('Machined edge','BEVEL')
            mod.width=self.bevel
            mod.segments=1
            mod.limit_method='ANGLE'
            mod.angle_limit=.83
            mod.harden_normals=True
            weighted=ob.modifiers.new('Weighted highlights','WEIGHTED_NORMAL')
            weighted.keep_sharp=True
        pieces[self.node].append(ob)


def cut(x,y,w,d,k):
    return [(x-w+k,y-d),(x+w-k,y-d),(x+w,y-d+k),(x+w,y+d-k),
            (x+w-k,y+d),(x-w+k,y+d),(x-w,y+d-k),(x-w,y-d+k)]


def panel(part,tile,point,w,h,k,out):
    p=cut(0,0,w/2,h/2,k)
    part.face(tile,[point(u,v) for u,v in p],[(.5+u/w,.5-v/h) for u,v in p],out)


def at(rows,x):
    for j in range(len(rows)-1):
        if x<=rows[j+1][0]+1.e-7: break
    a,b=rows[j],rows[j+1]
    f=(x-a[0])/(b[0]-a[0])
    return [u+(v-u)*f for u,v in zip(a,b)]


def strip(part,tile,coords,u,v,normal,interval=(0,1),lat=(0,1)):
    for i,(a,b) in enumerate(zip(u,u[1:])):
        for j,(c,d) in enumerate(zip(v,v[1:])):
            def uv(x,y):
                return (interval[0]+(interval[1]-interval[0])*(x-u[0])/(u[-1]-u[0]),
                        lat[0]+(lat[1]-lat[0])*(y-v[0])/(v[-1]-v[0]))
            part.face(tile,[coords(a,c),coords(b,c),coords(b,d),coords(a,d)],
                      [uv(a,c),uv(b,c),uv(b,d),uv(a,d)],normal((a+b)/2,(c+d)/2))


def split(lo,hi,values):
    return [lo]+[x for x in values if lo<x<hi]+[hi]

# Roof, passenger windows, straight pressure-door run and rolled keel.
# A single shared half-section sweeps from the bow around the sloped visor.
section=[(0,14.63),(2.54,14.57),(4.473,14.3),(6.027,13.862),(7.015,13.389),
         (7.881,12.668),(8.501,11.864),(8.764,11.068),(8.892,10.307),
         (8.94,9.401),(8.94,8.492),(8.94,8.06),(8.94,3.2),(8.68,2.898),
         (8.117,2.603),(7.164,2.332),(5.646,2.207),(0,2.207)]
stations=[(-31.22,2.43,6.017,7.23),(-31.037,3.108,5.68,7.501),(-30.422,4.284,5.161,7.971),
          (-29.19,5.497,4.497,8.389),(-27.947,6.156,4.086,8.774),(-26.77,6.659,3.781,9.19),
          (-25.86,6.934,3.59,9.599),(-24.68,7.299,3.311,10.394),(-22.86,7.887,2.919,11.974),
          (-20.86,8.369,2.574,13.432),(-19.34,8.622,2.414,14.029),(-17.452,8.846,2.271,14.493),
          (-15.74,8.94,2.207,14.63),(-11.41,8.94,2.207,14.63),(-8.16,8.94,2.207,14.63),
          (-1.84,8.94,2.207,14.63),(4.2,8.94,2.207,14.63),(10.75,8.94,2.207,14.63),
          (13.9,8.94,2.207,14.63),(16.07,8.841,2.384,14.311),(18.43,8.531,2.739,13.948),
          (21.29,7.862,3.294,13.264),(23.665,7.072,3.95,12.52),(25.12,6.214,4.733,11.804),
          (25.47,5.827,5.012,11.553)]
longitudes=[row[0] for row in stations]

def hull(s,z,index,relief=0):
    _,w,b,t=at(stations,z)
    i=min(int(index),len(section)-2)
    u=index-i
    x,h=[p+(q-p)*u for p,q in zip(section[i],section[i+1])]
    p=Vector((s*x*w/8.94,b+(t-b)*(h-2.207)/12.423,z))
    if relief:
        p+=Vector((p.x,p.y-.5*(b+t),0)).normalized()*relief
    return p


def normal(s):
    def outward(z,i):
        _,w,b,t=at(stations,z)
        return hull(s,z,i)-Vector((0,.5*(b+t),z))
    return outward


def skin():
    body=Part('Pressure vessel • continuous shell',smooth=.738)
    trim=Part('Transit sweep','Livery')
    rim=Part('Bridge • structural mullions')
    paintwork=Part('Belly keel and pinstripes')
    for s in sides:
        for z,q in zip(longitudes,longitudes[1:]):
            for i in range(17):
                if i==11 and s==1 and z==-8.16: continue
                a,b=(z+31.22)/56.69,(q+31.22)/56.69
                if i<7:
                    tile='roof'
                    c=i/7
                    d=(i+1)/7
                elif i<13:
                    tile='side'
                    c,d=[0,.066,.134,.217,.299,.935,1][i-7:i-5]
                else:
                    tile='belly'
                    c,d=[0,.067,.177,.38,1][i-13:i-11]
                if -26.77<=z<-19.34 and i<=5:
                    tile='visor'
                    a,b=i/6,(i+1)/6
                    c,d=(z+26.77)/7.43,(q+26.77)/7.43
                    uv=[(a,c),(a,d),(b,d),(b,c)]
                else:
                    uv=[(a,c),(b,c),(b,d),(a,d)]
                body.face(tile,[hull(s,z,i),hull(s,q,i),hull(s,q,i+1),hull(s,z,i+1)],uv,normal(s)(z,i+.5))
        for z,axis in [(longitudes[0],-1),(longitudes[-1],1)]:
            pts=[hull(s,z,i) for i in range(18)]
            body.face('carbon',pts,[(abs(p.x)/9,(14.7-p.y)/13) for p in pts],(0,0,axis))
        for low,high,tile,part in [(6.086,6.857,'foil',trim),(6.974,7.124,'ink',paintwork),
                                  (11.041,11.087,'foil',trim),(12.19,13.02,'ink',paintwork)]:
            runs=[longitudes[:15],longitudes[15:]] if (s==1 and 11<low<12) else [longitudes]
            for run in runs:
                strip(part,tile,lambda z,i:hull(s,z,i,.028),run,split(low,high,range(18)),normal(s))
        # A recessed wraparound visor follows the fuselage lines exactly.
        for j in [0,1.822,3.557,5.128,6]:
            strip(rim,'ink',lambda z,i:hull(s,z,i,.057),split(-26.8,-19.336,longitudes),
                  [max(0,j-.061),j+.061],normal(s))
        for start,end in [(-27.046,-26.62),(-19.514,-19.101),(-25.773,-25.694)]:
            strip(rim,'carbon',lambda z,i:hull(s,z,i,.064),split(start,end,longitudes),list(range(7)),normal(s))
        strip(trim,'chalk',lambda z,i:hull(s,z,i,.038),split(-19.056,-18.609,longitudes),
              [0,1,2,3,4,5,6,6.8],normal(s))
        strip(paintwork,'gun',lambda z,i:hull(s,z,i,.031),split(-16.5,18.1,longitudes),
              [1.194,1.285],normal(s))
        strip(paintwork,'zinc',lambda z,i:hull(s,z,i,.031),split(-16.5,18.1,longitudes),
              [1.096,1.17],normal(s))
    for p in [body,trim,rim,paintwork]:p.finish()


def windows():
    for s,label in [(-1,'Port'),(1,'Starboard')]:
        frame=Part(label+' • observation gallery',smooth=.582)
        for i in range(16):
            z=-14.891+i*1.746+(i//4)*.29
            length=.765 if i%4 else .71
            def ring(x,w,h):
                return [(s*x,9.641+v,z+u) for u,v in cut(0,0,w,h,.176)]
            frame.join('gun',ring(8.829,length+.082,1.077),ring(9.062,length,.976))
            frame.join('rubber',ring(9.062,length,.976),ring(8.993,length-.099,.87))
            panel(frame,'glass'+str([3,0,1,3,0,3,0,2,1,3,0,2,3,0,0,1][i]),
                  lambda u,v:(s*8.995,9.641+v,z+u),2*length-.19,1.74,.168,(s,0,0))
        for i in range(4):
            z=-12.292+i*7.274
            frame.face('zinc',[(s*9.061,8.494+h,z+u) for u,h in
                               [(-3.35,.046),(3.35,.046),(3.35,-.046),(-3.35,-.046)]],out=(s,0,0))
            frame.box('honey' if i in [0,3] else 'blue',s*9.054,8.522,z-2.631,.036,.072,.868)
        frame.finish()

def strake(part,trim,rows,s,small=False):
    # Leading edge, pressure peak, hinge, trailing edge. The entire span
    # uses the same foil mould line, including the rolled wingtip.
    us=[row[0] for row in rows]
    chord=[0,.044,.143,.47,.721,.91,1]
    shape=[.064,.579,.852,1,.796,.372,.048]
    def section(x,v,face,raise_by=0):
        _,lead,end,h,depth=at(rows,x)
        p=at(list(zip(chord,shape)),v)[1]
        return (s*x,h+depth*(face*p-.077*(v-.48))+raise_by,lead+(end-lead)*v)
    for face in sides:
        surf=lambda x,v:section(x,v,face)
        strip(part,'shoulder' if face==1 else 'belly',surf,us,chord,lambda x,v:(0,face,0))
        for lo,hi in [(.022,.052),(.835,.867)]:
            strip(trim,'foil',lambda x,v:section(x,v,face,face*.027),us,split(lo,hi,chord),lambda x,v:(0,face,0))
    for v in (0,1):
        for x,p in zip(us,us[1:]):
            part.face('gun',[section(x,v,1),section(p,v,1),section(p,v,-1),section(x,v,-1)],out=(0,0,v-.5))
    for j,(v,w) in enumerate(zip(chord,chord[1:])):
        part.face('honey' if small and j in [3,4] else 'ink',
                  [section(us[-1],v,f) for f in sides]+[section(us[-1],w,f) for f in [1,-1]],out=(s,0,0))


def fairing(part,trim,rows,s,tile):
    zs=[r[0] for r in rows]
    def shell(z,angle,outset=0):
        _,centre,h,radius,rise=at(rows,z)
        return (s*(centre+(radius+outset)*sin(angle)),h+(rise+outset)*cos(angle),z)
    normal=lambda z,t:(s*sin(t),cos(t),0)
    for side in sides:
        angles=[side*i*pi/9 for i in range(10)]
        strip(part,tile,shell,zs,angles,normal)
    return shell,normal


def nose():
    skids=[(-28.63,5.06,6.185,.33,.499),(-28.22,5.364,6.168,.952,.887),
           (-27.466,5.927,6.123,1.367,1.232),(-25.352,6.594,6.121,1.856,1.793),
           (-23.23,7.21,6.087,2.212,2.17),(-20.323,7.713,6.044,2.609,2.407),
           (-18.19,7.978,6.031,2.342,2.316),(-15.764,8.045,6.034,1.785,2.009),
           (-13.55,7.794,6.287,1.624,1.606),(-11.083,7.922,6.52,.926,.896)]
    trim=Part('Thruster canoe | bows','Livery')
    body=Part('Forebody • moulded fan canoes')
    bright=Part('Approach running lights',smooth=.384)
    marks=Part('Approach flashers','Beacon')
    for s in sides:
        skin,axis=fairing(body,trim,skids,s,'pod')
        zs=[row[0] for row in skids]
        for low,high,tile,p in [(1.17,1.955,'ink',body),(1.071,1.134,'chalk',trim),(1.932,2.151,'foil',trim)]:
            strip(p,tile,lambda z,v:skin(z,v,.041),zs,[low,(low+high)/2,high],axis)
        for t in range(6):
            u=-23.98+.553*t
            strip(bright,'blue' if t%3 else 'white',lambda z,v:skin(z,v,.084),
                  [u,u+.182],[1.307,1.49,1.696,1.86],axis)
        strip(marks,'honey',lambda z,v:skin(z,v,.072),[-20.38,-19.71],[1.243,1.411,1.579],axis)
        x=s*5.166
        body.pipe('ink',(x,6.15,-28.704),(x,6.15,-28.181),.554,.73,10,False)
        body.pipe('zinc',(x,6.15,-28.723),(x,6.15,-28.629),.415,.469,10)
        bright.disc('white',axial(x,6.15,-28.772,.373,10),(0,0,-1))
        for i in range(3):
            x=s*(1.046+.529*i)
            bright.pipe('zinc',(x,6.658,-31.348),(x,6.658,-31.103),.254,.284,8)
            bright.disc('white',axial(x,6.658,-31.384,.189,8),(0,0,-1))
    for p in [body,trim,bright,marks]:p.finish()


def axial(x,h,z,r,n=24):
    return [(x+r*sin(2*pi*i/n),h+r*cos(2*pi*i/n),z) for i in range(n)]


def turbine(s,body,trim):
    x,h=13.61*s,8.03
    wheel=Part('Scimitar rotor '+str(s),'FanPort' if s<0 else 'FanStarboard')
    def circle(z,r):
        return axial(x,h,z,r,18)
    last=circle(1.285,2.456)
    for tile,z,r in [('bone',.977,2.291),('gun',.991,2.158),('carbon',1.216,2.052),('ink',2.038,1.882)]:
        ring=circle(z,r)
        body.join(tile,last,ring)
        last=ring
    body.disc('rubber',last,(0,0,-1))
    for i in range(15):
        def p(r,theta,z):
            a=s*(i*2*pi/15+theta)
            return (x+r*sin(a),h+r*cos(a),z)
        wheel.face('gun',[p(.43,.59,1.73),p(.51,.882,1.569),p(1.972,.338,1.446),p(1.947,.086,1.621)],out=(0,0,-1))
        wheel.face('zinc',[p(.489,.524,1.763),p(.43,.59,1.73),p(1.947,.086,1.621),p(1.91,.051,1.703)],out=(0,0,-1))
    for tile,z,q,r,n in [('rubber',1.396,1.934,.62,.727),('zinc',1.186,1.395,.34,.62),
                         ('ink',1.045,1.188,.238,.34),('teal',1.022,1.05,.136,.17)]:
        body.pipe(tile,(x,h,z),(x,h,q),r,n,10,tile=='teal')
    wheel.finish()
    # A flared exhaust bell, stepped core and independently shaped petals.
    last=circle(22.801,2.85)
    for tile,z,r in [('gun',23.316,2.796),('bronze',23.843,2.709),('carbon',24.09,2.552),('bronze',25.728,2.434),
                     ('rubber',26.695,2.379),('blue',26.876,2.349),('ink',27.615,2.254),
                     ('zinc',27.693,2.189),('carbon',27.316,1.922),('ink',26.718,1.834)]:
        ring=circle(z,r)
        body.join(tile,ring,last)
        last=ring
    body.disc('drive',last,(0,0,1))
    for i in range(12):
        def p(a,r,z):
            return (x+r*sin((a+i)*pi/6),h+r*cos((a+i)*pi/6),z)
        body.face('zinc' if i%2 else 'gun',[p(.067,2.689,24.051),p(.923,2.689,24.051),
                  p(.811,2.541,25.629),p(.177,2.541,25.637)])
        body.face('putty' if i%2 else 'zinc',[p(.022,2.504,26.279),p(.974,2.504,26.279),
                  p(.864,2.371,27.74),p(.122,2.371,27.74)])
        body.face('carbon',[p(.122,2.371,27.74),p(.864,2.371,27.74),p(.878,2.127,27.691),p(.12,2.127,27.691)])


def lift(body,x,z):
    def ring(h,r):
        return [(x+r*cos(2*pi*i/12),h,z+r*sin(2*pi*i/12)) for i in range(12)]
    top=ring(6.013,1.806)
    for tile,h,r in [('gun',4.465,2.012),('carbon',3.823,1.872),('bronze',3.636,1.726),
                     ('ink',3.266,1.693),('zinc',3.056,1.803),('rubber',2.921,1.481),('ink',3.217,1.4)]:
        base=ring(h,r)
        body.join(tile,base,top)
        top=base
    body.disc('drive',top,(0,-1,0))


def wings():
    chord=[(7.52,-1.057,22.843,6.032,1.832),(8.964,-.081,22.954,6.053,2.027),
           (9.62,.906,23.014,6.353,2.343),(10.74,2.778,23.361,6.912,2.871),
           (12.7,6.827,23.776,7.83,2.698),(14.47,9.384,23.714,8.079,2.136),
           (16.13,11.541,23.345,8.113,1.177),(17.572,14.523,23.043,8.287,.687),
           (18.827,17.201,22.763,9.138,.48),(19.293,17.974,22.623,9.634,.301),
           (19.437,18.343,22.45,9.816,.223)]
    pod=[(1.285,13.61,8.03,2.456,2.456),(1.56,13.61,8.03,2.646,2.679),
         (2.547,13.61,8.03,2.929,3.142),(3.93,13.61,8.056,3.166,3.472),
         (6.52,13.61,8.071,3.399,3.8),(10.39,13.61,8.074,3.523,4.051),
         (14.872,13.61,8.073,3.498,4.045),(17.27,13.61,8.051,3.357,3.818),
         (20.104,13.61,8.044,3.116,3.425),(22.801,13.61,8.03,2.85,2.85)]
    zs=[row[0] for row in pod]
    for s in sides:
        name='Port' if s<0 else 'Starboard'
        body=Part(name+' • inlet and thrust bell',smooth=.603)
        fan=Part(name+' • lifting fans')
        wing=Part(name+' • laminated wing',smooth=.661)
        trim=Part(name+' • sail markings','Livery')
        marks=Part(name+' • wingtip strobe','Beacon')
        strake(wing,trim,chord,s)
        skin,axis=fairing(body,trim,pod,s,'pod')
        for a,b in [(1.612,2.352),(20.879,21.463)]:
            strip(trim,'foil',lambda z,v:skin(z,v,.037),split(a,b,zs),
                  [j*pi/9 for j in range(-9,10)],axis)
        # Cut back the guard around each intake. The thrust deflectors
        # stand clear of the dark recess and catch light from above.
        def intake(z,v,relief):
            return skin(z+.975*(v-1.095),v,relief)
        strip(body,'carbon',lambda z,v:intake(z,v,.047),split(3.41,19.817,zs),
              [1.096,1.122,1.346,1.571,1.689],axis)
        strip(trim,'chalk',lambda z,v:intake(z,v,.063),split(3.41,19.817,zs),
              [1.039,1.122],axis)
        for i in range(8):
            z=5.941+i*.87
            for u,v,tile in [(z,z+.126,'blue' if i%3 else 'teal'),(z+.127,z+.228,'rubber')]:
                strip(body,tile,lambda z,v:intake(z,v,.104),[u,v],[1.214,1.346,1.57,1.611],axis)
            for a,b,da,db,tile in [(0,.081,.064,.196,'zinc'),(.081,.201,.196,.209,'putty'),
                                    (.201,.463,.209,.065,'gun')]:
                strip(body,tile,lambda t,v:intake(z+.283+t,v,da+(db-da)*(t-a)/(b-a)),
                      [a,b],[1.192,1.346,1.571,1.626],axis)
        turbine(s,body,trim)
        lift(fan,s*7.891,-19.88)
        lift(fan,s*13.61,13.83)
        for v,w,tile,part in [(18.877,20.04,'green' if s>0 else 'red',wing),(21.189,22.087,'white',marks)]:
            part.pipe(tile,(19.438*s,9.836,v),(19.438*s,9.836,w),.137,.126,8)
        for part in (body,fan,wing,trim,marks):part.finish()

def dorsal():
    rudder=Part('Dorsal pressure fairing and vertical stabiliser',smooth=.523)
    signal=Part('Tail lights','Beacon')
    sash=Part('Tail flashes','Livery')
    # The forward fillet rises from the crown and narrows to the rudder.
    profile=[(10.012,-4.11,25.059,3.371),(12.974,-3.223,24.821,2.794),
             (14.555,.005,24.528,2.267),(15.106,4.11,24.342,1.728),
             (15.877,9.041,24.348,1.315),(16.993,12.999,24.412,.977),
             (20.423,18.221,25.688,.652),(22.066,20.748,26.071,.516),
             (22.409,21.484,25.967,.428),(22.533,21.886,25.79,.294)]
    heights=[row[0] for row in profile]
    lengths=[0,.09,.206,.4,.7,.9,1]
    widths=[.19,.719,.93,1,.743,.461,.208]
    def wingpoint(h,v,s,r=0):
        _,front,bot,w=at(profile,h)
        width=at(list(zip(lengths,widths)),v)[1]
        return (s*(width*w+r),h,front+(bot-front)*v)
    for s in sides:
        strip(rudder,'fin',lambda h,v:wingpoint(h,v,s),heights,lengths,lambda h,v:(s,0,0))
        for a,b in [(14.683,15.113),(20.74,21.68)]:
            strip(sash,'foil',lambda h,v:wingpoint(h,v,s,.046),split(a,b,heights),lengths,
                  lambda h,v:(s,0,0))
        strip(rudder,'ink',lambda h,v:wingpoint(h,v,s,.038),split(15.374,20.498,heights),
              [0,.027,.09,.206],lambda h,v:(s,0,0))
    for v in [0,1]:
        strip(rudder,'gun',lambda h,s:wingpoint(h,v,s),heights,[-1,1],lambda h,s:(0,0,v-.5))
    strip(rudder,'carbon',lambda v,s:wingpoint(22.533,v,s),lengths,[-1,1],lambda v,s:(0,1,0))
    signal.pipe('red',(0,22.534,24.046),(0,22.534,25.574),.169,.128)
    # Rolled surround with a recessed cargo shutter, hinge housings,
    # interlocks and a transverse pressure bar below the louvres.
    def gate(w,h,z):
        return [(u,8.234+v,z) for u,v in cut(0,0,w/2,h/2,.763)]
    old=gate(10.522,5.908,25.407)
    for tile,w,h,z in [('ink',10.12,5.679,25.698),('gun',9.937,5.516,25.811),
                       ('bone',9.695,5.285,25.954),('zinc',9.36,4.967,25.949),
                       ('rubber',9.119,4.77,25.641),('carbon',8.434,4.593,25.669)]:
        nxt=gate(w,h,z)
        rudder.join(tile,old,nxt)
        old=nxt
    panel(rudder,'airlock',lambda u,v:(u,8.234+v,25.664),8.454,4.607,.756,(0,0,1))
    rudder.box('ink',0,7.945,25.708,8.407,.284,.188)
    rudder.box('zinc',0,7.955,25.836,8.153,.122,.086)
    for i in range(11):
        x=(i-5)*.612
        rudder.face('ink',[(x+u,9.223+v,25.741) for u,v in [(-.031,.71),(.031,.71),(.031,-.71),(-.031,-.71)]],out=(0,0,1))
    for s in sides:
        for x in (1.817,3.481):
            rudder.box('gun',s*x,7.329,25.832,.319,1.614,.33)
            rudder.box('bronze',s*x,7.671,26.003,.211,.442,.076)
        for j in range(3):
            rudder.box('honey',s*(2.095+.409*j),10.346,25.818,.239,.135,.226)
    for s in sides:
        signal.box('red',5.133*s,8.243,25.58,.303,1.474,.23)
        rudder.box('bone',s*1.647,14.573,-5.791,1.051,.248,12.64)
        rudder.box('gun',s*1.647,14.741,-5.79,.693,.094,12.146)
        for i in range(5):
            h=14.752
            z=-10.26+2.196*i
            rudder.box('honey' if i==4 else 'zinc',s*1.647,h,z,.5,.137,.802)
    for part in [rudder,signal,sash]:part.finish()


# Export a separate set of meshes, retaining every editable island and
# its modifiers in the .blend. The GLB only needs one mesh per joint.
def export():
    bpy.context.view_layer.update()
    graph=bpy.context.evaluated_depsgraph_get()
    shipping=[]
    for name,point in pivots.items():
        meshes=[]
        pivot=rig[name]
        inv=pivot.matrix_world.inverted()
        for ob in pieces[name]:
            ev=ob.evaluated_get(graph)
            mesh=bpy.data.meshes.new_from_object(ev,preserve_all_data_layers=True,depsgraph=graph)
            mesh.transform(inv @ ob.matrix_world)
            part=bpy.data.objects.new('Baked',mesh)
            scene.collection.objects.link(part)
            meshes.append(part)
        if not meshes:continue
        bpy.ops.object.select_all(action='DESELECT')
        for obj in meshes: obj.select_set(True)
        bpy.context.view_layer.objects.active=meshes[0]
        if len(meshes)>1:bpy.ops.object.join()
        obj=meshes[0]
        obj.name=name
        obj.data.name=name
        obj.matrix_world=pivot.matrix_world
        shipping.append(obj)
    bpy.ops.object.select_all(action='DESELECT')
    for obj in shipping:
        obj.select_set(True)
        print(obj.name,len(obj.data.polygons),len(obj.data.vertices),'vertices')
    bpy.context.view_layer.objects.active=shipping[0]
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',use_selection=True,
                              export_animations=False,export_cameras=False,export_lights=False,
                              export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
                              export_texcoords=True,export_normals=True,export_tangents=False)
    # Bake the seven independent door, fan and landing pivots through
    # the same rigid skin exporter as the battery tug.
    sys.dont_write_bytecode=True
    from freight_tug_rig import pack
    pack(glb,('Airframe','Livery','Beacon'))
    far=glb.with_name('ferry-far.glb')
    bpy.ops.object.select_all(action='DESELECT')
    bpy.data.objects['Airframe'].name='Baked airframe'
    ship=bpy.data.objects['FarAirframe']
    ship.hide_set(False)
    ship.hide_render=False
    ship.name='Airframe'
    ship.select_set(True)
    bpy.context.view_layer.objects.active=ship
    bpy.ops.export_scene.gltf(filepath=str(far),export_format='GLB',use_selection=True,
                              export_animations=False,export_cameras=False,export_lights=False,
                              export_materials='EXPORT',export_image_format='AUTO',export_yup=True)
    print('GLB bytes',glb.stat().st_size,far.stat().st_size)


def legs():
    pads=Part('Landing gear • articulated shoes and hydraulic struts','Gear',smooth=.48)
    sleeves=Part('Landing gear • sleeve and recess',smooth=.517)
    for s in sides:
        for x,z in [(4.61*s,-14.74),(5.44*s,13.5)]:
            base=None
            for tile,y,w,l in [('rubber',0,1.084,1.6),('rubber',.108,1.172,1.687),
                               ('gun',.254,1.174,1.685),('saffron',.296,1.185,1.698),
                               ('zinc',.373,1.158,1.648),('ink',.479,.842,1.213)]:
                row=[(u,y,v) for u,v in cut(x,z,w,l,.32)]
                if base is None:
                    pads.face(tile,row,out=(0,-1,0))
                else:pads.join(tile,row,base)
                base=row
            pads.face('carbon',row,out=(0,1,0))
            pads.pipe('ink',(x-.799,.611,z),(x+.799,.611,z),.301,n=8)
            pads.pipe('zinc',(x-.879,.611,z),(x+.879,.611,z),.198,n=6)
            pads.pipe('zinc',(x,.59,z),(x,1.981,z),.351,.374,8,False)
            for side in sides:
                pads.pipe('gun',(x,.494,z+side*1.118),(x,1.187,z),.133,.159,6,False)
                pads.pipe('saffron',(x,.54,z+side*1.075),(x,.698,z+side*.851),.151,.142,6,False)
            sleeves.box('ink',x,2.341,z,3.071,.481,4.043)
            sleeves.box('gun',x,2.176,z,2.651,.323,3.57)
            sleeves.pipe('carbon',(x,1.426,z),(x,2.183,z),.534,.843,8)
            sleeves.pipe('bronze',(x,1.552,z),(x,1.799,z),.643,.722,8,False)
            for t in sides:
                sleeves.box('bone',x+t*1.428,2.186,z,.293,.272,3.764)
                sleeves.box('honey',x+t*1.433,2.027,z-.932,.218,.104,.619)
    sleeves.finish()
    pads.finish()


def cabin():
    room=Part('Lobby • tread plate and pressure shell',smooth=.271)
    seating=Part('Lobby • seat shells',bevel=.054,smooth=.517)
    pods=Part('Lobby • overhead lockers')
    fit=Part('Lobby • fittings and handrails')
    route=Part('Lobby • route diagram, transfer gate and validators')
    c=-5
    room.box('carbon',4.51,3.078,c,8.98,.224,6.268)
    room.face('carpet',[(.051,3.2,c-3.119),(9.0,3.2,c-3.119),(9.0,3.2,c+3.119),(.051,3.2,c+3.119)],
              out=(0,1,0))
    room.box('putty',4.5,8.002,c,9.008,.159,6.313)
    room.box('wall',0,5.582,c,.229,4.946,6.362)
    route.box('ink',.167,4.804,c,.141,3.236,3.247)
    route.box('white',.244,6.436,c,.124,.129,3.33)
    route.box('carbon',.197,7.192,c,.186,1.024,4.912)
    route.box('rubber',.298,7.192,c,.059,.83,4.714)
    route.box('teal',.343,7.19,c,.057,.047,4.062)
    route.pipe('honey',(.347,7.19,c-.287),(.347,6.986,c-.551),.026,n=6)
    route.box('honey',.349,6.983,c-1.29,.047,.051,1.492)
    for i in range(-4,5):
        z=c+.482*i
        r=.078 if i else .118
        route.face('white' if i else 'honey',[(.385,7.19+r*cos(t*pi/4),z+r*sin(t*pi/4)) for t in range(8)],out=(1,0,0))
        route.box('putty',.378,7.389,z,.028,.038,.204)
    for s in sides:
        route.box('bone',.26,4.783,c+.772*s,.093,2.99,1.48)
        route.box('rubber',.314,5.124,c+.772*s,.065,.873,1.17)
        route.box('glass0',.351,5.124,c+.772*s,.034,.729,1.063)
        route.box('teal',.379,4.456,c+.772*s,.033,.06,1.237)
        z=c+2.18*s
        route.box('carbon',.212,4.469,z,.227,2.542,.894)
        route.box('chair',.355,4.766,z,.141,1.822,.835)
        route.box('ink',.457,4.93,z,.085,.823,.724)
        for i in range(4):
            route.box('blue' if i else 'honey',.513,5.16-i*.133,z-.031*i,.034,.081,.554-.062*i)
        route.box('saffron',.453,4.218,z,.131,.167,.719)
        route.box('ink',.529,4.218,z,.037,.046,.411)
        room.box('wall',4.509,5.632,c+3.182*s,8.954,4.875,.154)
        fit.box('gun',4.485,3.808,c+s*3.063,8.832,1.131,.096)
        fit.box('chair',4.485,5.593,c+s*3.036,8.862,.788,.104)
        fit.box('honey',4.485,5.897,c+s*2.921,8.759,.048,.052)
        fit.pipe('bronze',(.661,4.662,c+s*2.613),(8.109,4.662,c+s*2.613),.046,n=8)
        room.box('gun',4.582,3.201,c+s*2.041,8.753,.012,.23)
        for j in range(9):
            fit.face('teal' if j%3==1 else 'putty',[(.676+.94*j+u,3.219,c+s*2.041+v) for u,v in
                     [(-.266,-.046),(.266,-.046),(.266,.046),(-.266,.046)]],out=(0,1,0))
        for j in range(4):
            x=1.087+2.134*j
            fit.box('gun',x,5.556,c+s*2.953,.127,4.709,.217)
            fit.box('white',x,5.706,c+s*2.812,.089,1.781,.075)
            fit.pipe('zinc',(x,4.662,c+s*3.014),(x,4.662,c+s*2.609),.059,n=6,cap=False)
            fit.box('ink',x,7.806,c+s*1.49,1.562,.176,.52)
            fit.box('white',x,7.703,c+s*1.49,1.406,.062,.371)
            if j==3:continue
            u=x+.941
            fit.box('carbon',u,3.433,c+s*2.669,1.222,.449,.473)
            seating.box('gun',u,3.675,c+s*2.624,1.46,.189,.79)
            seating.box('chair',u,3.802,c+s*2.597,1.406,.166,.708)
            seating.box('chair',u,4.116,c+s*2.896,1.387,.772,.244)
            fit.box('bone',u,4.394,c+s*2.738,.927,.167,.097)
            pods.box('ink',u,6.978,c+s*2.667,1.808,.879,.727)
            pods.box('chalk',u,6.978,c+s*2.29,1.73,.818,.102)
            fit.box('carbon',u,6.748,c+s*2.207,.564,.075,.076)
            fit.box('blue',u+.644,7.113,c+s*2.216,.123,.052,.068)
    for p in [room,seating,pods,fit,route]:p.finish()


def airlock():
    c=-5
    jamb=Part('Shell • recessed pressure-door jambs')
    beacons=Part('Boarding strobes','Beacon')
    for s,name in [(-1,'DoorFore'),(1,'DoorAft')]:
        jamb.box('carbon',8.995,5.627,c+s*3.278,.484,5.041,.523)
        jamb.box('bone',9.253,5.569,c+s*3.385,.217,4.77,.268)
        jamb.box('ink',9.273,5.593,c+s*3.092,.264,4.924,.313)
        jamb.box('honey',9.425,5.608,c+s*3.097,.049,4.432,.121)
        for i in range(3):
            jamb.box('saffron',9.373,3.87+i*.189,c+s*3.384,.052,.115,.286)
        jamb.box('ink',9.076,2.939,c+s*2.741,.409,.643,.842)
        jamb.box('teal',9.295,2.936,c+s*2.743,.057,.127,.664)
        jamb.box('rubber',9.265,7.97,c+s*2.569,.381,.694,.656)
        beacons.box('honey',9.506,7.951,c+s*2.57,.146,.43,.429)
        door=Part('Sliding leaf • '+name,name)
        z=c+1.591*s
        door.box('ink',8.637,5.62,z,.248,4.942,3.193)
        panel(door,'lock',lambda u,v:(8.798,5.613+v,z+u),2.851,4.622,.172,(1,0,0))
        for tile,w,h,x in [('ink',2.135,1.447,8.827),('zinc',2.043,1.352,8.858),('glass0',1.869,1.214,8.872)]:
            panel(door,tile,lambda u,v:(x,6.453+v,z+u),w,h,.196,(1,0,0))
        door.box('gun',8.829,5.63,c+s*.146,.237,4.807,.223)
        door.box('bronze',8.887,4.986,z,.062,.142,2.708)
        door.box('teal',8.891,5.392,z,.035,.057,2.239)
        for j in range(7):
            door.box('saffron',8.891,3.773,c+s*(.451+.386*j),.059,.346,.156)
        door.finish()
    jamb.box('carbon',9.013,8.079,c,.781,.626,7.345)
    jamb.box('white',9.293,7.749,c,.223,.097,4.404)
    for i in range(-1,2):
        z=c+1.04*i
        for s in sides:
            jamb.pipe('teal',(9.428,7.979,z+.286*s),(9.428,8.231,z),.052,n=6)
    jamb.finish()
    beacons.finish()


def access():
    length=math.hypot(10,3.2)
    deck=Part('Deployable tongue','Ramp',smooth=.409)
    rails=Part('Folding rails','Rails',smooth=.553)
    x,y,z=pivots['Ramp']
    deck.face('bridge',[(x,y,z-2.426),(x+length,y,z-2.426),(x+length,y,z+2.426),(x,y,z+2.426)],
              out=(0,1,0))
    for side in sides:
        a=z+2.426*side
        deck.face('gun',[(x,y,a),(x+length,y,a),(x+length-1,y-.251,a),(x,y-.251,a)],out=(0,0,side))
        u=z+2.279*side
        deck.box('ink',x+(length-.49)*.5,y+.017,u,length-.49,.156,.276)
        deck.box('saffron',x+(length-.49)*.5,y+.103,u,length-.49,.038,.211)
        for j in range(7):
            v=x+.651+j*1.501
            deck.face('white',[(v+du,y+.146,u+dv) for du,dv in
                    [(-.163,-.103),(.163,-.103),(.163,.103),(-.163,.103)]],out=(0,1,0))
            rails.pipe('zinc',(v,y+.052,u),(v-.32,y+1,u),.054,n=5,cap=False)
            rails.pipe('saffron',(v,y+.041,u),(v-.11,y+.398,u),.073,n=5,cap=False)
        rails.pipe('saffron',(x+.297,y+1,u),(x+9.373,y+1,u),.077,n=6)
        rails.pipe('bone',(x+.449,y+.516,u),(x+9.494,y+.516,u),.036,n=5)
    edge=lambda u,v:[(x+u,y+v,z+s*2.426) for s in sides]
    deck.join('zinc',edge(length-1,-.251),edge(0,-.251),False)
    deck.join('ink',edge(length,0),edge(length-1,-.251),False)
    deck.join('carbon',edge(0,0),edge(0,-.251),False)
    # A rolled anti-slip toe meets the deck a few centimetres beyond the
    # path endpoint. Rounding from exported float positions cannot leave
    # an open edge under a walking foot at exactly x = 19 m.
    deck.join('saffron',edge(length-.111,.004),edge(length+.045,.015),False)
    deck.join('gun',edge(length+.045,.015),edge(length,0),False)
    deck.finish()
    rails.finish()

def choreography():
    # Directly editable timing study. The runtime drives the same separate
    # pivots by absolute time from the live apron schedule.
    steps=[(1,0,0),(31,0,1),(42,.08,1),(56,.36,1),(78,.7,1),(81,.72,1),
           (106,1,1),(137,1,1),(162,.72,1),(165,.7,1),(187,.36,1),(201,.08,1),(210,0,1),(240,0,0)]
    clamp=lambda v:max(0,min(1,v))
    for frame,o,g in steps:
        for s,door in [(-1,'DoorFore'),(1,'DoorAft')]:
            rig[door].location=xyz((-.26*clamp(o/.08),0,-5+s*3.22*clamp(o/.36)))
        rig['Gear'].location=xyz((0,2.74*(1-g),0))
        for name in ['Ramp','Rails']:
            arm=rig[name]
            extension=clamp((o-.25)/.45)
            arm.location=xyz((9+(extension-1)*math.hypot(10,3.2),3.2-.223*(1-clamp((o-.62)/.1)),-5))
            arm.rotation_euler.y=math.atan2(3.2,10)*clamp((o-.72)/.28)
        rig['Rails'].scale.z=max(.0001,clamp((o-.702)/.248))
        for sign,name in [(-1,'FanPort'),(1,'FanStarboard')]:
            rig[name].rotation_euler.y=-sign*(frame-1)*.039
        for name,ob in rig.items():
            if name not in ['Airframe','Livery','Beacon']:
                for channel in ['location','rotation_euler','scale']:
                    ob.keyframe_insert(data_path=channel,frame=frame,group=name)
    for n,f in [('Contact',31),('Open',56),('Boarding',106),('Clear',137),('Launch',211)]:
        scene.timeline_markers.new(n,frame=f)
    scene.frame_set(116)


def stage():
    col=bpy.data.collections.new('Studio • hidden from export')
    scene.collection.children.link(col)
    def point_at(obj,centre):
        obj.rotation_euler=(xyz(centre)-obj.location).to_track_quat('-Z','Y').to_euler()
    for title,pos,energy,color,size in [('Sunsoft',(31,41,-12),50000,(1,.815,.687),36),
                                       ('Refill',(-38,14,-28),42000,(.64,.82,1),23),
                                       ('Skylight',(0,32,47),61000,(.51,.72,1),25)]:
        data=bpy.data.lights.new(title,'AREA')
        data.energy=energy
        data.shape='DISK'
        data.size=size
        data.color=color
        ob=bpy.data.objects.new(title,data)
        col.objects.link(ob)
        ob.location=xyz(pos)
        point_at(ob,(0,8,0))
        ob.hide_set(True)
    scene.world=bpy.data.worlds.new('Dark bay')
    scene.world.color=(.104,.136,.181)
    data=bpy.data.cameras.new('Lagoon review')
    ob=bpy.data.objects.new('Review camera',data)
    col.objects.link(ob)
    scene.camera=ob
    ob.location=xyz((56,32,-65))
    point_at(ob,(0,10,0))
    data.lens=45
    scene.render.resolution_x=1600
    scene.render.resolution_y=980
    scene.render.resolution_percentage=100
    ob.hide_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.shading.color_type='TEXTURE'
            view.region_3d.view_distance=65
            view.region_3d.view_rotation=ob.rotation_euler.to_quaternion()
            view.region_3d.view_location=xyz((0,10,0))
    note=bpy.data.texts.new('Read me • Lagoon')
    note.write('Lagoon passenger shuttle   /   1 unit = 1 metre\n\n'
               'Frame 116 presents the open boarding hall. Scrub frames 1–240 to inspect '
               'the complete passenger exchange. Each moving collection has one editable '
               'pivot. Keep the pivot names and origins for the harbour controller.\n\n'
               'The four UV images are packed. A separate livery material lets the fleet '
               'change operator colours without repainting the hull.\n\n'
               'The web version uses rigid meshes. Local +Z in Blender is height. '
               'The starboard hatch is on +X. The prow points along +Y.\n')
    bpy.ops.object.select_all(action='DESELECT')


def build():
    skin()
    windows()
    nose()
    wings()
    dorsal()
    legs()
    cabin()
    airlock()
    access()
    sys.dont_write_bytecode=True
    import ferry_lod
    ferry_lod.build(sys.modules[__name__])
    stage()
    choreography()
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    print('Saved',source,source.stat().st_size,'bytes')
    export()


if __name__=='__main__':
    if edit:
        bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
        scene=bpy.context.scene
        scene.frame_set(116)
        for name in pivots:
            pivot=rig[name]=bpy.data.objects['Pivot | '+name]
            pieces[name]=[child for child in pivot.children_recursive if child.type=='MESH']
        export()
    else:
        build()
