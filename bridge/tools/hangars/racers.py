"""Switchback. Twin boom and single fin sprint skiffs for Blender 4.5.

Use overhaul_sheets.py racers first and pass the resulting folder here.
All axes and pivot origins are in deck metres. Each compound rigid part is
kept as named, textured editable cages in the Blender scene.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from overhaul_common import (Cage, Yard, SIDES, TAU, pi, cos, sin, ringz, pixel, power,
    PEARL, SLATE, STEEL, RUBBER, VENT, SCREEN, LIGHT, COPPER, verify)

HINGE=(0,2.962,-.923)
SHELL=(16,8,2029,468)
NOSE=(11,501,1082,792)
WING=(14,818,1224,1137)
FIN=(1114,504,2032,791)
TAIL=(16,1160,1391,1504)
CUSHION=(1753,820,2033,1129)
DASH=(1259,826,1713,1111)
PLUME=(1429,1161,1709,1495)
PETAL=(1744,1168,2017,1486)
# The asset's edit view uses red and teal. The racing stand recolours
# these same movable panels according to its team and bay selection.
IVORY=(431,618,478,638)


def profile(row,exponent,angles):
    z,x,y,w,h=row
    def sample(a):
        return (x-w*power(sin(a*pi/180),exponent),y+h*power(cos(a*pi/180),exponent),z)
    return [sample(a) for a in angles]


def shell(yard,key,title,rows,tex,exponent=.73,stripe=True,caps=True,bevel=0):
    # The narrow centre stripe is cut into the shell with a shared edge.
    angles=[0,4.8,19,34,51,73,90,114,137,158,180]
    angles+= [-a for a in reversed(angles[1:-1])]
    rings=[profile(row,exponent,angles) for row in rows]
    a,b=rows[0][0],rows[-1][0]
    skin=Cage()
    def uv(i,j):
        return [pixel(tex,(rows[k][0]-a)/(b-a),abs(angles[l%20])/180)
            for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    flash,metal=Cage(),Cage()
    def seam(i,j):
        # Lacquer, white registration bands and natural-metal radiator
        # plates meet on the same cage, without decals floating above it.
        if not stripe:return None
        middle=(rows[i][0]+rows[i+1][0])*.5
        sector=min(j,19-j)
        if tex==SHELL:
            if -5.674<middle<-5.501 or .287<middle<.517:return flash
            if 3<=sector<=6 and (-4.503<middle<-2.027 or -.859<middle<.177):return metal
            if middle< -6.524 or middle>1.183:return metal
        if tex==NOSE:
            if 6.631<middle<6.763 and a<3.8:return flash
            if sector in (2,3) and middle>7.69:return metal
        if tex==TAIL and 4<=sector<=6 and middle<-4.192:return metal
        if sector==0:return flash
        return None
    skin.loft(rings,RUBBER,uv,skip=lambda i,j:seam(i,j) is not None,caps=caps)
    yard.add(title,key+'Paint',skin,bevel,segments=1)
    if not stripe:return
    for i,row in enumerate(rings[:-1]):
        for j in range(len(row)):
            section=seam(i,j)
            if section is None:continue
            k=(j+1)%len(row)
            section.plate([row[j],row[k],rings[i+1][k],rings[i+1][j]],IVORY,
                          None if section is flash else uv(i,j))
    yard.add(title+' · registration stripes',key+'Flash',flash)
    yard.add(title+' · aluminium heat shield',key+'Body',metal)


def wing(yard,key,title,rows,s,tex=WING):
    # The trailing edge, main spar and leading edge all follow different
    # curves. Thin symmetric aerofoil sections close at each tip.
    arc=[(0,0),(.056,.418),(.23,.887),(.528,1),(.853,.764),(.973,.318),
         (1,0),(.973,-.318),(.853,-.764),(.528,-1),(.23,-.887),(.056,-.418)]
    a,b=rows[0][0],rows[-1][0]
    rings=[[(x*s,y+h*f,z1+(z2-z1)*u) for u,f in arc] for x,y,z1,z2,h in rows]
    foil=Cage()
    def mapping(i,j):
        return [pixel(tex,(rows[k][0]-a)/(b-a),arc[l%len(arc)][0])
                for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    foil.loft(rings,SLATE,mapping,flip=s<0)
    yard.add(title,key+'Paint',foil)


def sail(yard,key,title,rows,part='Paint',origin=(0,0,0)):
    arc=[(0,0),(.076,.513),(.384,.947),(.712,1),(.928,.739),(1,0),
        (.928,-.739),(.712,-1),(.384,-.947),(.076,-.513)]
    blade=Cage()
    rings=[[(x+w*f,y,z1+(z2-z1)*u) for u,f in arc] for y,x,z1,z2,w in rows]
    a,b=rows[0][0],rows[-1][0]
    def uv(i,j):
        return [pixel(FIN,arc[l%10][0],1-(rows[k][0]-a)/(b-a))
                for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    blade.loft(rings,RUBBER,uv)
    yard.add(title,key+part,blade,origin=origin)


def bow(yard,key,twin):
    rows=[(3.449,0,1.281,1.039,.482),(3.783,0,1.267,1.062,.488)]
    rows+=[(4.212,0,1.241,1.218,.469),(5.587,0,1.208,1.173,.413),
        (6.213,0,1.187,1.031,.386),(7.217,0,1.133,.61,.279),
        (7.951,0,1.089,.204,.107)] if twin else [
        (4.123,0,1.237,1.027,.466),(5.079,0,1.187,.858,.414),
        (6.617,0,1.107,.654,.34),(7.807,0,1.047,.457,.253),
        (8.729,0,.991,.334,.195),(9.314,0,.956,.128,.092)]
    rows.insert(5,(6.628,0,1.159 if twin else 1.107,
        .851 if twin else .653,.341 if twin else .339))
    rows.insert(6,(6.766,0,1.147 if twin else 1.099,
        .791 if twin else .631,.329 if twin else .331))
    shell(yard,key,'Carbon nosecone and sensor spine',rows,NOSE,.687)
    rim=Cage()
    for s in SIDES:
        if twin:
            wing(yard,key,'Canard · paired outrigger',[
                (.39,1.221,3.797,6.594,.182),(1.161,1.09,4.153,6.549,.158),
                (1.734,.911,4.61,6.595,.143),(2.286,.861,5.134,6.608,.114),
                (2.87,.946,5.752,6.59,.066)],s)
            shell(yard,key,'Forward stabiliser boom',[
                (3.975,s*1.417,1.09,.124,.091),(4.719,s*1.592,1.137,.388,.311),
                (5.887,s*1.73,1.148,.493,.386),(6.659,s*1.738,1.18,.478,.351),
                (8.138,s*1.645,1.206,.308,.262),(8.717,s*1.596,1.23,.216,.166),
                (9.139,s*1.574,1.255,.107,.099)],NOSE,.698)
            rim.rod((s*1.574,1.255,9.132),(s*1.574,1.255,9.18),.087,LIGHT,n=8)
            rim.rod((s*1.083,1.31,4.572),(s*1.503,1.103,4.816),.061,STEEL,n=6)
        else:
            wing(yard,key,'Forward slotted splitter',[
                (.221,.858,6.798,8.764,.167),(.914,.725,6.915,8.482,.134),
                (1.822,.627,6.794,8.139,.091),(2.316,.608,6.706,7.979,.074),
                (2.613,.759,6.674,7.461,.047)],s)
            sail(yard,key,'Ground effect tip',[
                (.585,s*2.463,6.21,8.005,.067),(.778,s*2.479,6.077,8.1,.085),
                (1.177,s*2.501,6.346,7.532,.063),(1.309,s*2.523,6.53,7.199,.034)])
            rim.rod((s*2.494,.813,8.071),(s*2.503,1.181,7.532),.034,LIGHT,n=6)
            rim.rod((s*.432,.942,7.425),(s*1.704,.692,7.661),.036,STEEL,n=6)
    yard.add('Splitter stays and approach lamps',key+'Body',rim)


def canopy(yard,key,twin):
    rows=[(-.923,.973,1.774,2.962),(-.232,1.003,1.811,3.122),(.704,1.019,1.819,3.134),
        (1.636,1.004,1.805,3.051 if twin else 2.951),(2.422,.968,1.789,2.778 if twin else 2.625),
        (3.283,.899,1.758,2.156),(3.73,.808,1.713,1.762)]
    arches=[]
    for z,w,b,h in rows:
        arches.append([(w*power(sin(a*pi/12),.83),b+(h-b)*power(cos(a*pi/12),.83)-HINGE[1],z-HINGE[2])
            for a in range(-6,7)])
    glass=Cage()
    glass.loft(arches,RUBBER,closed=False,caps=False,flip=True)
    yard.add('Blown polyglass',key+'Glass',glass,origin=HINGE,mat=yard.glass)
    frame,trim=Cage(),Cage()
    for i,arch in enumerate(arches):
        if i in [0,5,6] or i==2 and twin:
            for a,b in zip(arch,arch[1:]):
                if i==5:frame.rod(a,b,.026,RUBBER,n=4,caps=False)
                else:trim.rod(a,b,.046,PEARL,n=4,caps=False)
        if i:
            for j in [0,3,9,12]:
                frame.rod(arches[i-1][j],arch[j],.061 if j%12==0 else .019,
                          STEEL if j%12 else RUBBER,n=4,caps=False)
    for s in SIDES:
        frame.rod((s*.646,-.157,.021),(s*.65,-.014,.002),.08,SLATE)
        frame.rod((s*.362,0,0),(s*.751,0,0),.096,RUBBER)
        frame.rod((s*.442,0,0),(s*.661,0,0),.105,STEEL)
        frame.rod((s*.964,-1.151,.691),(s*1.071,-1.151,.691),.071,STEEL)
    yard.add('Canopy · pivots and edge seals',key+'Frame',frame,origin=HINGE)
    yard.add('Canopy · racing frame',key+'FramePaint',trim,origin=HINGE)


def cockpit(yard,key):
    # Open tub follows the uneven waistline of the airframe. Seat and
    # footwell sit between the two sills, with a true gap beneath the glass.
    cell,interior,webbing=Cage(),Cage(),Cage()
    cell.loft([ringz(0,y,z,w,h,12,.498) for z,y,w,h in [
        (-1.18,.938,1.11,.392),(.33,.973,1.236,.424),(2.261,.989,1.197,.396),
        (3.341,1.001,1.051,.382),(3.898,1.111,.983,.281)]],RUBBER)
    cell.box(0,1.376,.999,1.829,.094,4.29,SLATE)
    cell.plate([(-.526,1.429,2.035),(.526,1.429,2.035),
                (.526,1.429,.734),(-.526,1.429,.734)],VENT)
    cell.loft([ringz(0,2.076,z,w,.748,12,.53) for z,w in [(-1.055,.938),(-.862,.953)]],RUBBER)
    cell.loft([ringz(0,1.612,z,w,h,12,.54) for z,w,h in [
        (-.416,.442,.196),(.194,.457,.181),(.611,.417,.123),(.736,.384,.071)]],CUSHION)
    def seat(rows,tex):
        a=[(-.844,1),(.844,1),(1,.781),(1,-.781),(.844,-1),(-.844,-1),(-1,-.781),(-1,.781)]
        back=[[(w*i,y,z+d*j-.217*(y-1.5)) for i,j in a] for y,z,w,d in rows]
        def uv(i,j):
            return [pixel(tex,.5+a[l%8][0]*.48,1-(rows[k][0]-rows[0][0])/(rows[-1][0]-rows[0][0]))
                    for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
        cell.loft(back,RUBBER,uv)
    seat([(1.516,-.163,.491,.156),(2.265,-.163,.502,.151),(2.613,-.18,.364,.126)],RUBBER)
    seat([(1.567,-.041,.431,.089),(1.888,-.042,.412,.092),(2.317,-.042,.411,.092),
        (2.51,-.061,.37,.086)],CUSHION)
    seat([(2.49,-.139,.277,.118),(2.711,-.139,.267,.144),(2.827,-.142,.187,.073)],SLATE)
    seat([(2.526,-.034,.258,.076),(2.741,-.034,.229,.06),(2.795,-.089,.182,.04)],CUSHION)
    cell.box(0,1.863,.178,.197,.129,.104,STEEL)
    for s in SIDES:
        shell(yard,key,'Curved coaming',[
            (-1.142,s*.929,1.281,.236,.452),(-.93,s*.951,1.319,.256,.457),
            (.563,s*.977,1.331,.281,.49),(1.771,s*.96,1.336,.271,.466),
            (2.437,s*.94,1.359,.239,.431),(3.743,s*.787,1.418,.194,.296)],
            (553,30,1561,332),.488,False)
        cell.rod((s*.699,2.57,-1.386),(s*.705,2.94,-.923),.128,RUBBER,.087)
        cell.rod((s*.341,2.962,-.923),(s*.791,2.962,-.923),.077,STEEL)
        cell.rod((s*.506,1.508,-.521),(s*.421,2.487,-.351),.068,RUBBER,n=6)
        cell.rod((s*.846,1.779,-.688),(s*.863,1.796,2.35),.041,STEEL,n=6)
        webbing.rod((s*.221,2.541,-.144),(s*.219,1.941,.059),.047,PEARL,n=5)
        webbing.rod((s*.219,1.941,.059),(s*.069,1.856,.123),.049,PEARL,n=5)
        cell.box(s*.454,1.651,.189,.108,.278,.672,RUBBER)
        cell.box(s*.426,1.887,-.127,.087,.319,.221,SLATE)
        webbing.rod((s*.361,1.807,.057),(s*.065,1.843,.166),.042,PEARL,n=5)
        # Sloping instrument stack, throttle, pedals and hand controls.
        u=s*.648
        interior.box(u,1.549,.938,.253,.293,2.35,RUBBER)
        interior.plate([(u-.109,1.704,1.873),(u+.109,1.704,1.873),
                        (u+.109,1.704,.721),(u-.109,1.704,.721)],SCREEN)
        for i in range(5):
            interior.box(u+s*.027,1.737,.856+i*.186,.118,.066,.071,STEEL if i%3 else COPPER)
        interior.box(u,1.742,.731,.213,.118,.158,RUBBER)
        interior.plate([(u-.09,1.804,.805),(u+.09,1.804,.805),
                        (u+.09,1.804,.662),(u-.09,1.804,.662)],DASH)
        interior.rod((s*.631,1.727,.565),(s*.603,1.981,.472),.036,STEEL,n=6)
        interior.rod((s*.603,1.981,.472),(s*.609,2.016,.317),.055,RUBBER)
        interior.box(s*.312,1.98,2.077,.581,.351,.112,RUBBER)
        interior.plate([(s*.043,1.836,2.011),(s*.586,1.836,2.011),
                        (s*.586,2.127,2.011),(s*.043,2.127,2.011)],DASH)
        interior.rod((s*.203,1.953,1.323),(s*.288,2.127,1.316),.049,STEEL,n=6)
        webbing.rod((s*.223,1.982,1.321),(s*.264,2.085,1.316),.057,PEARL,n=6)
        interior.box(s*.268,1.545,2.016,.22,.219,.068,STEEL)
        interior.rod((s*.232,1.574,2.011),(s*.243,1.732,1.973),.074,RUBBER,n=6)
    interior.box(0,1.68,2.48,1.495,.473,.874,RUBBER)
    interior.rod((0,1.676,2.42),(0,1.977,1.333),.096,SLATE,.064)
    interior.rod((-.239,1.979,1.32),(.239,1.979,1.32),.038,RUBBER)
    interior.box(0,1.984,1.294,.278,.18,.059,RUBBER)
    interior.plate([(-.108,1.934,1.257),(.108,1.934,1.257),(.108,2.051,1.257),(-.108,2.051,1.257)],DASH)
    interior.loft([ringz(0,y,z,w,h,10,.548) for z,w,h,y in [
        (2.154,.681,.075,2.134),(2.316,.753,.196,1.992),(2.852,.793,.157,1.914),
        (3.694,.843,.079,1.763)]],RUBBER)
    yard.add('Crash tub and leather bucket',key+'Body',cell)
    yard.add('Throttle quadrant and pilot instruments',key+'Body',interior)
    yard.add('Five-point harness and yoke grips',key+'Flash',webbing)


def jet(yard,key,x,h,z,r,index):
    c=Cage()
    rings=[ringz(x,h,z-d,r*radius,n=12) for d,radius in [
        (0,.916),(.265,.994),(.47,.916),(.539,.968),(1.063,.846),
        (1.089,.799),(.881,.721),(.763,.712)]]
    c.loft(rings,SLATE,caps=False,flip=True)
    c.loft([ringz(x,h,z-d,r*radius,n=12) for d,radius in [
        (.226,1),(.269,.97),(.452,.986)]],STEEL,
        lambda i,j:[pixel(STEEL if i==0 else LIGHT,u,v) for u,v in [(0,0),(0,1),(1,1),(1,0)]],
        caps=False,flip=True)
    c.turn(x,h,[(z-u,r*v,tex) for u,v,tex in [(.813,.751,LIGHT),(.888,.736,LIGHT),
        (.922,.608,RUBBER),(.941,.476,LIGHT),(.956,.376,RUBBER),
        (.959,.211,STEEL),(1.03,.169,STEEL),(1.043,.132,LIGHT)]],flip=True)
    fan=Cage()
    for j in range(14):
        def p(a,d,u):
            return x+r*d*cos((j+a)*pi/7),h+r*d*sin((j+a)*pi/7),z-u
        c.plate([p(.02,.995,.533),p(.98,.995,.533),p(.859,.848,1.116),p(.141,.848,1.116)],
                STEEL if j%2 else PLUME)
        if j%2:continue
        def v(a,d,u):
            return r*d*cos((j+a)*pi/7),r*d*sin((j+a)*pi/7),-u
        fan.plate([v(0,.154,.039),v(1.296,.184,.017),v(1.903,.622,.012),v(1.178,.627,.033)],STEEL)
        fan.plate([v(.34,.272,.049),v(.62,.271,.046),v(1.503,.617,.036),v(1.207,.626,.046)],LIGHT)
    yard.add('Exhaust cone and petal shield',key+'Body',c)
    yard.add('Spinning escape fan',key+'Fan'+str(index),fan,origin=(x,h,z-.964))


def intake(yard,key,twin):
    # The outer intake is occupied by the robot's removable test cartridge.
    # Its opposite number reverses sides when the teams exchange bays.
    c=Cage()
    h=1.755
    c.turn(0,h,[(1.468,1.136,SLATE),(1.903,1.068,STEEL),(1.978,.99,RUBBER),
        (2.053,.966,RUBBER),(2.064,.887,LIGHT),(2.106,.828,RUBBER),
        (2.114,.441,SLATE),(2.24,.354,STEEL),(2.297,.314,RUBBER),(2.359,.196,RUBBER)],n=14)
    for j in range(18):
        def p(a,d,z):
            return d*cos((j+a)*pi/9),h+d*sin((j+a)*pi/9),z
        c.plate([p(0,.338,2.115),p(.746,.338,2.14),p(1.229,.799,2.179),
                 p(.719,.824,2.128)],STEEL if j%2 else PEARL)
        c.plate([p(.392,.477,2.15),p(.591,.477,2.169),p(1.02,.766,2.188),
                 p(.925,.781,2.17)],LIGHT)
    yard.add('Inboard bypass fan',key+'Intake',c,origin=(-3.64 if twin else 3.64,0,0))


def drive(yard,key,twin):
    shell(yard,key,'Rear spar and engine cowl',[
        (-7.982,0,1.93,.374,.438),(-7.414,0,1.911,.684,.717),
        (-6.571,0,1.791,.944,.879),(-4.416,0,1.682,1.248,.991),
        (-2.619,0,1.69,1.253,1.066),(-1.627,0,1.737,1.205,1.114),
        (-.924,0,1.786,1.083,1.192)],TAIL,.702)
    jet(yard,key,0,1.935,-7.868,.533,0)
    connectors=Cage()
    for s in SIDES:
        wing(yard,key,'Swept caudal plane',[
            (.683,1.387,-4.209,1.573,.279),(1.763,1.259,-3.586,1.083,.262),
            (2.479,1.274,-3.471,1.025,.284),(3.491,1.367,-3.522,.873,.271),
            (4.069,1.472,-4.37,.107,.204),(5.11,1.638,-5.234,-1.546,.171),
            (5.618,1.816,-5.62,-2.412,.126),(6.286,2.177,-5.47,-3.814,.064)],s)
        wing(yard,key,'Rear fairing and cross spar',[
            (.882,1.884,-5.941,-2.07,.31),(1.481,1.791,-5.799,-2.511,.287),
            (2.517,1.742,-5.666,-3.38,.226),(3.761,1.81,-5.48,-4.159,.154)],s,TAIL)
        x=s*3.64
        shell(yard,key,'Race duct · '+('left' if s<0 else 'right'),[
            (-6.946,x,1.755,.688,.701),(-6.469,x,1.755,.914,.921),
            (-5.746,x,1.755,.991,.997),(-5.672,x,1.755,.998,1.007),
            (-5.499,x,1.755,1.003,1.023),(-4.492,x,1.755,1.022,1.041),
            (-2.103,x,1.755,1.131,1.093),(-.861,x,1.755,1.179,1.143),
            (.177,x,1.755,1.218,1.186),(.29,x,1.755,1.229,1.197),
            (.512,x,1.755,1.247,1.207),(.636,x,1.755,1.248,1.216),
            (1.081,x,1.755,1.225,1.204),(1.524,x,1.755,1.116,1.129)],SHELL,
            .863 if twin else .713,caps=False)
        connectors.turn(x,1.755,[(1.269,1.113,SLATE),(1.428,1.113,SLATE),
            (1.477,.994,RUBBER),(1.503,.422,STEEL)])
        jet(yard,key,x,1.755,-6.795,.824,1 if s<0 else 2)
        if twin:
            sail(yard,key,'Boom and brake support',[
                (2.392,x,-6.492,-3.058,.128),(3.079,s*3.847,-6.851,-4.019,.155),
                (4.073,s*4.193,-7.251,-4.994,.128),(4.841,s*4.454,-7.56,-5.8,.102),
                (5.047,s*4.525,-7.474,-5.988,.074)])
            connectors.rod((s*4.217,4.722,-6.674),(s*4.579,4.722,-6.674),.126,STEEL)
            connectors.rod((s*4.498,5.036,-6.621),(s*4.498,5.107,-6.621),.088,LIGHT,n=6)
        else:
            sail(yard,key,'Outboard strake',[
                (2.374,x,-6.566,-3.394,.139),(3.106,s*3.76,-6.709,-4.139,.137),
                (3.67,s*3.866,-7.418,-6.271,.071),(3.749,s*3.881,-7.293,-6.601,.042)])
            connectors.rod((s*3.87,3.719,-6.899),(s*3.87,3.817,-6.899),.097,LIGHT,n=6)
        connectors.rod((s*.919,1.879,-5.696),(s*3.173,1.147,-4.083),.089,STEEL,n=6)
        connectors.rod((s*1.521,1.668,-5.191),(s*2.708,1.288,-4.412),.148,RUBBER,n=6)
    if twin:
        brake=Cage()
        sections=[(-4.48,.663,.063,0),(-3.817,.739,.105,-.089),(-2.315,.661,.088,-.013),
            (0,.569,.076,.063),(2.315,.661,.088,-.013),(3.817,.739,.105,-.089),(4.48,.663,.063,0)]
        rings=[[(x,h*cos(i*pi/5),z+w*sin(i*pi/5)) for i in range(10)] for x,w,h,z in sections]
        brake.loft(rings,RUBBER,lambda i,j:[pixel(WING,(sections[k][0]+4.48)/8.96,
            .5+.499*sin(l*pi/5)) for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
        yard.add('Hydraulic air brake',key+'Control',brake,origin=(0,4.722,-6.674))
    else:
        sail(yard,key,'Steering fin',[
            (2.361,0,-7.055,-1.754,.141),(3.12,0,-7.497,-4.048,.162),
            (3.807,0,-7.92,-5.316,.17),(4.947,0,-7.947,-6.539,.125),
            (5.337,0,-8.153,-6.894,.074)])
        sail(yard,key,'Steering vane',[
            (-.706,0,-.464,.096,.061),(-.419,0,-.749,.019,.087),
            (.434,0,-.889,-.014,.071),(.725,0,-.508,.034,.061)],
            'Control',(0,4.336,-7.882))
        connectors.rod((0,5.324,-7.524),(0,5.382,-7.524),.091,LIGHT,n=6)
        connectors.rod((0,3.592,-7.879),(0,5.111,-7.879),.113,RUBBER)
    yard.add('Hydraulic couplings and navigation lamps',key+'Body',connectors)
    intake(yard,key,twin)


def build(folder):
    yard=Yard('racers',folder)
    for i,key in enumerate(['Single','Twin']):
        twin=bool(i)
        yard.tint(key+'Paint',(.961,.043,.017) if not twin else (.013,.529,.659))
        yard.tint(key+'Flash',(.998,.861,.399))
        offset=(7.447 if twin else -7.447,0,0)
        yard.collection(key+' · front assembly',offset)
        bow(yard,key,twin)
        yard.collection(key+' · pilot cell',offset)
        cockpit(yard,key)
        canopy(yard,key,twin)
        yard.collection(key+' · propulsion and flight surfaces',offset)
        drive(yard,key,twin)
    for i,key in enumerate(['Single','Twin']):
        hatch=yard.handle(key+' · canopy',[key+'Glass',key+'Frame',key+'FramePaint'])
        keys=[(1,0),(9+31*i,0),(34+31*i,1),(77+i*27,1),(109+27*i,0),(145,0)]
        yard.pose(hatch,keys,rotation=(-1.038 if i else -1.174,0,0))
        vane=yard.handle(key+' · trim test',key+'Control')
        if i:yard.pose(vane,[(1,0),(28,1),(49,0),(99,0),(119,1),(145,0)],rotation=(.829,0,0))
        else:yard.pose(vane,[(1,0),(20,1),(45,-1),(72,0),(98,1),(120,-1),(145,0)],rotation=(0,.629,0))
        for k in range(3):
            fan=yard.handle(key+' · fan '+str(k+1),key+'Fan'+str(k))
            yard.pose(fan,[(1,0),(145,1)],rotation=(0,0,TAU*(-2 if k==1 else 2)))
    yard.studio((0,1.86,.26),(-11,20,34),28)
    yard.finish()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if args[0]=='--verify':verify('racers')
    else:build(Path(args[0]).resolve())
