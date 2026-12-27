"""Three small port inspectors. One packed master, one shared shader.
python3 tools/hangars/inspector_texture.py /tmp/inspector
blender -b -t 2 -P tools/hangars/inspector.py -- /tmp/inspector --publish
The working aperture always points along local +Z. Angles in radians.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio,Part,Matrix,Vector,bpy,xyz,C,cos,sin,pi,S

JET,IRON,SLATE,NICKEL,BRASS,PARCHMENT,KHAKI,CLAY,GOLD,MARINE,CYAN,AMBER,PAPER,OXBLOOD=range(14)
JADE,HEAT,HUB,ARC,BENCH,KNURL,NOSE,WING,GRILLE,CAN,FRONT=range(14,25)
CHARTS=[
    (5,4,329,328),(337,7,591,261),(600,19,792,211),(801,8,1015,222),
    (339,272,1018,326),(604,228,1015,262),
    (5,337,396,572),(406,337,748,572),(759,337,1018,572),
    (6,585,509,823),(520,584,1017,825)]
BACK=C.inverted()
SIDES=((-1,'Left'),(1,'Right'))


class Skin(Part):
    def build(self):
        super().build()
        data=self.studio.objects[self.rig][-1].data
        uv=data.uv_layers.active.data
        for f in data.polygons:
            n=BACK @ f.normal
            k=max(range(3),key=lambda i:abs(n[i]))
            a,b=[(2,1),(0,2),(0,1)][k]
            points=[self.verts[j] for j in f.vertices]
            def extent(i):
                low=min(p[i] for p in points)
                return low,max(.00001,max(p[i] for p in points)-low)
            x,w=extent(a)
            y,h=extent(b)
            tile=self.tiles[f.index]
            if tile<14:
                # Sample different parts of the same paint, avoiding
                # identical specks on consecutive panels.
                rng=self.studio.rng.random
                u0,v0=tile*73+6+rng()*11,844+rng()*42
                u1,v1=u0+47,v0+119
            else:u0,v0,u1,v1=CHARTS[tile-14]
            for loop in f.loop_indices:
                i=data.loops[loop].vertex_index
                q=self.verts[i]
                s,t=(q[a]-x)/w,(q[b]-y)/h
                # Cylinder sleeves use contiguous wraparound UVs.
                if tile==CAN:
                    first=min(f.vertices)
                    first=first-first%12
                    corner=(i-first)%12
                    if corner==0 and 11 in [(j-first)%12 for j in f.vertices]:corner=12
                    s=corner/12
                uv[loop].uv=((u0+s*(u1-u0))/1024,1-(v1-t*(v1-v0))/1024)
        data.update()


def part(b,name,rig):
    p=Skin(b,name,rig,0,1)
    b.parts.append(p)
    return p


def bands(*tiles):
    return lambda i,j:tiles[0] if j==-1 else tiles[-1] if j==-2 else tiles[j]


def cap(side,face,back=None):
    return lambda i,j:face if j==-2 else back if j==-1 and back is not None else side


def collar(p,colour,states,n=8):
    """Oval pressure sections taper to a flat-machined end plate."""
    path=[]
    for z,x,y,w,h in states:
        ring=[]
        for j in range(n):
            a=(j+.5)*2*pi/n
            u,v=cos(a),sin(a)
            ring.append((x+w*u*abs(u)**(-.32),y+h*v*abs(v)**(-.32),z))
        path.append(ring)
    p.loft(colour,path)


def strap(p,col,states):
    # Sweep a rectangular bent armour strip through X,Y,Z stations.
    p.loft(col,[[(x+s*w,y+k*h,z) for s,k in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                for x,y,z,w,h in states])


def surveyor(b):
    # A surplus ship's compass on a narrow asymmetric lifting frame.
    p=part(b,'Pilgrim | pressure bell','Lens')
    collar(p,lambda i,j:FRONT if j==-2 else GRILLE if j==-1 else
           [SLATE,IRON,KHAKI,PARCHMENT,IRON][j],
           [(-.409,-.047,.026,.188,.15),(-.346,-.052,.026,.315,.234),
            (-.206,-.046,-.003,.447,.345),(.023,-.049,-.002,.469,.362),
            (.129,-.075,.012,.424,.343),(.188,-.05,.004,.367,.276)],12)
    p.hull(lambda i,j:NOSE if j==-2 else CLAY if j==1 else KHAKI,
           (-.154,-.259,-.035,.107,.264,.063),(.134,-.273,-.017,.093,.23,.049),
           (.192,-.263,-.016,.064,.194,.033),axis='z')
    p.tube(IRON,(-.372,.044,-.085),(-.603,.044,-.085),.089,.066,8)
    p.tube(NICKEL,(.279,-.027,-.115),(.506,-.027,-.115),.101,.073,8)
    p.tube(BRASS,(.282,.09,-.087),(.49,.08,-.111),.035,.029,6)
    # A brass pressure feed crosses above the freely rocking nacelle.
    p.tube(BRASS,(.306,.124,-.076),(.413,.246,-.092),.019,n=6)
    p.tube(BRASS,(.409,.245,-.092),(.601,.248,-.1),.017,n=6)
    p.tube(IRON,(.594,.248,-.1),(.593,.164,-.113),.021,n=6)
    p.plate(cap(SLATE,BENCH),[(-.237,-.284),(.106,-.284),(.106,-.237),(-.237,-.237)],.199,.018)
    # A gently bowed shade also acts as a mechanical eyelid.
    brow=part(b,'Pilgrim | hinged sun visor','LensCollet')
    strap(brow,lambda i,j:NOSE if i==2 else CLAY if j==-2 else KHAKI,
          [(-.024,.011,-.083,.26,.043),(-.006,.029,.06,.302,.033),
           (.016,.006,.199,.247,.021)])
    brow.box(IRON,.017,-.009,.199,.479,.021,.026)
    eye=part(b,'Pilgrim | gimbal','LensEye')
    eye.lathe(bands(IRON,BRASS,SLATE,JET,JET),0,0,0,
              [(.037,.199),(.201,.226),(.267,.223),(.322,.21),(.338,.184)],n=20)
    iris=part(b,'Pilgrim | sea glass iris','LensIris')
    iris.lathe(cap(JET,JADE),0,0,0,[(.325,.171),(.340,.164)],n=20)
    # One asymmetrical ear, one bellows-driven trim unit. Both can
    # pivot independently. The long aerial belongs to the ear.
    ear=part(b,'Pilgrim | port sounder','LensLeft')
    ear.lathe(cap(IRON,HUB),0,0,0,[(-.064,.109),(.033,.119)],'x',12)
    ear.plate(lambda i,j:WING if j==-2 else SLATE,
        [(-.095,-.152),(.058,-.182),(.089,.021),(.06,.288),
         (-.064,.326),(-.127,.282),(-.125,.052)],.018,.123)
    ear.tube(BRASS,(-.048,.301,0),(-.106,.455,-.043),.014,.008,5)
    ear.tube(AMBER,(-.106,.455,-.043),(-.119,.489,-.051),.012,n=5)
    ear.lathe(cap(IRON,HUB),-.019,.153,0,[(.063,.074),(.099,.065)],n=10)
    ear.panel(GRILLE,-.022,-.077,.081,.109,.091)
    pod=part(b,'Pilgrim | starboard trim jet','LensRight')
    pod.lathe(bands(BRASS,IRON,CAN,IRON,KHAKI,HUB),0,0,0,
              [(-.303,.096),(-.252,.131),(-.197,.152),(.158,.161),
               (.203,.144),(.238,.098)],'y',12)
    pod.lathe(cap(SLATE,ARC),0,0,0,[(-.297,.09),(-.313,.084)],'y',10)
    pod.lathe(cap(IRON,HUB),0,-.036,0,[(.128,.082),(.169,.073)],n=10)


def gate(b):
    # The tall asymmetric vane and arched probes carry the silhouette.
    # No solid bars across the two clear optical paths.
    body=part(b,'Kestrel | split-pressure keel','Fork')
    body.hull(lambda i,j:WING if j==-2 else GRILLE if j==-1 else
              [SLATE,GOLD,IRON,GOLD][j],
              (-.374,.107,0,.088,.263,.045),(-.278,.089,0,.149,.351,.067),
              (-.107,.078,0,.158,.395,.085),(.062,.061,0,.133,.371,.062),
              (.18,.047,0,.083,.313,.034),axis='z')
    body.hull(cap(JET,BENCH),(.041,.011,0,.128,.354,.078),
            (.166,.002,0,.113,.328,.066),(.198,0,0,.086,.277,.029),axis='z')
    body.hull(cap(SLATE,GRILLE),(-.171,-.088,0,.089,.296,.046),
              (.094,-.093,0,.083,.233,.043),(.158,-.114,0,.056,.176,.028),axis='z')
    # Raked tail fin with a hinged secondary receiver on just one side.
    body.plate(lambda i,j:NOSE if j<0 else BRASS,
          [(-.365,.116),(-.235,.371),(-.158,.386),(.032,.157)],.189,.067,'x')
    body.tube(IRON,(.189,.343,-.19),(.187,.453,-.132),.017,.009,n=5)
    body.tube(CLAY,(-.249,.14,-.211),(-.352,.386,-.261),.024,.016,n=5)
    for s,key in SIDES:
        body.lathe(cap(IRON,HUB),s*.198,.081,0,[(-.337,.103),(-.43,.084)],n=8)
        # Stationary pedestal and 82 mm axle. The shaft projects into
        # a 108 mm recessed socket, flush behind the rotating cap.
        body.lathe(bands(IRON,BRASS,SLATE,JET,JET),0,.078,-.055,
                   [(.336*s,.075),(.402*s,.087),(.431*s,.068),(.437*s,.041),
                    (.474*s,.041)],'x',8)
        jaw=part(b,'Kestrel | caliper '+key,'Fork'+key)
        # A single fixed X axis keeps the changing arm pitch out of
        # the wing. Only the pickup at its distal end steers laterally.
        jaw.lathe(bands(IRON,BRASS,GOLD,SLATE,HUB),0,0,0,
                  [(-.080*s,.054),(-.098*s,.054),(-.098*s,.114),
                   (.081*s,.114),(.101*s,.093)],'x',8)
        collar(jaw,lambda i,j:SLATE if j==-2 else WING if j==2 and i==(7 if s>0 else 3)
               else GRILLE if j==1 and i==(0 if s>0 else 2) else [IRON,GOLD,KHAKI,IRON][j],
               [(.062,.005*s,0,.081,.09),(.143,.059*s,-.053,.093,.114),
                (.234,.09*s,-.156,.097,.096),(.314,.058*s,-.283,.082,.086),
                (.356,.006*s,-.362,.064,.062)])
        pulse=part(b,'Kestrel | pickup '+key,'Pulse'+key)
        pulse.tube(BRASS,(0,0,-.024),(0,0,.074),.029,n=6)
        pulse.hull(cap(SLATE,HEAT),(.06,0,0,.057,.064,.023),
                    (.154,0,-s*.013,.051,.049,.026),axis='z')
    optic=part(b,'Kestrel | telescoping field glass','ForkEye')
    optic.lathe(bands(IRON,BRASS,JET,IRON,JET),0,0,0,
         [(-.084,.093),(.146,.091),(.204,.118),(.274,.133),(.307,.112)],n=12)
    optic.box(KNURL,0,-.084,.118,.048,.016,.188)
    meter=part(b,'Kestrel | ember lens','ForkMeter')
    meter.lathe(cap(JET,HEAT),0,0,0,[(.294,.101),(.309,.096)],n=12)


def rescue(b):
    # Offset service head above a small chest-mounted soldering spindle.
    p=part(b,'Spar | floating service bench','Repair')
    p.hull(lambda i,j:FRONT if j==-2 else GRILLE if j==-1 else
           [IRON,MARINE,PARCHMENT][j],(-.407,-.016,0,.127,.229,.069),
           (-.239,-.034,.017,.184,.304,.094),(-.002,-.067,.016,.18,.303,.073),
           (.128,-.071,.018,.124,.282,.061),axis='z')
    p.tube(BRASS,(-.084,.039,-.061),(-.084,.246,-.061),.093,.072,8)
    p.hull(cap(IRON,GRILLE),(-.335,-.161,.043,.083,.244,.044),
           (.063,-.231,.054,.071,.169,.032),axis='z')
    p.lathe(bands(IRON,CAN,CLAY,HUB),.328,.017,-.213,
            [(-.162,.09),(-.084,.124),(.151,.123),(.179,.091)],'y',12)
    p.tube(IRON,(-.449,-.12,.056),(.449,-.12,.056),.07,n=6)
    head=part(b,'Spar | survey hood','RepairGaze')
    head.hull(lambda i,j:NOSE if j==-2 else GRILLE if j==-1 else
              [KHAKI,PARCHMENT,CLAY][j],(-.178,.029,0,.089,.174,.041),
              (-.088,.044,0,.124,.217,.067),(.112,.034,0,.134,.207,.046),
              (.15,.029,0,.11,.191,.039),axis='z')
    head.lathe(cap(IRON,JADE),-.037,.034,0,[(.133,.114),(.197,.116),(.214,.104)],n=14)
    head.panel(GRILLE,.118,.028,.152,.074,.099)
    head.tube(BRASS,(-.193,.09,-.079),(-.266,.198,-.112),.018,.011,5)
    head.tube(CLAY,(-.266,.198,-.112),(-.291,.236,-.137),.017,.012,5)
    head.box(KHAKI,-.032,.156,.177,.276,.024,.119)
    for s,key in SIDES:
        a=part(b,'Spar | shoulder '+key,'Upper'+key)
        a.lathe(bands(IRON,HUB),0,0,0,[(-.063,.085),(.063,.084)],'x',8)
        strap(a,lambda i,j:WING if i in (0,2) else GOLD if s<0 else KHAKI,
              [(0,0,.021,.066,.064),(0,0,.157,.066,.051),(0,0,.308,.037,.035)])
        a.tube(IRON,(0,-.063,.039),(0,-.049,.292),.018,n=5)
        f=part(b,'Spar | elbow '+key,'Lower'+key)
        f.lathe(bands(IRON,HUB),0,0,0,[(-.058,.064),(.062,.062)],'x',8)
        f.tube(NICKEL,(0,0,.006),(0,0,.329),.033,n=5)
        f.tube(MARINE if s>0 else CLAY,(0,0,.058),(0,0,.18),.057,.052,6)
        w=part(b,'Spar | wrist '+key,'Wrist'+key)
        w.lathe(bands(SLATE,BRASS,IRON),0,0,0,[(-.049,.053),(.037,.066),(.111,.043)],n=8)
        if s<0:
            w.tube(NICKEL,(0,0,.09),(0,0,.186),.03,.013,7)
            w.tube(CYAN,(0,0,.181),(0,0,.201),.014,.007,5)
            w.tube(BRASS,(.04,0,.023),(.046,0,.146),.013,n=4)
        else:
            for side,name in SIDES:
                claw=part(b,'Spar | resin claw '+name,'Shoe'+('A' if side<0 else 'B'))
                strap(claw,bands(BRASS,IRON),[(0,0,-.015,.023,.019),(.013*side,0,.075,.021,.015),
                     (-.014*side,0,.118,.015,.014)])
    jacket=part(b,'Spar | ferrule','RepairJacket')
    jacket.lathe(bands(IRON,BRASS,GRILLE),0,-.043,0,[(-.094,.091),(.197,.095),(.26,.085)],n=10)
    beam=part(b,'Spar | soldering optic','RepairEye')
    beam.lathe(bands(NICKEL,IRON,ARC),0,-.043,0,[(.024,.047),(.296,.064),(.357,.057)],n=10)
    jaws=part(b,'Spar | electrode carriers','RepairCollet')
    for s in S:jaws.box(BRASS,.061*s,0,.287,.017,.049,.058)


def choreograph(b,t):
    def place(name,x,p=(0,0,0),rotation=None,s=1):
        ctrl=b.controls[name]
        ctrl.location=xyz(Vector((x,0,0))+Vector(p))
        ctrl.empty_display_size=.04
        ctrl.scale=(s,1,s)
        ctrl.rotation_mode='QUATERNION'
        ctrl.rotation_quaternion=(C @ (rotation or Matrix.Identity(4)) @ BACK).to_quaternion()
        for prop in ('location','scale','rotation_quaternion'):
            ctrl.keyframe_insert(prop,frame=b.scene.frame_current)
    def turn(x=0,y=0,z=0):
        return Matrix.Rotation(y,4,'Y') @ Matrix.Rotation(x,4,'X') @ Matrix.Rotation(z,4,'Z')
    def xyzturn(x=0,z=0):
        return Matrix.Rotation(x,4,'X') @ Matrix.Rotation(z,4,'Z')
    a=max(0,min(1,t-1,7-t))
    a=a*a*(3-2*a)
    for i,name in enumerate(('Lens','Fork','Repair')):
        place(name,(i-1)*1.794)
    x=-1.794
    z=a*.128
    place('LensEye',x,(0,0,z))
    look=(1-a)*sin(1.23*t+1.12*sin(.86*t))
    place('LensIris',x,(.017*look,.009*(1-a)*cos(t*1.39),z))
    place('LensCollet',x,(0,.3,.131+.43*z),
          turn(x=.005+.073*sin(t*1.31)-.147*a+.08*max(0,cos(t*1.95))**28,z=-.07*look))
    place('LensLeft',x,(-.603,.044,-.085),turn(x=.231*sin(1.68*t)-.193*a))
    place('LensRight',x,(.593,-.027,-.115),turn(x=.145*sin(t)-.17*a,z=-.042+.031*cos(t*1.54)))
    place('ForkEye',0,(0,0,.24*a))
    place('ForkMeter',0,(.013*look,0,.24*a))
    for s,key in SIDES:
        rot=turn(.259-.603*a+.061*sin(2*t+s*.47))
        base=Vector((s*.557,.078,-.055))
        place('Fork'+key,0,base,rot)
        place('Pulse'+key,0,base+rot @ Vector((.006*s,-.362,.359)),rot @ turn(-.068+.11*sin(t*4+s),-s*(.319-.16*a)))
    x=1.794
    z=.353*a
    place('RepairJacket',x,(0,0,.49*z))
    place('RepairGaze',x,(-.084,.292,-.061),
          turn(-.032+.104*sin(1.576*t),.247*look+.063*sin(t*3.1),.107*cos(1.762*t)))
    place('RepairEye',x,(0,0,z))
    place('RepairCollet',x,(0,-.043,z),turn(z=.31*t+1.9*a))
    for s,key in SIDES:
        lift,beat=sin(3.1*t+s*.88),sin(2.67*t+s*1.47)
        p=Vector((.459*s,-.12,.056))
        upper=turn(.5-.24*a+.049*beat,s*(1.05-.32*a+.046*lift))
        place('Upper'+key,x,p,upper)
        p+=upper @ Vector((0,0,.318))
        lower=turn(-.42+.054*a*beat,s*(-1.26+.48*a+.109*a*lift))
        place('Lower'+key,x,p,lower)
        p+=lower @ Vector((0,0,.34))
        wrist=turn(-.105+.088*lift,s*(-.156-.091*a),.169*beat)
        place('Wrist'+key,x,p,wrist)
        if s>0:
            for j in S:
                shoe=turn(y=j*(.195-.23*a+.12*sin(5.59*t)))
                place('Shoe'+('A' if j<0 else 'B'),x,p+wrist @ Vector((j*.047,0,.083)),wrist @ shoe)


def showroom(b):
    scene=b.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=12
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=3
    scene.render.resolution_x=1488
    scene.render.resolution_y=557
    scene.render.resolution_percentage=100
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.world=bpy.data.worlds.new('Bay')
    scene.world.color=(.055,.089,.124)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    stage=bpy.data.collections.new('Inspection studio | render only')
    scene.collection.children.link(stage)
    target=xyz((0,0,.05))
    def at(obj,p):
        stage.objects.link(obj)
        obj.location=xyz(p)
        obj.rotation_euler=(target-obj.location).to_track_quat('-Z','Y').to_euler()
        return obj
    scene.camera=at(bpy.data.objects.new('Inspection',bpy.data.cameras.new('Inspection')),(.61,.91,7.67))
    scene.camera.data.lens=48
    for i,(pos,tint,w,energy) in enumerate([((3,4,4),(1,.889,.764),4,304),
              ((-4,2,3),(.573,.756,1),3,193),((0,3,-3),(.612,.84,1),4,441)]):
        lamp=bpy.data.lights.new('Ceiling %d'%i,'AREA')
        lamp.energy=energy
        lamp.color=tint
        lamp.size=w
        at(bpy.data.objects.new(lamp.name,lamp),pos)
    stage.hide_viewport=True
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        view=area.spaces.active
        view.shading.type='MATERIAL'
        view.overlay.show_overlays=False
        view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        view.region_3d.view_distance=5.93
        view.region_3d.view_location=target
    for f,title in [(1,'Approach'),(25,'Deploy'),(49,'Sample / repair'),(145,'Withdraw'),(169,'Return')]:
        scene.timeline_markers.new(title,frame=f)
    bpy.context.view_layer.update()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('inspector',args[0],.36)
    surveyor(b)
    gate(b)
    rescue(b)
    b.finish()
    b.animate(8,lambda t:choreograph(b,t),3.5,stride=2)
    showroom(b)
    if '--publish' in args:
        path=Path(__file__).resolve().parents[2]/'docs/hangars/ships/inspector.blend'
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
        # Deliver local pivot coordinates. The Blender viewport's row
        # arrangement and animation stay in the editable master.
        for node in b.controls.values():
            node.animation_data_clear()
            node.matrix_world=Matrix.Identity(4)
        bpy.context.view_layer.update()
        b.export()
