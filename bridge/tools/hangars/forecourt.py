"""Editable two-vessel service tanker and its traversing meter reader.

Use forecourt_sheets.py first, then run this file with the same texture
directory from Blender 4.5. Preview frame 1 has the coupling seated, and
the animated controls show a complete retraction. Every joint is authored
in deck metres. The browser binds those same local pivots to its own clock.
"""
from pathlib import Path
import math
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from overhaul_common import (Cage,Yard,Vector,SIDES,TAU,cos,sin,ringx,ringz,pixel,editor,
    PEARL,SLATE,RUBBER,STEEL,COPPER,ORANGE,VENT,CAUTION,ENGINE,LATCH,verify)

MINT=(1032,1804,1077,2026)
LAMP=(1098,1804,1141,2026)
ICE=(1162,1804,1203,2026)
RED=(1227,1804,1271,2026)
HOSE=(11,1793,245,2033)
FACE=(1591,1152,2030,1492)
WINDSHIELD=(7,741,832,1116)
SIDELIGHT=(851,742,1318,1116)
GRILLE=(1338,749,2030,1098)
PUMP=(778,1149,1295,1486)
BEAM=(1324,1152,1567,1488)
RAIL=(8,514,2040,711)
CABDOOR=(519,1794,760,2037)
BOTTLES=[(-2.6,5.836,2.433,1.237,1.001),(-5.647,1.024,2.441,-1.434,1.016)]
SOCKET=(2.4,5.2,-3.55)
ARM=(2.4,1.716,-.619)
LENGTHS=(2.127,2.148)


def panel(c,x,h,z,w,d,tex):
    c.plate([(x+a*w*.5,h+b*d*.5,z) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],tex)


def endcap(c,x,y,z,r,tex,n=10):
    # Radial islands are indexed in Y/Z with zero at twelve o'clock.
    c.plate(ringx(x,y,z,r,n=n),tex,[
        pixel(tex,.5+.497*sin(TAU*i/n),.5-.497*cos(TAU*i/n)) for i in range(n)])


def base(c,trim,far=False):
    if far:
        c.box(0,.915,0,12.487,.968,5.077,SLATE,RAIL)
        panel(c,0,.915,-2.544,12.411,.951,RAIL)
        return
    profile=[(-5.96,2.568),(5.96,2.568),(6.266,2.291),(6.266,-2.291),
        (5.96,-2.568),(-5.96,-2.568),(-6.266,-2.291),(-6.266,2.291)]
    rings=[[(x*w,h,z*k) for x,z in profile] for h,w,k in [
        (.327,.813,.896),(.516,.994,.994),(1.29,1,1),(1.39,.996,.972)]]
    def uv(i,j):
        tex=(RAIL if j in (0,4) and i==1 else STEEL if i==2 else RUBBER)
        return [pixel(tex,u,v) for u,v in [(0,1),(1,1),(1,0),(0,0)]]
    c.loft(rings,SLATE,uv)
    for side in SIDES:
        trim.plate([(side*x,1.395,z) for x,z in
            [(5.154,-2.372),(5.154,2.372),(6.189,2.23),(6.189,-2.23)]],PEARL)
    for x in [0,4.452]:
        c.loft([ringz(x,1.066,z,r,n=8) for z,r in [(2.547,.233),(2.601,.224),(2.66,.135)]],
               RUBBER,lambda i,j:[pixel(STEEL if not i else ORANGE,u,v)
                    for u,v in [(0,0),(1,0),(1,1),(0,1)]])


def cab(c,trim,far=False):
    # The sloping windscreen meets the hood on a rolled chamfer, with
    # the quarter window, panel seams and wipers on the same UV island.
    x=-4.509
    def section(y,z0,z1,w,k):
        return [(x+u,y,z) for u,z in [(-w+k,z1),(w-k,z1),(w,z1-k),(w,z0+k),
            (w-k,z0),(-w+k,z0),(-w,z0+k),(-w,z1-k)]]
    if far:
        trim.box(x,1.831,.943,2.883,.919,2.766,PEARL,GRILLE)
        c.loft([section(2.243,-.206,2.252,1.411,.117),
            section(3.34,-.198,1.502,1.399,.161)],PEARL,
            lambda i,j:[pixel(WINDSHIELD if j==0 else SIDELIGHT if j in (2,6) else RUBBER,u,v)
                for u,v in [(0,1),(1,1),(1,0),(0,0)]])
        return
    rows=[(1.359,-.466,2.289,1.393,.168),(1.602,-.463,2.437,1.462,.218),
        (2.134,-.386,2.383,1.429,.199),(2.301,-.262,2.206,1.376,.133),
        (3.19,-.232,1.538,1.34,.197),(3.261,-.254,1.594,1.397,.224),
        (3.372,-.202,1.51,1.348,.198)]
    cage=[section(*row) for row in rows]
    def mapping(i,j):
        if i==3:tex=WINDSHIELD if j==0 else SIDELIGHT if j in (2,6) else RUBBER
        elif i==1:tex=GRILLE if j==0 else LATCH if j==4 else CABDOOR if j in (2,6) else PEARL
        elif i==4:tex=STEEL
        else:tex=PEARL
        return [pixel(tex,u,v) for u,v in [(0,1),(1,1),(1,0),(0,0)]]
    c.loft(cage,PEARL,mapping,skip=lambda i,j:i<3 and not (i==1 and j in (0,4)))
    trim.loft(cage[:4],PEARL,mapping,caps=False,skip=lambda i,j:i==1 and j in (0,4))
    c.box(x,3.449,.411,1.706,.174,.821,SLATE)
    c.plate([(x+u*.744,3.539,.411+v*.369) for u,v in [(-1,-1),(-1,1),(1,1),(1,-1)]],VENT)
    for s in SIDES:
        c.box(x+1.167*s,3.436,.831,.372,.181,.258,RUBBER)
        c.rod((x+s*1.187,2.751,1.291),(x+s*1.61,2.76,1.524),.048,STEEL,n=4,caps=False)
        c.box(x+s*1.603,2.77,1.523,.137,.488,.282,SLATE)
        panel(c,x+s*1.04,3.238,1.59,.349,.066,ICE)


def bottles(c,trim,far=False):
    for x1,x2,y,z,r in BOTTLES:
        shape=([(0,.436),(.09,1),(.91,1),(1,.436)] if far else
            [(0,.342),(.021,.738),(.075,.986),(.272,1),(.728,1),(.925,.986),(.979,.738),(1,.342)])
        n=8 if far else 10
        rings=[ringx(x1+(x2-x1)*u,y,z,r*q,n=n) for u,q in shape]
        def uv(i,j):
            return [(8+2032*shape[k][0],8+486*min(l,n-l)*2/n) for k,l in
                    [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
        c.loft(rings,RUBBER,uv,skip=lambda i,j:not far and i==3)
        if far:continue
        trim.loft(rings[3:5],PEARL,lambda i,j:uv(i+3,j),caps=False)
        for side in SIDES:
            u=(x1+x2)/2+side*(x2-x1)*.369
            c.box(u,y-.873,z,.392,.522,1.673,SLATE)
            h=x2 if side==1 else x1
            c.rod((h-.127*side,y,z),(h+.202*side,y,z),.436,SLATE,.337,8,False)
            if z>0 and side>0:continue
            endcap(c,h+.212*side,y,z,.314,(14,1143,371,1501),8)
        middle=(x1+x2)*.5
        for s in SIDES:
            u=middle+(x2-x1)*s*.27
            c.rod((u,y+.924,z),(u,y+1.161,z),.161,STEEL,.146,n=5,caps=False)
        c.rod((middle-(x2-x1)*.27,y+1.117,z),(middle+(x2-x1)*.27,y+1.117,z),
              .076,COPPER,n=5,caps=False)
    if far:return
    c.rod((5.976,2.433,1.237),(6.172,2.433,1.237),.503,RUBBER,.486,10)
    endcap(c,6.181,2.433,1.237,.467,(396,1141,760,1502))


def pump(c,far=False):
    c.box(4.531,2.233,-1.868,2.566,1.711,.949,STEEL)
    panel(c,4.531,2.233,-2.378,2.479,1.603,(PUMP[2],PUMP[1],PUMP[0],PUMP[3]))
    if far:return
    for i in range(3):
        x=3.725+.817*i
        c.rod((x,1.428,-.928),(x,3.161,-.928),.384,ORANGE,.299,6,False)
        c.rod((x,3.114,-.928),(x,3.366,-.928),.196,SLATE,.161,5)
    c.rod((3.726,3.31,-.928),(5.36,3.31,-.928),.09,COPPER,n=5,caps=False)
    c.box(2.4,1.514,-.896,1.489,.431,1.436,SLATE,LATCH)


def gear(yard):
    yard.collection('02 · ten bogies, beacons and dial')
    rubber=Cage()
    for i,s in enumerate(SIDES):
        for k,z in enumerate([-1.529,0,1.529,-1.367,1.367]):
            x=(5.791 if k<3 else 1.818)*s
            w=.387 if k<3 else .529
            # Keep the contact patch planted while the keyed hub spins.
            n=8 if k<3 else 6
            rubber.loft([ringx(x+d,.562,z,.562,n=n) for d in [-w,w]],RUBBER,caps=False)
            endcap(rubber,x+w*s,.562,z,.562,RUBBER,n)
            hub=Cage()
            endcap(hub,(w+.006)*s,0,0,.49,(13,1142,371,1502),n)
            yard.add('Bogie assembly','Bogie'+str(i*5+k),hub,origin=(x,.562,z))
    yard.add('Contact treads','Body',rubber)
    beacon=Cage()
    for s in SIDES:beacon.box(s*1.167,0,0,.293,.156,.198,LAMP)
    yard.add('Amber beacons','Beacon',beacon,origin=(-4.509,3.537,.831))
    pointer=Cage()
    pointer.plate([(.061,-.133,-.044),(.061,-.133,.044),(.061,.357,.013),(.061,.357,-.013)],RED)
    endcap(pointer,.073,0,0,.086,SLATE,6)
    yard.add('Pressure needle','Gauge',pointer,origin=(6.143,2.433,1.237))


def link_pose(y):
    x,h,z=ARM
    a,b=LENGTHS
    dy,dz=y-h,SOCKET[2]-z
    d=math.hypot(dy,dz)
    m=(d*d+a*a-b*b)/(2*d)
    k=math.sqrt(a*a-m*m)
    return (x,h+(m*dy-k*dz)/d,z+(m*dz+k*dy)/d)


def arm(yard):
    yard.collection('03 · transfer boom, sleeve and metered hose')
    for name,length in zip(('Lower','Upper'),LENGTHS):
        beam=Cage()
        for s in SIDES:
            x=.291*s
            beam.box(x,0,length/2,.221,.371,length,ORANGE)
            beam.plate([(x+s*.114,a*.164,length*.5+b*.622)
                for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],BEAM)
        beam.rod((-.491,0,0),(.491,0,0),.236,SLATE,n=8)
        beam.rod((0,0,.119),(0,0,length-.183),.107,STEEL,n=5,caps=False)
        yard.add(name+' link',name,beam)
    top=Cage()
    top.rod((-.467,0,0),(.412,0,0),.198,SLATE,n=6)
    top.rod((.394,0,0),(.624,0,0),.188,COPPER,n=6)
    rims=[(-.137,.296,STEEL),(.181,.343,RUBBER),(.361,.329,ORANGE),
        (.391,.423,ORANGE),(.512,.462,SLATE),(.57,.448,SLATE)]
    top.loft([[(r*sin(k*TAU/8),y,r*cos(k*TAU/8)) for k in range(8)] for y,r,_ in rims],SLATE,
        lambda i,j:[pixel(rims[i][2],u,v) for u,v in [(0,0),(1,0),(1,1),(0,1)]])
    yard.add('Dry break and lip','Coupling',top)
    valve=Cage()
    valve.rod((0,-.068,0),(0,.068,0),.394,MINT,n=8,caps=False)
    yard.add('Live annulus','Valve',valve)
    for i in range(14):
        hose=Cage()
        hose.loft([ringz(0,0,d,.134,n=5) for d in (-.138,1.138)],HOSE if i%2 else RUBBER,caps=False)
        yard.add('Flexible line','Hose'+str(i),hose)
    for i in range(3):
        pulse=Cage()
        pulse.loft([ringz(0,0,d,.172,n=6) for d in (-.066,.066)],MINT,caps=False)
        yard.add('Transfer indicator','Flow'+str(i),pulse)


def meter_reader(yard):
    yard.collection('04 · rolling meter reader')
    cart=Cage()
    cart.box(0,.479,0,1.209,.493,.921,ORANGE,ENGINE)
    cart.rod((0,.639,0),(0,1.121,0),.267,STEEL,.16,6,False)
    yard.add('Reader chassis','Reader',cart,origin=(0,0,3.713))
    for i,s in enumerate(SIDES):
        wheel=Cage()
        wheel.loft([ringz(0,0,d,.221,n=8) for d in (-.483,.483)],RUBBER,caps=False)
        wheel.plate(ringz(0,0,.483,.221,n=8),RUBBER,[
            (192+178*cos(TAU*j/8),1322-178*sin(TAU*j/8)) for j in range(8)])
        yard.add('Reader wheel','Skate'+str(i),wheel,origin=(.364*s,.221,3.713))
    head=Cage()
    head.box(0,0,.048,.973,.513,.714,PEARL,FACE)
    head.box(0,.261,.043,1.021,.107,.827,ORANGE)
    head.rod((-.329,.204,-.146),(-.411,.599,-.146),.043,RUBBER,n=4,caps=False)
    head.rod((-.411,.556,-.146),(-.411,.672,-.146),.066,LAMP,n=4)
    yard.add('Inspection camera','Head',head,origin=(0,1.304,3.713))
    eyes=Cage()
    for s in SIDES:panel(eyes,.179*s,.018,0,.132,.176,ICE)
    yard.add('Blink','Eyes',eyes,origin=(0,1.304,4.134))
    probe=Cage()
    probe.loft([ringz(0,0,-t,r,n=6) for t,r in [(0,.107),(.281,.107),(.387,.072),
        (.952,.072),(1,.083)]],COPPER,lambda i,j:[
            pixel([STEEL,RUBBER,SLATE,MINT][i],u,v) for u,v in [(0,0),(0,1),(1,1),(1,0)]],flip=True)
    yard.add('Telescoping probe','Probe',probe,origin=(0,.729,3.354))


def motion(yard):
    # The same two-link solution and sixteen control stations as the game.
    # Key the arm and each hose section independently in the authoring scene.
    truck=yard.handle('Tanker',['Body','Lacquer'])
    arms=[yard.handle('Drive '+s,s,truck) for s in ('Lower','Upper','Coupling')]
    valve=yard.handle('Flow indicator','Valve',arms[-1])
    valve.location=editor((0,.278,0))
    blink=yard.handle('Blinking beacon','Beacon',truck)
    meter=yard.handle('Feed pressure','Gauge',truck)
    wheels=[yard.handle('Axle '+str(i),'Bogie'+str(i),truck) for i in range(10)]
    hoses=[yard.handle('Feed hose '+str(i),'Hose'+str(i),truck) for i in range(14)]
    pulses=[yard.handle('Flow signal '+str(i),'Flow'+str(i),truck) for i in range(3)]
    cart=yard.handle('Meter reader','Reader')
    skates=[yard.handle('Roller '+str(i),'Skate'+str(i),cart) for i in range(2)]
    probe=yard.handle('Sensing arm','Probe',cart)
    probe.rotation_euler.x=math.atan2(.337,.694)
    head=yard.handle('Inspection head','Head',cart)
    eyes=yard.handle('Scanner','Eyes',head)
    def smooth(u):
        u=min(1,max(0,u))
        return u*u*(3-2*u)
    def move(obj,p):
        obj.location=editor(p)
        obj.keyframe_insert(data_path='location',frame=frame)
    def scale(obj,x,y,z):
        obj.scale=(x,z,y)
        obj.keyframe_insert(data_path='scale',frame=frame)
    def rotate(obj,x=0,y=0,z=0):
        obj.rotation_euler=editor((x,y,z))
        obj.keyframe_insert(data_path='rotation_euler',frame=frame)
    for frame in range(1,146,2):
        t=(frame-1)/144
        lift=1-smooth((t-.19)*5)+smooth((t-.61)*5)
        travel=.386*(1-lift)**4
        move(truck,(0,0,travel))
        for wheel in wheels:rotate(wheel,travel/.562)
        y=SOCKET[1]-.57-2.462*(1-lift)
        elbow=link_pose(y)
        tip=(SOCKET[0],y,SOCKET[2])
        for obj,a,b in zip(arms,(ARM,elbow),(elbow,tip)):
            move(obj,a)
            rotate(obj,-math.atan2(b[1]-a[1],b[2]-a[2]))
        move(arms[-1],tip)
        scale(valve,1,.02+lift*.91,1)
        scale(blink,1,.08+.91*(.5+.5*cos(t*TAU*7))**3,1)
        rotate(meter,-1.78+2.91*lift+.054*sin(t*TAU*8))
        def path(u):
            v=1-u
            return (Vector((4.077,2.166,-2.374))*v**3+Vector((4.077,1.861,-3.243))*(3*v*v*u)+
                    Vector((4.725,y-.681,-3.771))*(3*v*u*u)+Vector((2.958,y,-3.55))*u**3)
        for i,obj in enumerate(hoses+pulses):
            line=i<len(hoses)
            u=i/14 if line else (t*3+(i-14)/3)%1
            a=path(u)
            d=path(u+(1/14 if line else .008))-a
            move(obj,a)
            obj.rotation_mode='QUATERNION'
            obj.rotation_quaternion=Vector((0,-1,0)).rotation_difference(Vector(editor(d)))
            obj.keyframe_insert(data_path='rotation_quaternion',frame=frame)
            if line:scale(obj,1,1,d.length)
            else:scale(obj,*([.023+lift**4*.977]*3))
        check=max(smooth((abs(t-.5)-.35)*13),smooth((.15-abs(t-.5))*13))
        x=4.452*smooth((.35-abs(t-.5))*5)
        move(cart,(x,0,3.713))
        for wheel in skates:rotate(wheel,z=-x/.221)
        scale(probe,1,1,.109+(.7715-.109)*check)
        rotate(head,x=-.17,y=.274*sin(t*TAU*3))
        scale(eyes,1,1-.936*(.5-.5*cos(t*TAU*3))**31,1)


def parked(name):
    c=Cage()
    base(c,c,True)
    bottles(c,c,True)
    cab(c,c,True)
    pump(c,True)
    for s in SIDES:
        c.box(s*5.776,.366,0,.774,.732,4.117,RUBBER)
    end=(2.4,4.63,-3.55)
    elbow=link_pose(end[1])
    c.rod(ARM,elbow,.286,ORANGE,.296,4,False)
    c.rod(elbow,end,.284,ORANGE,.266,4,False)
    c.rod(end,SOCKET,.339,STEEL,.449,5)
    c.rod((4.077,2.166,-2.374),(4.161,3.694,-3.406),.147,RUBBER,n=4,caps=False)
    c.rod((4.161,3.694,-3.406),end,.147,RUBBER,n=4,caps=False)
    c.box(0,.368,3.713,1.221,.736,.935,ORANGE,ENGINE)
    c.box(0,1.113,3.713,.976,.754,.667,PEARL,FACE)
    return {name+'-far':{'TankerParked':c}}


def build(folder):
    yard=Yard('forecourt',folder,parked)
    yard.tint('Lacquer',(.822,.173,.041))
    yard.collection('01 · road train, pressure vessels and pump')
    c,trim=Cage(),Cage()
    base(c,trim)
    cab(c,trim)
    bottles(c,trim)
    pump(c)
    yard.add('Truck and pressure bottles','Body',c)
    yard.add('Service stripe','Lacquer',trim)
    gear(yard)
    arm(yard)
    meter_reader(yard)
    motion(yard)
    yard.studio((0,2.17,0),(-9.6,7.5,15.7),14)
    yard.finish()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if args[0]=='--verify':verify('forecourt')
    else:build(Path(args[0]).resolve())
