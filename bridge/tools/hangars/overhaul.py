"""Meridian fleet tender. Blender 4.5 with the maps from overhaul_sheets.py.

Run with the texture folder as the only argument. Reopening the editable
file requires no Python, external textures or plug-ins. The two blast leaves,
impeller and launch have local pivots for the game deck controller.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from overhaul_common import (Cage, Yard, SIDES, TAU, pi, cos, sin, ringx, ringz, pixel,
    PEARL, SLATE, STEEL, RUBBER, VENT, LATCH, ENGINE, GRILLE, BOLT,
    ORANGE, LIGHT, COPPER, verify)

MAIN='Meridian'
TRIM='MeridianTrim'
SPINE=-11
BAY=-11
BROAD=(10,9,2033,516)
BOW=(12,550,971,832)
NACELLE=(1002,549,2030,943)
BRIDGE=(7,846,979,986)
RACE=(1361,1324,2035,1506)
CROWN=(551,1007,1031,1301)
WHITE=(1554,1369,1601,1464)
YELLOW=(1252,1230,1294,1277)
MARK=(1249,1464,1331,1477)


def skin(cage,rows,tex,rings,cap=SLATE,skip=None):
    """Ribbon islands mirror at the keel and meet cleanly on the centreline."""
    n=len(rings[0])
    a,b=rows[0][0],rows[-1][0]
    def uv(i,j):
        # The circular parameter alone stretches window heights over the
        # squarer sections. Give the broad outer faces extra atlas space.
        roof=tex==BRIDGE and min(j,n-1-j)<2
        if tex==BRIDGE:levels=[0,.134,.198,.309,.531,.798,.873,.944,1]
        elif n==16:levels=[0,.131,.219,.312,.512,.692,.781,.895,1]
        elif n==20:levels=[0,.105,.182,.256,.338,.482,.661,.747,.828,.909,1]
        elif n==24:levels=[0,.091,.157,.211,.283,.372,.507,.627,.711,.782,.858,.919,1]
        else:levels=None
        result=[]
        for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]:
            u=(rows[k][0]-a)/(b-a)
            index=min(l,n-l)
            v=levels[index] if levels else 2*index/n
            if roof:result.append(pixel((7,52,1632,161),u,index*.5))
            else:result.append(pixel(tex,u,v))
        return result
    cage.loft(rings,cap,uv,skip=skip)


def run(yard,title,rows,tex,cut=.55,tint=(),n=16,base=MAIN,bevel=.106):
    """Longitudinal stations (x, y, z, beam half-width, depth half-height)."""
    rings=[ringx(*row,n,cut) for row in rows]
    fixed=Cage()
    skin(fixed,rows,tex,rings,skip=lambda i,j:i in tint)
    yard.add(title,base,fixed,bevel,segments=1)
    if not tint:return
    accent=Cage()
    for i in tint:
        accent.loft(rings[i:i+2],RUBBER,lambda k,j:[
            pixel(RACE,2*min(q,n-q)/n,l)
            for l,q in [(0,j),(0,j+1),(1,j+1),(1,j)]],caps=False)
    yard.add(title+' · ship colours',TRIM,accent)


def pressure_hull(yard):
    yard.collection('01 · Keel, pressure hull and boat deck')
    def line(rows):return [(x,y,SPINE,w,h) for x,w,h,y in rows]
    run(yard,'Machinery hull · keel to weather deck',line([
        (-63.44,5.61,4.84,22.76),(-59.6,8.67,7.29,22.76),
        (-49.3,13.86,10.55,22.71),(-39.75,16.26,13.01,22.66),
        (-28.4,15.1,13.72,22.7),(-22.94,15.13,13.64,22.61),
        (-17.14,15.13,13.6,22.61),(-2.7,15.27,13.67,22.54),
        (8.36,16.09,13.96,22.47),(21.3,19.96,14.13,22.36),
        (30.43,20.14,14.3,22.11),(36.12,20.46,13.99,22.1),
        (44.73,20.31,13.21,22.13),(60.4,15.97,10.22,22.34),
        (66.61,12.32,8.73,22.49),(69.9,8.84,6.97,22.53)]),BROAD,.626,(5,10),24)
    run(yard,'Ventral keel and keel sockets',line([
        (-55.5,5.09,1.65,15.72),(-44.51,8.77,3.21,12.66),(-34.7,9.84,4.03,11.65),
        (21.04,10.63,3.99,11.31),(42.14,10.59,3.73,12.24),(57.18,7.84,1.73,14.73)]),
        (22,315,1971,527),.418,n=12)
    run(yard,'Upper docking spine',line([
        (-13.73,5.02,.91,35.83),(-6.16,8.68,1.871,35.95),(5.31,10.78,2.26,35.99),
        (24.52,11.15,3.17,35.97),(37.54,10.69,3.03,35.45),(48.12,9.84,2.31,34.33),
        (60.87,6.97,1.85,31.65)]),(54,18,1956,211),.436)
    ridge=Cage()
    for s in SIDES:
        rings=[ringx(x,y,SPINE+s*b,w,h,10,.53) for x,y,b,w,h in [
            (-11.21,36.142,4.63,1.87,.62),(-4.18,37.33,5.39,3.46,1.15),
            (14.45,38.19,5.98,3.58,1.62),(29.11,38.11,6.31,3.51,1.62),
            (41.1,37.04,6.64,3.48,1.47),(52.3,34.11,7.69,2.32,.91)]]
        ridge.loft(rings,SLATE,lambda i,j:[
            pixel((41,387,1719,468),k/5,2*min(l,10-l)/10)
            for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]])
        for i in range(5):
            u=6.19+i*6.68
            ridge.box(u,39.236-.013*(u-19)**2*.192,SPINE+s*(5.92+i*.108),.436,1.428,6.07,STEEL)
    yard.add('Heat exchangers on the dorsal ridge',MAIN,ridge)
    stern=Cage()
    for x,r,tex in [(69.83,6.43,STEEL),(70.26,5.71,RUBBER),(70.51,5.14,ENGINE),
                    (70.55,3.92,RUBBER),(70.7,3.41,GRILLE)]:
        stern.rod((x-.57,22.56,SPINE),(x,22.56,SPINE),r,tex,n=20)
    yard.add('Stern service lock',MAIN,stern)


def bow(yard,s):
    title='Near' if s>0 else 'Far'
    yard.collection('02 · Twin bows and survey gear')
    upper=[(-77.8,30.62,13.31,1.31,.977),(-75.5,30.45,13.26,2.59,1.931),
        (-71.84,30.24,13.04,3.91,2.89),(-66.01,29.9,13.02,5.37,4.24),
        (-59.36,29.27,12.83,6.25,5.33),(-55.31,28.86,12.68,6.66,5.76),
        (-53.72,28.63,12.53,6.78,5.97),(-52.49,28.45,12.45,6.81,6.02),
        (-43.02,27.72,11.83,7.43,6.69),(-35.12,27.15,11.64,6.87,6.48),
        (-29.58,26.87,10.87,6.24,5.78),(-20.25,26.32,9.13,3.82,3.93)]
    line=lambda rows:[(x,y,SPINE+s*d,w,h) for x,y,d,w,h in rows]
    run(yard,title+' · forward survey lance',line(upper),BOW,.46,(0,1,4,6))
    run(yard,title+' · lower collector',line([
        (-72.56,14.85,10.66,1.346,1.03),(-69.26,15.02,10.75,3.15,1.82),
        (-65.17,15.64,10.91,4.97,2.73),(-58.22,16.47,11.14,6.73,3.56),
        (-49.34,17.21,11.26,7.52,4.38),(-40.22,17.82,11.11,7.36,4.84),
        (-30.78,18.33,9.51,5.99,4.73),(-22.2,18.97,8.47,3.59,2.26)]),
        (1447,592,1962,869),.487,(1,))
    rib=Cage()
    a=(SPINE+s*10.58)
    for m in [0,1]:
        x=-67.56+m*3.49
        rib.rod((x,16.92,a),(x+6.72,26.91,a+s*2.598),.93-m*.412,STEEL,1.43-m*.717,n=6)
        if not m:rib.rod((x,16.97,a+s*.934),(x+6.72,26.882,a+s*3.97),.17,LIGHT,n=6)
    rib.rod((-77.831,30.62,SPINE+s*13.31),(-77.65,30.62,SPINE+s*13.31),.529,LIGHT,n=10)
    yard.add(title+' · outrigger harness',MAIN,rib)
    if s<0:return
    cone=Cage()
    cone.loft([ringx(x,23.17,SPINE,r,n=16) for x,r in [
        (-74.28,1.921),(-73.62,2.26),(-68.54,3.16),(-63.26,4.65),(-59.3,5.29)]],ENGINE)
    cone.rod((-74.47,23.17,SPINE),(-74.23,23.17,SPINE),1.62,LIGHT,n=16)
    for x,r in [(-73.11,2.54),(-69.83,3.141),(-66.7,3.98)]:
        cone.rod((x,23.17,SPINE),(x+.41,23.17,SPINE),r,COPPER,n=12,caps=False)
    yard.add('Triangulation feed and optics',MAIN,cone)


def command(yard):
    yard.collection('03 · Navigation and signals')
    decks=[(-37.14,33.75,16.76,12.7),(-34.49,37.1,16.06,11.36),
           (-30.98,40.54,13.88,9.67),(-28.44,43.71,10.57,7.93)]
    for j,(x,y,w,r) in enumerate(decks):
        rows=[(x+u*w,y+h,SPINE+.87,r*a,b) for u,h,a,b in [
            (-1.21,-.267,.399,.79),(-1.038,.02,.84,1.681),(-.763,.05,.989,1.853),
            (.421,0,1,1.913),(.741,-.018,.978,1.893),(.878,-.07,.931,1.848),
            (1.074,-.22,.633,1.582),(1.198,-.47,.411,.894)]]
        run(yard,['Observation walk','Crew stations','Navigation','Flight gallery'][j],
            rows,BRIDGE,.377,(4,) if j%2 else (),16)
    bridge=Cage()
    for s in SIDES:
        z=SPINE+.85+3.48*s
        bridge.rod((-24.66,44.37,z),(-22,50.35,z),1.55,SLATE,.75)
        bridge.rod((-22.12,50.17,z),(-22.12,53.48,z),.277,STEEL,.119)
        bridge.rod((-22.12,53.41,z),(-22.12,53.946,z),.228,MARK)
        bridge.box(-22.13,50.26,z,2.26,.668,6.82,STEEL)
        for i in range(3):
            bridge.rod((-36.8+2*i,44.32,z),(-36.11+2*i,46.45+i*.68,z),.263,SLATE,.14,n=6)
            bridge.box(-36.11+2*i,46.45+i*.68,z,.431,.492,.55,LIGHT)
    for y,h,r,p,c in [(44.86,1.41,3.91,3.48,SLATE),(46.27,1.23,3.48,2.57,STEEL),
                      (47.5,.827,2.57,.744,PEARL)]:
        bridge.rod((-30.52,y,SPINE+.85),(-30.52,y+h,SPINE+.85),r,c,p,n=16)
    yard.add('Radar dome, fore and aft antennae',MAIN,bridge)
    cap=Cage()
    cap.loft([ringx(x,y,SPINE+.85,w,h,12,.41) for x,y,w,h in [
        (-40.41,44.77,3.64,.41),(-37.36,45.26,7.72,.54),(-22.72,45.47,7.79,.67),
        (-17.65,44.63,4.91,.45)]],RACE)
    yard.add('Flag bridge visor',TRIM,cap)


def engines(yard,s):
    yard.collection('04 · Drive nacelles, plume gates and outriggers')
    title='Near' if s>0 else 'Far'
    z=SPINE+s*24
    h=22.4
    rows=[(x,y,z+s*delta,w,r) for x,y,delta,w,r in [
        (10.53,24.62,-5.7,3.95,3.93),(16.4,24.1,-3.5,7.28,7.24),
        (23.13,23.54,-1.88,10.21,10.44),(34.1,22.6,-.31,11.88,11.81),
        (39.1,h,-.06,11.95,11.94),(43.615,h,-.03,11.98,11.91),
        (50.52,h,0,11.94,11.68),(56.89,h,0,11.46,11.08),
        (60.71,h,0,10.99,10.52),(63.39,h,0,9.85,9.53),(65.1,h,0,8.67,8.46)]]
    run(yard,title+' · thrust carapace',rows,NACELLE,.614,(4,7),20)
    # The carapace meets the heat shield on a long, sloping cast shoulder.
    run(yard,title+' · saddle and trailing root',[
        (2.86,32.85,SPINE+8.43*s,2.95,1.06),(16.28,33.57,SPINE+12.39*s,4.17,2.45),
        (34.77,33.22,SPINE+17.36*s,5.72,2.87),(47.35,31.52,SPINE+19.82*s,5.07,2.72),
        (56.17,30.49,SPINE+20.46*s,4.63,2.09)],(39,42,1732,187),.517,n=12)
    j=Cage()
    def jacket(segments,tex):
        j.loft([ringx(x,h,z,r,n=16) for x,r in segments],tex,caps=False)
    jacket([(62.41,9.26),(63.27,9.95),(65.91,10.16),(66.41,9.89),(68.09,10.12),
            (70.17,10.27),(76.83,8.06),(77.17,7.661),(76.91,7.22),(74.8,6.18)],ENGINE)
    jacket([(66.32,10.06),(67.29,10.31),(68.73,10.37),(69.24,10.22)],COPPER)
    jacket([(64.51,10.29),(65.17,10.31)],LIGHT)
    j.rod((74.3,h,z),(75.33,h,z),6.93,LIGHT,n=16)
    j.rod((75.21,h,z),(75.46,h,z),5.421,ENGINE,n=16)
    j.rod((75.43,h,z),(75.56,h,z),3.419,LIGHT,n=16)
    # Trapezoidal petals with recessed vents across their broad top faces.
    for i in range(16):
        def p(u,x,r):
            a=(i+u)*TAU/16
            return x,h+r*cos(a),z+r*sin(a)
        j.loft([[p(-u,x,r),p(u,x,r)] for u,x,r in [
            (.45,68.74,10.32),(.463,70.13,10.81),(.386,76.89,8.69),
            (.342,77.37,8.21),(.342,77.3,7.78),(.357,75.72,7.46)]],STEEL,closed=False,caps=False)
        j.plate([p(-.387,70.64,10.681),p(.387,70.64,10.681),
            p(.321,74.63,9.437),p(-.321,74.63,9.437)],(571,1352,763,1477))
    yard.add(title+' · nozzle, baffles and plume iris',MAIN,j)
    # Raked foil with a load-bearing root and thinner gently cambered tip.
    a=[(29.37,30.09,61.62,2.11,-.82),(34.26,34.37,62.22,2.071,1.17),
       (41.13,44.55,63.46,1.32,3.09),(44.71,49.03,64.17,.97,4.09),
       (49.62,56.04,64.87,.59,5.46),(50.43,58.41,64.56,.41,5.71)]
    outline=[(0,0),(.042,.623),(.282,1),(.64,.812),(.949,.314),(1,0),(.949,-.314),(.64,-.812),(.282,-1),(.042,-.623)]
    rows=[[(x1+u*(x2-x1),y,z+s*off+f*w) for u,f in outline] for y,x1,x2,w,off in a]
    for start,end,key,tex in [(0,3,MAIN,CROWN),(3,5,TRIM,RACE)]:
        fin=Cage()
        def mapfoil(i,j):
            return [pixel(tex,outline[k%10][0],(a[end][0]-a[jj+start][0])/(a[end][0]-a[start][0]))
                for jj,k in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]]
        fin.loft(rows[start:end+1],WHITE,mapfoil)
        yard.add(title+' · drive fin '+str(start),key,fin,.037,segments=1)
    nav=Cage()
    nav.box(61.34,50.46,z+5.727*s,3.73,.384,.914,LIGHT)
    yard.add(title+' · formation lamp',MAIN,nav)
    if s<0:return
    # A transverse pin takes the weight of the robot's brace hand.
    pin=Cage()
    pin.box(59.8,17,23.13,7.31,4.91,4.51,SLATE,BOLT)
    for x in [56.77,62.83]:
        pin.box(x,17,25.72,1.049,4.31,3.12,YELLOW)
        pin.rod((x,17,26.72),(x,17,27.58),1.096,STEEL,n=12)
    pin.rod((56.71,17,26.83),(62.89,17,26.83),.726,STEEL,n=14)
    yard.add('Brace hand · transverse clevis',MAIN,pin)


def turbine(yard):
    yard.collection('05 · Exposed thrust bearing')
    x,y,z=27,23,25.6
    shell=Cage()
    def rim(points,tex,n=28):
        shell.loft([ringz(x,y,d,r,n=n) for d,r in points],tex,caps=False)
    rim([(11.97,11.77),(16.71,13.68),(18.73,14.16),(19.19,14.44),(23.73,14.63),
         (24.21,14.42),(24.631,13.93),(24.721,11.61)],ENGINE)
    rim([(19.04,14.42),(20.27,14.68),(22.68,14.78),(23.36,14.63)],SLATE)
    rim([(20.04,14.727),(20.34,14.913),(20.72,14.87)],COPPER)
    rim([(22.17,14.771),(22.48,14.83),(22.94,14.922),(23.241,14.879)],STEEL)
    rim([(24.47,12.84),(24.98,12.37),(25.143,11.74)],SLATE)
    # Keep the flat 11.55 metre weld path exactly in the electrode plane.
    rim([(25.11,11.97),(z,11.94),(z,11.262),(25.42,11.255)],STEEL,32)
    rim([(25.29,11.33),(25.796,11.162),(25.979,10.692),(25.836,9.69),
         (25.686,9.287),(25.747,8.914)],RUBBER,32)
    rim([(25.741,9.218),(25.923,9.138),(25.868,8.36)],LIGHT,32)
    rim([(25.78,8.51),(25.944,8.26),(25.985,7.287),(25.836,7.04)],SLATE,32)
    shell.rod((x,y,25.17),(x,y,25.831),7.173,RUBBER,n=24)
    yard.add('Machined pressure bearing and weld bed',MAIN,shell)
    hull=Cage()
    trim=Cage()
    rotor=Cage()
    for i in range(32):
        def p(a,r,d):
            q=(i+a)*pi/16
            return x+r*cos(q),y+r*sin(q),d
        body=hull if i%4 else trim
        hull.plate([p(-.414,14.941,20.693),p(.414,14.941,20.693),
                    p(.412,14.989,22.21),p(-.412,14.989,22.21)],
                    (570,1357,755,1458) if i%4 else LATCH)
        rows=[[p(-a,r,d),p(a,r,d)] for a,r,d in [
            (.414,14.579,23.18),(.445,14.696,24.918),(.438,13.988,26.14),
            (.42,12.619,26.17),(.401,12.09,25.679),(.394,12.31,24.704)]]
        body.loft(rows,PEARL if not i%2 else STEEL,closed=False,caps=False)
        shift=(i%3)*267
        hull.plate([p(-.386,13.769,26.187),p(.386,13.769,26.187),
                    p(.38,12.695,26.215),p(-.38,12.695,26.215)],
                   (548+shift,1324,795+shift,1501) if i%4 else MARK)
        hull.rod(p(.044,10.764,z+.03),p(.044,10.764,z+.487),.238,STEEL,.172,n=6)
        hull.plate([p(-.41,9.928,25.967),p(.41,9.928,25.967),
                    p(.41,9.54,25.943),p(-.41,9.54,25.943)],PEARL if i%4 else MARK)
        if i%2:continue
        def q(a,r,d):
            u=(i+a)*pi/16
            return r*cos(u),r*sin(u),d
        rotor.loft([[q(-.61,1.721,.227),q(.897,1.721,.402)],[q(.14,4.614,.543),q(1.59,4.614,.269)],
            [q(1.13,6.987,.618),q(2.38,6.987,.152)]],STEEL if i%4 else PEARL,closed=False,caps=False)
        rotor.plate([q(.14,4.612,.57),q(.423,4.612,.532),q(1.421,6.997,.554),
            q(1.141,6.997,.657)],MARK if i%8==0 else LIGHT)
    rotor.loft([ringz(0,0,d,r,n=24) for d,r in [(0,2.71),(.619,2.39),(.846,2.161),(.922,1.684)]],ENGINE)
    rotor.rod((0,0,.911),(0,0,1.053),1.676,LIGHT,1.319,n=20)
    yard.add('Refractory lock plates and studs',MAIN,hull)
    yard.add('Lock plate bands',TRIM,trim)
    yard.add('Exposed variable pitch rotor','Turbine',rotor,origin=(x,y,z+.263))


def boat_deck(yard):
    yard.collection('06 · Flight deck casemate and blast leaves')
    fixed,accent=Cage(),Cage()
    # Recesses in both sidewalls give the sliding doors a real pocket.
    for s in SIDES:
        x=BAY+s*23.454
        fixed.box(x,18.411,9.813,16.82,17.29,11.079,SLATE,VENT)
        fixed.box(x,18.583,17.397,16.86,17.31,1.167,RUBBER)
        accent.box(x,18.558,17.917,15.64,15.43,.883,RACE)
        fixed.box(x,19.934,18.245,11.316,8.737,.835,SLATE,
                  (1492,966,2037,1295) if s<0 else (1483,638,1941,814))
        fixed.box(x,13.32,18.23,12.29,1.57,.792,SLATE,(1122,780,1834,802))
        x=BAY+15.943*s
        for i in range(7):
            fixed.box(x,13.611+i*1.72,18.797,1.023,1.283,.375,ORANGE if i%2 else SLATE)
        # Outer cheek transitions from the fuselage into the pod.
        line=[(x,y,z,w,r) for x,y,z,w,r in ([
            (-51.61,21.12,3.47,2.82,4.42),(-48.11,20.91,5.84,4.41,6.163),
            (-43.33,20.47,7.26,6.916,9.46),(-38.14,19.58,7.24,7.913,10.18)] if s<0 else [
            (13.22,20.3,7.04,8.417,10.47),(18.53,21.4,7.41,8.952,10.656),
            (28.44,22.81,8.17,9.339,11.61),(38.219,22.86,9.48,8.262,11.13)])]
        run(yard,'Casemate · '+('forward' if s<0 else 'aft'),line,
            (121,303,379,517) if s<0 else NACELLE,.44,n=12)
    fixed.box(BAY,18.511,4.784,61,20.99,1.553,RUBBER)
    fixed.box(BAY,9.498,10.988,61,.982,13.953,SLATE,ENGINE)
    fixed.box(BAY,28.314,10.27,60,2.794,14.4,STEEL,VENT)
    fixed.box(BAY,29.656,11.362,61,.42,11.157,RUBBER)
    run(yard,'Flight control visor',[
        (-43.97,30.24,6.931,4.86,1.58),(-41.24,30.86,7.943,7.155,1.93),
        (-35.21,31.129,7.953,7.532,2.142),(-29.53,31.364,7.961,7.717,2.267),
        (-25.64,31.48,7.971,7.845,2.319),(-9.85,31.61,7.97,7.918,2.424),
        (7.931,31.35,7.948,7.69,2.197),(13.99,31.04,7.762,7.352,2.037),
        (17.43,30.85,7.48,7.121,1.683),(22.61,30.39,6.96,5.973,1.49)],BRIDGE,.415,(3,7))
    def step(a,b,r,d):
        return [(BAY+u,18.81+v,d) for u,v in [
            (-a+r,b),(a-r,b),(a,b-r),(a,-b+r),(a-r,-b),(-a+r,-b),(-a,-b+r),(-a,b-r)]]
    for tex,rows in [
        (RUBBER,[(15,8.44,1.64,16.82),(15,8.44,1.64,18.47),(16.67,9.89,2.45,18.47),
            (16.941,10.251,2.55,18.204),(16.945,10.241,2.55,17.521)]),
        (STEEL,[(15.7,9.005,1.94,18.47),(15.94,9.235,2.04,18.78),
            (16.48,9.739,2.32,18.79),(16.78,9.827,2.32,18.47)]),
        (LIGHT,[(15.101,8.51,1.687,18.542),(15.337,8.724,1.742,18.55)])]:
        fixed.loft([step(*row) for row in rows],tex,caps=False)
    yard.add('Double pressure belt and operating recess',MAIN,fixed)
    yard.add('Survey launch surround',TRIM,accent,.157,segments=1)
    for s,name in [(-1,'Forward'),(1,'Aft')]:
        leaf=Cage()
        face=(10,1010,512,1497) if s>0 else (512,1010,10,1497)
        leaf.box(s*7.665,18.84,15.839,15.33,16.744,.873,RUBBER)
        leaf.box(s*7.669,18.829,16.228,15.27,16.581,.791,SLATE,face)
        for i in range(6):
            leaf.box(s*13.37,11.76+i*2.75,16.637,1.59,1.928,.192,STEEL,BOLT)
            leaf.box(s*.416,11.76+i*2.75,16.65,.711,1.35,.231,YELLOW)
        yard.add(name+' blast leaf',name,leaf,origin=(BAY,0,0))


def pinnace(yard):
    yard.collection('07 · Launch and transfer table')
    origin=(BAY,0,10.184)
    # Include the carrier in this batch. The launch keeps separate hull,
    # pod and glazings in the .blend, with the same local coordinates.
    table=Cage()
    table.box(0,10.693,0,16.7,.561,7.72,RUBBER)
    table.box(0,11.092,0,17.6,.394,8.184,SLATE,(127,416,1576,441))
    table.plate([(-8.72,11.298,4.061),(8.72,11.298,4.061),
                 (8.72,11.298,-4.061),(-8.72,11.298,-4.061)],(481,302,1227,523))
    table.box(0,11.036,4.091,17.58,.413,.146,YELLOW,(1091,793,1781,809))
    for s in SIDES:
        x=5.29*s
        for k in SIDES:
            table.box(s*6.914,10.77,k*2.795,1.697,.64,1.811,YELLOW)
            table.box(s*6.914,10.55,k*2.795,1.336,.441,1.385,RUBBER)
            table.box(x,11.734,k*1.978,1.284,.891,1.49,SLATE,LATCH)
            table.rod((x,11.85,k*1.871),(x,13.75,k*1.34),.41,STEEL)
            table.rod((x+s*.866,11.33,k*2.013),(x+s*.581,13.516,k*1.27),.177,YELLOW)
    yard.add('Pinnace · table and outriggers','Pinnace',table,origin=origin)
    shuttle=Cage()
    def runz(rows,tex,p=.46,n=12):
        rings=[ringz(x,y,z,r,h,n,p) for z,x,y,r,h in rows]
        skin(shuttle,rows,tex,rings)
    runz([(-3.37,0,13.831,2.57,1.135),(-2.18,0,13.996,3.176,1.958),
          (-.273,0,13.958,3.272,2.044),(1.96,0,13.78,2.805,1.641),
          (3.21,0,13.737,2.461,1.145),(4.343,0,13.729,1.593,.679),
          (4.793,0,13.714,1.016,.397)],(1053,971,1466,1138))
    shuttle.box(0,13.719,4.753,1.31,.492,.203,SLATE,GRILLE)
    shuttle.box(0,13.716,4.861,.977,.138,.062,LIGHT)
    for s in SIDES:
        x=s*5.29
        runz([(-2.596,x,14.455,1.573,1.643),(-1.138,x,14.421,1.886,2.041),
            (.768,x,14.287,1.821,1.863),(2.061,x,14.204,1.467,1.472)],(1059,1226,1464,1296),.69)
        runz([(-2.417,s*3.773,14.297,2.16,.623),(0,s*3.694,14.117,2.472,.869),
            (2.211,s*3.751,13.827,1.659,.468)],RACE)
        shuttle.turn(x,14.21,[(1.94,1.492,SLATE),(2.419,1.492,STEEL),
            (2.548,1.296,RUBBER),(2.611,1.164,LIGHT),(2.696,.791,RUBBER),
            (2.755,.482,LIGHT)],n=14)
        for i in range(11):
            def p(j,r,d):
                a=(i+j)*TAU/11
                return x+r*cos(a),14.21+r*sin(a),d
            shuttle.plate([p(.18,.741,2.661),p(.55,.744,2.663),
                           p(.861,1.216,2.643),p(.38,1.216,2.643)],SLATE)
        shuttle.rod((x,15.214,-1.792),(x+s*1.632,17.731,-2.496),.787,YELLOW,.282,n=6)
        shuttle.box(x+s*1.639,17.753,-2.507,.414,.31,.426,LIGHT)
    yard.add('Pinnace · tender and ducted jets','Pinnace',shuttle,origin=origin)
    glass=Cage()
    rows=[(-1.69,2.16,15.173,16.38),(-.53,2.187,15.179,16.916),
          (1.34,2.116,15.073,16.716),(2.809,1.746,14.864,16.114),
          (3.896,1.08,14.382,14.791)]
    rings=[[(r*sin(q*pi/8-pi/2),b+(h-b)*cos(q*pi/8-pi/2)**.61,z)
            for q in range(9)] for z,r,b,h in rows]
    glass.loft(rings,RUBBER,lambda i,j:[pixel((1056,1152,1468,1211),k/4,l/8)
        for k,l in [(i,j),(i,j+1),(i+1,j+1),(i+1,j)]],closed=False,caps=False,flip=True)
    for row in [rings[1],rings[3]]:
        for a,b in zip(row,row[1:]):glass.rod(a,b,.047,STEEL,n=4,caps=False)
    yard.add('Pinnace · heatshield glass','Pinnace',glass,origin=origin)


def build(folder):
    yard=Yard('overhaul',folder)
    yard.tint(TRIM,(.81,.071,.033))
    pressure_hull(yard)
    for s in SIDES:
        bow(yard,s)
        engines(yard,s)
    command(yard)
    turbine(yard)
    boat_deck(yard)
    pinnace(yard)
    keys=[(1,0),(9,0),(37,1),(110,1),(138,0),(145,0)]
    for s,leaf in [(-1,'Forward'),(1,'Aft')]:
        yard.pose(yard.handle(leaf+' · door',leaf),keys,travel=(s*15.784,0,0))
    yard.pose(yard.handle('Launch table','Pinnace'),
        [(1,0),(42,0),(66,1),(81,1),(105,0),(145,0)],travel=(0,0,7.26))
    yard.pose(yard.handle('Turbine shaft','Turbine'),[(1,0),(145,1)],rotation=(0,0,TAU))
    yard.studio((0,24,-4),(-107,83,163),155)
    yard.finish()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if args[0]=='--verify':verify('overhaul')
    else:build(Path(args[0]).resolve())
