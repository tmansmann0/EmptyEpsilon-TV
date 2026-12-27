"""Yard-scale conversions. Section dimensions follow the original builders'
axes, then the same uniform scale as the parent airframe. The lift shaft and
service hardware that people touch are dimensioned in physical metres.
"""
from math import cos,sin,tau
import numpy as np

BOTH=(-1,1)

def section(x,y,z,w,h,cut=.29):
    return [(x+w*a,y+h*b,z) for a,b in (
        (-1+cut,-1),(1-cut,-1),(1,-1+cut),(1,1-cut),
        (1-cut,1),(-1+cut,1),(-1,1-cut),(-1,-1+cut))]

def colour(tile,i):
    return tile[i%len(tile)] if isinstance(tile,tuple) else tile

class Yard:
    """Station cross-sections, chine plates and curved ribs in yard units."""
    def __init__(self,ship,target):
        self.s=ship
        self.m=target
        self.g=ship.game
        self.k=ship.factor

    def rod(self,a,b,r,tile,n=6,r2=None,cap=None,sealed=True):
        self.m.rod(self.g(*a),self.g(*b),r*self.k,tile,n,r2*self.k if r2 else None,cap,sealed)

    def foot(self,x,y,z,w,h,d,tile,top=None,cut=.13,taper=.93):
        self.m.deck(*self.g(x,y,z),w*self.k,h*self.k,d*self.k,tile,top,cut,taper)

    def loft(self,stations,paint,start=None,end=None,cut=.26):
        # z, x, y, half-width, half-height
        rows=[[self.g(*p) for p in section(x,y,z,w,h,cut)] for z,x,y,w,h in stations]
        self.m.face(start or colour(paint,2),rows[0][::-1])
        for j,(a,b) in enumerate(zip(rows,rows[1:])):
            u=j/(len(rows)-1);v=(j+1)/(len(rows)-1)
            for i in range(8):
                n=(i+1)%8
                l=1 if i in (0,1,2,3) else 0
                self.m.face(colour(paint,i),[a[i],a[n],b[n],b[i]],[(u,l),(u,1-l),(v,1-l),(v,l)])
        self.m.face(end or colour(paint,2),rows[-1])

    def fin(self,x,profile,half,skin,edge,tilt=0):
        # Extrude a side elevation with an optional outward rake.
        if sum(a[1]*b[0]-a[0]*b[1] for a,b in zip(profile,profile[1:]+profile[:1]))<0:
            profile=profile[::-1]
        base=min(y for z,y in profile)
        near,far=([[self.g(x+sign*half+(y-base)*tilt,y,z) for z,y in profile] for sign in BOTH])
        self.m.loop(near,far,edge,skin,skin)

    def plate(self,side,plan,y,half,skin,edge,dihedral=0):
        points=[(x*side,z) for x,z in plan]
        if sum(a[1]*b[0]-a[0]*b[1] for a,b in zip(points,points[1:]+points[:1]))<0:
            points=points[::-1]
        base=min(abs(p[0]) for p in points)
        a,b=([[self.g(x,y+sign*half+(abs(x)-base)*dihedral,z) for x,z in points] for sign in BOTH])
        self.m.loop(a,b,edge,skin,skin)

    def rib(self,profile,skin,edge,normal=(0,1,0),n=6):
        # Controlled swept sections, tapering to a sharp plate or antenna.
        def unit(v):return v/np.linalg.norm(v)
        path=np.asarray([self.g(*p[:3]) for p in profile])
        previous=None
        for i,(_,_,_,width,height) in enumerate(profile):
            tangent=unit(path[min(i+1,len(path)-1)]-path[max(i-1,0)])
            u=unit(np.cross(normal,tangent))
            v=np.cross(tangent,u)
            ring=[path[i]+self.k*(u*cos(j*tau/n)*width+v*sin(j*tau/n)*height) for j in range(n)]
            if previous is None:self.m.face(edge,ring[::-1])
            else:
                for k in range(n):
                    j=(k+1)%n
                    self.m.face(edge if k in (0,n//2) else skin,
                        [previous[k],previous[j],ring[j],ring[k]],
                        [((i-1)/(len(path)-1),0),((i-1)/(len(path)-1),1),
                         (i/(len(path)-1),1),(i/(len(path)-1),0)])
            previous=ring
        self.m.face(edge,previous)

def cutwell(h,z,x=0,half=3.4,aft=3.64,bow=5.07,height=8.45):
    # Intersect downward-facing keel panels with four vertical clipping planes.
    # Each retained edge inherits the interpolated UV and original shading.
    bounds=((0,1,x+half),(0,-1,-x+half),(2,1,z+aft),(2,-1,-z+bow))
    old,h.faces=h.faces,[]
    h.tris=0
    for ids,key,uv,shade in old:
        p=np.asarray([h.verts[i] for i in ids])
        if p[:,1].min()>height or any((p[:,k]*s>t).all() for k,s,t in bounds):
            h.faces.append((ids,key,uv,shade))
            h.tris+=len(ids)-2
            continue
        if np.cross(p[1]-p[0],p[2]-p[0])[1]>=0:
            h.faces.append((ids,key,uv,shade))
            h.tris+=len(ids)-2
            continue
        poly=np.column_stack((p,uv,shade if shade is not None else p*0))
        for k,s,t in bounds:
            if len(poly)<3:break
            inside=[];outside=[]
            for a,b in zip(poly,np.roll(poly,-1,axis=0)):
                q=s*a[k]-t;r=s*b[k]-t
                (inside if q<=0 else outside).append(a)
                if (q>0)!=(r>0):
                    v=a+(b-a)*(q/(q-r))
                    inside.append(v);outside.append(v)
            if len(outside)>=3:
                out=np.asarray(outside)
                h.face(key,out[:,:3],out[:,3:5],out[:,5:] if shade is not None else None)
            poly=np.asarray(inside)

def liftwell(ship,h,w):
    _,y,z=ship.job['contact']
    cutwell(h,z)
    # Landed platform and short joining lip, with a flush 0.37 m threshold.
    lower=z-4.911
    upper=z-3.185
    corners=[[(s*2.59,y-.353,lower),(s*2.59,y,upper),
              (s*2.59,y-.221,upper),(s*2.59,y-.362,lower)] for s in BOTH]
    left,right=corners
    h0=5.063
    w.face('iron',left[::-1])
    w.face('iron',right)
    for i,key in enumerate(('steps','iron','steel','gold')):
        j=(i+1)%4
        w.face(key,[left[i],left[j],right[j],right[i]],[(0,0),(0,1),(1,1),(1,0)])
    # Shaft sidings, rear pressure doors and central ceiling. Inside faces
    # point towards a passenger, with the lift control on the port jamb.
    for s in BOTH:
        x=s*3.419
        h.panel(x,6.974,z-.715,.171,3.791,8.98,'wall')
        h.panel(x,5.231,z-.715,.559,.348,9.081,'hullwhite')
        h.panel(x,5.041,z-.715,.272,.138,8.768,'iron','rail')
        h.panel(x,4.954,z-.715,.166,.093,7.996,'signal')
        h.panel(x,7.872,z-.715,.254,.579,8.19,'pipes')
        for v in (-3.925,.124,2.956):
            h.panel(x,6.503,z+v,.342,2.857,.172,'steel')
        # Handrails have real spacing and support, including the upright
        # posts at the hinges. All these pieces ride with the lift.
        for v in (-1.35,0,1.35):w.panel(2.938*s,y+.388,z+v,.104,.768,.106,'piston')
        w.panel(2.942*s,y+.444,z,.086,.076,5.23,'piston')
        w.panel(2.947*s,y+.795,z,.089,.113,5.27,'gold')
        w.panel(2.943*s,y+.984,z-2.09,.203,.274,.253,'iron','signal')
        # A load-bearing jamb and a recessed request panel, with real
        # depth between the side wall and the closed pressure doors.
        h.panel(s*2.387,6.723,z+3.498,.238,3.213,.176,'iron')
        h.panel(s*2.375,6.953,z+3.398,.128,1.36,.044,'warm')
        h.panel(s*2.681,6.523,z+3.489,.299,.654,.157,'black')
        h.panel(s*2.681,6.586,z+3.392,.21,.202,.054,'signal')
        # Keel frame in two channels. Each web reaches *into* the belly,
        # leaving an unbroken load path around the shaft at the open end.
        h.panel(s*3.872,5.513,z-.706,1.014,1.196,10.739,'iron','steel')
        h.panel(s*3.892,4.944,z-.706,.686,.186,10.861,'rail')
        h.panel(s*4.915,5.617,z-.706,1.117,1.184,10.518,'pipes','steel')
        for a in (-5.715,-2.926,.113,3.022,4.312):
            h.panel(5.611*s,5.763,z+a,4.026,1.087,.264,'steel')
        for x,r,shade in ((5.876,.243,'piston'),(6.521,.185,'red'),(7.067,.279,'iron')):
            h.rod((x*s,5.477,z-8.32),(x*s,5.477,z+6.9),r,shade,6,sealed=False)
        for v in (-8.414,6.962):
            h.panel(6.248*s,5.874,z+v,2.732,1.154,.451,'iron')
            h.panel(6.248*s,5.104,z+v,2.581,.422,.421,'steel')
        for v in (-3.891,1.999):
            h.panel(4.786*s,5.018,z+v,.537,.113,2.615,'black')
            h.panel(4.786*s,4.968,z+v,.251,.091,2.302,'warm')
    h.panel(0,8.444,z-.715,6.785,.183,8.876,'wall')
    for x in (-1.83,1.83):h.panel(x,8.33,z-.706,.341,.089,6.652,'warm')
    # A separate pressure door on the aft wall faces the boarding route.
    h.panel(0,6.763,z+3.629,6.854,3.398,.171,'steel')
    h.panel(0,5.141,z+3.411,4.689,.118,.431,'iron','steps')
    h.face('doors',[(-2.295,5.157,z+3.53),(-2.295,8.209,z+3.53),
                    (2.295,8.209,z+3.53),(2.295,5.157,z+3.53)])
    for v in (-5.132,3.663):
        h.panel(0,h0,z+v,7.344,.269,.186,'iron','rail')
        h.panel(0,h0-.185,z+v,4.1,.107,.209,'warm')
    # Recessed toe rails on the approach, leaving the whole centre clear
    # for the moving lip. Both end headers have an aft return into the keel.
    for v in (-5.633,4.251):
        h.panel(0,5.512,z+v,7.985,1.012,.93,'belly')
        h.panel(0,4.997,z+v,7.709,.141,.621,'iron')
        h.panel(0,4.934,z+v,5.728,.098,.321,'rail')

def epsilon(ship,h,w,g,far):
    y=Yard(ship,h)
    for s in BOTH:
        # Swept mission galleries below the arms, with cold field lamps
        # following the original rising sweep. Neither gap gets filled.
        y.rib([(8*s,-.81,-10,1.12,1.16),(12*s,-.52,-6,1.47,1.07),
               (16.21*s,.144,2,1.29,1.27),(20.5*s,1.42,10,.737,.88)],
              'hullwhite','red',n=6)
        if far:continue
        # Dark pressure galleries sit between the split ceramic upper skins.
        y.loft([(-25.47,4.32*s,3.486,.52,.43),(-17.44,5.481*s,4.348,1.15,.715),
                (2.246,6.393*s,4.415,1.293,.878),(13.551,5.632*s,4.114,.786,.523)],
               ('iron','steel','berths','iron','hullwhite','iron','berths','steel'),
               'visor','louvre')
        for j in range(3):
            y.foot(s*(5.86+j*.063),5.153,-12+j*3.125,1.18,.397,1.89,'steel','louvre',.108)
        # Engine bay shutters, intake vanes and cable looms below the outriggers.
        y.loft([(1.67,s*24,-2.165,1.186,.5),(7.36,s*24,-2.411,2.577,.976),
                (25.24,s*24,-2.181,2.414,.831),(31.647,s*24,-1.295,1.263,.461)],
               ('louvre','steel','duct','red','hullwhite','red','duct','steel'),
               'pipes','louvre')
        for side in BOTH:
            x=s*24+side*1.538
            y.rod((x,-3.158,8.06),(x,-2.806,24.735),.17,'steel',6)
            y.rod((x,-3.153,9.576),(x,-2.811,11.206),.196,'red',6)
        y.rod((11.4*s,-.86,12.61),(22.09*s,.19,20.49),.328,'piston',6)
        y.rod((11.4*s,-.86,13.44),(22.09*s,.19,21.32),.253,'iron',6)
        # Keel life-raft galleries and marked emergency launch panels.
        y.loft([(-30.022,s*4.312,-3.077,.894,.539),(-21.74,s*6.21,-3.675,1.537,.797),
                (11.11,s*6.727,-4.285,1.57,.82),(19.25,s*6.243,-3.29,.722,.456)],
               ('hullwhite','red','sockets','steel','iron','steel','sockets','red'),'visor','steel')
        for j in range(4):
            z0=-18.672+j*6.547
            y.foot(s*(6.24+j*.13),-4.42-.119*j,z0,1.864,.45,4.385,'iron','hullwhite',.109)
        # Tie the split landing cylinders into their actual keel mounts.
        for x,z in ((11,-58),(12,46)):
            h.deck(x*s,ship.underside(s*x,z)+.397,z,4.937,1.627,10.483,'iron','steel',.228)
            h.panel((x+1.773)*s,ship.underside(s*x,z)-.221,z,.39,.479,8.484,'red')
    if not far:
        liftwell(ship,h,w)
        h.rod((0,51.393,-10.672),(0,51.941,-10.672),1.891,'iron',12,sealed=False)


def bastion(ship,h,w,g,far):
    y=Yard(ship,h)
    # A blunt ram braced by the twin longitudinal guns. The two pieces
    # terminate at different heights and keep the gun cutouts open.
    for s in BOTH:
        y.loft([(-55.222,7.489*s,-1.571,2.316,2.782),
                (-50.688,8.661*s,-.656,4.917,6.552),
                (-41.093,10.826*s,-.255,4.782,8.342),
                (-29.638,12.813*s,.268,2.043,6.046)],
               ('louvre','iron','bastion','gold','steel','gold','bastion','iron'),
               'armour','louvre',.371)
        if far:continue
        # The continuous armour belt carries the command trunks and
        # shields a long bank of inboard radiators behind the uprights.
        y.loft([(-5.561,s*14.072,6.443,1.571,2.389),
                (2.711,s*14.864,8.648,2.462,4.304),
                (33.629,s*15.141,8.691,2.533,4.345),
                (38.631,s*14.477,7.254,2.061,3.496)],
               ('iron','steel','duct','gold','braid','gold','duct','steel'),
               'armour','louvre',.277)
        y.loft([(-54.41,8*s,-2.27,1.741,1.026),(-43.213,10.321*s,-4.46,3.17,2.436),
                (-29.318,11.866*s,-6.172,2.276,2.647)],
               ('rampart','steel','gold','gold','iron','gold','gold','steel'),
               'rail','steel')
        y.rod((8*s,7,-40),(8*s,7,-47.47),1.825,'steel',8,1.647)
        y.rod((8*s,7,-47.47),(8*s,7,-48.771),1.696,'gold',8,1.666,'iron')
        y.rod((8*s,7,-53.863),(8*s,7,-55.967),1.557,'iron',8,1.641,'amber-lens')
        # A pressure landing cradle follows each heavy keel shoulder.
        y.loft([(-32.648,s*8,-8.016,2.453,1.086),(-26.927,s*9,-9.935,3.036,1.99),
                (13.231,s*10.68,-10.243,3.413,1.814),(34.92,11.014*s,-10.68,2.815,1.676)],
               ('pipes','steel','duct','iron','iron','iron','duct','steel'),'rampart','louvre')
        y.fin(s*17.797,[(-12.176,-2.1),(-2.488,8.432),(19.736,11.94),
                       (31.571,8.416),(32.07,-5.738),(1.932,-7.413)],
              1.271,'bastion','iron')
        for j in range(4):
            z=-.081+j*7.817
            y.loft([(z,s*(18.497+.077*j),1.013,1.145,6.02),
                    (z+1.744,s*(18.421+.077*j),1.621,1.16,6.661)],
                   ('iron','steel','gold','steel','steel','steel','gold','steel'),'iron','steel')
        y.rod((s*12.611,-8.638,-21.421),(s*14.227,-9.743,12.561),.51,'piston',6)
    if far:return
    y.loft([(-53.324,0,-.744,3.733,3.71),(-46.521,0,.333,6.691,5.463),
            (-30.724,0,3.832,8.259,4.839)],
           ('louvre','steel','bastion','steel','armour','steel','bastion','steel'),
           'armour','iron')
    y.foot(0,4.088,-48.311,10.88,1.433,5.295,'iron','gold',.184)
    # Re-skin the four stepped command posts, preserving their stepped
    # elevation and the original mast socket, with offset glazed fronts.
    for i in range(4):
        z=-34+i*22
        floor=10+i*2
        roof=14+4*i
        # Enclosed stair and cable wells. Each runs from the protected
        # pressure hull to the command room directly above it.
        y.loft([(z-5.214,0,floor-2.49,3.117,3.021),
                (z-3.512,0,floor-2.46,5.003,3.047),
                (z+5.112,0,floor-2.46,5.003,3.047)],
               ('iron','steel','duct','iron','armour','iron','duct','steel'),
               'armour','pipes')
        mid=(floor+roof)*.5
        ht=(roof-floor)*.5
        y.loft([(z-8.621,0,mid-.71,4.77,max(1,ht-1.22)),
                (z-5.241,0,mid,7.467,ht),(z+5.903,0,mid,7.539,ht),
                (z+8.026,0,mid-.308,6.685,ht-.335)],
               ('iron','steel','rampart','iron','armour','iron','rampart','steel'),
               'bridge','pipes',.24)
        y.loft([(z-8.801,0,roof-1.871,4.463,.717),
                (z-5.924,0,roof-1.583,7.528,.766),(z+.461,0,roof-1.548,7.591,.742)],
               ('iron','steel','bridge','steel','iron','steel','bridge','steel'),
               'bridge','rampart')
        y.foot(0,roof+.156,z,13.161,.764,12.68,'steel','rampart',.179)
        for s in BOTH:
            y.foot(s*5.126,roof+.408,z+2.686,1.94,.544,6.114,'iron','gold',.131)
    x,y0,z=ship.job['pivot']
    w.panel(x,y0+8.796,z,5.211,.539,.78,'steel','rail')
    for s in BOTH:w.rod((s*2.498,y0+8.462,z),(s*2.498,y0+9.193,z),.263,'warm',6)

def frontier(ship,h,w,g,far):
    y=Yard(ship,h)
    # Low flying-wing profile. Inverted canards follow the hull flare, while
    # slim counterbalanced tail planes frame the tall white engine spines.
    for s in BOTH:
        y.plate(s,[(6.451,-30.719),(12.243,-24.914),(20.224,-9.541),(20.078,-5.653),
                   (12.263,-12.432),(7.881,-18.093)],.114,.458,'violet-skin','iron',-.151)
        y.fin(s*22.477,[(12.777,4.05),(18.627,6.58),(38.562,20.839),
                        (39.083,20.572),(33.906,8.091),(31.343,4.661)],
              .775,'violet-skin','white',s*.044)
        if far:continue
        # Bonded ceramic leading edge and a broad fillet at the nacelle.
        y.rib([(22.497*s,4.979,14.241,.963,.781),
               (22.613*s,6.684,18.793,1.166,.852),
               (23.19*s,20.516,38.28,.727,.286)],'white','steel',n=4)
        y.foot(s*22.476,5.332,21.837,3.116,1.734,8.346,'steel','louvre',.183)
        y.rod((s*10.164,-.719,-24.934),(s*19.963,-1.924,-6.977),.279,'lilac',6,.164)
        y.plate(s,[(10.341,-8.961),(19.261,7.241),(29.731,31.842),
                   (29.261,36.017),(24.524,27.571),(15.621,8.243)],3.669,.512,'violet-skin','steel',.078)
        y.loft([(-12.067,24*s,1.477,1.123,1.264),(1.603,24*s,1.719,3.549,3.147),
                (13.093,24*s,1.616,4.911,3.517),(27.626,24*s,1.981,4.66,3.523)],
               ('pipes','steel','violet-skin','white','violet','white','violet-skin','steel'),
               'visor','louvre',.53)
        y.loft([(-8.391,11.056*s,-2.513,1.11,.537),(5.066,14.042*s,-3.421,2.179,1.026),
                (26.181,13.649*s,-4.512,1.703,1.21)],
               ('louvre','steel','visor','violet','violet','violet','visor','steel'),'iron','lilac')
        for i in range(3):
            z=1.317+i*4.556
            y.plate(s,[(13.838,z-1.178),(17.41,z+.78),(18.418,z+2.992),(12.692,z+.761)],
                    -4.343-i*.224,.245,'steel','piston',.117)
        y.rod((s*24.056,1.947,38.911),(s*24.056,1.947,40.817),4.824,'violet-skin',12,4.667,'alloy-ring',False)
    if far:return
    # Faceted eyebrow over the canopy. The aft cassette is marked on all
    # four quarter points so a fitter can see that it has released.
    y.loft([(-15.467,0,5.732,2.112,.436),(-5.228,0,9.854,4.356,.961),
            (6.991,0,11.096,3.726,.838),(14.337,0,10.396,2.186,.484)],
           ('iron','iron','visor','steel','violet-skin','steel','visor','iron'),'visor','louvre')
    x0,y0,z0=ship.job['contact']
    for a in (0,tau/4,tau/2,3*tau/4):
        u=x0+3.074*cos(a)
        v=y0+3.074*sin(a)
        w.rod((u,v,z0-4.467),(u,v,z0-1.476),.332,'piston',6,.261,'lilac')
    mover=Yard(ship,w)
    # Split cooling collar and exposed bayonet lugs on the serviceable pod.
    for z,r,t in [(36.99,4.863,'steel'),(37.372,4.828,'violet'),(41.472,4.563,'white')]:
        mover.rod((24,2,z),(24,2,z+.277),r,t,16,r*.986,'collar',False)
    for j in range(8):
        a=tau*(j+.5)/8
        x=24+4.266*cos(a)
        h0=2+4.266*sin(a)
        mover.rod((x,h0,38.268),(x,h0,42.988),.306,'steel',5,.197,'lilac')
    y.rod((0,0,34.82),(0,0,36.273),5.947,'violet-skin',16,5.84,'collar',False)
    y.foot(0,-7.339,15.417,7.16,.793,12.821,'violet','pipes')
    for s in BOTH:y.rod((s*3.261,-7.532,8.61),(s*3.261,-7.532,21.766),.148,'lilac',5)

def sounder(ship,h,w,g,far):
    y=Yard(ship,h)
    # Different port and starboard instrument packages on the twin bows.
    # One receives optical pulses, the other encloses a bank of spectrometers.
    for s in BOTH:
        x=18*s
        y.loft([(-48.11,x,2.258,2.757,2.367),(-42.749,x,3.006,4.999,3.974),
                (-34.976,x,4.64,6.243,3.291),(-29.762,x,4.936,5.783,2.124)],
               ('teal','teal','duct','white','hullwhite','white','duct','teal'),
               'scanner' if s<0 else 'sockets','steel',.378)
        if far:continue
        if s<0:
            y.rod((x,2.704,-46.65),(x,2.704,-48.733),2.159,'iron',12,1.792,'optic')
            y.rod((x,2.704,-48.688),(x,2.704,-49),1.118,'teal',10,1.009,'optic')
        else:
            for i in (-1,0,1):
                y.rod((x+i*1.517,2.603,-47.39),(x+i*1.517,2.603,-49),.583,'steel',8,.437,'optic')
            y.foot(x,8.336,-25.641,4.744,1.06,8.112,'steel','hullwhite',.138)
            y.rod((x-1.195,8.519,-25.614),(x+.725,12.367,-22.173),.309,'steel',6,.212)
            y.rod((x+.725,12.367,-22.173),(x+.725,12.527,-22.173),1.383,'white',8,1.507,'scanner')
        y.loft([(-48.045,x,-1.316,2.912,.993),(-44.223,x,-2.017,4.241,1.791),
                (-40.917,x,-2.771,4.626,1.876)],('pipes','steel','duct','white','teal','white','duct','steel'),
               'lens-bank','teal',.395)
        for dx in (-2.251,2.251):
            y.rod((x+dx,-1.214,-47.87),(x+dx,-1.214,-48.544),.419,'steel',6,.323,'signal')
        for z in (-28.411,12.366):
            y.loft([(z-1.126,x,.261,8.067,6.62),(z-.348,x,.309,8.261,6.981),
                    (z+.818,x,.312,8.117,6.791)],('pipes','iron','white','steel','teal','steel','white','iron'),
                   'teal','teal',.386)
        y.loft([(-31.181,x,-5.321,1.714,1.239),(-18.942,x,-6.02,3.016,1.402),
                (-3.11,x,-6.432,2.634,1.163)],
               ('pipes','brass','duct','steel','teal','steel','duct','brass'),'scanner','steel')
        for j in range(3):
            z=-20.368+j*4.812
            y.rod((x,-6.893,z),(x,-8.119,z),1.522,'iron',8,1.374,'optic')
        # The gantry above the open cut-out carries cables along each side.
        y.rod((x,5.397,2.673),(s*5.288,6.587,10.648),.491,'white',6)
        y.rod((x,3.905,2.673),(s*5.288,5.224,10.648),.291,'gold',6)
    if far:return
    y.loft([(-3.476,0,3.941,3.557,.994),(2.958,0,5.547,6.337,1.974),
            (9.24,0,7.711,7.326,1.559),(13.72,0,7.488,6.071,1.24)],
           ('teal','iron','berths','white','hullwhite','white','berths','iron'),
           'visor','louvre',.363)
    y.foot(0,8.931,7.917,11.427,.92,6.821,'teal','hullwhite',.226)
    y.rod((0,8.104,12),(0,12.117,12),2.041,'pipes',8,1.394,'gold')
    for s in BOTH:
        y.rod((s*4.448,7.615,13.022),(s*1.024,11.92,12.151),.284,'steel',6,.186,sealed=False)
    # Mark the plated, eight-sided original reflector with an offset horizon
    # and insert a crossbar carrying the two calibration standards.
    moving=Yard(ship,w)
    moving.rod((-7.313,22,11.462),(7.313,22,11.462),.185,'gold',6,sealed=False)
    for s in BOTH:
        moving.rod((s*7.22,22,11.411),(s*7.62,22,11.035),.558,'white',8,.408,'signal')


def hearthline(ship,h,w,g,far):
    y=Yard(ship,h)
    # Moulded pressure bow and four orange cooling fins remain legible behind
    # the freight crane. A pair of diesel-coloured girders encloses an open
    # hold, with three independent stores where the first three lids stood.
    y.loft([(3.611,0,9.831,9.276,.724),(17.587,0,9.717,9.914,.896),
            (23.257,0,9.201,9.725,.65)],
           ('iron','steel','pipes','red','hold','red','pipes','steel'),'steel','iron')
    for s in BOTH:
        y.loft([(3.724,9.361*s,11.423,1.149,1.323),(17.587,9.566*s,11.481,1.101,1.515),
                (28.84,9.543*s,10.85,.979,1.311)],
               ('iron','steel','duct','red','freight','red','duct','steel'),'rail','rail')
        # Key each upright into the transverse beam. Its previous bottom
        # sat above the beam and the hose reels appeared to float with it.
        y.foot(s*6.281,13.281,19.374,1.058,8.109,1.476,'red','cream',.102)
    y.foot(0,17.152,19.374,13.752,1.223,1.672,'red','rail',.094)
    if far:return
    for z,x,depth,top in ((7.228,-3.631,5.926,'freight'),(7.461,3.819,5.731,'cream'),
                          (13.02,-3.618,4.842,'cream'),(13.127,3.783,5.084,'freight'),
                          (18.671,0,4.366,'cargo-cover')):
        width=6.055 if x else 9.882
        y.foot(x,11.491,z,width,2.617 if x else 2.86,depth,'freight',top,.073,.975)
        y.foot(x,12.814,z,width,.26,depth,'steel','cargo-end',.064,.983)
    for s in BOTH:
        # Orange hoisting rails and hose drums beside the collected load.
        # A 19.34 m case must rise *between* the crane rails. Keep the
        # outriggers above the side walks and reach back to both posts.
        y.foot(s*5.637,14.9,24.623,.634,1.061,10.274,'red','rail',.144)
        y.rod((s*6.276,16.809,19.517),(s*5.637,14.978,29.615),.251,'piston',6,sealed=False)
        y.rod((s*6.276,14.228,19.817),(s*5.673,14.962,28.379),.328,'iron',6,sealed=False)
        y.rod((s*5.706,14.621,22.191),(s*7.616,14.621,22.191),1.237,'steel',10,1.268,'port',False)
        # External embarkation galleries under the lifeboats.
        x=s*22.533
        y.loft([(-11.38,x,5.229,.645,1.109),(-8.781,x,6.348,1.591,1.284),
                (4.279,x,6.369,1.517,1.418),(6.418,x,5.501,.973,.821)],
               ('duct','steel','berths','red','cream','red','berths','steel'),'visor','louvre')
        y.rod((s*23.883,5.718,-8.375),(s*23.883,5.72,4.618),.156,'gold',6,sealed=False)
        for z in (-7.161,-3.537,.087,3.711):y.rod((s*23.821,5.166,z),(s*23.821,5.894,z),.086,'steel',4,sealed=False)
        # Dividing the long cylinders into strapped tanks restores a human
        # scale beside the cargo transfer points under the stern.
        for z in (-10.337,2.727,14.931):
            yc=-10.143-(z+13)*.058
            y.rod((s*12,yc,z),(s*12,yc-.069,z+1.21),4.85,'red',12,4.834,'steel')
        for n in (0,1):
            x=s*(16.29-.217*n)
            y.rod((x,-12.099-.64*n,-9.263),(x,-13.395-.64*n,14.363),.235,'steel' if n else 'brass',6,sealed=False)
        for z in (-7.287,.323,7.654,13.154):
            y.rod((s*14.911,-11.573-z*.059,z),(s*16.21,-12.664-z*.059,z),.279,'iron',6,sealed=False)
        y.loft([(-5.811,s*16.237,-11.477,.514,1.066),(-4.831,s*16.511,-11.618,.774,1.387),
                (-.261,s*16.511,-11.792,.754,1.199)],('steel','red','duct','cream','cream','cream','duct','red'),
               'hatchway','pipes')
        y.loft([(-21.062,s*6.817,-9.612,.632,1.12),(-12.963,s*6.491,-11.871,1.289,1.44),
                (17.81,s*6.491,-10.189,1.211,1.837)],
               ('pipes','steel','cream','red','steel','red','cream','steel'),
               'amber-lens','port')
        # Bow braces around the existing circular transfer lock.
        y.rib([(s*3.52,-2.344,-38.328,.318,.42),(s*6.228,-4.22,-34.563,.943,.84),
               (s*8.175,-6.518,-29.27,1.56,1.3),(s*10.612,-8.16,-22.57,1.276,.815)],
              'cream','red')
        y.rod((s*5.478,1.774,-35.64),(s*5.478,1.774,-36.737),.664,'iron',6,.513,'warm')
    y.loft([(-16.814,0,-12.814,2.712,1.09),(-5.611,0,-12.041,4.237,1.393),
            (12.1,0,-10.671,3.914,1.79),(22.641,0,-9.789,3.074,1.44)],
           ('hold','red','duct','iron','steel','iron','duct','red'),'rail','pipes')
    moving=Yard(ship,w)
    hooks=[]
    for side in BOTH:
        moving.foot(side*4.129,13.434,26.742,.676,.633,4.743,'iron','rail',.2)
        for tip in BOTH:
            hooks.append(ship.game(side*4.103,13.93,26.751+tip*1.684).tolist())
            moving.rod((side*4.103,13.419,26.751+tip*1.684),
                       (side*4.103,13.93,26.751+tip*1.684),.267,'steel',6,.31,'warm')
    ship.job['hooks']=hooks

def promenade(ship,part,index,side):
    """Lay three inhabited decks into the inside of a twisting collector.

    Sample the same retained stations as the underlying blade. Angle is in
    the blade's own cross section, so the ribbon follows the actual turn at
    the tips and the entire dorsal gallery moves with the collector.
    """
    from diplomats_mesh import reduced_rows,topology,unit
    p=ship.patches[index]
    rows=reduced_rows(p.rings,topology(ship,p,False)[0])[2:-2]
    def sample(row,angle,depth):
        v=angle*p.cols/360%p.cols
        a=int(v)
        b=(a+1)%p.cols
        pos=p.rings[row,a]*(1-v+a)+p.rings[row,b]*(v-a)
        norm=p.shading[row,a]*(1-v+a)+p.shading[row,b]*(v-a)
        return pos+unit(norm)*depth
    for angles in ((123,142),(4,19)):
        regular=sorted([angle*side for angle in angles])
        previous=None
        for i,row in enumerate(rows):
            rim=[]
            for angle,step in ((regular[0],-1),(regular[1],1)):
                rim.extend([sample(row,angle,.927),
                            sample(row,angle+step,1.642),
                            sample(row,angle+step*2,-.712)])
            if previous:
                u0=(i-1)%6/6
                u1=u0+1/6
                for a,b,tile in ((2,1,'royal'),(1,0,'gilt'),(0,3,'gallery'),
                                 (3,4,'gilt'),(4,5,'royal')):
                    part.face(tile,[previous[a],rim[a],rim[b],previous[b]],
                              [(u0,0),(u1,0),(u1,1),(u0,1)])
            previous=rim

def crown(ship,h,w,g,far):
    y=Yard(ship,h)
    # Folded bronze brows trace the edge of the original command carapace.
    # Their low ends sharpen the prow; the outermost collector span stays
    # untouched. No landing appendages on this exterior-only ship.
    for s in BOTH:
        y.rib([(s*2.166,-2.644,-24.273,.276,.211),(s*7.661,2.281,-15.716,1.851,1.491),
               (s*12.826,8.169,-1.658,2.686,1.779),(s*15.341,11.73,9.421,1.821,1.116),
               (s*19.446,10.221,16.443,.159,.084)],'royal','gilt')
        if far:continue
        # Inhabited amber terraces in shadow under each brow and structural
        # ribs between successive scales. These are deck rows, not windows
        # the size of an entire bridge.
        y.rib([(s*4.182,-1.319,-21.856,.341,.441),(s*8.9,1.925,-13.5,1.481,1.365),
               (s*13.263,5.51,-3.957,1.636,2.273),(s*15.11,8.618,8.859,1.877,2.11),
               (s*18.884,8.176,17.671,.221,.349)],'terrace','brass')
        y.rib([(s*6.115,-6.686,-18.844,.289,.322),(s*11.718,-10.41,-7.022,1.653,1.337),
               (s*15.661,-9.762,5.733,2.527,1.688),(s*18.369,-5.204,14.787,2.037,1.181),
               (s*21.588,-2.197,19.482,.167,.112)],'royal','ember')
        for i in range(4):
            x=(11.813+i*3.967)*s
            z=-4.511+4.912*i
            y.rib([(x-s*2,6.322-i*1.155,z,1.866,.191),
                   (x+s*2.146,11.15-i*1.071,z+7.516,2.321,.476),
                   (x+s*4.323,11.851-i*1.386,z+13.166,.151,.169)],
                  'black','gilt',n=4)
    if far:return
    promenade(ship,h,0,-1)
    promenade(ship,h,35,1)
    promenade(ship,w,70,1)
    # Dorsal sail hinge and slender conduits follow its inner ridge.
    # Ship coordinates are transformed along with the collector after assembly.
    moving=Yard(ship,w)
    for s in BOTH:
        moving.rib([(2.302+s*3.19,6.383,16.822,1.694,1.377),
                    (6.804+s*2.27,15.388,19.72,1.062,.839),
                    (10.891+s*1.74,23.877,16.34,.311,.417)],
                   'brass','gilt',normal=(1,0,0))
    # Recessed lower sensor lance. The long hull still reads as an open
    # crescent when the ship is seen from the flight deck.
    y.rib([(0,-4.821,-24.658,.133,.153),(0,-7.072,-16.644,2.167,1.291),
           (0,-9.471,-4.661,3.646,1.581),(0,-8.517,9.358,4.048,1.109),
           (0,-7.29,16.887,1.661,.674)],'royal','terrace')

def lantern(ship,h,w,g,far):
    y=Yard(ship,h)
    for s in BOTH:
        # A reverse-tapered stabilizer on each outer foil. Gaps remain
        # between the hull, the downturned forks and the tips.
        y.rib([(s*6.31,1.257,12.371,1.153,.736),(s*12.48,2.177,14.622,2.342,.968),
               (s*17.94,3.262,19.773,2.431,.847),(s*23.924,6.008,24.637,.196,.185)],
              'jade-skin','gilt')
        if far:continue
        y.rib([(s*5.215,1.057,12.771,1.171,.633),(s*10.977,2.102,17.176,1.319,.804),
               (s*16.228,3.33,22.21,.771,.511),(s*20.486,5.148,25.983,.168,.133)],
              'teal','emerald')
        y.rib([(s*1.517,2.882,-26.863,.133,.2),(s*4.546,5.859,-18.766,.879,.603),
               (s*5.848,7.213,-9.441,1.275,.711),(s*6.771,8.222,2.215,.286,.211)],
              'jade-skin','gilt')
        # Keel cooling passages and the copper fork retainers read from
        # below, where the main tubes mask the dorsal vanes.
        y.rib([(s*2.993,-2.287,-18.777,.219,.141),(s*5.613,-3.072,-8.725,1.227,.778),
               (s*5.673,-4.511,-1.467,1.279,.77),(s*4.119,-3.679,12.845,.639,.371)],
              'jade-skin','emerald')
        for x,yc,z,r in ((14.871,-6.84,-22.91,2.801),(16.058,-6.599,-10.912,3.524)):
            y.rod((x*s,yc,z-.419),(x*s,yc,z+.429),r,'brass',12,r*1.025,'jade')
        y.rod((s*6.059,1.136,5.836),(s*8.911,4.894,12.841),.228,'brass',6,.369)
        for i in range(3):
            y.rod((s*4.783,.141,4.011+i*2.675),(s*7.173,.145,4.119+i*2.675),
                  .456,'black',8,.389,'emerald',False)
    if far:return
    # Saddle under the boat's stern and a gimballed torque fin.
    y.rib([(0,-2.744,-16.599,.289,.393),(0,-5.017,-1.246,1.362,.759),
           (0,-4.739,8.116,1.446,.722),(0,-2.624,19.24,.19,.278)],'teal','gilt')
    moving=Yard(ship,w)
    moving.rib([(0,8.809,-4.327,.503,.538),(0,11.119,3.534,.685,.759),
                (0,15.478,12.576,.543,.534),(0,17.464,20.812,.059,.112)],'jade-skin','gilt')
    for s in BOTH:
        y.rod((1.387*s,7.897,-5.981),(1.357*s,7.867,-7.632),.471,'brass',8,.36,'emerald')

def patrol(ship,h,w,g,far):
    y=Yard(ship,h)
    # Four separate armoured shoulders around the single eye. Each shell
    # carries a recessed ember line and narrows into its original claw.
    for s in BOTH:
        for v in BOTH:
            y.rib([(s*7.75,v*5.891,4.115,1.161,.871),
                   (s*14.333,v*9.88,1.888,4.17,2.884),
                   (s*20.591,v*13.621,-4.451,2.917,1.699),
                   (s*23.241,v*14.866,-11.721,.772,.391)],
                  'royal','brass',normal=(-s*v*.5,1,0))
            if far:continue
            y.rib([(s*10.11,v*6.017,.918,.771,.716),
                   (s*15.679,v*10.741,-3.185,1.495,1.456),
                   (s*20.672,v*11.973,-9.371,.873,.638),
                   (s*21.272,v*12.998,-16.721,.164,.137)],'black','ember')
            y.rod((s*16.653,v*9.517,2.49),(s*18.907,v*10.047,1.116),
                  1.344,'brass',8,1.124,'amber-lens')
        if far:continue
        y.rib([(s*8.371,0,-14.846,.971,.774),(s*11.39,0,-9.361,1.483,2.529),
               (s*12.037,0,-1.721,1.635,2.996),(s*11.211,0,5.09,.449,.891)],
              'royal','terrace')
    if far:return
    # Recessed retaining bolts surround the telescope, clear of the stop.
    for i in range(8):
        a=tau*i/8
        ux,uy=cos(a),sin(a)
        y.rod((ux*6.985,uy*6.985,-16.966),(ux*5.87,uy*5.87,-19.311),
              .721,'brass' if i%2 else 'black',6,.49,'amber-lens' if i%2 else 'gilt',False)
    y.loft([(-9.411,0,-9.37,1.574,.922),(.423,0,-10.664,3.624,1.182),
            (8.561,0,-8.92,2.431,.817)],('terrace','brass','royal','black',
            'black','black','royal','brass'),'amber-lens','brass')

def enhance(ship,h,w,g,far):
    {'epsilon':epsilon,'bastion':bastion,'frontier':frontier,'sounder':sounder,
     'hearthline':hearthline,'crown':crown,'lantern':lantern,'patrol':patrol}[ship.name](ship,h,w,g,far)
