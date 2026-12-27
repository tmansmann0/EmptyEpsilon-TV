"""Build or re-export the apron road fleet with Blender 4.5 and bpy.

From bridge, first run python3 tools/hangars/road_fleet_paint.py OUT.
Then use Python with bpy to run tools/hangars/road_fleet.py OUT.
For edits to the packed source, use road_fleet.py --export instead.
The display lineup uses linked mesh data. The hidden kit is in game space,
with identity transforms on the eleven parts used for instancing.
"""
import json
from math import sin, cos, pi
from pathlib import Path
import sys
import bpy
from mathutils import Vector

base = Path(__file__).resolve().parents[2]
source = base/'docs/hangars/ships/road-fleet.blend'
target = base/'client/assets/hangar/road-fleet.glb'
sides = (-1, 1)
doors = (-.897, 1.691)
# Each (longitudinal station, radius, half-track) matches busway.js.
bus = [(-3.658,.531,1.421), (3.714,.531,1.421)]
tractor = [(-1.67,.492,1.197), (1.503,.492,1.197)]
trailer = [(-2.732,.443,1.251), (2.664,.443,1.251)]
courier = [(1.218,.173,.519), (.492,.173,.519), (-.398,.151,.588), (-1.201,.151,.588)]
axles = dict(bus=bus, shuttle=bus, tractor=tractor, trailer=trailer, courier=courier)
parts = {}
charts = {}
kit_name = '01 • Parts at game origin'


def material(folder):
    charts.update(json.loads((folder/'islands.json').read_text()))
    mat = bpy.data.materials.new('Apron • enamel, glazing and lights')
    mat.use_nodes = True
    tree = mat.node_tree
    plug = tree.links.new
    shader = tree.nodes.get('Principled BSDF')
    shader.location = (337,433)
    tree.nodes.get('Material Output').location = (679,433)

    def texture(name, y, data=False):
        img = bpy.data.images.load(str(folder/('Apron_'+name)))
        if data:
            img.colorspace_settings.name = 'Non-Color'
        img.pack()
        img.filepath = '//textures/'+img.name
        node = tree.nodes.new('ShaderNodeTexImage')
        node.image, node.label = img, name
        node.location = (-412,y)
        return node.outputs[0]

    plug(texture('enamel.jpg',646), shader.inputs['Base Color'])
    orm = tree.nodes.new('ShaderNodeSeparateColor')
    orm.location = (11,291)
    plug(texture('orm.png',340,True), orm.inputs[0])
    plug(orm.outputs[1], shader.inputs['Roughness'])
    plug(orm.outputs[2], shader.inputs['Metallic'])
    normal = tree.nodes.new('ShaderNodeNormalMap')
    normal.location = (11,3)
    normal.inputs['Strength'].default_value = .72
    plug(texture('normal.jpg',46,True), normal.inputs['Color'])
    plug(normal.outputs[0], shader.inputs['Normal'])
    plug(texture('lamps.png',-249), shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value = 1.78
    return mat


def point(p):
    # Build in game metres, +X forward, +Z platform side, +Y above road.
    return Vector((p[0], -p[2], p[1]))


def chart(name, u, v):
    x1,y1,x2,y2 = charts[name]
    return ((x1+max(0,min(1,u))*(x2-x1))/2048, 1-(y1+max(0,min(1,v))*(y2-y1))/2048)


def projection(name, left, right, bottom, top, axis=0, height=1):
    return name, lambda p: ((p[axis]-left)/(right-left), (top-p[height])/(top-bottom))


def side(name, left, right, bottom, top):
    return projection(name,left,right,bottom,top)


def end(name, width, lo, hi):
    return projection(name,-width,width,lo,hi,2)


def roof(name, left, right, width):
    return projection(name,left,right,width,-width,0,2)


# A common side projection preserves seam and window positions over both LODs.
buswall = side('bus',-5.9,5.94,.25,3.125)
busroof = roof('roof',-5.9,5.94,1.428)
busfront, bustail = end('nose',1.196,.3,3.055), end('tail',1.195,.31,3.107)
cabwall = ('tractor',lambda p: ((p[0]+.476+max(0,p[0])*.116*(p[1]-1.051))/2.896,
                              (2.745-p[1])/1.696))
running = side('aft',-2.42,2.42,.344,1.244)
cabroof = roof('tractortop',-2.412,2.419,1.197)
cabfront = ('grill',lambda p: (.5+p[2]/2.07,.836*(2.611-p[1])/1.554))
bumper = ('grill',lambda p: (.5+p[2]/2.226,.836+.164*(1.057-p[1])/.612))
# Each shipper has two equal pressurised compartments. A centre station
# doubles their side/roof texel density without a larger sheet.
vanwall = ('trailer',lambda p: (1-abs(p[0])/3.665,(3.249-p[1])/2.864))
vanroof = ('top',lambda p: (1-abs(p[0])/3.665,(p[2]+1.297)/2.594))
vanend = end('end',1.214,.386,3.211)
cartwall = side('courier',.206,1.502,.245,1.106)
cartroof = roof('crown',.206,1.506,.392)
glass = end('optics',.343,.464,.91)
cratewall = side('crate',-1.415,-.185,.308,1.043)


class Model:
    def __init__(self, name):
        self.name = name
        self.points = {}
        self.faces = []
        self.uvs = []

    def face(self, points, mat, outward):
        """Outward is in game space. Keep a single indexed mesh per part."""
        points = [tuple(round(q,6) for q in p) for p in points]
        normal = Vector((0,0,0))
        for a,b in zip(points,points[1:]+points[:1]):
            normal += Vector(a).cross(Vector(b))
        assert abs(normal.dot(Vector(outward))) > 1e-9, (self.name,points,outward)
        if normal.dot(Vector(outward)) < 0:
            points.reverse()
        if isinstance(mat,str):
            # Rectangular swatches for brackets, jambs and underside pieces.
            axis = max(range(3), key=lambda i: abs(normal[i]))
            u,v = [(2,1),(0,2),(0,1)][axis]
            us = [p[u] for p in points]
            vs = [p[v] for p in points]
            mat = projection(mat,min(us),max(us),min(vs),max(vs),u,v)
        name, mapper = mat
        coords = [chart(name,*mapper(p)) for p in points]
        self.uvs.extend(coords)
        self.faces.append([self.points.setdefault(p,len(self.points)) for p in points])

    def quad(self, a,b,c,d, mat, outward):
        self.face([a,b,c,d],mat,outward)

    def finish(self, limit):
        mesh = bpy.data.meshes.new(self.name+' • metre pivots')
        mesh.from_pydata([point(p) for p in self.points], [], self.faces)
        uv = mesh.uv_layers.new(name='Paint')
        for loop, value in zip(uv.data,self.uvs):
            loop.uv = value
        assert not mesh.validate(verbose=True)
        mesh.update()
        mesh.calc_loop_triangles()
        count = len(mesh.loop_triangles)
        print(self.name, count, 'triangles')
        assert count <= limit
        mesh.materials.append(enamel)
        ob = bpy.data.objects.new(self.name, mesh)
        kit.objects.link(ob)
        parts[self.name] = ob

    def box(self, x, y, z, dx, dy, dz, mat, facing=None, top=None, front=None, bottom=None):
        for i,sign in [(i,s) for i in range(3) for s in sides]:
            n = [0,0,0]
            n[i] = sign
            a,b = (i+1)%3,(i+2)%3
            pts = []
            for u,v in ((-1,-1),(1,-1),(1,1),(-1,1)):
                k = n.copy()
                k[a],k[b] = u,v
                pts.append((x+k[0]*dx*.5,y+k[1]*dy*.5,z+k[2]*dz*.5))
            m = (front if sign==1 else None, top if sign==1 else bottom, facing)[i] or mat
            self.face(pts,m,n)

    def hull(self, rows, paint, top, back, front, edge, skip=None, underside='shadow'):
        """Loft connected bevelled stations, optionally raking the nose.
        The longest segment of the saloon is cut out for wheel wells and doors.
        """
        rings = []
        for x,w,lo,hi,*slope in rows:
            lean = slope[0] if slope else 0
            k,j = edge
            rings.append([(x-lean*(y-lo)/(hi-lo),y,z) for y,z in
                ((lo,k-w),(lo,w-k),(lo+k,w),(hi-j,w),(hi,w-j),(hi,j-w),(hi-j,-w),(lo+k,-w))])
        self.face(rings[0],back,(-1,0,0))
        self.face(rings[-1],front,(1,0,0))
        for i,(a,b) in enumerate(zip(rings,rings[1:])):
            for h,(ny,nz,m) in enumerate(((-1,0,underside),(-1,1,underside),(0,1,paint),(1,1,paint),
                                          (1,0,top),(1,-1,paint),(0,-1,paint),(-1,-1,underside))):
                if i==skip and h in (0,1,2,6,7):
                    continue
                j = (h+1)%8
                self.quad(a[h],a[j],b[j],b[h],m,(0,ny,nz))

    def skirt(self, x0, x1, half, inner, low, high, tyres, paint, open_doors=False, chassis=False):
        """Physical wheel openings, returned lips and dark inner wells."""
        for s in sides:
            z, z0 = s*half, s*inner
            edge = [(x0,low,z)]
            for x,r,beam in tyres:
                arc = [(x+dx*r,y*r,z) for dx,y in
                       ((-1.28,low/r),(-1.28,1.27),(-.941,1.902),(-.54,2.128),
                        (.54,2.128),(.941,1.902),(1.28,1.27),(1.28,low/r))]
                edge.extend(arc)
                # The tractor chassis closes the well. A second face at the
                # inner tyre plane causes depth flicker when seen obliquely.
                if not chassis:
                    self.face([(u,y,z0) for u,y,_ in arc],'shadow',(0,0,s))
            edge.append((x1,low,z))
            spans = [edge]
            if open_doors and s>0:
                spans = [edge[:9]+[(doors[0]-.648,low,z)],
                         [(doors[0]+.648,low,z),(doors[1]-.648,low,z)],
                         [(doors[1]+.648,low,z)]+edge[-9:]]
            for span in spans:
                self.face(span+[(span[-1][0],high,z),(span[0][0],high,z)],paint,(0,0,s))
                for a,b in zip(span,span[1:]):
                    x,y,_ = a
                    u,v,_ = b
                    self.quad(a,b,(u,v,z0),(x,y,z0),'coal',(v-y,x-u,0))

    def far_tyres(self, tyres):
        # Narrow silhouette seam under the body. Each wheel pair has just
        # two pentagonal cheeks and four joining facets below the sill.
        for x,r,w in tyres:
            def band(s):
                return [(x+dx*r,r*dy,w*s) for dx,dy in
                        ((-1,1.27),(-.85,.32),(-.39,0),(.39,0),(1,1.27))]
            hub = side('hub',x-r,x+r,0,r*2)
            a,b = band(-1),band(1)
            self.face(a,hub,(0,0,-1))
            self.face(b,hub,(0,0,1))
            for i in range(len(a)-1):
                self.quad(a[i],b[i],b[i+1],a[i+1],'rubber',(0,-1,0))


def vestibule(m, x):
    def plate(z,w,lo,hi,mat):
        m.quad((x-w,lo,z),(x+w,lo,z),(x+w,hi,z),(x-w,hi,z),mat,(0,0,1))

    # World y=.411 on the transit loop, exactly .344 above the model pivot.
    plate(.2865,.648,.344,2.694,'aisle')
    m.box(x,.2915,.8755,1.296,.105,1.178,'coal',top='deck')
    m.box(x,.3495,1.436,1.231,.02,.076,'white')
    m.box(x,2.689,1.27,1.188,.085,.289,'white')
    m.quad((x-.648,2.694,.285),(x+.648,2.694,.285),
           (x+.648,2.694,1.446),(x-.648,2.694,1.446),'rim',(0,-1,0))
    for s in sides:
        u = x+s*.624
        m.box(u,1.519,.875,.048,2.35,1.179,'wall',facing='post')
        m.box(x+s*.581,1.611,.654,.051,1.97,.051,'orange')
        m.box(u,1.544,1.477,.023,2.196,.029,'post',facing='white')


def leaf():
    m = Model('leaf')
    m.box(0,1.52,0,.641,2.347,.046,'coal',facing='leaf')
    for (a,z),(b,w) in zip(((1.072,.023),(1.083,.032),(1.151,.032)),
                            ((1.083,.032),(1.151,.032),(1.162,.023))):
        m.quad((-.306,a,z),(.306,a,z),(.306,b,w),(-.306,b,w),'rim',(0,0,1))
    m.finish(24)


def fixed_doors(m, z):
    for x in doors:
        for s in sides:
            u = x+s*.321
            m.quad((u-.3205,.3465,z),(u+.3205,.3465,z),
                   (u+.3205,2.6935,z),(u-.3205,2.6935,z),'leaf',(0,0,1))


def saloon(stopping=False, distant=False):
    m = Model('bus-low' if distant else 'shuttle' if stopping else 'bus')
    if distant:
        m.hull([(-5.9,1.302,.418,3.13), (5.334,1.406,.418,3.153),
                (5.9335,1.181,.539,2.982,.317)],buswall,busroof,bustail,busfront,(.115,.225))
        fixed_doors(m,1.414)
        m.far_tyres(bus)
        m.finish(99)
        return

    half = 1.414
    m.hull([(-5.9,1.148,.322,3.041),(-5.718,1.337,.276,3.087),
            (-5.427,half,.246,3.125),(5.274,half,.246,3.125),
            (5.696,1.339,.293,3.093,.24),(5.9335,1.182,.398,2.998,.315)],
           buswall,busroof,bustail,busfront,(.1,.4315),2)
    m.skirt(-5.427,5.274,half,1.421*.767,.346,2.6935,bus,buswall,stopping)
    m.box(-.05,.267 if not stopping else .221,0,10.893,.142 if not stopping else .234,2*1.421*.767,'coal')
    if stopping:
        for x in doors:
            vestibule(m,x)
    else:
        fixed_doors(m,1.424)
    # Recessed heat-exchanger crown with a raked forward fairing.
    m.hull([(-4.232,.835,3.078,3.269),(-3.931,.935,3.078,3.341),
            (2.223,.935,3.078,3.341),(2.641,.825,3.078,3.262,.207)],
           'steel',busroof,'coal','steel',(.038,.109))
    for s in sides:
        m.box(5.197,2.468,1.507*s,.393,.207,.218,'steel',facing='visor',top='ivory')
        m.box(5.272,2.398,1.411*s,.108,.187,.093,'coal')
        m.quad((-5.879,.51,1.03*s),(-5.879,.569,1.03*s),
               (-5.879,.569,1.195*s),(-5.879,.51,1.195*s),'brake',(-1,0,0))
        m.quad((5.074,2.402,1.617*s),(5.322,2.402,1.617*s),
               (5.322,2.45,1.617*s),(5.074,2.45,1.617*s),'marker',(0,0,s))
    m.finish(614 if stopping else 390)


def axle():
    m = Model('axle')
    for s in sides:
        def ring(z):
            return [(cos(j*pi/6),sin(j*pi/6),s*z) for j in range(12)]
        a,b = ring(.767),ring(1)
        m.face(a,'rubber',(0,0,-s))
        m.face(b,side('hub',-1,1,-1,1),(0,0,s))
        for i in range(12):
            j = (i+1)%12
            # Four consecutive facets share one tread repeat. Preserve
            # the rolling direction through every change of dominant axis.
            def tread(p):
                q=0 if abs(p[0]-a[i][0])+abs(p[1]-a[i][1])<.001 else 1
                return (abs(p[2])-.767)/.233, (i%4+q)/4
            m.quad(a[i],b[i],b[j],a[j],('tread',tread),(cos((i+.5)*pi/6),sin((i+.5)*pi/6),0))
    m.finish(88)


def tow(distant=False):
    m = Model('tractor-low' if distant else 'tractor')
    if distant:
        m.hull([(-.476,1.176,1.051,2.741),(2.419,1.096,1.051,2.73,.458)],
               cabwall,cabroof,'backplate',cabfront,(.089,.19))
        m.box(-.035,.773,0,4.779,.688,2.323,'coal',facing=running,top=cabroof)
        m.box(-2.47,.727,0,.552,.242,.384,'steel')
        m.far_tyres(tractor)
        m.finish(99)
        return
    # Independent aft power pack and forward raked cab over a common spine.
    # The aft shoulder extends behind the rear rail mounts even on the
    # short-wheelbase baggage tug, where the board itself stays full size.
    m.hull([(-.476,1.132,1.054,2.674),(-.177,1.202,1.051,2.745),
            (2.081,1.2,1.051,2.745,.474),(2.419,1.035,1.057,2.611,.448)],
           cabwall,cabroof,'backplate',cabfront,(.04,.204))
    m.skirt(-2.382,2.304,1.18,1.197*.767,.433,1.072,tractor,running,chassis=True)
    m.box(-.012,.7195,0,4.631,.76,2*1.197*.767,'coal',facing='shadow')
    m.box(-1.413,1.1235,0,1.938,.167,2.324,'steel',facing=running,top=cabroof)
    m.box(-2.481,.727,0,.53,.242,.384,'rim')
    m.box(-2.398,.773,0,.043,.69,2.361,'rail')
    m.hull([(2.304,1.18,.359,1.1),(2.344,1.113,.445,1.057,-.075)],
           'steel','steel','steel',bumper,(.072,.027))
    for s in sides:
        # Swept cooling fairings incorporate the cab's marker lamps.
        profile=[(-.049,2.732),(.087,2.881),(.974,2.9045),
                 (1.108,2.856),(1.237,2.732)]
        a,b=[[(x,y,s*z) for x,y in profile] for z in (.626,.932)]
        m.face(a,'steel',(0,0,-s))
        m.face(b,'visor',(0,0,s))
        for i,key in enumerate(('steel','ivory','marker','steel')):
            m.quad(a[i],a[i+1],b[i+1],b[i],key,(0,1,0))
        m.quad((-2.424,.627,.744*s),(-2.424,.71,.744*s),
               (-2.424,.71,1.018*s),(-2.424,.627,1.018*s),'brake',(-1,0,0))
    m.finish(300)


def cargo(distant=False):
    m = Model('trailer-low' if distant else 'trailer')
    if distant:
        m.hull([(-3.661,1.246,.965,3.226),(3.661,1.246,.965,3.226)],
               side('trailer',-3.665,3.665,.385,3.249),roof('top',-3.665,3.665,1.297),
               vanend,vanend,(.092,.28))
    else:
        m.hull([(-3.661,1.16,1.012,3.106),(-3.435,1.297,.965,3.249),
                (0,1.297,.965,3.249),(3.435,1.297,.965,3.249),(3.661,1.16,1.012,3.106)],
               vanwall,vanroof,vanend,vanend,(.117,.276))
    m.box(.17975,.718,0,8.6115,.231,.319,'steel')
    if distant:
        m.box(0,.685,0,7.553,.597,2.433,'coal',facing='rail')
        m.far_tyres(trailer)
        m.finish(99)
        return
    m.box(0,.8235,0,7.559,.295,1.886,'coal',facing='spine')
    m.box(0,.537,0,7.259,.304,2*1.251*.767,'coal')
    m.box(0,.942,0,7.559,.091,2.517,'steel',facing='support')
    for s in sides:
        m.quad((-3.78,.811,.742*s),(-3.78,.811,1.048*s),
               (-3.78,.928,1.048*s),(-3.78,.928,.742*s),'brake',(-1,0,0))
        m.quad((-1.919,.509,1.042*s),(1.877,.509,1.042*s),(1.877,.917,1.042*s),(-1.919,.917,1.042*s),'rail',(0,0,s))
        for x in (-2.732,2.664):
            m.face([(x+u,y,1.252*s) for u,y in ((-.665,.554),(-.513,.554),(-.363,.898),
                (.363,.898),(.513,.554),(.665,.554),(.631,.951),(-.631,.951))],'steel',(0,0,s))
    m.finish(168)


def profile(m, outline, left, right, walls, trim, mirrored=False):
    """Two outer plates and a returned edge, extruded across the road."""
    a=[(x,y,left) for x,y in outline]
    b=[(x,y,right) for x,y in outline]
    sign=1 if right>left else -1
    m.face(a,'coal' if mirrored else walls,(0,0,-sign))
    m.face(b,walls,(0,0,sign))
    # Outward vectors for the clockwise outline, including concave cutouts.
    for i,(x,y) in enumerate(outline):
        j=(i+1)%len(a)
        u,v=outline[j]
        mat=trim[i] if isinstance(trim,list) else trim
        m.quad(a[i],a[j],b[j],b[i],mat,(y-v,u-x,0))


def coupling(m):
    # The tongue is bolted through the trailer crossmember. Its kingpin
    # sits between two swept cheek plates which return into the motor.
    m.box(-.074,.206,0,.31,.083,.119,'steel',facing='support')
    for s in sides:
        rail=[(.022,.166,.041*s),(.022,.166,.116*s),
              (.382,.153,.276*s),(.382,.153,.143*s)]
        top=[(x,y+(.102 if x<.1 else .147),z) for x,y,z in rail]
        m.face(rail,'coal',(0,-1,0))
        m.face(top,'orange',(0,1,0))
        for i,(dx,dz,key) in enumerate(((-1,0,'steel'),(0,s,'support'),
                                       (1,0,'coal'),(0,-s,'steel'))):
            j=(i+1)%4
            m.quad(rail[i],top[i],top[j],rail[j],key,(dx,0,dz))
    # Retaining pin and upper collar, both visible through the air gap.
    def pin(r,h):
        return [(.084+r*cos(i*pi/4),h,r*sin(i*pi/4)) for i in range(8)]
    a,b,c=pin(.073,.143),pin(.073,.275),pin(.086,.301)
    m.face(a,'steel',(0,-1,0))
    for i in range(8):
        j=(i+1)%8
        n=(cos((i+.5)*pi/4),0,sin((i+.5)*pi/4))
        m.quad(a[i],b[i],b[j],a[j],'rim',n)
        m.quad(b[i],c[i],c[j],b[j],'orange',n)
    m.face(c,'clamp',(0,1,0))


def tractive_shell(m):
    """Continuous engine casing. Its final section rolls into the
    recessed optical port, so there is no separate head or neck joint."""
    section=[(-.41,-1),(.41,-1),(.82,-.73),(1,-.28),(1,.29),(.82,.762),
             (.405,1),(-.405,1),(-.82,.762),(-1,.29),(-1,-.28),(-.82,-.73)]
    def station(x,lo,hi,width,rake=0):
        return [(x-rake*b,lo+(hi-lo)*(.5+.5*b),width*a) for a,b in section]
    rows=[station(.229,.335,.535,.203,.008),
          station(.331,.289,.753,.321,-.032),
          station(.558,.249,.913,.391,-.039),
          station(.863,.256,1.058,.443,-.028),
          station(1.123,.291,1.083,.461,.005),
          station(1.282,.339,1.038,.435,.038),
          station(1.401,.413,.959,.375,.060)]
    m.face(rows[0],'visor',(-1,0,0))
    for a,b in zip(rows,rows[1:]):
        for i,(z,y) in enumerate(section):
            j=(i+1)%12
            u,v=section[j]
            paint=cartroof if i in (5,6,7) else 'coal' if i in (0,1,11) else cartwall
            m.quad(a[i],a[j],b[j],b[i],paint,(0,v+y,u+z))
    # An overhanging brow casts a real shadow over the port. The optical
    # glass rises from its socket, still behind the leading gasket.
    def eye(radius,dx):
        return [(1.401+dx-.22*radius*b,.686+radius*b,radius*a)
                for a,b in [(cos((i-3.5)*pi/6),sin((i-3.5)*pi/6)) for i in range(12)]]
    stages=[station(1.462,.464,.910,.329,.041),
            station(1.356,.482,.890,.313,.045),
            eye(.183,-.041),eye(.159,-.014),eye(.138,-.022)]
    a=rows[-1]
    for layer,b in enumerate(stages):
        for i in range(12):
            j=(i+1)%12
            if layer==0:
                mat='ivory' if i in (4,5,6,7,8) else 'steel'
            elif layer==1:
                mat='coal'
            else:
                mat=glass
            m.quad(a[i],a[j],b[j],b[i],mat,(1,.22,0))
        a=b
    for i in range(12):
        m.face([a[i],a[(i+1)%12],(1.41,.686,0)],glass,(1,.22,0))


def drive(m):
    # A cutaway drive cradle exposes the wheel axles, with daylight
    # visible beneath its raised centre. Guards clear the swept tyre.
    radiator=('intake',lambda q: ((.351-q[1])/.212,.5+q[2]/.797))
    profile(m,[(.254,.14),(.278,.312),(.473,.384),(1.224,.397),
               (1.296,.445),(1.425,.445),(1.472,.351),(1.449,.139),
               (1.034,.139),(.943,.233),(.754,.233),(.679,.139)],
            -.519*.767,.519*.767,'steel',
            ['coal','support','coal','coal','steel','support',radiator]+['coal']*5)
    for s in sides:
        # The narrow shield hangs down between the fore and aft guards.
        profile(m,[(.716,.361),(.778,.474),(.92,.474),(.989,.364),
                   (.954,.256),(.754,.256)],s*.39,s*.452,
                'visor',['steel','coal','steel','steel','coal','steel'],True)
    for x,_,_ in courier[:2]:
        hood=[(-.247,.218),(-.218,.357),(-.119,.437),(.068,.451),(.199,.404),
              (.247,.287),(.245,.195),(.193,.209),(.15,.315),(.063,.372),
              (-.065,.372),(-.159,.315),(-.195,.232)]
        paint=side('guard',x-.247,x+.247,.195,.451)
        for s in sides:
            profile(m,[(x+u,y) for u,y in hood],s*.344,s*.555,paint,
                    ['steel','orange','orange','orange','ivory','steel']+['coal']*7,True)
    # One folding radio whisker with an amber tip. It is deliberately
    # offset from the optical centre line and swept away from the load.
    profile(m,[(.502,.785),(.526,.89),(.67,.947),(.731,.838)],
            -.263,-.157,'support',['steel','rim','steel','coal'])
    profile(m,[(.541,.799),(.397,1.122),(.428,1.149),(.712,.85)],
            -.244,-.186,'steel',['rim','marker','orange','coal'])
    profile(m,[(.391,1.106),(.366,1.169),(.415,1.197),(.459,1.135)],
            -.253,-.178,'marker','steel')


def little(distant=False):
    m=Model('courier-low' if distant else 'courier')
    if distant:
        # The same swept silhouette, sensor and physical axle stations
        # remain readable when the whole train is under sixty pixels.
        radiator=('intake',lambda q: ((.464-q[1])/.266,.5+q[2]/.774))
        profile(m,[(.23,.262),(.305,.641),(.666,.962),(.959,1.083),
                   (1.211,1.03),(1.356,.91),(1.456,.464),(1.403,.198),
                   (1.029,.164),(.735,.221),(.381,.153)],-.387,.387,
                side('courier',.206,1.502,.146,1.106),
                ['steel','orange',cartroof,cartroof,'ivory','optics',
                 radiator,'coal','coal','coal','steel'])
        profile(m,[(.544,.772),(.366,1.169),(.415,1.197),(.734,.853)],
                -.249,-.172,'steel',['rim','marker','orange','coal'])
        m.box(-.8,.591,0,1.4,.81,1.035,'crate')
        m.box(.056,.213,0,.42,.109,.178,'steel',facing='support',top='orange')
        m.far_tyres(courier)
        m.finish(132)
        return
    tractive_shell(m)
    drive(m)
    coupling(m)
    # The original four-wheel, one-case trailer shares the draw call.
    m.box(-.844,.22,0,1.312,.163,2*.588*.767,'steel',facing='rail')
    m.box(-.844,.318,0,1.312,.039,1.11,'coal')
    m.hull([(-1.397,.483,.33,1.022),(-.218,.483,.33,1.022)],
           cratewall,'crate','crate','crate',(.032,.126))
    for x in (-1.158,-.48):
        m.box(x,.688,0,.079,.701,1.019,'coal',facing='support')
    for s in sides:
        m.box(-1.482,.343,.463*s,.034,.066,.123,'brake')
    m.finish(780)


def lineup():
    scene = bpy.context.scene
    preview = bpy.data.collections.new('00 • Service lineup')
    scene.collection.children.link(preview)
    scene.unit_settings.system = 'METRIC'
    scene.frame_start = 1
    scene.frame_end = 144
    scene.render.fps = 24
    for name, frame in (('Arrive',1),('Board',49),('Depart',131)):
        scene.timeline_markers.new(name, frame=frame)

    def copy(key, x, y, z):
        ob = parts[key].copy()
        ob.name = 'Studio • '+key
        preview.objects.link(ob)
        ob.location = point((x,y,z))
        return ob

    for key,x,z in (('bus',0,-4),('shuttle',0,0),('tractor',4.1,4),
                    ('trailer',-2.685,4),('courier',4.865,6.733)):
        copy(key,x,0,z)
        for u,r,w in axles[key]:
            wheel = copy('axle',x+u,r,z)
            wheel.scale = (r,w,r)
        if key=='shuttle':
            for u in doors:
                for s in sides:
                    leaf_obj = copy('leaf',u+s*.321,0,1.526)
                    for f,openness in ((1,0),(16,0),(49,1),(98,1),(131,0),(144,0)):
                        leaf_obj.location.x = u+s*(.321+.639*openness)
                        leaf_obj.keyframe_insert(data_path='location',index=0,frame=f)
    scene.frame_set(65)
    for ob in parts.values():
        ob.hide_set(True)
        ob.hide_render = True
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view = area.spaces.active
                view.shading.color_type = 'TEXTURE'
                view.overlay.show_overlays = False
                view.region_3d.view_distance = 21
                view.region_3d.view_location = point((0,1.39,1))
                view.region_3d.view_rotation = point((-14,-13,-17)).to_track_quat('-Z','Y')


def export():
    bpy.ops.object.select_all(action='DESELECT')
    for ob in bpy.data.collections[kit_name].objects:
        ob.hide_set(False)
        ob.hide_render = False
        ob.select_set(True)
        assert ob.matrix_world.is_identity
    assert len(bpy.context.selected_objects)==11
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
        export_cameras=False,export_lights=False,export_animations=False)


if __name__=='__main__':
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.preferences.filepaths.save_version = 0
        enamel = material(Path(sys.argv[1]))
        kit = bpy.data.collections.new(kit_name)
        bpy.context.scene.collection.children.link(kit)
        saloon()
        saloon(stopping=True)
        tow()
        cargo()
        little()
        leaf()
        axle()
        saloon(distant=True)
        tow(distant=True)
        cargo(distant=True)
        little(distant=True)
        lineup()
        bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    export()
