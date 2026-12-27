"""Parked fleet silhouettes. A single indexed, opaque cage in deck space.

Keep the shape stations, centres of gravity and livery islands of the
animated ships. For the outer galleries, service gear is at rest, covers
shut, with the bearing faces, shutters, grilles and glass baked into paint.
The shared source .blend carries this as a hidden, editable collection.
"""
from overhaul_common import (Cage, SIDES, TAU, sin, cos, power, pixel, ringx, ringz,
    PEARL, SLATE, RUBBER, STEEL, COPPER, ORANGE, TEAL, SCREEN, VENT, CAUTION,
    ENGINE, BOLT, GRILLE, LIGHT, LATCH)


def skin(c,rows,tex,axis='x',n=8,p=.62,trim=(),paint=None,caps=True):
    """A projected half plan, mirrored at the keel. Keep the bright stripe
    on the same shoulder as the full mesh, including at the taper."""
    a,b=rows[0][0],rows[-1][0]
    if axis=='x':rings=[ringx(*row,n,p) for row in rows]
    else:
        rings=[[(x-w*power(sin(TAU*j/n),p),y+h*power(cos(TAU*j/n),p),z) for j in range(n)]
               for z,x,y,w,h in rows]
    def uv(i,j):
        return [pixel(tex,(rows[k][0]-a)/(b-a),min(l,n-l)*2/n)
                for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    c.loft(rings,SLATE,uv,caps=caps,skip=lambda i,j:i in trim)
    for i in trim:
        paint.loft(rings[i:i+2],PEARL,caps=False)


def panel(c,x,y,z,w,h,tex):
    c.plate([(x+u*w*.5,y+v*h*.5,z) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],tex)


def hub(c,x,y,z,r,n=10,big=False):
    cx,cy,size=(1792,1784,244) if big else (1152,1916,119)
    c.plate(ringz(x,y,z,r,n=n),BOLT,[(cx+size*cos(i*TAU/n),cy-size*sin(i*TAU/n)) for i in range(n)])


def courier(c,fast=False):
    a=-2.91
    # Broad slab sides with a chamfer along each rail. Reuse the actual
    # top and side paint without stretching them around the chine.
    stations=([(-6.168,.164,1.369,1.185),(-5.297,.812,1.783,.937),(-4.207,1.294,1.981,.743)]
            if fast else [(-5.947,.467,1.532,1.061),(-5.437,.964,1.811,.828),
       (-4.288,1.431,2.013,.693)])+[(-3.62,1.823,2.077,.593),(-2.882,2.421,2.208,.353),
       (-2.208,2.83,2.378,.23),(-1.774,2.844,2.424,.221),(1.758,2.844,2.424,.221),
       (2.769,2.618,2.321,.409),(3.58,2.189,2.242,.613),(5.102,.787,1.814,1.188)]
    shape=[(0,0),(.774,.039),(1,.119),(1,.918),(0,1),(-1,.918),(-1,.119),(-.774,.039)]
    def mapping(i,j):
        if j in (3,4):return [pixel(SLATE,u,v) for u,v in [(0,0),(0,1),(1,1),(1,0)]]
        v=[12,246,329,575,575,575,329,246,12]
        return [(14+2016*(stations[k][0]-stations[0][0])/(5.102-stations[0][0]),v[l]) for k,l in
                [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
    c.loft([[(x,h+(b-h)*v,a+w*u) for u,v in shape] for x,w,h,b in stations],SLATE,mapping)
    c.box(0,1.183,-.064,4.36,1.917,.123,RUBBER)
    for j in (0,1):panel(c,0,1.574-j*.787,.005,3.182,.778,(12+658*j,601,647+658*j,746))
    skin(c,[(-5.269,1.778,a,.579,.109),(-4.06,2.194,a,.953,.357),(-3.149,2.506,a,1.008,.481),
        (-2.344,2.632,a,.944,.47),(-1.736,2.645,a,.827,.341)] if fast else [(-5.285,1.813,a,.692,.134),(-4.427,2.449,a,.999,.542),
        (-3.824,2.623,a,1.034,.592),(-2.801,2.709,a,1.053,.575),(-1.665,2.663,a,.862,.373)],
        SCREEN,p=.56)
    skin(c,[(-1.789,2.54,a,.916,.571),(-1.36,2.576,a,.888,.475),
            (2.917,2.25,a,.602,.282),(4.291,1.85,a,.322,.239)],(601,10,1881,312))
    for s in SIDES:
        z=a+s*1.859
        panel(c,1.96*s,1.195,.004,.358,.883,LATCH)
        for h in (.624,1.798):panel(c,1.939*s,h,.004,.26,.122,TEAL if fast else ORANGE)
        skin(c,[(-5.59 if fast else -4.983,1.252,a+s*1.266,.141,.113),(-4.018,1.356,a+s*1.547,.471,.316),
            (-3.289,1.412,a+s*1.791,.54,.42),(-2.231,1.326,a+s*2.307,.305,.283)],
            (1721,605,2027,740),n=6)
        skin(c,[(1.549,1.334,z,.459,.438),(2.651,1.473,z,.943,.891),
                (3.616,1.521,z,.966,.884),(4.679,1.521,z,.759,.71)],(1278,21,2019,565))
        c.loft([ringx(x,1.521,z,r,n=10) for x,r in [(4.56,.743),(4.785,.823),
            (5.405,.799),(5.959,.689),(5.946,.565),(5.653,.433)]],RUBBER,
            lambda i,j:[pixel([TEAL if fast else ORANGE,VENT,STEEL,SLATE,RUBBER][i],u,v)
                        for u,v in [(0,0),(0,1),(1,1),(1,0)]],caps=False)
        c.rod((5.593,1.521,z),(5.671,1.521,z),.466,ENGINE,n=8)
        profile=[(0,0),(.35,1),(1,0),(.35,-1)]
        sections=([(1.883,1.983,4.526,.01,.219),(2.48,2.591,4.776,.147,.178),(3.811,4.823,5.934,.616,.048)] if fast
                else [(1.949,1.77,4.417,0,.243),(2.37,2.18,4.54,.13,.191),(3.803,3.384,4.879,.435,.061)])
        rows=[[(x+(b-x)*u,y,z+s*d+w*v) for u,v in profile] for y,x,b,d,w in sections]
        c.loft(rows,PEARL,lambda i,j:[pixel((1327,603,1698,750),profile[l%4][0],[1,.77,0][k])
            for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
        c.plate([(-.955,1.16,a+s*.933),(4.236,1.21,a+s*.935),
            (5.183,1.16,a+s*2.887),(3.102,1.16,a+s*2.887)],(1719,604,2030,746))
        for x,d in [(-3.213,1.111),(3.017,1.957)]:
            c.box(x,.096,a+s*d,1.269,.192,.49,RUBBER)
            c.rod((x,.152,a+s*d),(x-.327,.956,a+s*(d-.167)),.121,STEEL,.213,n=5,caps=False)
        # Parked cantilever with the trolley at its inboard stop.
        x=s*.91
        c.box(x,3.311,-5.836,.278,6.622,.242,SLATE)
        panel(c,x,4.205,-5.708,.19,4.298,ORANGE)
        c.box(x,6.682,-1.831,.307,.226,8.162,STEEL)
        c.rod((x,3.968,-5.812),(x,6.61,-2.793),.103,STEEL,n=4,caps=False)
        c.box(x,6.477,-2.35,.591,.239,1.198,ORANGE)
        c.box(x,6.114,-2.35,.206,.548,.61,RUBBER)
    c.box(0,6.681,2.168,2.121,.162,.128,SLATE)
    c.box(0,6.434,-2.35,2.116,.201,.359,ORANGE)


def parked(name):
    c=Cage()
    if name=='shop-craft':
        fast=Cage()
        courier(c)
        courier(fast,True)
        fast.uv=[(x,y+760 if y<760 else y) for x,y in fast.uv]
        return {'shop-craft-far':{'CourierParked':c},'shop-craft-interceptor-far':{'InterceptorParked':fast}}
    if name=='overhaul':
        paint=Cage()
        meridian(c,paint)
        return {'overhaul-far':{'Equipment':c,'Livery':paint}}
    if name=='racers':
        left,right=Cage(),Cage()
        race_pit(c,left,right)
        return {'racers-far':{'Equipment':c,'LeftLacquer':left,'RightLacquer':right}}
    raise ValueError(name)


def meridian(c,paint):
    centre=-11
    broad=(10,9,2033,516)
    bow=(12,550,971,832)
    nacelle=(1002,549,2030,943)
    windows=(7,846,979,986)
    crown=(551,1007,1031,1301)
    skin(c,[(x,22.47,centre,w,r) for x,w,r in [
        (-63.44,5.61,4.84),(-49.3,13.86,10.55),(-39.75,16.26,13.01),(-22.94,15.13,13.64),
        (-17.14,15.13,13.6),(8.36,16.09,13.96),(21.3,19.96,14.13),(30.43,20.14,14.3),
        (36.12,20.46,13.99),(44.73,20.31,13.21),(60.4,15.97,10.22),(69.9,8.84,6.97)]],
        broad,n=12,trim=(3,7),paint=paint)
    skin(c,[(-55.5,15.72,centre,5.09,1.65),(-34.7,11.65,centre,9.84,4.03),
        (21.04,11.31,centre,10.63,3.99),(57.18,14.73,centre,7.84,1.73)],(22,315,1971,527),p=.47)
    skin(c,[(-13.73,35.83,centre,5.02,.91),(5.31,36.82,centre,10.78,2.26),
        (24.52,36.47,centre,11.15,3.17),(48.12,34.33,centre,9.84,2.31),
        (60.87,31.65,centre,6.97,1.85)],(54,18,1956,211),p=.44)
    skin(c,[(-74.28,23.17,centre,1.921,1.921),(-68.54,23.17,centre,3.16,3.16),
        (-59.3,23.17,centre,5.29,5.29)],ENGINE,p=1)
    for s in SIDES:
        def line(rows):return [(x,y,centre+s*d,w,h) for x,y,d,w,h in rows]
        skin(c,line([(-77.8,30.62,13.31,1.31,.977),(-71.84,30.24,13.04,3.91,2.89),
            (-59.36,29.27,12.83,6.25,5.33),(-55.31,28.86,12.68,6.66,5.76),
            (-52.49,28.45,12.45,6.81,6.02),(-43.02,27.72,11.83,7.43,6.69),
            (-29.58,26.87,10.87,6.24,5.78),(-20.25,26.32,9.13,3.82,3.93)]),
            bow,p=.46,trim=(0,2),paint=paint)
        skin(c,line([(-72.56,14.85,10.66,1.346,1.03),(-65.17,15.64,10.91,4.97,2.73),
            (-49.34,17.21,11.26,7.52,4.38),(-40.22,17.82,11.11,7.36,4.84),
            (-22.2,18.97,8.47,3.59,2.26)]),(1447,592,1962,869),p=.48,trim=(0,),paint=paint)
        c.rod((-67.56,16.92,centre+s*10.58),(-60.84,26.91,centre+s*13.18),.93,STEEL,1.43,4,False)
        z=centre+24*s
        skin(c,[(x,y,z+s*d,w,r) for x,y,d,w,r in [
            (10.53,24.62,-5.7,3.95,3.93),(16.4,24.1,-3.5,7.28,7.24),
            (23.13,23.54,-1.88,10.21,10.44),(34.1,22.6,-.31,11.88,11.81),
            (39.1,22.4,-.06,11.95,11.94),(43.615,22.4,-.03,11.98,11.91),
            (56.89,22.4,0,11.46,11.08),(60.71,22.4,0,10.99,10.52),(65.1,22.4,0,8.67,8.46)]],
            nacelle,n=12,trim=(4,6),paint=paint)
        skin(c,line([(2.86,32.85,8.43,2.95,1.06),(34.77,33.22,17.36,5.72,2.87),
            (56.17,30.49,20.46,4.63,2.09)]),(39,42,1732,187),p=.45)
        # The conical plume buckets keep a real hollow lip, including when
        # seen from the maintenance galleries at the rear of the ship.
        c.loft([ringx(x,22.4,z,r,n=12) for x,r in [(62.41,9.26),(65.91,10.16),
            (70.13,10.81),(77.37,8.21),(77.17,7.22),(75.33,6.18)]],SLATE,
            lambda i,j:[pixel([ENGINE,COPPER,VENT,STEEL,RUBBER][i],u,v)
                        for u,v in [(0,0),(0,1),(1,1),(1,0)]],caps=False)
        c.rod((75.17,22.4,z),(75.46,22.4,z),6.16,ENGINE,n=12)
        rows=[(29.37,30.09,61.62,2.11,-.82),(34.26,34.37,62.22,2.071,1.17),
            (44.71,49.03,64.17,.97,4.09),(50.43,58.41,64.56,.41,5.71)]
        foil=[(0,0),(.28,1),(1,0),(.28,-1)]
        fin=[[(a+(b-a)*u,y,z+s*offset+v*d) for u,v in foil] for y,a,b,d,offset in rows]
        c.loft(fin[:3],PEARL,lambda i,j:[pixel(crown,foil[l%4][0],[1,.692,0][k])
            for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]],caps=False)
        paint.loft(fin[2:],PEARL)
        # Load jacks, grouped by station.
        for x,d,h in [(-47,8.64,14.11),(-3,10.34,10.99),(47,24,11.8)]:
            u=centre+d*s
            c.box(x,.884,u,11.58,1.768,9.11,RUBBER)
            for k in SIDES:c.rod((x+k*3.079,1.723,u),(x+k*3.079,h,u),1.57,STEEL,1.1,4,False)
            c.box(x,h,u,9.56,1.92,7.69,SLATE,CAUTION)
    # Layered cabins and their continuous window bands.
    for x,y,w,r in [(-37.14,33.75,16.76,12.7),(-34.49,37.1,16.06,11.36),
                    (-30.98,40.54,13.88,9.67),(-28.44,43.71,10.57,7.93)]:
        skin(c,[(x+q*w,y+h,-10.13,r*a,b) for q,h,a,b in [(-1.21,-.267,.399,.79),
            (-.832,.05,.989,1.853),(.741,-.018,.978,1.893),(1.198,-.47,.411,.894)]],windows,p=.34)
    skin(paint,[(-40.41,44.77,-10.15,3.64,.41),(-37.36,45.26,-10.15,7.72,.54),
        (-22.72,45.47,-10.15,7.79,.67),(-17.65,44.63,-10.15,4.91,.45)],PEARL,p=.4)
    c.rod((-30.52,45,-10.15),(-30.52,48.27,-10.15),4.31,STEEL,1.17,n=8)
    for s in SIDES:
        z=-10.15+s*3.48
        c.rod((-24.66,44.37,z),(-22,50.35,z),1.55,SLATE,.75,n=5)
        c.rod((-22.12,50.17,z),(-22.12,53.946,z),.31,STEEL,.143,n=4)
        c.box(-22.13,50.26,z,2.26,.668,6.82,STEEL)
    gallery(c,paint,windows)
    rivet(c)


def gallery(c,paint,windows):
    # Casemates, pressure doors and the two boarding levels.
    c.box(-11,18.57,10.37,61,20.99,12.47,SLATE)
    for s in SIDES:
        u=-11+s*23.454
        paint.box(u,18.558,17.331,15.64,15.43,1.773,PEARL)
        panel(c,u,19.934,18.31,11.31,8.74,(1492,966,2037,1295) if s<0 else (1483,638,1941,814))
        door=(512,1010,10,1497) if s<0 else (10,1010,512,1497)
        panel(c,-11+s*7.665,18.84,16.685,15.33,16.744,door)
        c.box(-11+s*15.95,18.82,17.45,1.61,19.58,2.598,STEEL,(1287,1854,1525,2032))
        c.box(-11+s*15.17,18.82,18.81,.25,17.17,.193,PEARL)
    for y in (10,28):
        c.box(-14,y-.47,21.3,54,.94,9.67,SLATE,(274,2020,508,2038))
        c.box(-14,y+1.14,26.09,54,.214,.238,ORANGE)
        for j in range(6):
            c.rod((-39+j*10,y-.22,26.09),(-39+j*10,y+1.14,26.09),.164,STEEL,n=4,caps=False)
    skin(c,[(-43.97,30.24,6.931,4.86,1.58),(-35.21,31.129,7.953,7.532,2.142),
            (-9.85,31.61,7.97,7.918,2.424),(13.99,31.04,7.762,7.352,2.037),
            (22.61,30.39,6.96,5.973,1.49)],windows,p=.39)
    for u in [-39,-30.33,7.51,11.03]:
        c.box(u,13.78,20.78,1.66,27.56,2.011,SLATE,(1287,1854,1525,2032))
        c.box(u,.657,20.78,4.14,1.314,5.51,RUBBER)
    for u in (-48.819,-41.181):
        c.box(u,15.975,23,1.025,31.95,4.912,STEEL,CAUTION)
    c.box(-45,32.434,23,9.516,1.382,5.57,SLATE,ORANGE)
    c.box(-45,11.86,23,6.34,3.721,4.75,ORANGE,ENGINE)
    c.loft([ringz(27,23,d,r,n=24) for d,r in [(11.97,11.77),(18.73,14.16),
            (23.73,14.8),(26.14,14.047)]],SLATE,caps=False)
    hub(c,27,23,26.14,14.047,n=24,big=True)
    c.box(59.8,17,23.793,7.31,4.91,5.992,SLATE,VENT)


def rivet(c):
    # Same brace pin and torch strike as the neutral service frame.
    x,z=53.4,37.32
    gold=(1252,1230,1294,1277)
    for s in SIDES:
        d=z+s*5.63
        skin(c,[(u,2.19,d,a,b) for u,a,b in [(44.01,1.31,.75),(45.88,1.83,2.19),
              (60.91,1.83,2.19),(62.79,1.31,.75)]],RUBBER,p=.48)
        panel(c,x,2.19,d+1.84,15.11,3.751,(1286,1797,1530,1843))
        c.box(x,4.592,d,18.63,.813,4.011,gold)
        for k in SIDES:
            u=x+k*10.17
            c.rod((x+k*6.08,4.96,d),(u,2.2,d),.886,SLATE,.66,4,False)
            c.rod((u,0,d),(u,3.06,d),1.37,ORANGE,.768,6)
    c.box(x,4.71,z,16.63,2.372,12.48,STEEL)
    c.rod((x,5.533,z),(x,8.146,z),7.311,SLATE,5.575,8)
    c.rod((x,7.91,z),(x,16.2,z),3.316,VENT,3.186,8,False)
    for s in SIDES:
        for k in SIDES:
            u=x+s*3.189
            d=z+k*2.81
            c.box(u,11.94,d,2.019,8.657,1.83,STEEL,(1287,1854,1525,2032))
    skin(c,[(x+u,19.94,z,w,h) for u,w,h in [(-6.8,2.1,2.7),(-4.9,4.62,4.26),
            (4.9,4.62,4.26),(6.8,2.1,2.7)]],gold,p=.47)
    panel(c,x,19.37,42.61,7.782,4.847,ENGINE)
    c.rod((x,23.4,z),(x,26.17,z+.42),2.036,SLATE,1.766,6,False)
    begin=len(c.points)
    c.box(x,27.11,z+.59,9.793,5.197,5.913,gold,RUBBER)
    c.box(x,29.307,z+2.883,9.56,.697,3.176,ORANGE)
    for s in SIDES:
        c.rod((x+s*3.56,29.16,z+.41),(x+s*4.62,32.5,z+.41),.351,SLATE,.176,4)
        panel(c,x+s*1.944,27.11,40.97,3.68,3.68,BOLT)
    for i in range(begin,len(c.points)):
        u,y,d=c.points[i]
        c.points[i]=(x+.939*(u-x)-.344*(d-z),y,z+.344*(u-x)+.939*(d-z))
    for start,bend,end,contact in [
        ((47.11,20.98,36.46),(41.88,31.18,38.59),(38.55,23,31.4),(38.55,23,26.14)),
        ((59.69,20.98,36.46),(68.16,16.49,34.94),(59.8,17,31.57),(59.8,17,26.83))]:
        c.rod(start,bend,2.24,gold,1.841,6)
        c.rod(bend,end,1.888,ORANGE,1.172,6)
        c.rod(end,contact,1.311,STEEL,.613,6)
        u,y,d=bend
        c.rod((u,y,d-2.24),(u,y,d+2.24),1.806,SLATE,n=6)


def race_pit(c,left,right):
    shell=(16,8,2029,468)
    nose=(11,501,1082,792)
    wing=(14,818,1224,1137)
    fin=(1114,504,2032,791)
    tail=(16,1160,1391,1504)
    def stripe(rows,width):
        c.loft([[(x+t*w*width,y+h+.008,z) for t in SIDES] for z,x,y,w,h in rows],
               PEARL,caps=False,closed=False)
    for s,paint in [(-1,left),(1,right)]:
        start=len(c.points)
        twin=s>0
        spine=[(-8.83,0,1.935,.473,.482),(-6.57,0,1.791,.944,.879),
            (-.92,0,1.786,1.083,1.192),(.18,0,1.168,1.23,.568),
            (3.78,0,1.267,1.062,.488),(5.587,0,1.208,1.173 if twin else .793,.413),
            (7.951 if twin else 9.314,0,1.057,.152,.108)]
        skin(paint,spine,tail,'z',n=8,p=.67)
        stripe(spine[:3],.16)
        stripe(spine[4:],.127)
        glass=[[(u*w,b+(h-b)*q,z) for u,q in [(-1,0),(-.74,.797),(0,1),(.74,.797),(1,0)]]
              for z,w,b,h in [(-.923,.973,1.678,2.962),(.704,1.019,1.681,3.134),
                (2.422,.968,1.728,2.778 if twin else 2.625),(3.73,.808,1.705,1.762)]]
        c.loft(glass,SCREEN,closed=False,caps=False,flip=True)
        for k in SIDES:
            x=k*3.64
            duct=[(-7.76,x,1.755,.723,.728),(-5.75,x,1.755,.991,.997),
                 (.513,x,1.755,1.247,1.207),(2.59,x,1.755,1.063,1.056)]
            skin(paint,duct,shell,'z',n=8,p=.78,caps=False)
            stripe(duct,.17)
            hub(c,x,1.755,2.59,1.063,n=8)
            hub(c,x,1.755,-7.76,.728,n=8)
            # Swept wing and spar share the same outer edge. The tiny nav
            # lights and the chromed splitter edges are part of the paint.
            paint.plate([(.73*k,1.73,-5.86),(.73*k,1.42,1.59),
                         (x,1.36,.7),(x,1.68,-5.47)],wing)
            paint.plate([(x,1.69,-4.37),(x,1.311,.72),(6.286*k,2.177,-3.814),
                         (6.286*k,2.177,-5.47)],wing)
            paint.plate([(.62*k,1.837,-5.68),(.69*k,1.733,-1.58),
                         (x,1.79,-3.15),(x,1.81,-5.48)],tail)
            if twin:
                paint.plate([(.39*k,1.221,3.797),(.39*k,1.221,6.594),
                         (2.87*k,.946,6.59),(2.87*k,.946,5.752)],wing)
                skin(paint,[(3.975,1.417*k,1.09,.123,.089),(5.887,1.73*k,1.148,.493,.386),
                            (9.139,1.574*k,1.255,.107,.099)],nose,'z',n=6,caps=False)
                paint.plate([(x,2.392,-6.492),(x,2.392,-3.058),
                    (k*4.525,5.047,-5.988),(k*4.525,5.047,-7.474)],fin)
            else:
                paint.plate([(.221*k,.858,6.798),(.221*k,.858,8.764),
                    (2.613*k,.759,7.461),(2.613*k,.759,6.674)],wing)
                c.plate([(2.49*k,.62,6.21),(2.49*k,.62,8.005),
                    (2.49*k,1.309,7.199),(2.49*k,1.309,6.53)],PEARL)
                paint.plate([(x,2.374,-6.566),(x,2.374,-3.394),
                    (k*3.881,3.749,-6.601),(k*3.881,3.749,-7.293)],fin)
            for u,v in [(x,-3.17),(x,.77),(.574*k,3.992)]:
                c.rod((u,0,v),(u,1.021,v),.274,SLATE,.136,4,False)
            for j in range(5):
                a=-1.486+j*.605
                arc=[[(k*d*cos(t),.034,1.097+1.239*d*sin(t)) for t in (a,a+.261,a+.522)]
                     for d in (5.657,5.843)]
                (paint if j%2 else c).loft(arc,PEARL,closed=False,caps=False)
        if twin:
            paint.plate([(-4.48,4.722,-7.33),(-4.48,4.722,-6.02),
                    (4.48,4.722,-6.02),(4.48,4.722,-7.33)],wing)
        else:
            paint.plate([(0,2.361,-7.055),(0,2.361,-1.754),
                    (0,5.337,-6.894),(0,5.337,-8.153)],fin)
        # Test rack and arm, at rest over the outer loaded cartridge.
        u=7.803*s
        c.box(u,1.887,-.819,3.46,3.774,2.537,SLATE,ENGINE)
        c.box(u,6.149,-.91,3.22,4.781,1.54,RUBBER,GRILLE)
        c.box(u,8.871,-.991,3.712,.824,2.171,SLATE,LIGHT)
        c.plate([(u+a*1.57,9.298,-.99+b*.98) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]],VENT)
        hub(c,u,5.732,-.109,1.302,n=10)
        for k in SIDES:paint.box(u+1.523*k,5.98,-.013,.316,4.839,.311,PEARL)
        x=9.42*s
        c.rod((x,0,4.651),(x,2.472,4.651),1.293,SLATE,.674,6)
        pivot=(6.222492*s,5.801893,5.117215)
        c.rod((x,2.472,4.651),pivot,.552,ORANGE,.46,5)
        c.rod(pivot,(s*3.64,3.613,2.581),.485,ORANGE,.261,5)
        c.box(s*3.64,3.282,2.581,1.164,.783,.441,STEEL)
        angle=-s*.365
        for part,begin in [(c,start),(paint,0)]:
            for i in range(begin,len(part.points)):
                x,y,z=part.points[i]
                part.points[i]=(s*8.42+cos(angle)*x+sin(angle)*z,y,-.37-sin(angle)*x+cos(angle)*z)
        c.box(s*11.46,.563,8.68,1.831,1.126,1.029,SLATE,VENT)
        c.box(s*11.46,1.45,8.392,1.632,.849,.256,RUBBER,ENGINE)
