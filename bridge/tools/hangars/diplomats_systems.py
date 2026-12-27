"""Replace display primitives with working hardware in ship-local metres.

The original rings still set the innermost station, exhaust centre and exit
plane. The detailed mechanisms are rigid subassemblies of the existing rigs.
"""
from math import cos, sin, tau
import numpy as np

# Start indices, source group length, throat lining, recession as a fraction
# of the original stack. The throat stays aft of the pressure hull.
DRIVES={
    'epsilon':    ((271,319,544,649),6,'arc-blue',.25),
    'bastion':    ((90,155),4,'arc-amber',.079),
    'frontier':   ((5,13,18),4,'arc-lilac',.116),
    'sounder':    ((95,185,189),4,'arc-blue',.206),
    'hearthline': ((122,196),4,'arc-amber',.261),
    'crown':      ((282,356),3,'arc-red',.312),
    'lantern':    ((108,),4,'arc-jade',.259),
    'patrol':     ((12,),2,'arc-red',.142),
}

def access(ship,h,g):
    if ship.name=='bastion':
        # Armoured crew stair below the second bridge. Two stringers carry
        # the treads into the broad armour of a sealed access trunk.
        g.panel(0,5.546,-18.21,3.36,5.812,2.843,'iron','steel')
        g.face('entry',[(x,y,-19.637) for x,y in (
            (-1.191,2.655),(-1.191,5.108),(1.191,5.108),(1.191,2.655))])
        for i in range(14):
            y=i*.19
            z=-24.716+i*.314
            def row(a,b):return [(-1.21,a,b),(1.21,a,b)]
            g.face('rail' if i in (0,7,13) else 'iron',row(y,z)[::-1]+row(y+.19,z))
            g.face('steps',row(y+.19,z)[::-1]+row(y+.19,z+.314))
        g.panel(0,2.554,-19.868,2.622,.212,.93,'gold','tread')
        for s in (-1,1):
            x=s*1.216
            g.rod((x,.083,-24.716),(x,2.613,-20.203),.113,'gold',5)
            g.rod((x,1.051,-24.716),(x,3.763,-19.477),.064,'steel',5)
            g.rod((x,.073,-24.716),(x,1.05,-24.716),.052,'steel',5)
            g.rod((x,1.33,-22.49),(x,2.21,-22.49),.052,'steel',5)
    elif ship.name=='sounder':
        # A fixed, inclined crew gangway serves the starboard pontoon.
        x=17.82
        g.panel(x,.011,-11.135,2.692,.022,.114,'iron','rail')
        g.panel(x,4.193,-2.761,3.616,6.525,2.112,'teal','white')
        g.face('entry',[(x+u,v,-3.824) for u,v in (
            (-1.203,1.174),(-1.203,3.664),(1.203,3.664),(1.203,1.174))])
        for i in range(4):
            a=i/4
            b=(i+1)/4
            g.face('steps',[(x+u,.021+1.157*t,-11.128+7.327*t)
                            for u,t in ((-1.277,a),(-1.277,b),(1.277,b),(1.277,a))])
        for side in (-1,1):
            r=x+side*1.278
            g.rod((r,.083,-11.128),(r,1.205,-3.706),.101,'white',6)
            g.rod((r,1.097,-11.128),(r,2.251,-3.706),.061,'teal',5)
            for t in (0,.5):
                z=-11.128+t*7.327
                y=.031+t*1.157
                g.rod((r,y,z),(r,y+1.071,z),.052,'teal',5)
    elif ship.name=='lantern':
        # The sealed belly port takes a dock tender rather than a lift.
        h.rod((0,7.005,4),(0,8.565,4),1.795,'brass',10,1.963,sealed=False)
        h.rod((0,7.534,4),(0,7.006,4),1.591,'teal',10,1.781,'hatchway',False)

def basket(gear):
    x,z,top,paint=0,-7,5.86,'violet'
    # Rubber threshold, open front and two full-depth jambs. A person can
    # stand clear of both the shutter line and the jamb-mounted controls.
    gear.deck(x,.054,z,2.71,.108,2.59,'iron','tread',.072,bottom=True)
    gear.face('steps',[(x+u,v,z+w) for u,v,w in
                       ((-1,.013,-1.99),(-1,.109,-1.279),(1,.109,-1.279),(1,.013,-1.99))])
    gear.panel(x,1.329,z+.979,2.644,2.521,.428,'iron')
    gear.face('entry',[(x+u,v,z+.759) for u,v in
                       ((-1.018,.109),(-1.018,2.428),(1.018,2.428),(1.018,.109))])
    for side in [-1,1]:
        gear.panel(x+side*1.166,1.308,z-.185,.292,2.462,2.142,paint)
    gear.deck(x,2.539,z,2.813,.217,2.674,'iron','rail',.109)
    gear.panel(x,2.507,z-1.348,1.777,.087,.076,'warm')
    for s in (-1,1):
        gear.rod((x+s*1.169,2.51,z),(x+s*1.169,8.368,z),.154,'steel',6)
    # Four straight sleeve faces and contrasting guides meet the roof beam.
    for side in [-1,1]:
        gear.face('torque',[(x+side*u,v,z+side*1.104) for u,v in
                  ((-1.198,2.572),(1.198,2.572),(1.198,top),(-1.198,top))])
        gear.face('pipes',[(x+side*1.198,v,z+side*u) for u,v in
                  ((1.104,2.572),(-1.104,2.572),(-1.104,top),(1.104,top))])

def lathe(part,x,y,stations,n,direction=1,aspect=1.,cap=None):
    """Follow a meridian from base to rim, then back into the recess.

    Each tuple gives Z, radius and finish of the incoming segment. The
    orientation handles both forward instruments and aft-facing jets.
    """
    angles=np.arange(n)*tau/n*direction
    unit=np.column_stack([np.cos(angles),aspect*np.sin(angles),np.zeros(n)])
    previous=None
    for z,r,paint in stations:
        ring=unit*r+(x,y,z)
        if previous is not None:
            for j in range(n):
                k=(j+1)%n
                key=paint[j%len(paint)] if isinstance(paint,tuple) else paint
                u=j/n
                v=(j+1)/n
                part.face(key,[previous[j],previous[k],ring[k],ring[j]],
                          [(0,u),(0,v),(1,v),(1,u)])
        previous=ring
    if cap:part.face(cap,ring)

def engine(ship,part,start):
    _,count,fire,recess=DRIVES[ship.name]
    base=ship.patches[start]
    x,y,z0=base.rings[0].mean(0)
    z=ship.patches[start+count-1].positions[:,2].max()
    rx,ry=np.ptp(base.positions,axis=0)[:2]*.5
    if ship.name=='patrol':
        # The narrow stem used to end inside the broader terminal sleeve.
        # Return that sleeve onto the stem rather than showing daylight.
        lathe(part,x,y,[(z0-.79,rx*.55,None),(z0,rx,'iris')],12)
    depth=z-z0
    colour={'crown':'iris','lantern':'brass','patrol':'iris','frontier':'violet-skin'}
    armour=colour.get(ship.name,'steel')
    n={'epsilon':16,'frontier':10}.get(ship.name,12)
    # Radiator jacket, expansion joint, sacrificial rim and flared throat.
    # The annular hot zone is inside the exit lip, clear of the keel.
    profile=[(z0,rx,None),(z-depth*.152,rx*.895,'collar'),
             (z-depth*.036,rx*.881,armour),(z,rx*.821,'steel'),
             (z,rx*.718,'iron'),(z-depth*recess,rx*.551,'nozzle')]
    if ship.name=='frontier':
        # Preserve the starboard extractor contact on the central plug.
        # The discharge occupies the annulus around the plug.
        profile.extend([(z-depth*recess,rx*.197,'plasma'),(z,rx*.124,'iron')])
        fire='hub'
    lathe(part,x,y,profile,n,1,ry/rx,fire)

def reflector(ship,work):
    """A recessed receiver with a forward focus and lower slew bearing."""
    x,y,z=ship.job['pivot']
    rim=ship.job['contact'][2]
    r=ship.patches[8].size[1]/2
    lathe(work,x,y,[(z+1.002,1.948,None),(z-.054,5.483,'armour'),
        (rim+.377,r,'teal'),(rim,r,'piston'),(rim,r-.315,'white'),
        (rim+1.458,r*.651,'receiver'),(rim+2.256,1.035,'receiver'),
        (rim,.614,'steel')],16,-1,cap='optic')
    # Rear bearing cover and the bracket rotate with the dish. The shaft
    # ends at the lower bearing so it cannot pass through the reflector.
    work.rod((x,y,z+.454),(x,y,z+1.47),2.754,'steel',10,1.92,'scanner',False)
    work.rod((x,y-r-.016,z),(x,y-r+.539,rim+.322),.651,'teal',8,.576)

def shutter(ship,hull,work):
    """A telescoping optical stop. Leave a metre clear through the centre."""
    x,y,z=ship.job['contact']
    lathe(hull,x,y,[(z+4.038,5.929,None),(z+2.165,5.318,'iris'),
        (z+1.006,4.334,'chase'),(z+.833,3.497,'black'),
        (z+2.531,3.471,'iron')],16,-1)
    # The fixed sun hood shades the upper sector, leaving both the
    # calibration line and the full stroke of the 3.24 m head clear.
    def point(a,r,offset):
        return (x+r*cos(a),y+r*sin(a),z+offset)
    for i in range(8):
        a=tau*(.4375-i*.046875)
        b=a-tau*.046875
        hull.face('royal',[point(a,4.41,1.168),point(b,4.41,1.168),
                           point(b,3.967,-.891),point(a,3.967,-.891)])
        hull.face('gilt',[point(a,3.967,-.891),point(b,3.967,-.891),
                          point(b,3.686,-.91),point(a,3.686,-.91)])
        hull.face('black',[point(a,3.686,-.91),point(b,3.686,-.91),
                           point(b,3.91,1.188),point(a,3.91,1.188)])
    lathe(work,x,y,[(z+2.962,3.169,None),(z+.353,3.237,'iris'),
         (z-.397,2.981,'iron'),(z-.413,2.707,'brass')],12,-1)
    # Each overlapping blade twists clockwise across the stop. A narrow
    # proud flute catches light on the edge of the dark individual leaf.
    for i in range(12):
        a=-i*tau/12
        b=a-tau/12
        def inner(q):return point(q-.301,1.235,-.259)
        def outer(q):return point(q,2.707,-.413)
        work.face('aperture',[outer(a),outer(b),inner(b),inner(a)],[(0,0),(1,0),(1,1),(0,1)])
        work.face('brass',[outer(a),point(a-.057,2.707,-.455),
                           point(a-.358,1.235,-.299),inner(a)])
        work.face('iron',[point(a-.057,2.707,-.455),outer(a-.095),
                          inner(a-.095),point(a-.358,1.235,-.299)])
    lathe(work,x,y,[(z-.259,1.235,None),(z+.083,1.117,'iris'),
                    (z,.552,'lens-glass')],12,-1,cap='pilot')

def replace(ship,p,hull,work):
    """Substitute only the near model. The distant mesh keeps its budget."""
    name=ship.name
    starts,count,*_=DRIVES[name]
    for k in starts:
        if k<=p.index<k+count:
            if p.index==k:
                engine(ship,work if name=='frontier' and k==13 else hull,k)
            return True
    if name=='sounder' and p.index in (7,8):
        if p.index==8:reflector(ship,work)
        return True
    if name=='patrol' and 7<=p.index<=11:
        if p.index==7:shutter(ship,hull,work)
        return True
    # The louvred shoulders include recessed position lights, replacing
    # the raw box girders and their separate banks of light cubes.
    if name=='bastion' and (29<=p.index<90 or 94<=p.index<155):
        return p.index not in (35,100)
    if name=='frontier' and p.index in (3,11):return True
    if name=='epsilon':
        # Six case clamps per engine paired with six heat vents in paint.
        for k in (277,325,550,655):
            if k<=p.index<k+12:return (p.index-k)%2==1
    return False
