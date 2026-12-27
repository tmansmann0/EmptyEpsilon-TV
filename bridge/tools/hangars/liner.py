"""Meridian orbital packet. Units are metres, +X bow and +Z loading side.
The native .blend timeline follows a complete 180 s cargo exchange.

python3 tools/hangars/salvager_texture.py /tmp/trim
blender -b -P tools/hangars/liner.py -- /tmp/trim --publish
blender -b -P tools/hangars/liner.py -- /tmp/trim --preview /tmp/liner.png
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import *

RAIL,BERTH,FLOOR,LIP=46.75,-6.5,3.5,17
LENGTH,HEIGHT,DEPTH=12.192,2.591,2.438
SHELF,RACK,FLATBED=5.671,.764,1.99
PICKUP=-50
PALETTE=(TEAL,RED,STONE,OXIDE,SLATE,GOLD,DARK,TEAL)


def pressure_hull(b):
    # One continuous spar behind the open cargo deck. Forward and aft
    # frames rise into the same crown, leaving the working side hollow.
    keel=b.part('Box keel and insulated longitudinal main',bevel=.34,steps=2)
    keel.hull(lambda i,j: SLATE if i in (0,1,7) else DARK,
        (-68,22,-16,11.5,13,5.5),(-47,19.8,-20,15.2,23.2,5.6),
        (-21,18.4,-34.32,15.36,13.15,4.6),(20,18.4,-34.32,15.36,13.15,4.6),
        (42,18.7,-24,15.16,20.6,5.3),(61,18.91,-17,12.9,18.97,5.97),
        (76,20.1,-15,8.32,10.4,3.63))
    crown=b.part('Container coaming',bevel=.312,steps=2)
    crown.hull(lambda i,j: DARK if i in (0,4) else STONE,
        (-57,31.2,-16,3.35,22,2.1),(-43.4,31.71,-14,4.706,30.13,2.12),
        (-32.141,31.77,-14,4.836,31.65,2.2),(-13.608,31.64,-14,4.959,31.99,2.3),
        (14.188,31.63,-14,4.963,31.988,2.3),(34,31.72,-14,4.85,31.62,2.27),
        (46.7,31.99,-14,4.21,28.88,2.1),(58,31.94,-14,2.83,23.67,1.831))
    body=b.part('Cargo shoulders and afterdeck',bevel=.384,steps=2)
    for s in S:
        body.hull(lambda i,j: STONE if i in (0,1,7) else SLATE if i in (3,5) else DARK,
            (14.74*s,15.949,-13.87,12.866,29.721,2.432,2.987),
            (22.373*s,16.772,-13.87,13.523,29.847,2.995,3.074),
            (35.21*s,16.92,-13.87,13.214,29.717,3.571,3.752),
            (46.593*s,17.953,-14,13.546,29.908,3.433,4.034),
            (54.2*s,18.673,-14,12.846,28.99,4.997,4.752),
            (65.58*s,21.38,-14,12.207,25.238,5.719,4.735))
    # Tapered bow and shoulder cut on both the top and bottom. The top
    # break continues into the window galleries and the dorsal pilot pad.
    prow=b.part('Forward collision bulkhead and clipper bow',bevel=.248,steps=2)
    prow.hull(lambda i,j: SLATE if i in (3,4,5) else STONE,
        (38.72,23.16,-14,11.08,30.391,5.34,2.898),
        (51.12,23.42,-14,11.79,30.21,4.96,2.977),
        (60.451,22.853,-14,11.161,29.612,4.676,2.911),
        (72.312,22.641,-14,9.618,26.252,4.012,2.892),
        (80.51,23.546,-14,6.887,22.664,3.995,3.723),
        (87.37,23.899,-14,3.834,13.824,2.493,2.163),
        (89.131,23.741,-14,2.528,8.832,1.499))
    prow.hull(DARK,(48.616,11.732,-14,7.533,25.936,3.616),
        (64.231,13.024,-14,6.611,23.11,3.514),
        (79.934,17.076,-14,5.218,16.822,3.763),(85.18,19.66,-14,2.154,11.379,1.847))
    prow.hull(BONE,(39.974,34.966,-14,1.494,17.692,.957),
        (53.184,36.92,-14,3.831,21.872,1.684),
        (69.486,34.028,-14,3.276,19.781,2.456),(80.582,29.862,-14,.982,12.349,.815))
    paint=b.part('Forward enamel flashes','Livery',.162)
    paint.hull(STONE,(52.196,23.35,-14,11.963,30.628,4.92,3.148),
        (56.318,23.142,-14,11.761,30.337,4.843,3.21))
    paint.hull(STONE,(78.761,23.266,-14,7.756,23.925,4.142,3.314),
        (80.51,23.546,-14,7.393,23.154,4.217,3.766),
        (82.965,23.727,-14,6.203,20.037,3.938,2.924))
    prow.hull(DARK,(86.253,23.671,-14,2.801,13.716,1.548),
        (89.464,23.624,-14,2.093,10.058,1.309))
    lights=b.part('Forepeak navigation and rangefinders',bevel=.097)
    for s in S:
        z=-14+s*5.663
        lights.box(VENT,89.568,23.207,z,.439,1.739,5.99)
        lights.box(ICE,89.71,24.244,z,.456,.528,5.552)
        lights.box(GOLD,89.825,23.416,z,.191,.336,3.994)
        # Recessed apertures in the long sloping foredeck. Match the
        # change of pitch where the upper chine meets the collision belt.
        def hood(tile,x,y,z,length,width,depth):
            lights.loft(tile,[[(x+u,y-u*.2114+v,z+d)
                         for d,v in ((-width/2,-depth),(width/2,-depth),
                                     (width/2,0),(-width/2,0))]
                         for u in (-length/2,length/2)])
        hood(DARK,63.77,38.846,z,10.022,6.032,.811)
        hood(VENT,63.77,38.932,z,8.792,5.218,.196)
        for j in range(6):
            x=60.052+1.477*j
            hood(SLATE,x,39.26-.2114*(x-63.77),z,.463,5.271,.398)
        hood(STONE,63.77,39.124,-14+s*9.344,9.842,.846,.966)
        hood(AMBER,67.531,38.393,-14+s*9.344,1.284,.477,.153)
        # Pane strips trace a swept bow instead of floating flat labels.
        def spoke(x,y,d):
            z=15.956-(x-60)*.322
            return (x,y,-14+s*(z+14+d))
        def pane(tile,a,c,y,h,d,r):
            lights.loft(tile,[[spoke(x,y,d),spoke(x,y+h,d),spoke(x,y+h,d+r),spoke(x,y,d+r)]
                              for x in (a,c)])
        pane(DARK,57.988,78.541,18.862,7.328,-1.99,2.725)
        pane(GOLD,58.276,78.07,25.461,.429,.678,.397)
        for j in range(10):
            x=58.519+j*1.948
            pane(GLASS if j%4 else ICE,x,x+1.64,22.334,2.477,.662,.349)
            pane(VENT,x,x+1.579,19.84,1.36,.666,.381)
        for j in range(6):
            x=60.6+j*2.18
            lights.box(SLATE,x,13.003+j*.358,-14+s*(22.84-.557*j),1.443,2.513,1.513)
            lights.box(AMBER,x,13.884+j*.358,-14+s*(23.547-.557*j),1.168,.174,.431)


def pilot_house(b):
    support=b.part('Flight deck | flared pilothouse base',bevel=.231,steps=2)
    support.hull(SLATE,(29.923,37.312,-13.981,2.135,16.327,1.487),
        (36.209,39.715,-14,5.478,19.892,3.104),(45.651,40.213,-14,5.446,21.156,2.862),
        (54.773,40.221,-14,3.694,19.782,2.421),(59.398,41.231,-14,1.411,14.251,1.214))
    support.hull(STONE,(29.492,43.441,-14,2.439,14.659,1.654),
        (36.366,43.421,-14,3.016,23.287,2.081),(50.37,43.824,-14,2.675,23.389,1.929),
        (59.972,43.586,-14,1.857,17.052,1.011))
    support.hull(RUBBER,(30.177,47.622,-14,1.69,16.793,.621),
        (36.031,47.821,-14,2.219,24.149,.894),(50.081,47.829,-14,2.208,24.246,.872),
        (60.413,47.05,-14,2.493,16.012,.799))
    lid=b.part('Pilothouse | chamfered crown','Livery',.211,2)
    lid.hull(STONE,(29.326,49.968,-14,.943,16.861,.63),
        (35.441,50.425,-14,1.321,24.946,.954),(50.442,50.474,-14,1.334,24.918,.954),
        (60.73,49.419,-14,.842,16.676,.597))
    support.hull(BONE,(31.428,51.015,-14,.844,15.365,.644),
        (36.228,51.529,-14,1.205,21.839,.926),(49.19,51.671,-14,1.24,21.805,.956),
        (57.522,50.372,-14,.761,14.782,.573))
    glass=b.part('Four faces of the wheelhouse',bevel=.073)
    for s in S:
        for j in range(7):
            x=37.114+j*1.993
            glass.panel(GLASS,x,47.931,-14+s*24.343,1.843,2.833)
            glass.panel(AMBER if j==2 else GLASS,x,43.502,-14+s*23.497,1.249,1.046)
        for j in range(5):
            x=50.582+1.997*j
            z=24.265-.8*(x-50.081)
            glass.loft(GLASS,[[(x+d,h-.075*(x+d-50),-14+s*(z-.8*d+c))
              for h,c in ((46.453,-.21),(49.238,-.21),(49.238,.213),(46.453,.213))]
              for d in (-.912,.912)])
        for j in range(7):
            z=-14+s*(1.179+2.183*j)
            glass.panel(GLASS,60.492,47.143,z,1.996,2.981,'x')
            glass.panel(VENT,29.881,47.482,z,1.72,2.378,'x')
            glass.panel(VENT,45.127,52.96,z,7.329,1.328,'y')
        glass.box(ICE,58.234,50.381,-14+s*18.21,2.846,.27,.796)
    post=b.part('Duplex coms pedestal',bevel=.085)
    post.hull(DARK,(31.791,53.876,-14,1.031,5.664,.627),
        (35.362,54.816,-14,3.007,5.568,1.381),(39.186,53.79,-14,1.439,5.697,1.02))
    post.box(STONE,35.227,57.917,-14,2.791,1.082,16.621)
    for s in S:
        post.tube(ALLOY,(35.241,58,-14+s*7.779),(35.241,60.387,-14+s*7.779),.267,.116,n=6)
        post.box(AMBER,35.241,60.398,-14+s*7.779,.453,.378,.58)
        post.lathe(BONE,35.414,52.281,-14+s*14.544,
                     [(0,2.447),(.892,2.33),(1.935,1.696),(2.488,.857)],axis='y',n=12)


def stern(b):
    # Separate pressure bottles, broad thermal shrouds and ventral
    # maneuver drives nest under two rudder-like heat exchangers.
    shell=b.part('Power plant | split armoured sponsons',bevel=.34,steps=2)
    hot=b.part('Ceramic thrust bells')
    enamel=b.part('Drive cowling paint','Livery',.167)
    fins=b.part('Swept heat exchanger vanes',bevel=.195,steps=2)
    detail=b.part('Cooling flutes and service bands',bevel=.076)
    for s in S:
        z=-14+s*17.362
        shell.hull(lambda i,j: STONE if i in (0,1,2,6,7) else DARK,
            (-77.671,21.871,z,12.64,13.444,7.298),(-66.07,22.694,z,15.886,15.448,6.954),
            (-57.294,22.183,z,16.487,15.727,6.379),(-47.25,21.281,z,14.628,14.376,5.95),
            (-37.676,21.04,z,13.421,12.719,5.271))
        enamel.hull(STONE,(-68.31,22.617,z,15.893,15.682,6.741),
            (-63.172,22.56,z,16.572,15.995,6.743))
        enamel.hull(STONE,(-57.201,22.198,z,16.902,16.119,6.258),
            (-55.428,22.104,z,16.689,15.91,6.217))
        def bell(tile,rings,n=20,y=22.052,cap=False):
            hot.lathe(tile,0,y,z,rings,axis='x',n=n,cap=cap)
        bell(SLATE,[(-72.18,13.678),(-77.96,14.536),(-79.213,14.972),(-82.287,13.873)])
        bell(lambda i,j: DARK if i%4 else ALLOY,[(-81.188,13.083),(-87.996,13.972),(-88.963,13.497),
                  (-88.784,12.837),(-87.165,12.022),(-84.641,11.779),(-81.06,10.834)])
        bell(ICE,[(-85.88,11.931),(-86.27,10.309)])
        bell(GLASS,[(-86.27,10.309),(-86.811,8.891)])
        bell(ICE,[(-86.811,8.891),(-86.611,7.819)])
        bell(DARK,[(-87.883,3.667),(-86.611,7.819)],cap=True)
        for j in range(16):
            a=(j+.5)*pi/8
            def p(x,r):return (x,22.052+r*cos(a),z+r*sin(a))
            hot.tube(RUBBER,p(-87.941,13.882),p(-79.552,14.486),.387,.871,n=4)
        bell(DARK,[(-76.426,3.905),(-69.722,4.176),(-60.524,4.925),
                   (-46.876,5.287),(-38.364,3.007)],12,8.655)
        bell(ALLOY,[(-78.853,3.751),(-73.314,4.179)],12,8.655,True)
        bell(ICE,[(-78.941,3.33),(-78.364,3.47)],12,8.655,True)
        def foil(x,y,a,d):
            return [(x-a,y,z-d),(x+a,y,z-d),(x+a,y,z+d),(x-a,y,z+d)]
        fins.loft(STONE,[foil(-61.815,32.664,15.146,5.628),foil(-63.937,38.281,12.892,4.126),
                         foil(-72.681,49.726,4.571,1.768)])
        enamel.loft(STONE,[foil(-72.626,49.559,4.708,1.866),foil(-75.362,54.219,3.266,1.173)])
        detail.box(AMBER,-77.294,54.251,z,2.581,.439,2.448)
        for j in range(7):
            detail.box(DARK,-64.15-.984*j,39.289+j*1.323,z,
                       16.594-1.361*j,.799,8.535-.562*j)
        # Engine access inset and grille undercut by a return lip.
        def patch(tile,path,r,d):
            detail.plate(tile,path,z+s*r,d)
        patch(RUBBER,[(-75.106,20.51),(-71.853,26.335),(-55.124,29.727),(-45.215,27.828),
                      (-42.483,20.963),(-45.337,16.113),(-68.807,15.243)],14.746,3.174)
        patch(SLATE,[(-74.233,20.816),(-71.371,25.792),(-55.198,28.938),(-45.939,27.263),
                     (-43.207,20.912),(-45.781,16.77),(-68.586,15.933)],16.359,.455)
        patch(VENT,[(-71.63,20.61),(-69.049,24.911),(-56.594,26.349),(-56.509,18.119),
                    (-68.188,17.919)],16.626,.353)
        for j in range(6):
            detail.box(ALLOY,-68.379+j*2.147,21.934,z+s*16.91,.486,7.577,.615)
        for j in range(4):
            detail.box(ICE,-54+j*2.169,18.515,z+s*16.639,1.519,.379,.334)
        enamel.plate(STONE,[(-54.83,20.143),(-51.938,26.863),(-46.716,25.883),(-45.083,21.058),
                             (-46.691,20.141)],z+s*16.667,.42)
        detail.box(GLASS,-49.777,22.763,z+s*16.901,4.619,1.194,.293)


def freight(p,c,x,h,z):
    h+=HEIGHT/2
    # Painted corrugations, twistlock plates and the waybill are one
    # colour/normal/roughness stamp on the actual front of the box.
    end=BOX_FACE+PALETTE.index(c)
    p.box(lambda i,j:end if j<0 else c,x,h,z,LENGTH,HEIGHT,DEPTH)


def stacks(b):
    # The rail side sees the ribs on the leading stack. The rear rows
    # carry the same physical 40-foot boxes and vary in deck count.
    rack=b.part('Intermodal cells | forty foot boxes')
    ties=b.part('Deck stanchions and liquid feeds',bevel=.086)
    for j,tiers in enumerate((3,5,4,4,5)):
        x=-30.58+j*13.348
        rack.box(DARK,x,36.579,-12.764,13.263,.742,40.214)
        for k in range(tiers):
            # Under the exposed upper course, neighbouring containers
            # share a single solid of the same paint and dimensions.
            groups=[(q,q) for q in range(14)] if k==tiers-1 else [(0,3),(4,7),(8,11),(12,13)]
            for q,last in groups:
                z=6.007-q*2.672
                c=PALETTE[(4*j+3*k+q//4)%len(PALETTE)]
                if q==last:freight(rack,c,x,36.96+k*2.703,z)
                else:
                    extent=(last-q)*2.672
                    stamp=BOX_FACE+PALETTE.index(c)
                    rack.box(lambda i,j:stamp if j<0 else c,x,38.2555+k*2.703,z-extent/2,
                             LENGTH,HEIGHT,DEPTH+extent)
        for s in S:
            z=7.734 if s==1 else -30.093
            for u in ([x-6.669,x+6.669] if j==4 else [x-6.669]):
                ties.box(SLATE,u,42.866,z,.971,13.321,1.421)
                ties.box(BONE,u,42.911,z+.748*s,.524,13.059,.328)
                ties.box(GOLD,u,49.372,z,1.197,1.897,1.684)
                ties.box(AMBER,u,50.24,z,.851,.339,1.247)
        for q in range(14):
            rack.panel(ALLOY,x,36.906+tiers*2.703,4.832-q*2.672,12.112,.147,'y')
    for j in range(4):
        z=-32.393-3.616*j
        ties.tube(ALLOY if j%2 else TEAL,(-42,36.171,z),(36,36.171,z),1.562,n=9)
        for x in (-29,-12,5,22):
            ties.lathe(DARK,x,36.171,z,[(0,1.746),(1.066,1.746)],'x',8,False)
    for j in range(6):
        x=-34.327+13.228*j
        ties.hull(SLATE,(x-6.112,23.174,-47.167,6.872,2.419,1.845),
            (x+6.118,23.174,-47.167,6.872,2.419,1.845))
        ties.box(VENT,x,23.618,-49.629,10.276,7.247,.373)
        ties.box(GOLD,x,18.216,-49.635,9.776,.831,.33)


def shoes(b):
    pads=b.part('Shock absorbing landing shoes',bevel=.091)
    for s in S:
        for z in (8.4,-34):
            for x,h in [(28*s,5.69),(57*s,8.677)]:
                pads.hull(RUBBER,(x-6.414,.57,z,.489,3.926,.349),
                    (x-5.616,.59,z,.59,4.692,.38),(x+5.616,.59,z,.59,4.692,.38),
                    (x+6.414,.57,z,.489,3.926,.349))
                pads.box(ALLOY,x,1.394,z,12.141,.718,9.196)
                pads.box(DARK,x,1.982,z,9.661,.84,7.772)
                pads.box(SLATE,x,h,z,13.848,2.443,9.319)
                for k in S:
                    pads.tube(ALLOY,(x+3.026*k,1.972,z),(x+4.21*k,h,z),1.024,n=6)
                    pads.tube(RED,(x+3.737*k,h*.676,z),(x+4.374*k,h+1.178,z),1.477,n=6)
                    pads.tube(DARK,(x,1.728,z+1.42),(x+4.368*k,h,z+1.4),.421,n=4)
                    pads.box(CAUTION,x+4.379*k,1.093,z+4.655,3.248,.639,.347)


def galleries(b):
    pads=b.part('Passenger decks and stairways')
    shoulder=b.part('Passenger galleries | pressure cells',bevel=.108)
    paint=b.part('Passenger deck paint','Livery',.162)
    frame=b.part('Vehicle door frames',bevel=.151,steps=2)
    apertures=b.part('Illuminated passenger apertures')
    for s in S:
        def plate(part,tile,points,z,w):
            part.plate(tile,[(s*x,y) for x,y in points],z,w)
        plate(shoulder,STONE,[(17.29,11.367),(17.29,26.173),(24.688,31.992),
                             (41.371,31.487),(49.913,26.771),(49.913,14.684),
                             (43.292,11.349)],14.938,5.055)
        plate(paint,STONE,[(17.639,12.366),(17.637,25.57),(24.792,31.154),
                          (35.152,31.125),(25.135,12.278)],17.593,.639)
        plate(paint,STONE,[(28.867,12.314),(38.808,31.012),(41.512,30.934),
                          (31.486,12.321)],17.669,.584)
        plate(shoulder,DARK,[(19.322,17.44),(20.867,22.584),(47.283,22.567),
                            (48.983,17.824),(46.256,16.168),(21.518,16.238)],17.949,.993)
        for j in range(13):
            x=(21.891+j*2.016)*s
            apertures.panel(GLASS if j%5 else ICE,x,20.859,18.535,1.63,1.834)
            apertures.panel(GLASS if j%4 else AMBER,x,18.376,18.535,1.375,1.117)
        for j in range(5):
            x=(24.763+j*3.614)*s
            apertures.panel(VENT,x,25.437,18.056,2.758,2.796)
            apertures.box(DARK,x,32.546,17.824,2.528,1.316,.643)
            apertures.box(ICE,x,32.567,18.154,1.927,.714,.223)
        plate(frame,DARK,[(14.254,3.453),(14.246,28.519),(19.947,33.592),(24.333,33.601),
                          (24.273,31.476),(18.469,24.629),(18.241,3.42)],17.721,3.329)
        plate(frame,STONE,[(14.811,4.087),(14.811,27.763),(19.607,32.297),
                           (21.351,32.229),(17.627,26.086),(17.575,4.002)],19.313,.711)
        apertures.box(DARK,16.134*s,14.569,19.841,1.827,20.079,.548)
        for j in range(6):
            apertures.box(ICE if j%2 else AMBER,16.139*s,5.977+j*3.254,20.181,.548,2.478,.344)
        # Specified 2.3 metre personnel entrance, a continuous 29 m
        # promenade and thirty-six steps descending outside the ramp.
        pads.box(SLATE,32.163*s,6.346,18.513,29.698,.508,4.792)
        pads.box(DARK,32.173*s,6.021,20.677,29.742,.597,.62)
        pads.box(ICE,32.163*s,6.146,21.039,29.283,.109,.149)
        for u in [22.347*s,44.271*s]:
            pads.box(OXIDE,u,8.312,16.274,4.303,3.416,.361)
            pads.box(RUBBER,u,7.936,16.485,2.743,2.673,.443)
            pads.box(ALLOY,u,7.741,16.714,2.127,2.282,.081)
            pads.box(DARK,u,7.74,16.787,.066,2.251,.063)
            pads.box(AMBER,u,9.39,16.799,2.761,.127,.173)
            for t in S:
                pads.box(GLASS,u+.526*t,8.096,16.795,.689,.645,.053)
                pads.box(ICE if t==s else GOLD,u+1.658*t,7.937,16.555,.14,1.953,.18)
        for h in [7.063,7.688]:pads.box(ALLOY,32.267*s,h,20.714,29.533,.102,.08)
        for i in range(17):pads.box(ALLOY,(17.56+i*1.832)*s,7.141,20.714,.108,1.107,.106)
        for i in range(36):
            h=6.6*(35.5-i)/36
            x=(47.21+i*.417)*s
            pads.box(STONE if i%9 else GOLD,x,h,18.595,.427,6.6/36,3.391)
            if i%3==0:
                for t in S:pads.box(ALLOY,x,h+.52,18.595+1.648*t,.087,1.16,.087)
        for t in S:
            z=18.595+t*1.65
            pads.tube(SLATE,(47*s,6.409,z),(61.34*s,.198,z),.187,n=6)
            pads.tube(GOLD,(47*s,7.664,z),(62.016*s,1.065,z),.106,n=6)
        for j in range(5):
            x=(19.133+6.161*j)*s
            pads.tube(SLATE,(x,3.871,15.07),(x,6.165,20.251),.29,n=6)
        for j in range(7):
            x=s*(26.714+j*2.01)
            pads.box(GLASS,x,8.566,16.12,1.741,1.621,.616)
    frame.box(SLATE,0,30.102,17.572,28.921,6.245,2.424)
    frame.box(DARK,0,30.523,18.712,26.825,3.502,1.19)
    frame.box(GOLD,0,28.346,18.721,27.647,.487,.988)
    for j in range(-6,7):
        apertures.panel(GLASS if j%4 else AMBER,j*1.99,30.463,19.401,1.712,2.521)


def hold(b):
    room=b.part('Intermodal hold | mezzanines and tracks',bevel=.083)
    wall=b.part('Vehicle deck | truss frames and stored trades')
    room.box(SLATE,0,FLOOR-.768,-2.57,33.221,1.536,2*(LIP+2.57))
    room.box(TEAL,0,15.011,-21.694,30.558,23.464,.815)
    room.box(ALLOY,0,26.235,-2.481,30.772,.921,38.599)
    room.box(SLATE,0,9.062,-21.11,10.913,10.067,.611)
    room.box(RIBS,0,9.123,-20.638,10.154,9.447,.453)
    room.box(ALLOY,0,17,-21.038,28.201,1.367,1.12)
    for s in S:
        room.box(STONE,15.164*s,15.027,-2.557,.761,23.831,38.554)
        wall.box(ICE,5.287*s,9.04,-20.336,.308,8.865,.261)
        wall.box(AMBER,7.003*s,16.963,-20.388,11.565,.567,.371)
        for h in (7.205,16.74):
            room.box(SLATE,12.732*s,h,-2,4.402,.584,31.205)
            wall.box(GOLD,10.456*s,h,-2,.359,.479,31.189)
        for i in range(4):
            z=13.658-i*9.767
            wall.box(ALLOY,13.671*s,14.784,z,1.646,22.471,1.28)
            wall.tube(SLATE,(13.288*s,18.969,z),(7.508*s,25.242,z),.7,n=6)
            wall.box(RUBBER,12.648*s,19.883,z+.22,1.157,4.776,1.435)
            wall.box(AMBER,12.635*s,19.866,z+1.021,.587,3.89,.367)
            wall.box(DARK,5.63*s,25.289,z,10.91,.942,1.477)
            wall.box(ICE,5.627*s,24.731,z,9.247,.468,.779)
            for k in range(3):
                h=7.618+2.807*k
                v=9.293-i*8.021
                wall.box(PALETTE[(i+2*k)%8],12.29*s,h+1.306,v,3.62,2.612,6.422)
                wall.box(DARK,12.29*s,h+1.283,v+3.233,3.089,1.925,.109)
                wall.box(GOLD,12.29*s,h+1.283,v+3.327,.221,1.928,.131)
        for k in range(3):
            freight(wall,PALETTE[(2*k+1+s)%8],6.7*s,17.729+2.672*k,-19.13)
        wall.box(ALLOY,3.26*s,3.536,1.91,.674,.072,30.18)
        wall.box(GOLD,5.57*s,3.538,7.888,.231,.066,18.213)
        for j in range(9):
            wall.box(GOLD if j%3 else ICE,s*8.67,3.632,15.418-j*3.995,1.781,.217,.614)


def doors(b):
    ramp=b.part('Hinged shell and rail extensions','Ramp',.061)
    visor=b.part('Hydraulic visor','Visor',.058)
    reach=hypot(18.4,3.45)
    ramp.loft(SLATE,[[(-w,h,0),(w,h,0),(w,h,d),(-w,h,d)] for h,w,d in
                     [(0,14.08,.964),(reach-5.52,14.08,.964),(reach-1,14.08,.207),(reach,13.16,.041)]])
    ramp.box(STONE,0,6.88,.981,26.92,12.424,.25)
    ramp.plate(OXIDE,[(-13.11,8.628),(-8.827,5.244),(8.827,5.244),(13.11,8.628),
                      (13.11,11.559),(8.586,8.294),(-8.586,8.294),(-13.11,11.559)],1.141,.229)
    ramp.box(VENT,0,11.065,1.075,12.317,1.647,.445)
    for j in range(15):
        v=.834+1.134*j
        ramp.panel(TREAD,0,v,-.024,26.771,1.035)
        for s in S:
            ramp.panel(DARK,s*10.16,v,-.036,3.65,.811)
            ramp.panel(STONE,s*10.16,v,-.064,2.568,.161)
    ramp.box(CAUTION,0,reach-.585,-.042,25.717,.846,.146)
    visor.box(STONE,0,0,2.16,28.248,.891,4.331)
    visor.box(OXIDE,0,-.43,2.764,28.202,.28,2.687)
    visor.box(VENT,0,.378,1.618,27.838,.391,1.685)
    for j in range(-6,7):visor.box(ALLOY,j*2.154,-.527,2.142,.479,.253,4.038)
    for s in S:
        ramp.box(DARK,s*13.447,8.832,-.104,.951,17.36,.426)
        ramp.box(GOLD,s*13.447,8.832,-.32,.861,17.334,.114)
        for j in range(8):ramp.box(AMBER,s*13.447,1.305+2.128*j,-.392,.435,1.363,.066)
        ramp.box(RUBBER,s*3.26,9.108,-.024,.827,18.182,.057)
        ramp.box(ALLOY,s*3.26,9.105,-.056,.471,18.176,.03)
        ramp.box(GOLD,s*5.57,9.105,-.025,.244,18.154,.038)
        for x in (8.626,12.314):
            ramp.box(SLATE,x*s,5.56,1.16,.931,10.14,.461)
            for j in range(5):ramp.box(ALLOY,x*s,1.33+2.187*j,1.357,1.142,.332,.285)
        ramp.tube(SLATE,(10.1*s,0,0),(15.1*s,0,0),.75,n=12)
        ramp.tube(ALLOY,(13.172*s,13.14,0),(14.765*s,13.14,0),.463,n=10)
        visor.tube(SLATE,(13.21*s,0,0),(15.141*s,0,0),.704,n=12)
    for name,width,depth,size in [('Shrouds',14.41,0,.176),('Lines',5.219,2.101,.095)]:
        cable=b.part(name+' | lift wires',name)
        for s in S:
            for t in S:
                cable.box(DARK if t==1 else ALLOY,(width+.235*t)*s,depth*t,.5,size,size,1)


def craneway(b):
    fixed=b.part('Apron | bridge crane track and trestles',bevel=.087)
    lamps=b.part('Cargo interlock lamps','Alerts')
    rack=b.part('Apron | ground service rack','Rack',.064)
    for s in S:
        z=RAIL+s*5.023
        fixed.box(DARK,-25.31,13.747,z,81.01,1.172,1.315)
        fixed.box(GOLD,-25.31,14.506,z,81.08,.711,1.406)
        fixed.box(ALLOY,-25.31,14.993,z,80.997,.273,.616)
        fixed.box(SLATE,-25.31,13.249,z,81.011,.257,1.573)
        for j in range(20):
            x=-63+j*3.99
            fixed.panel(ALLOY if j%4 else STONE,x,13.974,z+.731,2.862,.203)
            fixed.box(DARK,x+1.55,13.846,z,.261,1.528,1.577)
        for x in [-63.3,12.71]:
            fixed.box(RUBBER,x,.579,z,4.492,1.158,3.536)
            fixed.box(SLATE,x,1.51,z,3.744,.832,2.747)
            fixed.box(GOLD,x,7.506,z,2.33,11.417,1.959)
            fixed.box(SLATE,x,7.62,z+1,.91,11.058,.123)
            fixed.box(ICE,x,7.62,z+1.096,.198,10.6,.089)
            fixed.box(DARK,x,12.915,z,3.468,.747,2.73)
            fixed.box(CAUTION,x,.568,z+1.792,4.148,.803,.146)
            fixed.tube(GOLD,(x,9.72,z),(x+(4.337 if x<0 else -4.337),13.73,z),.505,.337,6)
            fixed.box(DARK,x,15.131,z,1.651,.612,1.67)
            lamps.box(AMBER,x,15.881,z,.772,1.023,.734)
        fixed.box(ALLOY,s*3.26,.036,(RAIL+6+LIP+18.4)/2,.674,.072,RAIL+6-LIP-18.4)
        fixed.box(GOLD,s*5.57,.038,44.1,.231,.065,16.36)
        for j in range(8):fixed.box(BONE if j%3 else AMBER,s*6.2,.056,37+2.235*j,.615,.054,.218)
        rack.box(RUBBER,0,RACK/2,s*1.987,14.138,RACK,1.105)
        rack.box(ALLOY,0,RACK-.179,s*1.987,14.246,.357,1.138)
        rack.box(GOLD,6.818*s,1.101,0,.622,2.199,5.21)
        fixed.box(DARK,16.279*s,27.133,19.29,2.522,1.403,1.561)
        lamps.box(AMBER,s*16.279,27.176,20.141,2.054,.832,.448)
        for j in range(3):
            z=36.503+5.231*j
            fixed.box(SLATE,8.624*s,.661,z,.683,1.322,.714)
            lamps.box(AMBER,8.624*s,1.571,z,.717,.583,.711)
    for x in [-63.3,12.71]:fixed.box(GOLD,x,13.98,RAIL,2.388,1.39,10.132)
    for j in range(3):
        for k in range(2 if j==1 else 1):
            freight(fixed,PALETTE[3+j+k],-16.9-13.82*j,.078+2.711*k,52.01)


def trolley(b):
    truck=b.part('Traveling crane | winding drums','Crane',.079)
    cab=b.part('Traveling crane | operator cabin','Crane',.122,2)
    frame=b.part('Magnetic container locks','Spreader',.077)
    for s in S:
        truck.box(DARK,0,15.522,5.023*s,14.152,.783,1.895)
        for t in S:
            x=5.167*t
            truck.box(SLATE,x,15.707,5.023*s,3.146,1.133,2.318)
            truck.tube(RUBBER,(x,15.815,5.469*s),(x,15.815,6.33*s),.732,n=10)
            truck.tube(ALLOY,(x,15.815,6.33*s),(x,15.815,6.411*s),.436,n=10)
            truck.box(AMBER,x,16.881,5.544*s,.606,.488,.603)
            frame.box(RUBBER,5.383*s,.113,t*2.192,1.879,.226,.876)
        truck.box(GOLD,s*5.219,16.613,0,2.105,1.211,11.976)
        truck.box(ICE,s*5.219,16.523,6.012,.939,.29,.079)
        truck.tube(ALLOY,(s*5.219,15.891,-3.292),(s*5.219,15.891,3.292),.723,n=10)
        for j in range(-3,4):
            truck.tube(RUBBER,(s*5.219,15.891,j-.248),(s*5.219,15.891,j+.272),.743,n=8)
        frame.box(GOLD,0,.424,2.162*s,12.77,.758,.882)
        frame.box(CAUTION,0,.409,2.595*s,12.74,.512,.075)
        frame.box(SLATE,5.422*s,.517,0,1.836,.999,5.334)
        frame.box(GOLD,s*5.4,.884,0,1.488,.597,5.447)
    truck.box(GOLD,0,16.857,0,11.8,1.201,3.412)
    cab.box(SLATE,0,17.658,3.461,6.1,1.386,5.24)
    cab.hull(GOLD,(-2.972,18.912,3.811,1.096,1.934,.532),(-2.316,19.14,3.847,1.413,2.316,.536),
             (2.316,19.14,3.847,1.413,2.316,.536),(2.972,18.912,3.811,1.096,1.934,.532))
    cab.box(RUBBER,0,19.284,4.163,5.474,1.621,4.327)
    for j in range(-1,2):cab.box(GLASS,j*1.636,19.258,6.326,1.497,1.356,.173)
    cab.box(BONE,0,20.295,4,5.93,.35,5.303)
    cab.box(ICE,0,20.207,6.668,4.346,.171,.064)


def freight_car(b):
    bed=b.part('Rail transfer | wheelsets and suspension','Carrier',.064)
    casing=b.part('Rail transfer | steel deck and composite bumpers','Carrier',.099,2)
    casing.box(DARK,0,.941,0,7.214,.897,7.519)
    casing.hull(GOLD,(-3.868,1.511,0,.359,3.424,.174),(-3.143,1.511,0,.359,3.997,.159),
                (3.143,1.511,0,.359,3.997,.159),(3.868,1.511,0,.359,3.424,.174))
    casing.box(SLATE,0,1.899,0,7.83,.182,6.042)
    casing.box(CAUTION,0,1.22,4.189,3.966,.538,.167)
    lift=b.part('Receiving cradle | telescopic rails','Lift',.063)
    stage=b.part('Receiving cradle | lower jack')
    pallet=b.part('Four ISO containers | locked stack','Pallet',.054)
    pallet.box(SLATE,0,.1845,0,12.64,.369,5.169)
    for s in S:
        for t in S:
            x=3.26*s
            z=2.82*t
            bed.tube(RUBBER,(x-.712,.541,z),(x+.712,.541,z),.462,n=16)
            bed.tube(ALLOY,(x+.706*s,.541,z),(x+.759*s,.541,z),.329,n=12)
            bed.box(DARK,s*3.068,1.339,3.856*t,1.188,.704,.594)
            bed.box(AMBER if t<0 else ICE,s*3.068,1.39,4.153*t,.862,.306,.12)
            bed.box(SLATE,x,1.228,2.728*t,1.619,.391,.791)
            stage.box(GOLD,s*5.41,FLOOR+.762,BERTH+t*2.031,1.622,1.312,1.297)
            lift.box(ALLOY,s*5.41,-.5,BERTH+t*2.031,1.02,1,.913)
        bed.box(DARK,0,1.245,s*3.945,4.528,1.054,.443)
        bed.box(VENT,s*3.781,1.48,0,.312,.613,3.11)
        stage.box(DARK,s*5.41,FLOOR+.414,BERTH,2.073,.828,7.26)
        lift.box(GOLD,s*5.41,-.062,BERTH,1.716,.124,5.635)
        for i in range(2):
            h=.369+i*2.711
            freight(pallet,PALETTE[(2*i+1+s)%8],0,h,s*(DEPTH+.11)/2)
            if i==0:pallet.box(RUBBER,0,h+HEIGHT+.06,s*(DEPTH+.11)/2,12.15,.12,2.32)
        pallet.box(GOLD,5.817*s,SHELF/2,0,.206,SHELF,5.4)
        pallet.box(DARK,2.229*s,SHELF/2,0,.255,SHELF,5.377)
        pallet.box(GOLD,2.229*s,SHELF/2,0,.126,SHELF,5.434)


def pose(b,t,key=False):
    """Translated joints match the live simulation. The loaded bogies
    follow the changing grade and the fork contacts the pallet at y=0."""
    u=min(t,180-t)
    def move(start,end):
        f=min(1,max(0,(u-start)/(end-start)))
        v=min(f,1-f)
        d=v*v/.42 if v<.21 else v-.105
        return d/.79 if f<.5 else 1-d/.79
    def ground(z):
        if z<=LIP:return FLOOR
        if z<LIP+18.4:return FLOOR-3.45*(z-LIP)/18.4
        return max(0,.05-.19*(z-LIP-18.4))
    a=(move(13,29)-move(76,86))*(pi/2+atan2(3.45,18.4))
    b.pose('Ramp',(0,FLOOR,LIP),a,key=key)
    b.pose('Visor',(0,26.46,17.85),pi/2-1.73*(move(8,13)-move(86,90)),key=key)
    dy=23.65-FLOOR-13.14*cos(a)
    dz=LIP-17.76+13.14*sin(a)
    b.pose('Shrouds',(0,23.65,17.76),atan2(dy,dz),(1,1,hypot(dy,dz)),key)
    x=PICKUP*(1-move(11,26)+move(39,56))
    y=RACK+(4.931-RACK)*move(6,11)-(4.931-FLATBED)*move(26,31)
    h=12.26+(RACK+SHELF-12.26)*move(0,5)+y-RACK+(12.26-FLATBED-SHELF)*move(32,38)
    b.pose('Rack',(PICKUP,0,RAIL))
    b.pose('Crane',(x,0,RAIL),key=key)
    b.pose('Spreader',(x,h,RAIL),key=key)
    b.pose('Lines',(x,15.21,RAIL),pi/2,(1,1,15.21-h-1.112),key)
    z=RAIL+(BERTH-RAIL)*(move(37,55)-move(62,78))
    half=2.82
    for i in range(3):
        aa,bb=ground(z-half),ground(z+half)
        level=(aa+bb)/2
        pitch=atan2(aa-bb,2*half)
        half=2.82*cos(pitch)
    b.pose('Carrier',(0,level,z),pitch,key=key)
    jack=1.55+3.446*move(56,61)
    b.pose('Lift',(0,FLOOR+jack,0),scale=(1,jack,1),key=key)
    if u<31:b.pose('Pallet',(x,y,RAIL),key=key)
    elif jack>FLATBED:b.pose('Pallet',(0,FLOOR+jack,BERTH),key=key)
    else:b.pose('Pallet',(0,level+FLATBED*cos(pitch),z+FLATBED*sin(pitch)),pitch,key=key)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('liner',args[0],13.242)
    for group in (pressure_hull,pilot_house,stern,stacks,shoes,galleries,hold,doors,
                  craneway,trolley,freight_car):
        group(b)
    b.finish()
    b.tint('Livery',(1,.142,.048))
    b.animate(180,lambda t:pose(b,t,True),44)
    b.inspection((125,60,231),(0,21,-4),46,3.4)
    b.deliver(args,min_bevel=.201)
