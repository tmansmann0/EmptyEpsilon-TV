"""Shunter • autonomous battery exchange, authored for Blender 4.5 in metres.

From bridge:
    python3 tools/hangars/freight_tug_paint.py /tmp/shunter
    /path/to/bpy/python tools/hangars/freight_tug.py /tmp/shunter
After edits, export directly from the packed Blender source with:
    /path/to/bpy/python tools/hangars/freight_tug.py --export

Point coordinates are in the taxi's Y-up frame with drive along +Z.
The GLB retains all mechanical pivots. JS drives these from the route clock.
"""
from pathlib import Path
from math import pi,cos,sin
import json,sys
import bpy
from mathutils import Vector

bridge=Path(__file__).resolve().parents[2]
source=bridge/'docs/hangars/ships/freight-tug.blend'
target=bridge/'client/assets/hangar/freight-tug.glb'
sides=(-1,1)
objects={}
centres={}
parts={}
centre=-1.228
radius=5.46/(28*pi)
steps=[(j-4)*.153 for j in range(9)]


def point(p):
    return Vector((p[0],-p[2],p[1]))


def material(folder,distant=False):
    global regions
    regions=json.loads((folder/('far.json' if distant else 'regions.json')).read_text())
    mat=bpy.data.materials.new('Shunter • enamel, elastomer and light')
    mat.use_nodes=True
    graph=mat.node_tree
    plug=graph.links.new
    shader=graph.nodes.get('Principled BSDF')
    output=graph.nodes.get('Material Output')
    shader.location=(339,455)
    output.location=(702,455)
    def texture(name,ext,y,data=False):
        img=bpy.data.images.load(str(folder/('Shunter_'+name+'.'+ext)))
        if data:img.colorspace_settings.name='Non-Color'
        img.pack()
        img.filepath='//textures/'+img.name
        node=graph.nodes.new('ShaderNodeTexImage')
        node.image=img
        node.label=name
        node.location=(-386,y)
        return node.outputs[0]
    if distant:
        mat.name='Shunter • distance atlas'
        plug(texture('far','jpg',577),shader.inputs['Base Color'])
        plug(texture('lamps','png',264),shader.inputs['Emission Color'])
        shader.inputs['Roughness'].default_value=.597
        shader.inputs['Metallic'].default_value=.142
        shader.inputs['Emission Strength'].default_value=1.76
        return mat
    plug(texture('paint','jpg',644),shader.inputs['Base Color'])
    orm=graph.nodes.new('ShaderNodeSeparateColor')
    orm.location=(27,286)
    plug(texture('orm','png',343,True),orm.inputs[0])
    plug(orm.outputs[1],shader.inputs['Roughness'])
    plug(orm.outputs[2],shader.inputs['Metallic'])
    mapnode=graph.nodes.new('ShaderNodeNormalMap')
    mapnode.location=(26,1)
    mapnode.inputs['Strength'].default_value=.68
    plug(texture('normal','jpg',53,True),mapnode.inputs['Color'])
    plug(mapnode.outputs[0],shader.inputs['Normal'])
    plug(texture('glow','png',-250),shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=2.13
    return mat


def collect(name):
    collection=bpy.data.collections.new(name)
    scene.collection.children.link(collection)
    parts[name]=collection


def pivot(name,origin,group,parent=None,data=None):
    obj=bpy.data.objects.new(name,data)
    centres[name]=point(origin)
    obj.location=centres[name]
    if parent:
        obj.parent=objects[parent]
        obj.location=centres[name]-centres[parent]
    if data is None:
        obj.empty_display_type='PLAIN_AXES'
        obj.empty_display_size=.061
    objects[name]=obj
    parts[group].objects.link(obj)
    return obj


def roundrect(x,y,r,n=3):
    # Straight flanks with tangent corner arcs. Equal numbers of samples
    # let the operator change crown, shoulder and rolled bead independently.
    if n==0:return [(x,y),(-x,y),(-x,-y),(x,-y)]
    out=[]
    for k,(a,b) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))):
        for i in range(n+1):
            t=(k+i/n)*pi/2
            out.append(((x-r)*a+r*cos(t),(y-r)*b+r*sin(t)))
    return out


class Skin:
    def __init__(self,name,origin,group,parent=None,break_angle=.713):
        self.name=name
        self.origin=origin
        self.group=group
        self.parent=parent
        self.break_angle=break_angle
        self.vertices={}
        self.faces=[]
        self.uv=[]

    def panel(self,paint,p,normal=None,coords=None):
        x,y,u,v=regions[paint]
        if coords is None:
            if len(p)==4:coords=[(0,0),(1,0),(1,1),(0,1)]
            else:coords=[(.5+.481*cos(i*2*pi/len(p)),.5+.481*sin(i*2*pi/len(p))) for i in range(len(p))]
        f=[]
        uv=[]
        for a,(s,t) in zip(p,coords):
            j=self.vertices.setdefault(tuple(round(i,7) for i in a),len(self.vertices))
            if j in f:continue
            f.append(j)
            uv.append(((x+(u-x)*s)/1024,1-(y+(v-y)*t)/1024))
        if len(f)<3:return
        if normal is not None:
            a,b,c=map(Vector,p[:3])
            if (b-a).cross(c-a).dot(normal)<0:f.reverse();uv.reverse()
        self.faces.append(f)
        self.uv.extend(i for pair in uv for i in pair)

    def band(self,key,lower,higher):
        n=len(lower)
        for j in range(n):
            k=(j+1)%n
            pts=[lower[j],lower[k],higher[k],higher[j]]
            # Profiles are drawn counterclockwise looking down the axis.
            self.panel(key,pts,coords=[(j/n,1),((j+1)/n,1),((j+1)/n,0),(j/n,0)])

    def tube(self,axis,centre_point,profile,n=12,caps=True):
        # Each tuple gives the axial offset, radius and finish of the next ring.
        a,b,c=centre_point
        def hoop(d,r):
            out=[]
            for j in range(n):
                x,y=r*cos(j*2*pi/n),r*sin(j*2*pi/n)
                out.append(((a+d,b+x,c+y),(a+y,b+d,c+x),(a+x,b+y,c+d))[axis])
            return out
        rings=[hoop(d,r) for d,r,key in profile]
        for j in range(len(rings)-1):self.band(profile[j][2],rings[j],rings[j+1])
        if caps:
            self.panel(profile[0][2],rings[0][::-1])
            self.panel(profile[-1][2],rings[-1])

    def axle(self,key,p,q,r,r2=None,n=8):
        p,q=Vector(p),Vector(q)
        axis=(q-p).normalized()
        a=axis.orthogonal().normalized()
        b=axis.cross(a)
        span=[a*cos(i*2*pi/n)+b*sin(i*2*pi/n) for i in range(n)]
        first=[p+r*s for s in span]
        last=[q+(r2 or r)*s for s in span]
        self.band(key,first,last)
        self.panel(key,first[::-1])
        self.panel(key,last)

    def loft(self,axis,origin,profile,n=3,top=None):
        a,b,c=origin
        def ring(t,w,h,r):
            # Plane orientation corresponds to the positive profile axis.
            return [((a+t,b+x,c+y),(a+y,b+t,c+x),(a+x,b+y,c+t))[axis]
                    for x,y in roundrect(w,h,r,n)]
        rings=[ring(*row[:4]) for row in profile]
        for j in range(len(rings)-1):self.band(profile[j][4],rings[j],rings[j+1])
        self.panel(profile[0][4],rings[0][::-1])
        _,w,h,r,key=profile[-1]
        self.panel(top or key,rings[-1],coords=[(.5+x/(2*w),.5-y/(2*h)) for x,y in roundrect(w,h,r,n)])

    def box(self,key,x,y,z,w,h,d,r=.009,n=0):
        r=min(r,w*.49,d*.49)
        self.loft(1,(x,y,z),[(-h/2,d/2,w/2,r,key),(h/2,d/2,w/2,r,key)],n)

    def patch(self,key,axis,loc,w,h,cut,flip=False,n=1):
        a,b,c=loc
        flat=roundrect(w/2,h/2,min(cut,w*.497,h*.497),n)
        points=[((a,b+y,c-x),(a+x,b,c-y),(a+x,b+y,c))[axis] for x,y in flat]
        self.panel(key,points,(tuple((-1 if flip else 1) if j==axis else 0 for j in range(3))),
                   [(.5+(-x if flip else x)/w,.5-y/h) for x,y in flat])

    def finish(self):
        mesh=bpy.data.meshes.new(self.name+' • surface')
        mesh.from_pydata([point(v)-point(self.origin) for v in self.vertices],[],self.faces)
        mesh.update()
        mesh.uv_layers.new(name='Shunter').data.foreach_set('uv',self.uv)
        if mesh.validate(verbose=True,clean_customdata=False):
            raise ValueError('Invalid control mesh in '+self.name)
        mesh.materials.append(enamel)
        mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
        mesh.set_sharp_from_angle(angle=self.break_angle)
        return pivot(self.name,self.origin,self.group,self.parent,mesh)


def battery():
    # A removable cartridge with two full load-bearing bands. Their flat
    # faces at Z ±.484 and the runner bottoms are actual contact surfaces.
    z=centre
    case=Skin('Battery',(0,.649,z),'04 • Battery','Pallet',.534)
    case.loft(1,(0,.649,z),[
        (.012,.386,.478,.046,'seal'),(.038,.435,.532,.069,'blue'),
        (.084,.447,.545,.068,'graphite'),(.116,.452,.551,.067,'amber'),
        (.533,.452,.551,.067,'amber'),(.567,.449,.546,.064,'gold'),
        (.625,.433,.523,.056,'graphite'),(.655,.39,.478,.043,'steel')],2)
    case.patch('lid',1,(0,1.307,z),.646,.768,.022)
    for s in sides:
        # Full-length shoes bridge the gaps between neighbouring drums.
        case.box('seal',0,.665,z+s*.296,.985,.032,.089,.012)
        case.box('chrome2',0,.672,z+s*.296,.998,.021,.064,.016)
        x=s*.387
        case.loft(0,(x,.989,z),[
            (-.05,.329,.474,.063,'blue'),(-.043,.337,.480,.072,'belt'),
            (.043,.337,.480,.072,'graphite'),(.05,.329,.474,.063,'blue')],1)
        case.box('silver',x,1.325,z,.059,.006,.673)
        case.box('seal',x,1.328,z,.039,.002,.613)
        for sign in sides:
            # Tall opposed metal flats for the bed's side rollers.
            case.box('steel',x,.989,z+sign*.479,.089,.242,.010)
            for y in (.831,1.147):
                case.box('copper',x,y,z+sign*.481,.046,.019,.006)
            case.box('steel',x,1.299,z+.381*sign,.064,.039,.062)
        case.box('ink',.553*s,.988,z,.014,.349,.463,.006)
        case.patch('bolt',0,(.5635*s,.988,z),.464,.349,.042,s<0)
        case.patch('panel',2,(0,.983,z+.455*s),.64,.397,.035,s<0)
        for sign in sides:
            # Edge protectors surround the transverse rub strip.
            case.box('brass',s*.552,.989,z+.336*sign,.008,.363,.049)
            case.box('seal',s*.552,.735,z+.302*sign,.013,.043,.157)
            case.box('cream',s*.552,1.217,z+.302*sign,.014,.025,.117)
        case.box('graphite',0,.995,z+s*.458,.245,.137,.016,.006)
        case.patch('cell',2,(0,.995,z+s*.469),.225,.118,.017,s<0)
        # Insulated end handles with an air gap to the pressure skin.
        for sign in sides:
            case.box('ink',sign*.202,1.189,z+s*.46,.049,.056,.038)
        case.box('steel',0,1.197,z+s*.477,.43,.031,.014)
    case.finish()


def coupler():
    link=Skin('Hitch',(0,.49,.868),'02 • Coupling')
    link.loft(2,(0,.49,.157),[
        (0,.147,.082,.033,'ink'),(.142,.134,.074,.03,'graphite'),
        (.183,.107,.063,.024,'steel'),(.527,.107,.063,.024,'graphite'),
        (.711,.145,.086,.039,'blue')],1)
    link.box('amber',0,.557,.499,.142,.026,.37)
    link.patch('edge',1,(0,.571,.499),.136,.363,.016)
    for z in (.157,.868):
        link.axle('alloy',(-.179,.49,z),(.179,.49,z),.094,n=12)
        for s in sides:
            link.axle('seal',(s*.174,.49,z),(s*.197,.49,z),.078,.062,10)
            link.axle('gold',(s*.193,.49,z),(s*.206,.49,z),.033,.03,6)
    for s in sides:
        link.axle('lagoon',(s*.117,.46,.283),(s*.117,.46,.738),.025,n=6)
    link.finish()
    pivot('Follower',(0,.49,.157),'02 • Coupling','Hitch')


def pallet():
    deck=Skin('Pallet',(0,0,0),'03 • Transfer sled','Follower')
    deck.loft(1,(0,0,-.921),[
        (.243,.934,.538,.154,'ink'),(.284,1.009,.622,.142,'seal'),
        (.386,1.043,.701,.116,'deep'),(.433,1.043,.705,.118,'teal'),
        (.508,1.025,.706,.108,'teal'),(.521,1.005,.679,.092,'blue')],2)
    deck.patch('track',1,(0,.522,centre),1.268,.988,.055)
    deck.patch('body',1,(0,.525,-.282),1.206,.493,.078)
    for s in sides:
        # Recessed spare-cell sockets remain visible on the exchange run.
        dx=s*.279
        deck.tube(1,(dx,0,-.224),[(.516,.182,'seal'),(.532,.179,'chrome2'),
                  (.541,.166,'graphite'),(.544,.142,'blue')],12)
        for k in sides:
            deck.box('copper',dx+k*.052,.547,-.224,.043,.012,.109,.012)
        deck.box('mint',dx,.549,-.329,.074,.013,.014)
    for s in sides:
        # Active side rails straddle the cartridge and clear the station's
        # telescoping tongue. Each has a real shaft and return channel.
        z=centre+s*.601
        deck.box('ink',0,.539,z,1.296,.045,.152,.044,2)
        deck.axle('chrome',(-.641,.567,z),(.641,.567,z),.026,n=8)
        for end in sides:
            deck.box('lagoon',end*.618,.57,z,.063,.084,.171,.017)
            deck.box('warm',end*.618,.615,z,.041,.009,.085)
        deck.box('steel',0,.55,centre+s*.512,1.354,.083,.042)
        deck.box('blue',0,.584,centre+s*.509,1.337,.041,.039)
        deck.box('ink',s*.697,.406,-1.036,.033,.163,.904)
        deck.patch('cell',0,(s*.715,.409,-1.036),.842,.127,.013,s<0)
        deck.box('graphite',s*.446,.462,-1.967,.338,.136,.048)
        deck.box('red',s*.449,.486,-1.995,.276,.042,.022)
        for z0 in (-.194,-1.754):
            x=s*.532
            deck.tube(1,(x,0,z0),[
                (.172,.068,'blueLED'),(.215,.118,'seal'),
                (.241,.135,'mint'),(.273,.149,'ink'),
                (.327,.197,'cream'),(.39,.199,'graphite'),(.441,.15,'teal')],9)
        deck.box('blue',s*.205,.488,.092,.058,.123,.244)
    # Cartridge rollers are linked copies in Blender. The same nine
    # transforms become a single instanced draw in Three.
    deck.finish()
    for j,x in enumerate(steps):
        p=(x,.649-radius,centre)
        if j==0:
            roller=Skin('Drum0',p,'03 • Transfer sled','Pallet',.76)
            roller.tube(2,p,[(-.504,radius,'drum'),(.504,radius,'alloy')],16)
            data=roller.finish().data
        else:pivot('Drum'+str(j),p,'03 • Transfer sled','Pallet',data)
    for s,name in [(-1,'RearGrip'),(1,'ForwardGrip')]:
        x,z=-.387,centre+s*.601
        jaw=Skin(name,(x,.567,z),'03 • Transfer sled','Pallet')
        jaw.box('graphite',x,.567,z,.174,.107,.12,.022)
        jaw.axle('steel',(x-.089,.606,z),(x+.089,.606,z),.056,n=10)
        for side in sides:
            jaw.axle('amber',(x+side*.082,.606,z),(x+side*.097,.606,z),.035,n=6)
        jaw.loft(1,(x,0,z),[
            (.603,.048,.066,.013,'seal'),(.729,.042,.059,.012,'orange'),
            (.875,.039,.048,.012,'amber'),(.991,.051,.044,.011,'amber'),
            (1.044,.042,.034,.011,'gold')],1)
        jaw.box('ink',x,.989,centre+s*.544,.087,.151,.069,.013)
        jaw.box('alloy',x,.989,centre+s*.498,.087,.136,.028)
        jaw.box('mint',x,.99,centre+s*.656,.06,.056,.01)
        jaw.finish()


def reserve_cells():
    for s,name in [(-1,'CellA'),(1,'CellB')]:
        x,z=s*.279,-.224
        cell=Skin(name,(x,.524,z),'03 • Transfer sled','Pallet')
        color='cream' if s<0 else 'amber'
        cell.tube(1,(x,.524,z),[
            (0,.154,'ink'),(.043,.169,'steel'),(.094,.169,color),
            (.163,.167,color),(.593,.167,'steel'),(.636,.173,'graphite'),
            (.668,.157,color),(.724,.119,'chrome'),(.745,.081,'ink'),
            (.816,.063,'teal'),(.836,.068,'teal')],9)
        for sign in sides:
            cell.box('blue',x+sign*.117,1.311,z,.025,.173,.054)
        cell.box('blue',x,1.394,z,.254,.032,.063)
        cell.box('mint',x,1.404,z,.109,.026,.033)
        cell.finish()


def tractor():
    motor=Skin('Motor',(0,0,0),'01 • Tug')
    # Nested shoulders carry two wheel guards into one enamel cowl.
    motor.loft(1,(0,0,1.354),[
        (.16,.351,.229,.105,'seal'),(.219,.464,.294,.093,'ink'),
        (.309,.513,.315,.072,'blue'),(.373,.548,.334,.097,'teal'),
        (.482,.555,.34,.124,'teal'),(.57,.536,.353,.147,'teal'),
        (.627,.508,.36,.167,'lagoon'),(.639,.499,.366,.156,'teal'),
        (.711,.441,.434,.169,'teal'),(.743,.411,.407,.144,'teal'),
        (.766,.358,.331,.119,'teal')],2,top='body')
    motor.patch('shield',2,(0,.493,.803),.513,.151,.031,True)
    motor.loft(2,(0,.402,0),[
        (1.862,.327,.135,.063,'graphite'),(1.915,.321,.126,.061,'seal'),
        (1.949,.283,.096,.056,'ink')],2,top='rub')
    motor.patch('lamp',2,(0,.447,1.951),.424,.035,.013)
    motor.box('alloy',0,.533,1.909,.329,.018,.073)
    for s in sides:
        motor.box('graphite',s*.21,.479,.887,.053,.161,.232)
        # Wheel arches follow the tyre, with a downturned bright lip.
        def curved(t,d,r):
            return (s*d,.322+r*cos(t),1.257+r*sin(t))
        for lower,upper,pigment in [((.267,.36),(.324,.394),'teal'),
                                    ((.324,.394),(.552,.394),'white'),
                                    ((.552,.394),(.613,.36),'cream'),
                                    ((.613,.36),(.619,.335),'graphite'),
                                    ((.619,.335),(.28,.335),'ink')]:
            for i in range(13):
                a=-1.164+i*.189
                b=a+.189
                motor.panel(pigment,[curved(a,*lower),curved(b,*lower),curved(b,*upper),
                                      curved(a,*upper)],(s*(upper[0]-.4),cos(a),sin(a)))
        for t in (-1.164,1.293):
            motor.panel('alloy',[curved(t,d,r) for d,r in
                                 ((.267,.36),(.324,.394),(.552,.394),(.613,.36),(.619,.335),(.28,.335))])
        # Fine edge band and recessed breather slots on the fender.
        for i in range(13):
            a=-1.164+i*.189
            b=a+.189
            motor.panel('steel',[curved(a,.617,.34),curved(b,.617,.34),
                                  curved(b,.619,.351),curved(a,.619,.351)],(s,0,0))
        for i in range(3):
            a=-.596+i*.164
            motor.panel('graphite',[curved(a,.375,.395),curved(a+.066,.375,.395),
                                     curved(a+.066,.516,.395),curved(a,.516,.395)],(0,1,0))
        motor.box('amber',s*.447,.506,1.591,.192,.047,.035,.012)
        motor.box('red',s*.461,.529,.935,.158,.041,.026)
        motor.box('steel',s*.115,.241,1.731,.045,.21,.094)
        motor.axle('alloy',(s*.118,.127,1.731),(s*.145,.127,1.731),.062,n=8)
    # Spring socket, bearing and gimbal below the swivelling head.
    motor.tube(1,(0,0,1.36),[
        (.738,.192,'graphite'),(.782,.21,'alloy'),(.801,.188,'ink'),(.823,.157,'mint'),
        (.836,.151,'seal'),(.864,.119,'chrome'),(.952,.119,'ink'),(.964,.139,'graphite')],10)
    motor.finish()
    wheels=Skin('Traction',(0,.322,1.257),'01 • Tug',break_angle=.564)
    wheels.axle('ink',(-.431,.322,1.257),(.431,.322,1.257),.113,n=12)
    for s in sides:
        x=s*.441
        wheels.tube(0,(x,.322,1.257),[
            (-.132,.252,'seal'),(-.121,.294,'tire'),(-.098,.322,'tread'),
            (.098,.322,'tire'),(.121,.294,'seal'),(.132,.252,'tire')],20)
        def hub(key,d,q,u,v,n=14):
            wheels.axle(key,(x+s*d,.322,1.257),(x+s*q,.322,1.257),u,v,n)
        hub('chrome2',.127,.15,.22,.201,16)
        wheels.patch('rim',0,(x+s*.153,.322,1.257),.429,.429,.21,s<0,4)
        hub('amber',.153,.191,.077,.064,8)
    wheels.finish()
    caster=Skin('Caster',(0,.137,1.731),'01 • Tug')
    caster.tube(0,(0,.137,1.731),[(-.092,.099,'seal'),(-.079,.137,'tread'),
                                 (.079,.137,'seal'),(.092,.099,'steel')],12)
    caster.finish()


def pilot():
    z=1.36
    head=Skin('Pilot',(0,1.103,z),'01 • Tug')
    # An ivory wraparound ceramic shell, recessed smoked visor and two
    # independent optical wells. The direct gaze remains legible at bow scale.
    head.loft(2,(0,1.103,z),[
        (-.277,.231,.132,.081,'cream'),(-.249,.337,.201,.116,'cream'),
        (-.177,.399,.242,.134,'white'),(-.053,.416,.249,.147,'cream'),
        (.023,.415,.244,.141,'teal'),(.049,.411,.241,.139,'white'),
        (.144,.399,.23,.128,'cream'),(.185,.379,.208,.125,'graphite'),
        (.206,.362,.196,.12,'ink'),(.241,.354,.18,.119,'glass'),
        (.261,.309,.16,.109,'black')],3)
    head.patch('ceramic',2,(0,1.103,z-.28),.414,.23,.046,True)
    # Raised brow overhang and a small jaw with a working light.
    head.box('cream',0,1.326,z+.11,.493,.038,.219,.067,3)
    head.box('lagoon',0,.924,z+.194,.27,.061,.122,.041,2)
    head.patch('mint',2,(0,.916,z+.256),.125,.013,.004)
    for s in sides:
        # Headphone-like swivels and protective ear rings.
        def ear(c,u,v,r,q,n=10):
            head.axle(c,(s*u,1.1,z-.076),(s*v,1.1,z-.076),r,q,n)
        ear('seal',.369,.427,.147,.153)
        ear('teal',.424,.456,.144,.127)
        ear('lagoon',.453,.472,.123,.089)
        ear('amber',.469,.482,.049,.042,8)
        # Emitter shrouds with a broad catchlight built into each lens.
        x=.15*s
        head.tube(2,(x,1.116,z),[
            (.245,.132,'graphite'),(.268,.132,'steel'),(.279,.112,'deep'),
            (.289,.106,'ink'),(.293,.095,'black')],12)
        for j in range(3):
            head.patch('lagoon',2,(x+s*(.043*j+.053),.975,z+.251),.029,.008,.003,n=1)
    head.axle('graphite',(-.202,1.319,z-.113),(-.229,1.397,z-.129),.054,.043,10)
    head.axle('alloy',(-.221,1.384,z-.127),(-.306,1.579,z-.166),.017,.013,8)
    head.axle('lagoon',(-.299,1.548,z-.159),(-.309,1.589,z-.164),.039,.033,8)
    head.tube(1,(-.308,0,z-.166),[
        (1.569,.026,'warning'),(1.586,.05,'warning'),(1.627,.051,'warning'),
        (1.647,.038,'warm'),(1.659,.019,'warm')],10)
    head.finish()
    gaze=Skin('Optics',(0,1.116,z+.294),'01 • Tug','Pilot')
    for s in sides:
        x=.15*s
        gaze.tube(2,(x,1.116,z),[(.291,.083,'deep'),(.297,.079,'mint'),(.303,.062,'mint')],12)
        gaze.patch('glass',2,(x,1.116,z+.307),.072,.072,.035,n=2)
        gaze.patch('lamp',2,(x-.017,1.141,z+.31),.032,.032,.016,n=1)
    gaze.finish()


def ease(t):
    t=max(0,min(1,t))
    return t*t*(3-2*t)


def preview():
    # A round trip at the service bed, with a short approach and exit.
    # The displayed rollers are linked to their master cylinder.
    scene.render.fps=24
    scene.frame_start=1
    scene.frame_end=320
    for frame,label in [(1,'Approach'),(43,'Lock'),(67,'Transfer'),(102,'Release'),
                         (161,'Parked'),(249,'Recover'),(290,'Depart')]:
        scene.timeline_markers.new(label,frame=frame)
    for frame in range(1,321):
        t=frame/24
        active=ease((frame-7)/36)*ease((314-frame)/36)
        slide=5.46*ease((frame-67)/102)*ease((277-frame)/102)
        turning=1-active
        u=min(slide,.909)*(1-ease((slide-1.19)/.831))
        angle=.419*ease((slide-.871)/.237)
        for name,sign in [('RearGrip',-1),('ForwardGrip',1)]:
            arm=objects[name]
            arm.location.x=-.387+u
            arm.keyframe_insert(data_path='location',frame=frame)
            arm.rotation_euler.x=sign*angle
            arm.keyframe_insert(data_path='rotation_euler',frame=frame)
        case=objects['Battery']
        case.location.x=slide
        case.keyframe_insert(data_path='location',frame=frame)
        for j in range(len(steps)):
            roller=objects['Drum'+str(j)]
            roller.rotation_euler.y=slide/radius
            roller.keyframe_insert(data_path='rotation_euler',frame=frame)
        for name,r in [('Traction',.322),('Caster',.137)]:
            o=objects[name]
            travel=.94*(1-turning) if frame<161 else .94*(1+turning)
            o.rotation_euler.x=travel/r
            o.keyframe_insert(data_path='rotation_euler',frame=frame)
        bank=.059*sin(2.47*t)*turning
        pose={'Pilot':(.063*cos(2.52*t)+.107*active,.091*active,-.501+.249*sin(2.11*t)-active*(1.283+.128*slide)),
              'Hitch':(bank,0,0),'Follower':(-bank+.016*cos(t*1.795)*turning,.018*sin(2.33*t)*turning,0)}
        for name,v in pose.items():
            item=objects[name]
            item.rotation_euler=v
            item.keyframe_insert(data_path='rotation_euler',frame=frame)
        eyes=objects['Optics']
        eyes.scale.z=1-.914*ease((abs(cos(t*1.266))-.988)/.012)
        eyes.keyframe_insert(data_path='scale',frame=frame)
    for name in ['CellA','CellB']:
        extra=objects[name]
        extra.hide_set(True)
        extra.hide_render=True
    scene.frame_set(88)


def studio():
    scene.world=bpy.data.worlds.new('Tarmac')
    scene.world.color=(.047,.077,.107)
    # Preview rollers are a dimensioned fixture for the animator. They
    # remain in this collection and are explicitly excluded from export.
    s=parts['00 • Studio']
    proxy=Skin('Contact gauge',(0,0,0),'00 • Studio')
    for sign in sides:
        proxy.box('blue',3.38,.485,centre+.59*sign,5.28,.294,.08)
        proxy.box('orange',3.38,.613,centre+.59*sign,5.28,.041,.091)
        for x in (1.179,3.244,5.813):
            proxy.box('graphite',x,.217,centre+.59*sign,.15,.434,.11)
    proxy.finish()
    for i in range(35):
        ob=bpy.data.objects.new('Preview roller',objects['Drum0'].data)
        ob.location=point((.819+i*.15,.649-radius,centre))
        s.objects.link(ob)
    scene.render.engine='CYCLES'
    scene.cycles.samples=32
    scene.render.resolution_x=1600
    scene.render.resolution_y=940
    cam=bpy.data.objects.new('Shunter preview',bpy.data.cameras.new('Shunter camera'))
    cam.location=point((-3.42,4.11,7.323))
    cam.rotation_euler=(point((1.915,.779,-.495))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=44
    s.objects.link(cam)
    scene.camera=cam
    cam.hide_set(True)
    for name,v,power,color in [('Apron',(-2,5,3),672,(1,.866,.719)),
                                ('Skylight',(2,4,-4),592,(.632,.832,1)),
                                ('Bounce',(6,2,1),488,(1,.862,.679))]:
        light=bpy.data.lights.new(name,'AREA')
        light.energy=power
        light.color=color
        light.size=4.13
        item=bpy.data.objects.new(name,light)
        item.location=point(v)
        item.rotation_euler=(point((.844,1,-.12))-item.location).to_track_quat('-Z','Y').to_euler()
        s.objects.link(item)
        item.hide_set(True)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v=area.spaces.active
                v.overlay.show_overlays=False
                v.shading.color_type='TEXTURE'
                v.region_3d.view_distance=7.8
                v.region_3d.view_location=point((1.81,.788,-.44))
                v.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
    bpy.data.texts.new('Transfer guide').write(
        'Shunter • metres, 24 fps. Frame 88 is partway through the outbound handoff. '
        'The pallet and retaining shoes pivot under Follower. Keep the case origin '
        'on the sole plane. Two spare cells are hidden on this exchange run. '
        'Unhide CellA and CellB for the long-route variant. The studio roller gauge '
        'is excluded from the shipping model. All maps are packed.\n'
        'After edits, run freight_tug.py --export with Blender 4.5 bpy.')


def export():
    # The game starts in the stationary load pose and can seek immediately.
    scene.frame_set(60)
    bpy.ops.object.select_all(action='DESELECT')
    for col in scene.collection.children:
        if col.name.startswith(('00','05')):continue
        for ob in col.objects:
            ob.hide_set(False)
            ob.hide_render=False
            ob.select_set(True)
    target.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_image_format='AUTO',export_yup=True,export_current_frame=True,
        export_cameras=False,export_lights=False,export_animations=False)
    sys.dont_write_bytecode=True
    from freight_tug_rig import pack
    pack(target)
    far=target.with_name('freight-tug-far.glb')
    bpy.ops.object.select_all(action='DESELECT')
    for ob in bpy.data.collections['05 • Distance'].objects:
        ob.hide_set(False)
        ob.hide_render=False
        ob.select_set(True)
    bpy.data.objects['Battery'].name='DetailBattery'
    bpy.data.objects['FarBattery'].name='Battery'
    bpy.ops.export_scene.gltf(filepath=str(far),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
        export_cameras=False,export_lights=False,export_animations=False)
    print('Packed Blender bytes',source.stat().st_size,'GLB bytes',target.stat().st_size,far.stat().st_size)


if __name__=='__main__':
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source),load_ui=False)
        scene=bpy.context.scene
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version=0
        scene=bpy.context.scene
        scene.unit_settings.system='METRIC'
        scene.name='Shunter • magnetic transfer'
        for name in ['00 • Studio','01 • Tug','02 • Coupling','03 • Transfer sled','04 • Battery']:collect(name)
        enamel=material(Path(sys.argv[1]))
        tractor()
        pilot()
        coupler()
        pallet()
        battery()
        reserve_cells()
        preview()
        studio()
        collect('05 • Distance')
        enamel=material(Path(sys.argv[1]),True)
        sys.dont_write_bytecode=True
        from freight_tug_lod import build
        build(Skin)
        for ob in parts['05 • Distance'].objects:
            ob.hide_set(True)
            ob.hide_render=True
        source.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    export()
