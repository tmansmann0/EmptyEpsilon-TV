"""Workshop craft, Blender 4.5. Build the four maps with overhaul_sheets.py,
then run this file with the same texture directory as the only argument.
The .blend keeps separate cages and live modifiers for both variants.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from overhaul_common import (Vector, Cage, Yard, SIDES, TAU, pi, cos, sin, ringx, ringz, pixel,
    PEARL, SLATE, STEEL, RUBBER, HIDE, VENT, SCREEN, LATCH, ENGINE,
    ORANGE, TEAL, LIGHT, COPPER, verify)

axis=-2.91


def skin(yard,key,fast):
    # Sections from the nose plate to the confluence of the two jets.
    # The outer shoulder rolls into a genuine opening on the near side.
    stations=([(-6.168,.164,1.369,1.185),(-5.981,.371,1.509,1.088),
        (-5.297,.812,1.783,.937),(-4.207,1.294,1.981,.743)] if fast else
        [(-5.947,.467,1.532,1.061),(-5.846,.686,1.648,.968),
        (-5.437,.964,1.811,.828),(-4.288,1.431,2.013,.693)])+[
        (-3.62,1.823,2.077,.593),(-2.882,2.421,2.208,.353),(-2.208,2.83,2.378,.23),
        (-1.774,2.844,2.424,.221),(1.758,2.844,2.424,.221),(2.208,2.83,2.378,.23),
        (2.769,2.618,2.321,.409),(3.58,2.189,2.242,.613),(4.226,1.592,2.126,.763),
        (4.861,1.056,1.929,1.036),(5.102,.787,1.814,1.188)]
    rows=[]
    for x,w,h,b in stations:
        profile=[(0,0),(.381,.014),(.722,.038),(.91,.066),(1,.119),(1,.918),(.874,.972),(.438,1),(0,.982)]
        profile+= [(-u,t) for u,t in profile[-2:0:-1]]
        rows.append([(x,h+(b-h)*t,axis+w*u) for u,t in profile])
    cage=Cage()
    def skip(i,j):
        return j==4 and 6<=i<9
    def uv(i,j):
        q=min(j,15-j)
        if q<=3:
            v1,v2=[12,122,228,296,329][q:q+2]
        elif q==4:v1,v2=347,575
        else:
            return [pixel(SLATE,u,v) for u,v in ((0,0),(0,1),(1,1),(1,0))]
        if j>=8:v1,v2=v2,v1
        def at(k,v):
            u=(stations[k][0]-stations[0][0])/(stations[-1][0]-stations[0][0])
            return (14+u*2016,760*fast+v)
        return [at(i,v1),at(i,v2),at(i+1,v2),at(i+1,v1)]
    cage.loft(rows,SLATE,uv,skip=skip)
    # Returned sheet edges meet the black pressure seal, including the
    # four exposed return faces at the corners of the hatch cutout.
    for i in (6,7,8):
        for j,k in [(4,.043),(5,-.045)]:
            a,b=rows[i][j],rows[i+1][j]
            cage.plate([a,b,(b[0],b[1]+k,b[2]-.257),(a[0],a[1]+k,a[2]-.257)],RUBBER)
    for i in (6,9):
        a,b=rows[i][4],rows[i][5]
        cage.plate([a,b,(b[0],b[1],b[2]-.291),(a[0],a[1],a[2]-.291)],SLATE)
    yard.add('Stressed skin · chine to keel',key+'Hull',cage,.028)
    bay=Cage()
    bay.box(0,1.194,-1.31,4.342,1.673,.093,SLATE,ENGINE)
    bay.box(0,.394,-.678,4.411,.052,1.218,SLATE)
    bay.box(0,2.066,-.669,4.415,.132,1.207,RUBBER,VENT)
    for s in SIDES:
        bay.box(s*1.905,1.211,-.708,.614,1.609,1.232,SLATE,LATCH)
    yard.add('Exchange bay · rear bulkhead and service recess',key+'Hull',bay)


def deckhouse(yard,key,fast):
    trim=TEAL if fast else ORANGE
    rows=([(-5.269,.579,1.669,1.887),(-4.06,.953,1.837,2.551),
        (-3.149,1.008,2.024,2.987),(-2.344,.944,2.163,3.102),
        (-1.736,.827,2.303,2.986)] if fast else
        [(-5.285,.692,1.676,1.948),(-4.427,.999,1.907,2.992),(-3.824,1.034,2.031,3.215),
        (-2.801,1.053,2.134,3.284),(-1.991,.958,2.242,3.153),(-1.665,.862,2.29,3.035)])
    canopy=Cage()
    frame=Cage()
    occ=Cage()
    arches=[]
    for x,w,b,h in rows:
        arches.append([(x,b+(h-b)*f,axis+u*w) for u,f in [
            (-1,0),(-.98,.337),(-.838,.751),(-.548,.96),(0,1),
            (.548,.96),(.838,.751),(.98,.337),(1,0)]])
    canopy.loft(arches,RUBBER,closed=False,caps=False)
    for i,row in enumerate(arches):
        if i in (0,len(rows)-1) or not fast and i==2:
            for a,b in zip(row,row[1:]):frame.rod(a,b,.048 if i!=2 else .024,RUBBER,n=5,caps=False)
        if i:
            for j in [0,2,6,8]:
                frame.rod(arches[i-1][j],row[j],.063 if j in [0,8] else .018,SLATE,n=5,caps=False)
    y=rows[-1][-1]
    spine=[(-1.789,.916,y-.07,2.046),(-1.593,.908,y+.013,2.091),
        (-1.333,.888,y-.051,2.181),(.473,.716,2.796,2.177),(2.917,.602,2.532,1.974),
        (4.291,.322,2.093,1.618)]
    back=Cage()
    profile=[ringx(x,(h+b)/2,axis,w,(h-b)/2,12,.52) for x,w,h,b in spine]
    def mapped(i,j):
        values=[10,64,101,144,203,257,312,257,203,144,101,64,10]
        return [(601+(spine[k][0]+1.789)*211,fast*760+values[l]) for k,l in
                [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    back.loft(profile,RUBBER,mapped)
    yard.add('Shoulder · canopy fairing',key+'Hull',back,.021,segments=1)
    # Black instrument binnacle under a sloping brow.
    occ.loft([ringx(x,h,axis,w,r,10,.48) for x,h,w,r in [
        (-4.835,1.812,.68,.103),(-4.262,2.023,.788,.215),(-3.857,2.063,.766,.209)]],RUBBER)
    occ.box(-2.581,2.439,axis,.632,.16,.882,SLATE)
    occ.box(-2.662,2.546,axis,.461,.052,.582,HIDE)
    occ.box(-3.421,2.137,axis,1.754,.066,1.341,RUBBER)
    occ.box(-2.32,2.664,axis,.217,.704,.781,RUBBER)
    occ.box(-2.469,2.701,axis,.136,.554,.623,HIDE)
    occ.box(-2.43,2.928,axis,.29,.194,.488,SLATE)
    for s in SIDES:
        occ.rod((-2.546,2.872,axis+s*.171),(-2.677,2.448,axis+s*.243),.043,trim,n=6)
        occ.rod((-2.272,2.829,axis+s*.382),(-2.644,2.318,axis+s*.46),.06,STEEL)
        occ.box(-3.494,2.133,axis+s*.672,1.07,.247,.155,RUBBER)
        occ.plate([(-3.859,2.261,axis+s*.611),(-3.859,2.261,axis+s*.731),
                   (-3.175,2.261,axis+s*.731),(-3.175,2.261,axis+s*.611)],SCREEN)
        occ.plate([(-3.842,2.014,axis+s*.541),(-3.842,2.014,axis+s*.023),
                   (-3.842,2.297,axis+s*.023),(-3.842,2.297,axis+s*.541)],SCREEN)
        occ.rod((-3.497,2.119,axis+s*.416),(-3.267,2.445,axis+s*.372),.039,STEEL)
        occ.rod((-3.289,2.397,axis+s*.381),(-3.111,2.468,axis+s*.386),.056,RUBBER)
    yard.add('Wing-root cockpit · instruments and seat',key+'Hull',occ)
    yard.add('Window mullions',key+'Hull',frame)
    yard.add('Pressurised canopy',key+'Glass',canopy,mat=yard.glass)


def outboard(yard,key,fast,s):
    trim=TEAL if fast else ORANGE
    body=SLATE if fast else PEARL
    tag='port' if s>0 else 'starboard'
    # Leading extensions blend into the swept nose instead of bolt-on tubes.
    rows=([(-5.59,1.172,.131,.115,1.089),(-5.201,1.218,.239,.174,1.229)] if fast else
          [(-4.983,1.252,.141,.113,1.266),(-4.677,1.296,.279,.243,1.387)])+[
        (-4.018,1.356,.471,.316,1.547),(-3.289,1.412,.54,.42,1.791),
        (-2.672,1.389,.416,.493,2.106),(-2.231,1.326,.305,.283,2.307)]
    cheek=Cage()
    cheek.loft([ringx(x,h,axis+s*o,w,r,10,.55) for x,h,w,r,o in rows],RUBBER,
        lambda i,j:[(1721+k*61.44,760*fast+605+min(l,10-l)*27) for k,l in
            [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
    a,h,w,r,z=rows[0]
    cheek.rod((a-.034,h,axis+s*z),(a+.034,h,axis+s*z),.124,SLATE,.137,10)
    cheek.rod((a-.05,h,axis+s*z),(a-.035,h,axis+s*z),.088,LIGHT,n=10)
    yard.add('Foreplane · '+tag,key+'Hull',cheek)
    z=axis+s*1.859
    h=1.462 if fast else 1.521
    shoulder=Cage()
    rows=[(1.549,.459,.438,1.334),(2.247,.833,.769,1.427),
        (2.651,.943,.891,1.473),(3.616,.966,.884,h),(4.201,.879,.827,h),
        (4.511,.816,.777,h),(4.679,.759,.71,h)]
    def mapped(i,j):
        q=[21,77,137,237,358,438,497,555,565,555,497,438,358,237,137,77,21]
        return [(1278+(rows[k][0]-1.549)*234,760*fast+q[l]) for k,l in
            [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    shoulder.loft([ringx(x,y,z,w,r,16,.71) for x,w,r,y in rows],SLATE,mapped)
    yard.add('Turbofan saddle · '+tag,key+'Hull',shoulder,.019,segments=1)
    jet=Cage()
    fire=Cage()
    def sleeve(mesh,pairs,tex):
        mesh.loft([ringx(x,h,z,r,n=16) for x,r in pairs],tex,caps=False)
    sleeve(jet,[(4.509,.723),(4.713,.797),(4.824,.797),(4.995,.736),(5.421,.737),
        (5.55,.684),(5.629,.607),(5.694,.527),(5.676,.476),(5.371,.358)],RUBBER)
    sleeve(jet,[(4.679,.796),(4.807,.813),(4.85,.794)],trim)
    sleeve(jet,[(5.291,.743),(5.412,.798),(5.49,.795),(5.562,.738)],STEEL)
    sleeve(jet,[(5.518,.651),(5.802,.613),(5.959,.689),(5.948,.579),(5.628,.431)],SLATE)
    sleeve(fire,[(4.974,.752),(5.089,.751),(5.163,.749)],LIGHT)
    fire.rod((5.597,h,z),(5.631,h,z),.481,LIGHT,n=20)
    for j in range(14):
        def p(x,u,r):
            a=(j+u)*TAU/14
            return x,h+r*cos(a),z+r*sin(a)
        jet.plate([p(5.391,.07,.799),p(5.391,.93,.799),p(5.936,.861,.688),p(5.936,.139,.688)],STEEL)
        fire.plate([p(5.419,.941,.797),p(5.419,1.051,.797),p(5.932,1.021,.687),p(5.932,.979,.687)],LIGHT)
    yard.add('Thrust petals · '+tag,key+'Hull',jet)
    yard.add('Drive strips · '+tag,key+'Drive',fire)
    # Cast fin roots and streamlined vertical elevons, textured across
    # their complete surface rather than one colour per polygon.
    foil=Cage()
    sections=([(1.983,1.883,4.526,.219,.01),(2.48,2.591,4.776,.178,.147),
        (3.682,4.641,5.893,.073,.571),(3.811,4.823,5.934,.048,.616)] if fast else
        [(1.949,1.77,4.417,.243,0),(2.37,2.18,4.54,.191,.13),
         (3.631,3.182,4.896,.092,.39),(3.803,3.384,4.879,.061,.435)])
    outline=[(0,0),(.076,.768),(.37,1),(.88,.585),(1,0),(.88,-.585),(.37,-1),(.076,-.768)]
    rows=[[(a+(b-a)*u,v,z+d*s+w*k) for u,k in outline] for v,a,b,w,d in sections]
    foil.loft(rows,body,lambda i,j:[
        (1327+371*outline[l%8][0],760*fast+750-(sections[k][0]-1.96)*79)
        for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
    yard.add('Vein stabiliser · '+tag,key+'Hull',foil,.022,segments=1)
    # A shallow delta planform reaching just below the hot section.
    wing=Cage()
    chord=[(1.036,-.955,4.236,.272,1.167),(2.092,.644,4.98,.19,1.015),
        (2.625,2.436,5.091,.123,.965),(2.887,3.785 if fast else 3.102,5.183,.061,1.16)]
    rows=[[(a+(b-a)*u,y+h*k,axis+s*w) for u,k in outline] for w,a,b,h,y in chord]
    wing.loft(rows,body,lambda i,j:[(1719+311*outline[l%8][0],760*fast+[604,656,711,746][k])
        for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]],flip=s>0)
    yard.add('Ventral delta · '+tag,key+'Hull',wing,.023,segments=1)


def skids(yard,key,fast):
    gear=Cage()
    for s in SIDES:
        for x,z in [(-3.213,axis+s*1.111),(3.017,axis+s*1.957)]:
            gear.loft([ringx(x+t,h,z,w,q,8,.519) for t,h,w,q in [
                (-.752,.138,.124,.033),(-.534,.087,.289,.087),(.471,.087,.28,.087),(.652,.153,.147,.047)]],RUBBER)
            gear.box(x,.192,z,.731,.097,.422,SLATE)
            gear.rod((x-.121,.179,z),(x-.326,.583,z-.155*s),.099,STEEL,caps=False)
            gear.rod((x-.256,.458,z-.104*s),(x-.461,.926,z-.266*s),.137,SLATE,.179)
            gear.rod((x-.259,.455,z-.119*s),(x-.294,.551,z-.173*s),.148,TEAL if fast else ORANGE)
            gear.rod((x+.261,.205,z),(x+.431,.769,z-.207*s),.054,STEEL,caps=False)
            gear.rod((x-.121,.296,z-.063*s),(x+.369,.58,z-.169*s),.041,RUBBER,n=5,caps=False)
            gear.rod((x,.247,z-.251),(x,.247,z+.251),.083,STEEL)
    yard.add('Retractable sleds and jacks',key+'Hull',gear)


def shutters(yard,key,fast):
    for i,label in enumerate(['Upper','Lower']):
        leaf=Cage()
        y=760*fast
        x=6+658*i
        leaf.box(0,-.401,-.009,3.178,.779,.043,RUBBER,(x+6,y+601,x+641,y+746))
        hinge=Cage()
        for s in SIDES:
            for j in range(3):
                u=s*(.243+j*.572)
                hinge.rod((u-.133,0,0),(u+.133,0,0),.03,STEEL)
        axis=(0,1.975-.792*i,-.031)
        yard.add(label+' service leaf',key+label,leaf,.01,axis,segments=1)
        yard.add(label+' hinge pins',key+label,hinge,origin=axis)



def cartridge(yard):
    # One exchange module fits either rail set. These local coordinates
    # also locate the four travelling clevises and the mechanic's tool tip.
    yard.collection('Exchange engine · involute fan and cooling pack',(0,0,3.47))
    origin=(0,1.15,-.59)
    housing,rails,bypass,lamps,fan=[Cage() for _ in range(5)]
    blue=(1291,1794,1307,1811)
    amber=(1291,2014,1307,2032)
    panel=(517,1793,631,2034)
    yellow=(330,633,339,644)
    nickel=(651,1932,750,2033)
    def annulus(mesh,profile,tex,center=None,n=20):
        rings=[ringz(0,0,d,r,n=n) for d,r in profile]
        uv=None
        if center:
            x,y,scale=center
            def uv(i,j):
                return [(x+scale*profile[l][1]*cos(k*TAU/n),y-scale*profile[l][1]*sin(k*TAU/n))
                    for l,k in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
        mesh.loft(rings,tex,uv,caps=False)

    # A continuous cast volute with separate enamel rim, bronze scale,
    # instrument lens and stepped steel service spindle.
    annulus(housing,[(-.368,.322),(-.336,.388),(-.249,.431),(-.219,.475),
        (.207,.475),(.321,.442),(.378,.456),(.391,.486)],SLATE)
    housing.rod((0,0,-.374),(0,0,-.347),.332,VENT,n=24)
    annulus(housing,[(-.233,.476),(-.204,.493),(-.181,.493),(-.151,.479)],STEEL)
    annulus(housing,[(.124,.48),(.164,.496),(.251,.496),(.286,.46)],COPPER)
    annulus(housing,[(.377,.471),(.407,.496),(.448,.493),(.467,.481),(.479,.421),
                    (.49,.393),(.477,.382)],STEEL,(1152,1916,254),28)
    annulus(housing,[(.433,.393),(.477,.394),(.479,.373),(.461,.361)],RUBBER)
    annulus(lamps,[(.462,.376),(.467,.359),(.465,.14)],LIGHT,(1408,1912,320),28)
    for a,b,r,q,t,n in [(.369,.479,.146,.149,RUBBER,20),(.476,.499,.146,.126,STEEL,20),
            (.494,.51,.121,.108,SLATE,12),(.506,.52,.079,.075,RUBBER,8),
            (.517,.524,.056,.052,COPPER,6)]:
        housing.rod((0,0,a),(0,0,b),r,t,q,n)
    for j in range(12):
        def p(k,r,d):return r*cos((j+k)*pi/6),r*sin((j+k)*pi/6),d
        fan.loft([[p(-.41,.126,.469),p(.427,.126,.481)],
                   [p(-.119,.237,.488),p(.55,.226,.476)],
                   [p(.173,.341,.491),p(.681,.338,.475)]],
                 STEEL if j%2 else SLATE,closed=False,caps=False)
        fan.plate([p(-.104,.241,.489),p(.019,.242,.487),
                   p(.253,.34,.492),p(.181,.341,.493)],PEARL)

    housing.rod((-1.273,0,0),(1.273,0,0),.303,RUBBER,n=16)
    rails.box(0,-.411,0,2.43,.127,.614,SLATE)
    rails.box(0,-.451,.288,2.47,.079,.101,STEEL)
    for s in SIDES:
        x=s*.91
        rails.box(x,-.489,0,.307,.122,.773,RUBBER)
        rails.box(x,-.463,.385,.254,.068,.014,ORANGE,(784,1495,980,1505))
        rails.box(x,.336,0,.197,.268,.681,SLATE)
        # Stepped heat-exchanger drums wrap tightly around the stator.
        for j in range(6):
            u=.529+.122*j
            rings=[ringx(s*(u+d),0,0,r,n=12) for d,r in [
                (0,.329),(.034,.373),(.068,.368),(.079,.329)]]
            housing.loft(rings,COPPER if j in [0,3] else STEEL,caps=False,flip=s<0)
            lamps.loft([ringx(s*(u+d),0,0,.331,n=12) for d in (.074,.124)],
                       blue,caps=False,flip=s<0)
        housing.loft([ringx(s*u,0,0,r,n=16) for u,r in [
            (1.236,.334),(1.26,.351),(1.297,.313),(1.329,.241)]],COPPER,caps=False,flip=s<0)
        for a,b,r,q,t,n in [(1.319,1.336,.247,.21,RUBBER,16),(1.332,1.35,.145,.122,STEEL,12),
                             (1.349,1.357,.097,.092,SLATE,8)]:
            housing.rod((s*a,0,0),(s*b,0,0),r,t,q,n)
        for j in range(6):
            h=.169*cos(j*pi/3)
            z=.169*sin(j*pi/3)
            housing.rod((s*1.334,h,z),(s*1.346,h,z),.019,COPPER if j%2 else STEEL,n=4)
        # Tubes bend around the bearing, leaving the four grab heads clear.
        for k in SIDES:
            def pipe(path,r,tex):
                rings=[]
                points=[Vector((s*u,v,k*w)) for u,v,w in path]
                for i,center in enumerate(points):
                    direction=(points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
                    normal=direction.cross(Vector((0,0,1))).normalized()
                    side=direction.cross(normal)
                    rings.append([tuple(center+r*(normal*cos(j*TAU/5)+side*sin(j*TAU/5))) for j in range(5)])
                bypass.loft(rings,tex,caps=False)
            pipe([(.414,.156,.281),(.498,.249,.313),(.697,.354,.317),
                  (1.07,.361,.312),(1.249,.28,.284),(1.282,.148,.211)],.038,COPPER)
            pipe([(.386,-.225,.271),(.479,-.279,.295),(.657,-.313,.295),
                  (1.083,-.311,.287),(1.178,-.281,.279),(1.234,-.126,.243)],.037,TEAL)
            bypass.rod((s*.676,.351,k*.315),(s*.782,.355,k*.315),.053,STEEL)
            bypass.rod((s*1.255,.266,k*.277),(s*1.27,.217,k*.249),.046,STEEL)
            rails.box(x,.138,k*.292,.15,.412,.168,RUBBER)
            # Four 76 mm mushroom caps sit at exactly +590 mm.
            a=k*.271
            rails.box(x,.445,a,.208,.105,.158,STEEL)
            bypass.rod((x,.484,a),(x,.546,a),.044,COPPER)
            bypass.rod((x,.546,a),(x,.59,a),.076,yellow,.071,12)
        for v in [-.126,.127]:
            bypass.rod((s*.534,v,.331),(s*1.218,v,.331),.03,RUBBER)
            bypass.rod((s*.986,v,.331),(s*1.066,v,.331),.043,STEEL)
        rails.box(x,.011,.374,.181,.427,.086,RUBBER,panel)
        for j in range(4):
            lamps.plate([(x+a*.0415,.125-j*.066+b*.007,.423)
                for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],blue if j==0 else amber)
        rails.box(s*.482,.008,.292,.129,.45,.121,SLATE,nickel)
        rails.box(s*1.194,-.403,.26,.16,.126,.118,SLATE)
    yard.add('Exchange · transfer yoke and rails','Cartridge',rails,origin=origin)
    yard.add('Exchange · ceramic stator and pressure vessel','Cartridge',housing,origin=origin)
    yard.add('Exchange · coolant and clevises','Cartridge',bypass,origin=origin)
    yard.add('Exchange · winding and lamps','Windings',lamps,origin=origin)
    yard.add('Exchange · fan rotor','Impeller',fan,origin=origin)
    slide=Cage()
    for s in SIDES:
        x=s*.91
        slide.box(x,.521,-1.398,.193,.127,2.723,SLATE)
        slide.box(x,.583,-1.398,.207,.033,2.723,STEEL)
        slide.box(x,.526,-.061,.239,.164,.068,RUBBER)
        slide.box(x,.526,-.021,.174,.089,.022,ORANGE,(654,1810,752,1891))
        for j in range(7):
            slide.plate([(x+a*.0785,.6,-.197-j*.264+b*.0315)
                for a,b in [(-1,-1),(-1,1),(1,1),(1,-1)]],RUBBER)
    yard.add('Double extraction runners','Slide',slide)
    # Link the same editable geometry into the other demonstration bay,
    # keeping just one cartridge in the runtime GLB.
    yard.collection('Interceptor · linked cartridge')
    for src in yard.entries:
        if src['part'] not in ('Cartridge','Windings','Impeller','Slide'):continue
        copy=src.copy()
        copy.location.y+=6.94
        yard.current.objects.link(copy)
    cassette=yard.handle('Engine extraction',['Cartridge','Windings'])
    rotor=yard.handle('Pressure fan','Impeller',cassette)
    extraction=[(1,0),(40,0),(61,1),(84,1),(105,0),(145,0)]
    yard.pose(cassette,extraction,travel=(0,0,2.13))
    yard.pose(yard.handle('Slide extension','Slide'),extraction,travel=(0,0,2.13))
    yard.pose(rotor,[(1,0),(145,1)],rotation=(0,0,-TAU*3))


def build(folder):
    yard=Yard('shop-craft',folder)
    for index,key in enumerate(['Courier','Interceptor']):
        yard.collection(key+' · flight hardware',(0,0,3.47 if not index else -3.47))
        skin(yard,key,index)
        deckhouse(yard,key,index)
        for s in SIDES:outboard(yard,key,index,s)
        skids(yard,key,index)
        shutters(yard,key,index)
    cartridge(yard)
    for index,key in enumerate(['Courier','Interceptor']):
        upper=yard.handle(key+' · upper hinge',key+'Upper')
        lower=yard.handle(key+' · return hinge',key+'Lower',upper)
        keys=[(1,0),(5+index*26,0),(38+index*28,1),(108+index*7,1),(139+index*4,0),(145,0)]
        yard.pose(upper,keys,rotation=(-1.474,0,0))
        yard.pose(lower,keys,rotation=(2.948,0,0))
    yard.studio((0,1.12,axis),(-12,11,15),12.92)
    yard.finish()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if args[0]=='--verify':verify('shop-craft')
    else:build(Path(args[0]).resolve())
