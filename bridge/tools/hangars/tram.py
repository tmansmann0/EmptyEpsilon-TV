"""The interchange line, two carsheds and a four-car shuttle.
python3 tools/hangars/tram_texture.py /tmp/metro
blender -b -P tools/hangars/tram.py -- /tmp/metro --publish
Open the packed file to see the train arrive, release its double doors
and depart. The two service platforms are 72 m long. All coordinates
in this script use metres, with the rail datum at Y zero.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio,Part,Matrix,Vector,bpy,xyz,C,cos,sin,pi,S

DARK,SLATE,BLACK,BONE,EDGE,TEAL,AMBER,OXIDE,ICE,GOLD,GRAY,STEEL=range(12)
SIDE,END,DOOR,NOSE,STRIPE,ARROWS=range(12,18)
ROOF,CAB,GEAR,WHEEL,FOLD,AWNING,PAVING,TRACK,WALL,PIER,LIFT,ROOM,VENT,CEILING,BEAM=range(18,33)
# All route-specific paint fits in the top eighth. The player offsets
# that island by a whole row for the blue and teal route assignments.
CHARTS=[
    (4,4,794,249),(809,4,983,249),(995,4,1080,249),(1094,4,1378,248),
    (1392,4,2043,98),(1396,118,2040,242),
    (5,773,1230,1084),(1246,776,1588,1085),(1604,784,1884,1081),
    (1898,778,2042,922),(1904,939,2034,1080),(7,1101,1014,1341),
    (1033,1102,2037,1335),(5,1363,2043,1577),(8,1599,590,1837),
    (611,1598,844,2038),(863,1600,1150,2038),(1169,1601,1522,1953),
    (1540,1599,2040,1846),(8,1857,593,2038),(1170,1975,2041,2042)]
BACK=C.inverted()
HEIGHT=18.77


class Cabin(Part):
    def build(self):
        super().build()
        data=self.studio.objects[self.rig][-1].data
        coords=data.uv_layers.active.data
        for face in data.polygons:
            n=BACK @ face.normal
            k=max(range(3),key=lambda i:abs(n[i]))
            a,v=[(2,1),(0,2),(0,1)][k]
            points=[self.verts[j] for j in face.vertices]
            def interval(i):
                x=min(p[i] for p in points)
                return x,max(.0001,max(p[i] for p in points)-x)
            xa,w=interval(a)
            xv,d=interval(v)
            tile=self.tiles[face.index]
            if tile<12:
                u0,v0=1544+tile%6*85,1868+tile//6*54
                u1,v1=u0+61,v0+29
            else:u0,v0,u1,v1=CHARTS[tile-12]
            if tile==PAVING and xv<0:v0,v1=v1,v0
            for j in face.loop_indices:
                q=self.verts[data.loops[j].vertex_index]
                x=u0+(u1-u0)*(q[a]-xa)/w
                y=v1-(v1-v0)*(q[v]-xv)/d
                coords[j].uv=(x/2048,1-y/2048)
        data.update()


def part(b,name,group):
    p=Cabin(b,name,group,0,1)
    b.parts.append(p)
    return p


def coach(b,near):
    p=part(b,'Interchange | '+('carriages' if near else 'distant train'),'Coach' if near else 'LightCoach')
    def flat(tile):return lambda i,j:tile if j<0 else DARK
    for car in range(4):
        x=(car-1.5)*15.3
        # The deck, jambs and overdoor casing enclose an empty cross-aisle.
        if near:
            p.hull(lambda i,j:GEAR if i in (2,6) else SLATE,
                   (x-6.811,.725,0,.321,1.525,.093,.134),
                   (x+6.811,.725,0,.321,1.525,.093,.134))
            p.hull(lambda i,j:ROOF if i==0 else BONE if i in (1,7) else SLATE,
                   (x-6.831,3.641,0,.327,1.631,.289,.073),
                   (x+6.831,3.641,0,.327,1.631,.289,.073))
            p.box(lambda i,j:ROOF if i==2 and j==0 else STEEL,x,4.101,0,7.091,.266,1.438)
            p.box(flat(GEAR),x,.469,0,12.376,.378,2.215)
            for d in S:
                p.box(flat(DARK),x+4.48*d,.588,0,2.515,.582,2.398)
                for s in S:
                    z=s*1.527
                    p.box(AMBER,x+4.52*d,1.018,z,1.616,.055,.206)
                    p.box(GOLD,x+4.52*d,3.262,z,1.534,.078,.191)
                p.panel(GEAR,x+4.52*d,1.048,0,1.526,2.996,'y')
                p.panel(CEILING,x+4.52*d,3.303,0,1.528,2.923,'y')
                p.panel(ROOM,x+5.318*d,2.193,0,2.849,2.223,'x')
                p.panel(ROOM,x+3.742*d,2.193,0,2.849,2.223,'x')
            p.box(TEAL,x,2.188,0,7.47,2.338,2.858)
        else:
            p.box(flat(GEAR),x,.683,0,13.601,.726,3.042)
            p.box(lambda i,j:ROOF if i==2 and j==0 else BONE,x,3.653,0,13.618,.681,3.236)
        for s in S:
            z=1.639*s
            if near:
                # The two sliding leaves pass behind the window band.
                p.box(flat(SIDE),x,2.184,z,7.486,2.321,.114)
                p.box(ICE,x,3.5,1.649*s,10.738,.054,.036)
                for d in S:
                    p.box(flat(END),x+6.086*d,2.184,z,1.583,2.321,.114)
                p.panel(BEAM,x,.759,s*1.539,7.606,.309)
            else:
                p.panel(SIDE,x,2.189,z,7.486,2.315)
                for d in S:p.panel(END,x+6.086*d,2.189,z,1.583,2.315)
        if car!=3:
            p.box(flat(FOLD),x+7.65,2.328,0,1.697,2.879,2.742)
        if car not in (0,3):continue
        face=-1 if car==0 else 1
        p.hull(lambda i,j: NOSE if i in (2,6) else STRIPE if j<0 else SLATE,
               (x+6.754*face,1.358,0,.921,1.633,.231,.385),
               (x+9.616*face,1.426,0,.719,1.416,.179,.282),
               (x+10.38*face,1.257,0,.334,1.261,.113))
        p.hull(lambda i,j: CAB if i in (0,2,6) else DARK,
               (x+6.772*face,2.912,0,.896,1.605,.305,.11),
               (x+7.947*face,2.879,0,.773,1.581,.212,.096),
               (x+9.731*face,2.111,0,.129,1.362,.092,.055))
        for side in S:
            p.box(ICE,x+10.384*face,1.346,side*.837,.097,.187,.622)
            if near:
                p.tube(BONE,(x+6.788*face,3.789,side*1.265),
                       (x+9.659*face,2.208,side*1.263),.107,.084,n=5)
                p.box(AMBER,x+10.346*face,1.071,side*.872,.108,.09,.438)


def moving(b):
    door=part(b,'Double entrance | sliding leaf','Door')
    # Opposing rubber seams meet at the centre of the closed entrance.
    door.panel(DOOR,0,0,0,.764,2.235)
    wheel=part(b,'Running gear | raised outer wheel','Wheel')
    wheel.lathe(lambda i,j:WHEEL if j<0 else STEEL,0,0,0,[(-.125,.315),(.125,.315)],'z',12)


def platform(b,near):
    p=part(b,'Raised stop | '+('concourse' if near else 'distant shelter'),'Platform' if near else 'LightPlatform')
    for s in S:
        # The usable surface and the painted hazard nosing meet the
        # rolling floor exactly 1.046 m above the top of the guide rail.
        def beam(outer,top,lower,a,b,y1,y2,count):
            p.loft(lambda i,j:DARK if j<0 else [top,outer,lower,outer][i],
              [[(x,y2,s*a),(x,y2,s*b),(x,y1,s*b),(x,y1,s*a)]
               for x in [-36+72*u/count for u in range(count+1)]])
        beam(STRIPE,PAVING,GEAR,3.626,6.557,-.427,1.046,8 if near else 3)
        beam(STRIPE,AWNING,CEILING,2.196,6.643,4.868,5.413,8 if near else 3)
        for d in S:
            x=d*33.5
            p.box(lambda i,j:LIFT if j<0 else WALL,x,2.958,s*5.726,4.183,3.831,1.663)
            if near:
                p.box(GOLD,x,4.481,s*4.851,3.496,.104,.163)
                p.plate(lambda i,j:GEAR if j<0 else SLATE,
                    [(s*z,v) for z,v in ((3.78,1.046),(3.78,1.973),(4.141,2.22),
                        (4.971,2.476),(6.421,2.476),(6.421,1.046))],35.814*d,.221,'x')
                p.panel(ARROWS,35.634*d,3.528,s*5.72,1.532,.499,'x')
                p.box(AMBER,35.838*d,2.479,s*5.693,.231,.084,1.404)
        for j in range(-4,5,1 if near else 2):
            if near:
                p.panel(EDGE,j*7.51,2.948,s*6.298,.224,3.864)
                p.panel(STEEL,j*7.51,2.948,s*6.298,.31,3.864,'x')
                if not j%2:p.box(GOLD,j*7.51,4.433,s*6.29,3.674,.179,.312)
            else:
                p.panel(EDGE,j*7.51,2.949,s*6.296,.298,3.916)
        if near:
            p.panel(ICE,0,.239,s*6.59,70,.077)
            p.box(EDGE,0,1.906,s*6.494,71,.144,.145)
            p.box(EDGE,0,1.535,s*6.492,70,.076,.084)
            for j in (-3,-1,1,3):
                p.box(lambda i,k:ARROWS if k<0 else SLATE,j*7.51,4.243,s*6.317,3.411,.731,.152)
                p.box(ICE,j*7.51,3.826,s*6.324,3.075,.057,.171)
            p.panel(ICE,0,4.766,s*4.714,61.3,.347,'y')


def supports(b,near):
    p=part(b,'Portal | '+('welded support' if near else 'distant support'),'Pier' if near else 'LightPier')
    h=HEIGHT
    for s in S:
        z=5.704*s
        p.box(lambda i,j:PIER if j<0 or i in (1,3) else SLATE,0,h*.489,z,2.197,h*.978,1.52)
        if near:
            p.box(EDGE,0,.694,z,2.66,1.388,1.71)
            p.panel(NOSE,0,h*.647,s*6.478,.782,h*.218)
            p.tube(STEEL,(0,h*.531,z),(0,h-2.34,s*1.058),.57,.675,n=5)
            for d in S:p.tube(DARK,(0,h*.575,z),(d*6.19,h-1.61,z*.584),.476,.517,n=4)
        else:
            for d in S:
                k=len(p.verts)
                p.verts.extend([(0,h*.563,z),(0,h*.603,z),
                    (d*6.19,h-1.199,z*.584),(d*6.19,h-1.998,z*.584)])
                p.faces.append((k,k+1,k+2,k+3))
                p.tiles.append(SLATE)
    p.box(lambda i,j:BEAM if i in (1,3) else SLATE,0,h-1.58,0,3.74,1.099,12.815)
    if near:
        p.box(EDGE,0,h-1.005,0,4.53,.46,12.41)
        p.box(GOLD,0,h-2.196,0,2.02,.13,7.128)


def guide(b):
    p=part(b,'Rail | laminated box girder','Track')
    # X=0..1 is stretched across one pier span, Y and Z remain metric.
    path=[(-3.529,-.005),(-.171,-.005),(.171,-.005),(3.529,-.005),
          (3.974,-.453),(3.974,-1.284),(3.47,-1.596),(-3.47,-1.596),(-3.974,-1.284),(-3.974,-.453)]
    p.loft(lambda i,j: TRACK if i in (0,2) else EDGE if i in (3,9) else BEAM if i in (4,8)
          else GEAR if i==6 else SLATE,[[(x,h,z) for z,h in path] for x in [0,1]],False)
    arch=part(b,'Platform | lower lift faces','Lift')
    for s in S:
        arch.box(lambda i,j:LIFT if j<0 else WALL,0,1.771,s*5.704,4.281,3.542,1.814)
        arch.panel(LIFT,0,1.691,s*6.638,3.467,3.381)
        arch.panel(ICE,0,3.49,s*6.639,2.413,.119)


def assembly(b):
    # Linked geometry in the editing scene and a single exported template
    # for each batch. Angular wheel motion follows true running distance.
    def copy(name,index):
        alias=name if index==0 else name+' %02d'%index
        if index:
            for src in b.objects[name]:
                ob=src.copy()
                b.context.objects.link(ob)
                ob.parent=b.control(alias)
        return alias
    for g in ('Coach','Platform'):b.pose(g,(0,HEIGHT,0))
    for g in ('LightCoach','LightPlatform','LightPier'):
        for mesh in b.objects[g]:
            mesh.hide_render=True
            mesh.hide_set(True)
    for i,s in enumerate(S):
        b.pose(copy('Pier',i),(s*33.5,0,0))
        b.pose(copy('Lift',i),(s*33.5,0,0))
    b.pose('Track',(-79,HEIGHT,0),scale=(158,1,1))
    doors=[]
    wheels=[]
    for j in range(4):
        for d in S:
            x=(j-1.5)*15.3+d*4.52
            for s in S:
                for u in S:doors.append((copy('Door',len(doors)),x,s,u))
                wheels.append((copy('Wheel',len(wheels)),x,s))
    def animate(t):
        def ease(a,b):
            f=min(1,max(0,(t-a)/(b-a)))
            return f*f*(3-2*f)
        delta=19.51*(ease(12,18)+ease(0,6)-1)
        leaf=.382+.782*(ease(6.46,7.28)-ease(10.75,11.57))
        b.pose('Coach',(delta,HEIGHT,1.85),key=True)
        for key,x,s,d in doors:
            b.pose(key,(delta+x+leaf*d,HEIGHT+2.183,1.85+1.547*s),key=True)
        for key,x,s in wheels:
            b.pose(key,(delta+x,HEIGHT+.31,1.85+1.27*s),key=True)
            ctrl=b.controls[key]
            ctrl.rotation_euler[1]=delta/.315
            ctrl.keyframe_insert('rotation_euler',frame=b.scene.frame_current)
    b.animate(18,animate,8.5,stride=4)
    for f,label in [(1,'Approach'),(145,'Stop at centre'),(176,'Release doors'),
                    (279,'Interlock'),(289,'Depart')]:
        b.scene.timeline_markers.new(label,frame=f)


def inspect(b):
    s=b.scene
    rig=bpy.data.collections.new('Inspection studio | render only')
    s.collection.children.link(rig)
    s.world=bpy.data.worlds.new('Station')
    s.world.color=(.152,.194,.252)
    s.render.engine='CYCLES'
    s.cycles.samples=24
    s.cycles.use_denoising=True
    s.cycles.max_bounces=2
    s.render.resolution_x,s.render.resolution_y=1504,846
    s.render.resolution_percentage=100
    s.render.threads_mode='FIXED'
    s.render.threads=5
    s.view_settings.view_transform='AgX'
    s.view_settings.look='AgX - Medium High Contrast'
    target=xyz((19,19.52,2.08))
    def place(o,p):
        rig.objects.link(o)
        o.location=xyz(p)
        o.rotation_euler=(target-o.location).to_track_quat('-Z','Y').to_euler()
        return o
    s.camera=place(bpy.data.objects.new('Concourse',bpy.data.cameras.new('Concourse')),(51,22.821,22.48))
    s.camera.data.lens=43
    for i,(p,pigment,span,power) in enumerate([((20,45,15),(1,.876,.691),19,9207),
           ((34,17,38),(.673,.832,1),19,7902),((4,40,-41),(.754,.893,1),25,22115)]):
        lamp=bpy.data.lights.new('Work light %d'%i,'AREA')
        lamp.color=pigment
        lamp.energy=power
        lamp.size=span
        place(bpy.data.objects.new(lamp.name,lamp),p)
    floor=bpy.data.meshes.new('Deck')
    floor.from_pydata([xyz((x,0,z)) for x,z in [(-250,-250),(-250,250),(250,250),(250,-250)]],[],[(0,1,2,3)])
    mat=bpy.data.materials.new('Concrete')
    mat.diffuse_color=(.043,.063,.087,1)
    floor.materials.append(mat)
    rig.objects.link(bpy.data.objects.new('Apron',floor))
    rig.hide_viewport=True
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        view=area.spaces.active
        view.shading.type='MATERIAL'
        view.overlay.show_overlays=False
        view.region_3d.view_rotation=s.camera.rotation_euler.to_quaternion()
        view.region_3d.view_distance=79
        view.region_3d.view_location=xyz((0,12,0))
    bpy.context.view_layer.update()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('tram',args[0],6.8)
    for near in [True,False]:
        coach(b,near)
        platform(b,near)
        supports(b,near)
    moving(b)
    guide(b)
    b.finish()
    assembly(b)
    inspect(b)
    if '--publish' in args:
        path=Path(__file__).resolve().parents[2]/'docs/hangars/ships/tram.blend'
        path.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    if '--preview' in args:b.preview(args[args.index('--preview')+1])
    if '--publish' in args:
        for name in ('LightCoach','LightPlatform','LightPier'):
            for mesh in b.objects[name]:
                mesh.hide_render=False
                mesh.hide_set(False)
        b.export()
