"""Small cargo launch. Rear sill at the origin, bow along -Z.
Run either command with a trim directory from salvager_texture.py.

blender -b -P tools/hangars/cargo-launch.py -- /tmp/trim --publish
blender -b -P tools/hangars/cargo-launch.py -- /tmp/trim --preview /tmp/launch.png
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import *


def casing(b):
    body=b.part('Pressure shell | continuous reveals',bevel=.046,steps=2)
    fair=b.part('Door frame | stiffeners and jambs',bevel=.026)
    trim=b.part('Shoulder paint and sill flashes','Livery',.044)
    light=b.part('Apron lighting')
    caution=b.part('Warning lenses','Alerts')
    def profile(z,w,bottom,top,k,j):
        return [(-w+k,top,z),(w-k,top,z),(w,top-k,z),(w,bottom+j,z),
                (w-j,bottom,z),(-w+j,bottom,z),(-w,bottom+j,z),(-w,top-k,z)]
    def shell(i,j):
        if j==3:return DARK
        if j>=5:return ALLOY if j==5 else SLATE
        if i in (3,4,5):return DARK
        return BONE if i==0 else STONE
    body.loft(shell,[
        profile(-5.718,1.833,.466,3.622,.514,.468),
        profile(-4.846,2.074,.408,3.895,.658,.507),
        profile(-1.398,2.047,.417,3.781,.632,.493),
        profile(-.342,1.916,.459,3.646,.479,.408),
        profile(-.044,1.762,.483,3.586,.391,.294),
        profile(-.044,1.459,.607,3.146,.241,.176),
        profile(-.347,1.693,.584,3.378,.305,.318),
        profile(-4.821,1.772,.555,3.517,.393,.346),
        profile(-5.718,1.623,.545,3.266,.31,.312),
        profile(-5.718,1.833,.466,3.622,.514,.468)],False)
    fair.loft(DARK,[profile(-.294,1.565,.571,3.246,.256,.216),
        profile(-.034,1.565,.571,3.246,.256,.216),
        profile(-.034,1.388,.588,3.115,.183,.119),
        profile(-.294,1.388,.588,3.115,.183,.119),
        profile(-.294,1.565,.571,3.246,.256,.216)],False)
    body.hull(SLATE,(-5.862,3.511,0,.156,1.176,.087),
        (-4.656,3.828,0,.247,1.295,.171),(-1.687,3.768,0,.251,1.194,.173),
        (-.539,3.559,0,.146,1.251,.096),axis='z')
    body.hull(VENT,(-4.373,4.051,0,.06,.597,.03),(-2.011,4.017,0,.059,.582,.027),axis='z')
    for j in range(6):
        z=-4.227+j*.391
        fair.box(ALLOY,0,4.113-.005*j,z,1.206,.072,.082)
    trim.plate(STONE,[(-1.498,3.129),(-1.192,3.557),(1.192,3.557),
                      (1.498,3.129),(.941,3.127),(.821,3.214),
                      (-.821,3.214),(-.941,3.127)],-.082,.14)
    light.box(RUBBER,0,3.404,-.049,1.573,.136,.064)
    light.box(ICE,0,3.406,-.018,1.372,.065,.032)
    for s in S:
        fair.plate(SLATE,[(s*1.346,.591),(s*1.342,2.691),(s*1.526,3.116),
                    (s*1.777,2.972),(s*1.817,.84),(s*1.55,.577)],-.136,.216)
        fair.box(DARK,s*1.566,1.876,-.058,.221,1.806,.11)
        light.box(AMBER,s*1.57,2.395,-.016,.089,.591,.024)
        light.box(ICE,s*1.57,1.366,-.016,.089,.377,.024)
        trim.box(STONE,s*1.538,2.977,-.082,.421,.348,.131)
        fair.box(DARK,s*1.534,2.968,-.048,.313,.237,.062)
        caution.box(AMBER,s*1.534,2.968,-.019,.223,.146,.031)
        fair.tube(ALLOY,(s*1.303,2.044,-.071),(s*1.491,2.044,-.071),.066,n=8)
        # Ink follows the slope of the dorsal cargo spine.
        trim.loft(STONE,[[(s*1.231,u,z),(s*1.556,u-.093,z),(s*1.989,u-.588,z),
                    (s*1.918,u-.743,z),(s*1.479,u-.327,z),(s*1.223,u-.263,z)]
                    for z,u in [(-5.063,3.951),(-4.319,3.957),(-1.932,3.871),(-.893,3.71)]])
        fair.box(VENT,s*.952,4.021,-2.964,.203,.075,1.991)
        for j in range(3):
            fair.box(ALLOY,s*.944,4.056,-3.575+j*.611,.279,.084,.099)


def cab(b):
    # Main canopy, brow, keel and lights move together when the forebody
    # is stretched for the courier or shortened for the tug.
    hull=b.part('Cockpit | underside and tapered forward shell','Bow',.052,2)
    frame=b.part('Canopy frame and intakes','Bow',.028)
    glass=b.part('Canopy | pressure glazing','Bow',.015)
    hull.hull(lambda i,j:DARK if i in (3,4,5) else BONE,
        (-9.594,1.509,0,.419,.964,.197),
        (-9.271,1.461,0,.653,1.331,.264),
        (-8.342,1.379,0,.816,1.542,.337,.368),
        (-6.932,1.397,0,1.033,1.891,.427,.383),
        (-5.583,1.501,0,1.124,1.996,.411,.459),
        (-5.46,1.655,0,1.145,1.974,.556,.389),axis='z')
    hull.hull(SLATE,(-8.778,1.912,0,.314,1.197,.167),
        (-7.415,2.486,0,.786,1.558,.291),
        (-6.543,2.494,0,1.037,1.756,.441),
        (-5.414,2.495,0,1.094,1.947,.431),axis='z')
    # Passenger windows and windscreen follow the same tapered arclines.
    frame.hull(lambda i,j: GLASS if j>=0 and i in (0,1,2,6,7) else RUBBER,
        (-8.866,2.126,0,.195,1.168,.097),
        (-7.595,2.604,0,.779,1.579,.261,.184),
        (-6.742,2.664,0,.883,1.793,.364,.261),
        (-5.863,2.668,0,.929,1.891,.366,.282),axis='z')
    hull.hull(STONE,(-7.81,3.26,0,.08,1.394,.063),
        (-7.038,3.54,0,.174,1.577,.127),
        (-5.97,3.614,0,.238,1.574,.19),
        (-5.178,3.68,0,.204,1.507,.133),axis='z')
    hull.hull(OXIDE,(-9.646,1.521,0,.386,.958,.175),
        (-9.408,1.474,0,.611,1.257,.224),
        (-9.097,1.502,0,.681,1.417,.264),axis='z')
    frame.box(DARK,0,1.556,-9.674,1.307,.484,.147)
    frame.box(VENT,0,1.556,-9.742,1.191,.382,.063)
    frame.box(ALLOY,0,1.241,-9.663,1.173,.069,.116)
    # Metallic mullions sit on the actual canopy facets. All panes
    # share a continuous underlying loft, including the corner lights.
    frame.tube(RUBBER,(0,2.316,-8.863),(0,3.382,-7.591),.044,n=6)
    frame.tube(RUBBER,(-1.092,2.314,-8.86),(1.092,2.314,-8.86),.047,n=6)
    for s in S:
        frame.tube(DARK,(1.071*s,2.322,-8.872),(1.322*s,3.388,-7.591),.069,n=6)
        frame.tube(RUBBER,(1.179*s,2.207,-8.861),(1.581*s,2.102,-7.597),.056,n=6)
        frame.tube(RUBBER,(1.581*s,2.102,-7.597),(1.891*s,2.137,-5.86),.088,n=6)
        for z,x,h,x2,y2 in [(-7.595,1.579,3.122,1.318,3.383),(-6.742,1.793,3.183,1.429,3.547),
                              (-5.876,1.891,3.228,1.525,3.597)]:
            frame.tube(RUBBER,(s*x,2.081,z),(s*x,h,z),.061,n=6)
            frame.tube(RUBBER,(s*x,h,z),(s*x2,y2,z),.061,n=6)
        frame.plate(DARK,[(-8.913,1.298),(-8.494,1.802),(-6.724,1.915),(-5.633,1.467),
                           (-6.316,1.087),(-8.213,1.054)],s*1.626,.377,axis='x')
        frame.plate(OXIDE,[(-8.718,1.361),(-8.327,1.722),(-6.832,1.82),(-6.064,1.426),
                            (-6.736,1.265)],s*1.836,.176,axis='x')
        frame.box(VENT,s*1.944,1.571,-6.931,.083,.249,.713)
        frame.box(RUBBER,s*.863,1.544,-9.615,.367,.336,.182)
        glass.box(ICE,s*.863,1.584,-9.713,.277,.092,.057)
        glass.box(AMBER,s*.863,1.463,-9.714,.217,.039,.054)
        frame.box(ALLOY,s*1.76,1.042,-6.571,.536,.136,1.584)
        glass.box(AMBER,s*2.017,1.064,-6.571,.053,.04,1.152)


def nacelles(b):
    pod=b.part('Lift fairings',bevel=.047,steps=2)
    trim=b.part('Lift fairing enamel','Livery',.036)
    engine=b.part('Twin drive collars and diverters')
    motor=b.part('Ion throats','Engines')
    feet=b.part('Deployed undercarriage',bevel=.015)
    for s in S:
        x=2.49*s
        pod.hull(lambda i,j: SLATE if i in (3,4,5) else STONE,
            (-6.779,1.697,s*1.911,.373,.293,.164),
            (-5.879,1.796,s*2.091,.918,.581,.328,.309),
            (-4.726,1.943,s*2.196,1.147,.702,.37),
            (-2.983,2.097,s*2.363,1.301,.767,.419),
            (-1.146,2.127,x,1.416,.758,.356,.428),
            (-.544,2.137,x,1.335,.667,.269,.284),axis='z')
        trim.hull(STONE,(-4.808,1.932,s*2.206,1.21,.763,.39),
            (-4.293,1.974,s*2.26,1.249,.79,.394),axis='z')
        trim.hull(STONE,(-1.534,2.141,x,1.458,.796,.388),
            (-.993,2.126,x,1.444,.78,.377),(-.796,2.125,x,1.394,.744,.336),axis='z')
        pod.plate(DARK,[(-4.241,1.55),(-3.618,2.759),(-1.963,2.887),
                        (-1.823,1.362),(-2.242,1.159),(-3.694,1.231)],
                  3.027*s,.268,axis='x')
        pod.plate(VENT,[(-4.078,1.623),(-3.604,2.555),(-2.096,2.722),
                        (-2.018,1.519),(-2.38,1.335),(-3.637,1.387)],
                  3.173*s,.128,axis='x')
        for j in range(5):
            pod.box(ALLOY,3.236*s,1.951+j*.01,-3.577+.316*j,.071,1.197,.083)
        pod.plate(ALLOY,[(-4.052,2.728),(-3.021,3.572),(-1.883,3.712),(-1.444,3.237),
                         (-2.661,2.646)],2.359*s,.861,axis='x')
        trim.plate(STONE,[(-3.851,2.822),(-3.106,3.512),(-1.927,3.687),(-1.583,3.362),
                           (-2.714,2.832)],2.365*s,.972,axis='x')
        for y,r in ((1.644,.714),(2.88,.49)):
            # The lip and moving light aperture stay dimensional.
            # The original finish carries the inset vanes and channel.
            throat=[SLATE,ALLOY,DARK,SLATE,ALLOY,DARK]
            engine.lathe(lambda i,j:THROAT if j==-2 else throat[max(0,j)],x,y,0,
              [(-.769,r*.895),(-.515,r*1.061),(-.388,r*.939),(-.177,r*.942),
               (-.082,r*1.018),(-.056,r*.917),(-.182,r*.88)],n=16)
            motor.lathe(ICE,x,y,0,[(-.157,r*.571),(-.131,r*.557),(-.128,r*.417)],n=16,cap=False)
            motor.lathe(ICE,x,y,0,[(-.189,r*.24),(-.109,r*.184)],n=12)
        pod.box(DARK,x,.982,-.741,1.128,.311,.827)
        pod.box(CAUTION,x,.949,-.32,.868,.151,.066)
        for z,t in ((-1.538,2.28),(-6.855,1.243)):
            u=t*s
            feet.hull(RUBBER,(z-.865,.11,u,.078,.326,.044),
                (z-.706,.096,u,.096,.414,.051),(z+.64,.096,u,.096,.414,.051),
                (z+.79,.11,u,.078,.326,.044),axis='z')
            feet.box(ALLOY,u,.201,z,.749,.099,1.381)
            for d in S:
                feet.tube(ALLOY,(u,.205,z+.514*d),(u-.258*s,1.043,z+.143*d),.109,n=8)
                feet.tube(SLATE,(u-.135*s,.604,z+.33*d),(u-.285*s,1.199,z+.186*d),.165,.175,n=8)
                feet.box(GOLD,u+.363*s,.187,z+.43*d,.068,.096,.243)
            feet.tube(DARK,(u,.256,z),(u-.311*s,1.346,z),.114,.181,n=8)


def lockers(b):
    hold=b.part('Cargo hold | pressure liner, floor and airlock',bevel=.017)
    lamps=b.part('Cargo hold | recessed fixtures')
    crates=b.part('Cargo hold | cases and tension straps',bevel=.014)
    hold.box(SLATE,0,.545,-2.663,3.218,.15,5.326)
    hold.box(ALLOY,0,1.964,-5.322,3.457,2.918,.137)
    hold.box(DARK,0,1.701,-5.228,1.503,2.294,.175)
    hold.box(TEAL,0,1.673,-5.135,1.163,2.102,.146)
    hold.box(DARK,0,1.674,-5.062,.045,2.099,.087)
    lamps.box(ICE,0,2.757,-5.098,1.237,.098,.092)
    lamps.box(CAUTION,0,.786,-5.057,1.163,.153,.042)
    for j in range(13):
        lamps.panel(TREAD,0,.624,-.246-j*.391,1.646,.356,'y')
    for s in S:
        lamps.box(AMBER,s*.851,1.964,-5.137,.094,1.68,.128)
        hold.box(RUBBER,s*.304,2.158,-5.036,.457,.594,.064)
        lamps.box(GLASS,s*.304,2.158,-4.981,.381,.512,.058)
        lamps.box(GOLD,s*.151,1.521,-5.02,.074,.281,.077)
        hold.box(DARK,.937*s,.616,-2.5,.156,.012,4.92)
        lamps.box(GOLD,.827*s,.62,-2.5,.029,.004,4.91)
        for j in range(12):lamps.panel(ALLOY if j%3 else ICE,.937*s,.626,-.231-j*.41,.068,.251,'y')
        for j in range(4):
            z=-.654-1.17*j
            hold.plate(SLATE,[(1.596*s,.491),(1.567*s,2.714),(1.17*s,3.076),
                      (.848*s,3.123),(.848*s,3.529),(1.603*s,3.529),
                      (1.827*s,3.192),(1.827*s,.487)],z,.127)
            hold.box(DARK,1.308*s,3.284,z+.076,.661,.152,.112)
            lamps.box(AMBER,1.308*s,3.272,z+.103,.547,.083,.083)
            lamps.box(ICE,s*1.654,2.564,z+.085,.081,.604,.09)
            hold.box(SLATE,s*.517,3.399,z-.557,.198,.131,.983)
        hold.box(ALLOY,s*1.436,.763,-2.954,.652,.27,3.676)
        hold.box(GOLD,s*1.127,.789,-2.962,.146,.094,3.386)
        hold.tube(ALLOY,(s*1.477,2.897,-.378),(s*1.477,2.897,-5.123),.061,n=6)
        for i in range(3):
            z=-1.846-i*1.107
            x=s*1.369
            for j in range(2 if (i+s)%3 else 1):
                y=.883+.692*j
                crates.box((TEAL,OXIDE,STONE,GOLD,RED)[(i+2*j+s)%5],x,y+.29,z,.559,.577,.979)
                crates.box(DARK,x,y+.584,z,.575,.098,1.021)
                crates.box(ALLOY,x,y+.639,z,.523,.078,.988)
                lamps.panel(STONE,x,y+.334,z+.498,.313,.181)
                lamps.panel(DARK,x,y+.343,z+.505,.204,.043)
                for t in S:
                    crates.box(GOLD,x+t*.211,y+.33,z,.039,.674,1.051)
                    lamps.panel(DARK,x-.292*s,y+.343,z+.284*t,.064,.667,'x')
                    lamps.panel(ALLOY,x-.299*s,y+.278,z+.284*t,.115,.137,'x')
        for j in range(3):
            lamps.box(AMBER,s*.431,3.346,-1.118-j*1.245,.214,.074,.81)


def gate(b):
    ramp=b.part('Loading ramp | folding deck and treads','Ramp')
    door=b.part('Loading ramp | armored face','Ramp',.018)
    piston=b.part('Telescopic piston rods','Rams')
    barrels=b.part('Hydraulic piston barrels','Cylinders')
    length=hypot(2.4,.6)
    ramp.loft(DARK,[[(-w,0,z),(w,0,z),(w,-h,z),(-w,-h,z)]
                  for z,w,h in [(0,1.23,.125),(2,1.23,.125),(2.29,1.23,.056),(length,1.055,.017)]])
    for i in range(15):
        z=.087+i*.152
        ramp.panel(TREAD,0,.004,z,2.035,.14,'y')
    door.box(STONE,0,-.125,1.02,2.3,.027,1.89)
    door.plate(OXIDE,[(-1.126,1.326),(-.712,.734),(.712,.734),(1.126,1.326),
                       (1.126,1.671),(.628,1.143),(-.628,1.143),(-1.126,1.671)],-.143,.028,axis='y')
    door.box(VENT,0,-.151,1.553,1.003,.048,.324)
    door.box(CAUTION,0,-.161,.426,1.19,.037,.182)
    ramp.box(CAUTION,0,-.004,2.368,1.942,.017,.139)
    for s in S:
        ramp.box(SLATE,s*1.124,.018,1.1,.183,.066,2.19)
        ramp.box(GOLD,s*1.055,.051,1.1,.041,.011,2.18)
        ramp.box(RUBBER,s*1.141,.052,1.13,.076,.014,1.96)
        for j in range(6):
            ramp.box(AMBER,s*1.141,.061,.279+j*.335,.045,.013,.187)
        door.tube(SLATE,(.805*s,-.15,.089),(.805*s,-.15,1.658),.056,n=8)
        ramp.tube(ALLOY,(1.057*s,0,0),(1.43*s,0,0),.079,n=10)
        ramp.tube(SLATE,(1.14*s,0,.505),(1.378*s,0,.505),.079,n=10)
        x=1.327*s
        barrels.tube(ALLOY,(x,0,0),(x,0,.833),.052,n=8)
        barrels.tube(OXIDE,(x,0,.092),(x,0,.68),.065,n=8)
        barrels.tube(RUBBER,(x,0,.721),(x,0,.827),.069,n=8)
        piston.tube(ALLOY,(x,0,-.817),(x,0,0),.035,n=8)
        piston.tube(GOLD,(x,0,-.11),(x,0,-.048),.056,n=8)


def pose(b,u,key=False):
    def smooth(a,c):
        v=min(1,max(0,(u-a)/(c-a)))
        return v*v*(3-2*v)
    angle=-pi/2+(pi/2+atan2(.6,2.4))*smooth(.1,1)
    z=-.218*(1-smooth(0,.1))
    pin=(0,.62-.505*sin(angle),z+.505*cos(angle))
    tilt=atan2(2.044-pin[1],pin[2]+.071)
    b.pose('Ramp',(0,.62,z),angle,key=key)
    b.pose('Rams',pin,tilt,key=key)
    b.pose('Cylinders',(0,2.044,-.071),tilt,key=key)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('cargo-launch',args[0],2.108)
    for group in (casing,cab,nacelles,lockers,gate):group(b)
    b.finish()
    b.tint('Livery',(1,.17,.052))
    b.animate(16,lambda t:pose(b,min(t,16-t)/5,True),8,stride=2)
    b.inspection((7.58,4.842,11.047),(0,1.534,-2.353),40,.217)
    b.deliver(args,min_bevel=.045)
