"""Battery transfer cabinet, gangway socket and propellant coupling.
Metres. Loaded from the negative X side, road centerline x=0.

From bridge/ with Blender 4.5, NumPy and Pillow:
python3 tools/hangars/salvager_texture.py /tmp/trim
blender -b -P tools/hangars/transfer-port.py -- /tmp/trim --publish
Optionally add --preview /tmp/station.png or --boarding. Both connectors
are kept in the same editable master and in the same one-material GLB.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import *

RADIUS=5.46/(22*pi)
DECK=.667
AXIS=DECK-RADIUS
TRAVEL=.245
LINK=.744
FIRST=.819
PITCH=.170
COUNT=31
TONGUE=7


def cabinet(b):
    # The plinth and the vault roof span the pocket, but the ribs stop
    # short of both the roller lane and the two sliding door pockets.
    foot=b.part('Anchored splash sill',bevel=.028,steps=2)
    shell=b.part('Vacuum receiver | inner tunnel',bevel=.022)
    cowl=b.part('Interlock canopy',bevel=.031,steps=2)
    cast=b.part('Shoulder castings',bevel=.029,steps=2)
    detail=b.part('Interlock trims, latches and rails',bevel=.007)
    lamp=b.part('Inspection lighting')
    status=b.part('Confirmation strips','Signal')
    foot.hull(RUBBER,(4.154,.166,0,.109,1.888,.049),(4.33,.161,0,.161,2.043,.068),
              (6.196,.161,0,.161,2.043,.068),(6.369,.172,0,.102,1.924,.081))
    foot.hull(SLATE,(4.094,.352,0,.143,1.834,.071),(4.221,.344,0,.141,2.018,.089),
             (6.296,.344,0,.141,2.012,.105),(6.371,.345,0,.133,1.933,.094))
    shell.box(TEAL,6.18,1.366,0,.207,1.943,3.297)
    shell.box(DARK,6.104,1.021,0,.078,.872,1.764)
    shell.box(VENT,6.066,1.014,0,.056,.641,1.221)
    shell.box(SLATE,5.031,1.773,0,2.419,.437,1.954)
    shell.box(STONE,5.281,2.126,0,1.952,.536,3.72)
    cowl.hull(SLATE,(3.873,2.245,0,.112,1.495,.084),(4.072,2.323,0,.192,1.813,.124),
            (4.355,2.402,0,.239,1.99,.156),(5.941,2.389,0,.225,1.972,.15),
            (6.368,2.292,0,.182,1.778,.096))
    cowl.hull(STONE,(3.735,2.359,0,.089,1.413,.064),(3.949,2.44,0,.163,1.754,.122),
            (4.276,2.547,0,.216,2.047,.172),(5.857,2.535,0,.167,2.024,.106),
            (6.371,2.424,0,.106,1.803,.084))
    cowl.hull(DARK,(4.314,2.721,0,.047,1.174,.031),(4.516,2.748,0,.104,1.368,.066),
            (5.797,2.711,0,.121,1.332,.084),(6.081,2.612,0,.058,1.185,.038))
    # Wide top-mounted cooling louvers. Separate leaves catch highlights
    # above the crew and from the dorsal camera.
    for j in range(9):
        x=4.551+j*.146
        detail.box(ALLOY,x,2.858-j*.002,0,.081,.043,2.196)
    detail.box(DARK,3.753,2.331,0,.111,.156,2.686)
    for j in range(-3,4):
        lamp.box(ICE,3.694,2.341,j*.362,.028,.062,.321)
    # Forward maintenance filler, split status bar and small engraved
    # chevrons. The tablet overhang protects the moving shutter leaves.
    cast.plate(TEAL,[(-1.632,1.677),(-1.491,2.287),(1.491,2.287),(1.632,1.677),
                    (.876,1.527),(-.876,1.527)],3.986,.433,axis='x')
    cast.plate(DARK,[(-1.19,2.099),(-1.072,2.222),(1.072,2.222),(1.19,2.099),
                   (.947,1.824),(-.947,1.824)],3.757,.125,axis='x')
    detail.box(VENT,3.681,2.046,0,.048,.242,1.961)
    cast.box(STONE,3.88,1.663,0,.439,.193,2.045)
    detail.box(RUBBER,3.666,1.673,0,.105,.154,1.677)
    status.box(ICE,3.606,1.679,0,.025,.043,1.278)
    for s in S:
        # The middle gap in these portals is a real door pocket. The
        # shutter and the moving jaws never vanish through a solid wall.
        cast.hull(lambda i,j: STONE if i in (0,1,2,6,7) else SLATE,
            (4.246,1.41,s*1.395,1.015,.518,.218,.122),
            (4.563,1.382,s*1.422,1.064,.569,.18,.139),
            (5.773,1.386,s*1.417,1.033,.569,.194,.138),
            (6.314,1.359,s*1.398,.998,.494,.144,.182))
        shell.box(ALLOY,5.134,1.028,s*.939,1.851,1.127,.153)
        shell.box(SLATE,5.112,.953,s*.88,1.781,.422,.12)
        for j in range(4):
            v=4.347+j*.467
            shell.box(TEAL,v,1.393,.821*s,.331,.119,.121)
            lamp.box(AMBER,v,1.389,.751*s,.216,.051,.053)
        cast.box(GOLD,4.027,1.047,s*1.87,.491,1.398,.215)
        cast.plate(STONE,[(s*1.142,.53),(s*1.889,.53),(s*1.947,1.734),
                         (s*1.675,2.318),(s*1.197,2.318),(s*1.074,1.677)],
                         3.895,.241,axis='x')
        cast.plate(DARK,[(s*.836,.366),(s*1.241,.362),(s*1.243,1.645),
                         (s*1.071,1.828),(s*.827,1.589)],3.896,.297,axis='x')
        cast.box(GOLD,3.784,1.025,s*.994,.211,1.123,.287)
        detail.box(RUBBER,3.669,1.089,s*.997,.062,.672,.191)
        lamp.box(AMBER,3.635,1.092,s*.994,.036,.554,.077)
        detail.box(DARK,3.755,1.317,s*1.518,.117,1.183,.491)
        detail.box(VENT,3.682,1.017,s*1.518,.074,.39,.375)
        detail.box(CAUTION,3.663,.656,s*1.509,.125,.207,.633)
        cast.box(TEAL,5.09,1.515,s*1.967,1.369,1.225,.129)
        detail.box(DARK,5.088,1.523,s*2.026,1.19,1.008,.083)
        detail.box(VENT,5.08,1.528,s*2.065,1.047,.731,.037)
        detail.box(OXIDE,5.079,.844,s*2.012,1.613,.144,.088)
        for j in range(4):
            detail.box(STONE,4.693+.257*j,1.546,s*2.081,.037,.778,.03)
        for j in range(3):
            v=s*(1.193+.148*j)
            detail.plate(GOLD,[(v,1.953),(v+s*.09,2.156),
                         (v+s*.164,2.156),(v+s*.074,1.953)],3.736,.081,axis='x')
        for z in (.917,1.131,1.765):
            detail.tube(SLATE,(3.631,1.532,s*z),(3.702,1.532,s*z),.033,n=6)
        # Human-scale interlock console on one side, mechanical
        # inspection port with capped socket on the other.
        if s>0:
            detail.box(ALLOY,3.692,1.544,1.509,.113,.511,.455)
            detail.box(GLASS,3.626,1.611,1.51,.028,.277,.39)
            for j in range(3):
                lamp.box(ICE,3.604,1.683-.061*j,1.448+.02*j,.029,.019,.163+.053*j)
                lamp.box(AMBER if j==2 else TEAL,3.621,1.373,1.39+j*.118,.039,.06,.078)
        else:
            detail.lathe(ALLOY,3.653,1.544,-1.509,[(-.021,.203),(.046,.235),(.13,.208)],axis='x',n=12)
            detail.lathe(RUBBER,3.637,1.544,-1.509,[(-.044,.124),(.053,.146)],axis='x',n=12)
            detail.box(OXIDE,3.573,1.54,-1.51,.063,.144,.216)
        # Recessed front lugs and deck mounting anchors.
        foot.box(TEAL,4.127,.363,s*1.47,.213,.312,.884)
        foot.box(ALLOY,4.384,.051,1.883*s,1.049,.102,.406)
        foot.box(ALLOY,6.042,.051,1.883*s,.826,.102,.406)
        for x in (4.04,4.669,5.819,6.276):
            detail.lathe(DARK,x,0,s*1.994,[(.076,.061),(.127,.061)],axis='y',n=6)


def variants(b):
    # Common footprint with separate, linked ship ends. None of the
    # socket detail intrudes past the gangway's hinge plane at x=6.47.
    air=b.part('Pressure bellows | boarding link','Boarding',.021)
    fuel=b.part('Feed coupling | propellant link','Fuel',.018)
    air.box(SLATE,6.338,1.275,0,.198,2.453,3.658)
    air.box(DARK,6.425,1.278,0,.076,2.349,3.429)
    for s in S:
        air.box(ALLOY,6.37,1.273,s*1.828,.259,2.507,.11)
        air.box(ICE,6.436,1.38,s*1.679,.05,1.685,.072)
        air.box(TEAL,4.231,2.472,s*1.535,.283,.278,.397)
        air.box(ICE,4.071,2.492,s*1.535,.078,.096,.216)
        fuel.box(GOLD,4.231,2.472,s*1.535,.283,.278,.397)
        fuel.box(AMBER,4.071,2.492,s*1.535,.078,.096,.216)
        fuel.box(SLATE,6.281,1.209,s*1.391,.293,1.622,.53)
        fuel.box(CAUTION,6.424,1.204,s*1.391,.057,1.581,.331)
        fuel.tube(ALLOY,(6.356,.631,s*.891),(6.356,1.834,s*1.001),.111,n=10)
    air.box(TEAL,6.328,2.47,0,.284,.214,3.665)
    # The bottom of the process flange is flattened at the deck, keeping
    # the fitting above grade while matching the low hose center.
    def ring(x,r):
        return [(x,max(.042,.639+r*cos(2*pi*i/16)),r*sin(2*pi*i/16)) for i in range(16)]
    fuel.loft(SLATE,[ring(6.118,.894),ring(6.319,.873),ring(6.401,.801)])
    fuel.loft(GOLD,[ring(6.352,.804),ring(6.466,.782)])
    fuel.loft(RUBBER,[ring(6.429,.636),ring(6.478,.636)])


def track(b):
    # The extension folds into this hollow race. Keep the upper belt's
    # underside free from x=1.89 through x=3.18 for the nested rollers.
    base=b.part('Ground plate and slide rails',bevel=.012)
    skirt=b.part('Drive rail fairings',bevel=.018)
    edge=b.part('Side guides and running keys')
    roller=b.part('Steel drum | urethane friction tires','Roll')
    base.hull(RUBBER,(1.83,.046,0,.034,1.007,.029),
              (1.997,.04,0,.04,1.272,.03),(4.286,.04,0,.04,1.272,.029))
    base.box(ALLOY,3.097,.068,0,2.17,.037,1.128)
    base.box(DARK,3.623,.278,0,.672,.419,1.324)
    for s in S:
        base.box(CAUTION,3.101,.086,s*1.044,2.143,.035,.297)
        base.box(DARK,3.109,.09,s*1.219,2.119,.023,.051)
        base.box(ALLOY,3.157,.097,s*.544,2.21,.103,.11)
        base.box(SLATE,3.133,.227,s*.793,2.256,.321,.147)
        skirt.hull(TEAL,(1.914,.342,s*.779,.19,.066,.045),
                    (2.119,.347,s*.779,.284,.104,.054),
                    (3.761,.348,s*.779,.285,.104,.054),
                    (3.944,.344,s*.779,.191,.077,.041))
        skirt.plate(DARK,[(2.068,.246),(2.198,.153),(3.552,.154),(3.671,.289),
                    (3.643,.451),(2.174,.455)],s*.885,.075)
        edge.box(VENT,2.902,.315,s*.921,1.248,.152,.046)
        edge.box(AMBER,2.121,.553,s*.887,.224,.062,.046)
        edge.box(GOLD,2.927,.622,s*.823,1.934,.055,.154)
        edge.box(SLATE,3.904,.503,s*.588,4.017,.078,.129)
        edge.box(DARK,3.943,.585,s*.61,4.022,.134,.109)
        edge.box(ALLOY,3.951,.642,s*.673,4.03,.036,.051)
        for j in range(8):
            edge.box(ALLOY,2.119+j*.202,.329,s*.942,.033,.207,.029)
        for j in range(5):
            edge.box(ICE if j%2 else AMBER,2.118+j*.318,.613,s*.891,.094,.038,.061)
        # Visible projections on the floor ring are outside the travel lane.
        for x in (2.117,3.836):
            base.lathe(SLATE,x,.079,s*1.071,[(0,.089),(.048,.086)],axis='y',n=6)
    # One reusable shaft. The gold drive witness on the drum rotates
    # through exactly eleven revolutions over a complete transfer.
    def tread(i,j):
        if j!=1:return RUBBER if i%5 else TEAL
        return GOLD if i==2 else ALLOY
    roller.lathe(tread,0,0,0,[(x,RADIUS) for x in (-.569,-.317,.317,.569)],n=10)


def leveller(b):
    bridge=b.part('Leveller | translating roller cradle','Bridge',.012)
    truck=b.part('Leveller | underfloor glide','Truck',.009)
    outer=b.part('Scissors | outboard links','Outside',.009)
    inner=b.part('Scissors | inboard links','Inside',.009)
    for s in S:
        bridge.box(SLATE,1.341,.484,s*.543,1.197,.069,.126)
        bridge.box(DARK,1.341,.577,s*.608,1.199,.136,.07)
        bridge.box(GOLD,1.341,.6,s*.639,1.18,.082,.036)
        bridge.box(ICE,.852,.589,s*.647,.174,.036,.037)
        for j in range(4):
            bridge.box(ALLOY,1.112+j*.217,.588,s*.664,.062,.048,.031)
        bridge.box(ALLOY,1.329,.456,s*.474,.951,.074,.152)
        truck.box(SLATE,1.979,.13,s*.383,2.252,.083,.116)
        truck.box(ALLOY,2.077,.15,s*.474,1.975,.066,.056)
        truck.box(DARK,1.389,.163,s*.436,.917,.061,.148)
        for arm,z,c in [(outer,.48,GOLD),(inner,.411,TEAL)]:
            arm.plate(c,[(0,-.042),(LINK,-.042),(LINK+.021,-.018),(LINK+.021,.019),
                        (LINK,.042),(0,.042),(-.021,.017),(-.021,-.017)],s*z,.06)
            for x in (0,LINK/2,LINK):
                arm.tube(ALLOY,(x,0,s*(z-.029)),(x,0,s*(z+.053)),.043,n=6)
    truck.box(DARK,.943,.137,0,.132,.096,.854)
    truck.box(SLATE,1.796,.134,0,.135,.08,.867)
    bridge.box(SLATE,.817,.493,0,.122,.083,1.203)
    bridge.box(CAUTION,.749,.49,0,.028,.08,.981)


def gripper(b):
    # A separate traveling jaw on either side of the pack. Two rubber
    # pads per jaw meet the flush retention bands. Hardware rides under
    # the shutter on a pair of fixed guide rails.
    for s,key in [(-1,'JawL'),(1,'JawR')]:
        jaw=b.part('Clamp carriage | '+key,key,.009)
        jaw.box(DARK,0,.714,s*.604,1.021,.094,.126)
        jaw.box(GOLD,0,.753,s*.665,.887,.065,.078)
        jaw.box(TEAL,0,.839,s*.621,.739,.095,.087)
        for t in S:
            x=.387*t
            jaw.hull(SLATE,(x-.082,.883,s*.628,.167,.041,.026),
                (x-.044,.913,s*.625,.208,.066,.031),
                (x+.044,.913,s*.625,.208,.066,.031),
                (x+.082,.883,s*.628,.167,.041,.026))
            jaw.box(GOLD,x,1.007,s*.571,.125,.195,.11)
            jaw.box(RUBBER,x,1.007,s*.503,.097,.156,.038)
            jaw.tube(ALLOY,(x,1.007,s*.641),(x,1.007,s*.706),.061,n=9)
            jaw.tube(DARK,(x,1.007,s*.703),(x,1.007,s*.719),.038,n=8)
        jaw.box(ICE,0,.844,s*.667,.228,.036,.031)


def doors(b):
    for s,key in [(-1,'DoorL'),(1,'DoorR')]:
        leaf=b.part('Seal gate | '+key,key,.007)
        leaf.box(DARK,4.138,1.104,s*.423,.071,.872,.846)
        leaf.box(STONE,4.096,1.099,s*.429,.048,.779,.782)
        leaf.plate(TEAL,[(s*.06,.809),(s*.34,.796),(s*.735,1.028),
                         (s*.735,1.294),(s*.06,1.294)],4.073,.027,axis='x')
        leaf.box(RUBBER,4.089,1.102,s*.026,.081,.864,.052)
        leaf.box(GOLD,4.065,.762,s*.414,.017,.092,.679)
        leaf.box(DARK,4.076,1.392,s*.423,.041,.09,.617)
        for j in range(3):
            x=.123+j*.134
            leaf.plate(CAUTION,[(s*x,.866),(s*(x+.082),.866),
                       (s*(x+.287),1.213),(s*(x+.205),1.213)],4.056,.022,axis='x')
        leaf.box(AMBER,4.05,1.391,s*.278,.032,.039,.255)
        leaf.box(SLATE,4.093,.675,s*.421,.075,.014,.825)


def smooth(x,a,c):
    f=min(1,max(0,(x-a)/(c-a)))
    return f*f*(3-2*f)


def pose(b,t):
    # Dispatch in causeway.js drives this same transfer in the game.
    # Run the source animation forward for delivery, backward for pickup.
    d=abs(t-10)-5
    active=smooth(4.91-abs(d),0,1.75)
    slide=5.46*smooth(-d,-2.11,2.11)
    entry=smooth(active,.02,.42)
    gate=entry*(1-smooth(slide,4.79,5.428))
    dx=1.178*(1-smooth(active,.041,.748))
    drop=TRAVEL*(1-smooth(active,.748,.995))
    approach=smooth(active,.20,.982)
    u=min(.32,max(0,slide-2.271))
    grab=max(slide,2.271+.16+u*u/.64)
    x=5.46+(grab-5.46)*approach
    width=.096*(1-smooth(slide,2.592,2.921))
    b.pose('DoorL',(0,0,-gate*.844),key=True)
    b.pose('DoorR',(0,0,gate*.844),key=True)
    b.pose('JawL',(x,0,-width),key=True)
    b.pose('JawR',(x,0,width),key=True)
    b.pose('Bridge',(dx,-drop,0),key=True)
    b.pose('Truck',(dx,0,0),key=True)
    def spin(key,p,a):
        o=b.controls[key]
        o.location=xyz(p)
        o.rotation_euler=(0,-a,0)
        o.keyframe_insert('location',frame=b.scene.frame_current)
        o.keyframe_insert('rotation_euler',frame=b.scene.frame_current)
    y=.464-drop-.151
    run=sqrt(LINK**2-y**2)
    a=atan2(y,run)
    spin('Outside',(.987+dx,.151,0),a)
    spin('Inside',(.987+dx+run,.151,0),pi-a)
    for i in range(COUNT):
        spin('Roll' if i==0 else 'Drum %02d'%i,
             (FIRST+i*PITCH+(dx if i<TONGUE else 0),AXIS-(drop if i<TONGUE else 0),0),
             i*.47-slide/RADIUS)


def stage(b,boarding):
    scene=b.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=32
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=2
    scene.render.resolution_x,scene.render.resolution_y=1440,840
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Transfer apron')
    scene.world.color=(.104,.141,.19)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    studio=bpy.data.collections.new('Inspection studio | render only')
    scene.collection.children.link(studio)
    def aim(data,at,look):
        ob=bpy.data.objects.new(data.name,data)
        studio.objects.link(ob)
        ob.location=xyz(at)
        ob.rotation_euler=(xyz(look)-ob.location).to_track_quat('-Z','Y').to_euler()
        return ob
    # The master previews the receiving door and carrier with the
    # battery omitted. The yard vehicle owns that separate asset.
    cam=bpy.data.cameras.new('Battery station')
    scene.camera=aim(cam,(-3.88,4.12,5.091),(3.655,1.098,0))
    cam.lens=42
    for name,at,look,p,r,c in [
            ('Key',(-1.8,6.95,2.7),(3.8,1.0,0),920,5,(1,.847,.663)),
            ('Fill',(.2,4.85,-4.81),(4.2,1.16,0),660,4,(.459,.715,1.0)),
            ('Rim',(7.3,4.28,2.87),(4.9,1.12,0),765,3,(.5,.76,1.0)),
            ('Charging chamber',(5,1.48,0),(5,.5,0),18,1.1,(1,.67,.32))]:
        l=bpy.data.lights.new(name,'AREA')
        l.energy,l.size,l.color=p,r,c
        aim(l,at,look)
    geo=bpy.data.meshes.new('Coolant-resistant floor')
    geo.from_pydata([(-300,-300,-.001),(300,-300,-.001),(300,300,-.001),(-300,300,-.001)],[],[(0,1,2,3)])
    mat=bpy.data.materials.new('Inspection floor')
    mat.diffuse_color=(.045,.065,.087,1)
    mat.roughness=.592
    geo.materials.append(mat)
    studio.objects.link(bpy.data.objects.new('Floor',geo))
    studio.hide_viewport=True
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.shading.type='MATERIAL'
            view.overlay.show_overlays=False
            view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
            view.region_3d.view_distance=9.17
            view.region_3d.view_location=xyz((3.59,1.11,0))
    for obj in b.objects['Fuel' if boarding else 'Boarding']:
        obj.hide_set(True)
        obj.hide_render=True
    for frame,text in [(1,'Cabinet sealed'),(46,'Leveller seated'),(86,'Grip'),
                  (126,'Capture'),(172,'Inside'),(241,'Change direction'),
                  (312,'Pickup'),(363,'Release'),(438,'Leveller retracted')]:
        scene.timeline_markers.new(text,frame=frame)
    bpy.context.view_layer.update()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('transfer-port',args[0],1.633)
    for group in (cabinet,variants,track,leveller,gripper,doors):group(b)
    b.finish()
    for i in range(1,COUNT):
        duplicate=b.objects['Roll'][0].copy()
        b.context.objects.link(duplicate)
        duplicate.parent=b.control('Drum %02d'%i)
    b.animate(20,lambda t:pose(b,t),5,stride=2)
    stage(b,'--boarding' in args)
    if '--publish' in args:
        path=ROOT/'docs/hangars/ships/transfer-port.blend'
        path.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    if '--preview' in args:b.preview(args[args.index('--preview')+1])
    if '--publish' in args:
        for name in ['Boarding','Fuel']:
            for obj in b.objects[name]:
                obj.hide_set(False)
                obj.hide_render=False
        b.export(.026)
