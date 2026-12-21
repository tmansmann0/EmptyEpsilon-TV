"""Four inset eyes, hinged jaw, oral lining and long mobile ear folds.
The central face is triangulated around five separate openings. The
eyelids slide over curved lenses, while both edges of the mouth share
their corners with the surrounding muzzle.
"""
from math import cos, sin, pi, sqrt
from mathutils import Vector as V, geometry
from skandar_mesh import Surface, TAU, lerp, bell, interp, clamp

# Dimensions of the large head on the atlas. X originates on the facial midline.
PROFILE=[(135,19,58),(151,102,116),(185,155,153),(222,186,174),
    (253,202,186),(291,215,187),(323,224,187),(344,237,186),(364,246,191),
    (386,228,199),(409,214,202),(436,182,214),(457,174,218),
    (493,163,218),(525,122,212),(555,92,200),(582,63,189),(610,27,157),(616,15,138)]

def base(x,y):
    w,h=interp(PROFILE,y)
    u=min(1,abs(x)/w)
    z=h*(1-.25*u**1.85-.455*u**5.4)
    z+=31*bell(abs(x)-142,76)*bell(y-392,46)
    z-=15*bell(abs(x)-112,88)*bell(y-356,37)
    z+=27*bell(x,29)*bell(y-405,83)+59*bell(x,38)*bell(y-462,26)
    z+=15*bell(x,53)*bell(y-537,35)
    return z

def traits(x,y):
    return {'Jawline':(x*.135*bell(y-540,65),14*bell(y-613,33),0),
            'Snout':(0,3*bell(y-462,24)*bell(x,48),29*bell(y-453,53)*bell(x,45)),
            'Cheek':(x*.08*bell(y-406,42),0,6*bell(y-409,36)),
            'Lip width':(.16*x*bell(x,112)*bell(y-525,32),0,0)}

def mouth_motion(x,y,weight=None):
    keys=traits(x,y)
    g=bell(x,100)*bell(y-522,55)
    c=bell(abs(x)-68,36)*bell(y-514,40)
    if weight is None: weight=clamp((y-497)/66)
    m=weight*clamp((674-y)/71)*(.58+.42*bell(x,90))
    keys.update({'Open':(.017*x*m,50*m,-21*m),
        'Smile':(.098*x*c,-21*c,3*c),'Frown':(-.048*x*c,27*c,-4*c),
        'Round':(-.48*x*g,(y-526)*.24*g,17*g),'Spread':(.29*x*g,0,-4*g),
        'Sneer':(0,-10*c*(1 if x>0 else -1),0)})
    return keys

def point(m,x,y,z,slot='skin',uv=None,moves=None):
    return m.v((x*.25,21.5+y*.25,z*.25),'Head',slot,
               uv or (539+x,y),{k:V(v)*.25 for k,v in (moves or {}).items()})

def eye(m,side,small):
    # Upper and lower lids share one corneal arc when closed. The exposed
    # part of the lens interpolates between their moving edges. Its optical
    # centre tracks independently of the fixed tear ducts.
    arc=[(0,291,291),(.08,273,289),(.18,258,288),(.31,248,288),
         (.48,242,286),(.63,240,282),(.77,241,271),(.9,244,251),(1,243,243)] if small else [
         (0,415,415),(.08,378,407),(.16,359,407),(.27,344,409),(.40,333,410),
         (.53,324,406),(.63,320,400),(.74,319,388),(.82,322,371),
         (.9,323,339),(.96,320,326),(1,317,317)]
    start,extent,scale=(60,75,.55) if small else (57,138,1)
    suffix=' L' if side>0 else ' R'
    blink=('Blink high' if small else 'Blink')+suffix
    prefix='Track' if small else 'Look'
    steps=22
    rims=[[],[]]
    glass=[]
    outer=[[],[]]
    for i in range(steps+1):
        t=i/steps
        f=sin(pi*t)**.52
        u=start+extent*t
        x=side*u
        hi,lo=interp(arc,t)
        h=lo-hi
        rest=lerp(hi,lo,.66)
        zc=base(x,rest)+(11+19*f)*scale
        def eye_keys(xx,yy,s,amt,upper):
            d=traits(xx,yy)
            d.update({'Widen':(0,-amt*s*.26,0),'Narrow':(0,amt*s*.49,7*f*s*scale),
                      'Glare':(0,upper*s*h*(.35-t*.51),5*f*scale*s),
                      'Worry':(0,-upper*s*h*(.31-t*.46),3*f*scale*s),
                      'Lift':(0,-upper*s*f*8*scale,2*f*scale*s),
                      'Tilt':(0,side*h*.17*upper*s,0)})
            return d
        for layer,y in enumerate([hi,lo]):
            sign=1 if layer else -1
            line=[]
            for k,(extend,rise,motion) in enumerate([(19,0,0),(13,7,.1),(7,13,.51),(2,11,1),(0,6,1)]):
                ux=u+(2*t-1)*extend*.86*scale
                yy=y+sign*extend*f*scale
                xx=side*ux
                z=base(xx,yy)+rise*scale
                d=eye_keys(xx,yy,motion,rest-yy,1-layer)
                target=rest+sign*2.7*f*scale if k==3 else rest
                d[blink]=((x-xx)*motion,(target-yy)*motion,(zc-z+(4-k)*scale)*motion)
                uv=(539+xx,y+sign*f*max(9 if layer else 1,extend)*scale)
                line.append(point(m,xx,yy,z,'ink' if k==3 and layer==0 else 'skin',uv,d))
            rims[layer].append(line)
            outer[layer].append(line[0])
        row=[]
        for j in range(13):
            v=j/12
            y=lerp(hi,lo,v)
            g=sin(v*pi)
            z=base(x,y)+(6+15*f*g)*scale
            d=eye_keys(x,y,1,rest-y,1-v)
            d[blink]=(0,rest-y,zc-z-g*f*scale)
            # At the periphery the UV island stays attached to the lids.
            w=f*g**.7
            d[prefix+' X']=(w*11*scale,0,-w*x*.028*scale)
            d[prefix+' Y']=(0,-w*9*scale,1.5*w)
            d['Dilate']=(side*(t-.44)*27*w*scale,(v-.48)*18*w*scale,0)
            row.append(point(m,x,y,z,'iris',(539+x,y),d))
        glass.append(row)
    m.strip(glass)
    for border in rims:m.strip(border)
    return outer[0]+list(reversed(outer[1]))

def mouth(m):
    n=24
    outer=[]
    for layer,sign in enumerate((-1,1)):
        rows=[[] for _ in range(6)]
        inner=[[] for _ in range(5)]
        for i in range(n+1):
            t=2*i/n-1
            u=abs(t)
            f=1-u*u
            x=72*t
            y=529-24*u**4-3*bell(u-.17,.11)
            top=sign<0
            weight=.34+sign*.34*f**.7
            for j,(size,h,z) in enumerate([(1.20,22,0),(1.13,16,4),(1.07,10,10),(1.03,5,12),(1.01,2,8),(1,.45,5)]):
                px=x*size
                py=y+sign*h*f**.74
                pz=base(px,py)+z*f
                d=mouth_motion(px,py,lerp(.32 if top else .72,weight,j/5))
                if i in (0,n):d=mouth_motion(px,py,.34)
                rows[j].append(point(m,px,py,pz,uv=(539+px,py),moves=d))
            for j,(reach,dy,slot) in enumerate([(0,0,'lip'),(6,-1,'lip'),(13,3,'mouth'),(28,12,'mouth'),(40,0,'mouth')]):
                px=x*(1-.07*j)
                py=y+sign*f*(.45+dy)
                pz=base(x,y)+5*f-reach
                w=weight if j<3 else lerp(weight,.34,(j-2)/2)
                d=mouth_motion(x,y,w)
                inner[j].append(point(m,px,py,pz,slot,moves=d))
        m.strip(rows)
        m.strip(inner)
        outer.append(rows[0])
    # Shape a shallow, rounded tongue. It follows
    # the lower jaw, returning behind the lip at rest.
    grid=[]
    for j in range(8):
        row=[]
        for i in range(15):
            t=2*i/14-1
            x=t*(33+7*sin(j*pi/7))
            y=531+5*t*t+3*cos(j*pi/7)
            d=mouth_motion(x,y,.55-.015*j)
            d['Tongue']=(0,-10*(1-j/8),3)
            row.append(point(m,x,y,base(x,526)-11-3*j-4*t*t,'tongue',moves=d))
        grid.append(row)
    m.strip(grid)
    # The mouth is closed by coincident lips at rest. Use a single
    # corner for each edge in the cutout.
    return outer[0]+list(reversed(outer[1][1:-1]))

def face():
    m=Surface('Skandar • Face','head')
    holes=[eye(m,s,upper) for s in [-1,1] for upper in (True,False)]
    holes.append(mouth(m))
    # Go around the silhouette, then loft complete back and side planes.
    outline=[]
    skull=[]
    for j,(y,w,h) in enumerate(PROFILE):
        row=[]
        for k in range(21):
            t=k*pi/20
            x=w*cos(t)
            z=base(w,y)-sin(t)*(h*.96+20)
            d=mouth_motion(x,y)
            uv=(535+64*cos(t),658+45*sin(t)+j)
            row.append(point(m,x,y,z,uv=uv,moves=d))
        skull.append(row)
    m.strip(skull)
    # Split the UV seam at the temples so the texture never crosses an eye
    # on its way to the occiput. Both sides use identical motion weights.
    outline=[]
    for sign in (1,-1):
        for y,w,h in (PROFILE if sign==1 else reversed(PROFILE)):
            x=sign*w
            uv=(539+(w-5)*sign,max(183,y-3))
            outline.append(point(m,x,y,base(x,y),uv=uv,moves=mouth_motion(x,y)))
    m.face(*skull[0]);m.face(*skull[-1])
    # Constrained triangulation keeps the eyeballs and oral cavity clear.
    points=[];ids=[];edges=[];polygons=[]
    def add(i):
        x,y,z=m.points[i]
        points.append(V((x*4,(y-21.5)*4)))
        ids.append(i)
    for poly in [outline]+holes:
        start=len(ids)
        for v in poly:add(v)
        edges.extend((start+k-1,start+k) for k in range(1,len(poly)))
        edges.append((len(ids)-1,start))
        polygons.append(points[start:])
    def inside(x,y,p):
        on=False
        for a,b in zip(p,p[1:]+[p[0]]):
            if (a.y>y)!=(b.y>y) and x < a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y):on=not on
        return on
    def valid(x,y):
        return inside(x,y,polygons[0]) and not any(inside(x,y,p) for p in polygons[1:])
    for y in (149,166,189,211,225,237,252,269,286,302,317,333,353,372,391,409,423,438,451,462,469,479,490,499,510,528,544,556,573,589,604):
        for x in [0]+[s*d for s in [-1,1] for d in [14,28,40,53,68,85,104,125,149,172,195,214]]:
            if not valid(x,y) or any((x-v.x)**2+(y-v.y)**2<32 for v in points):continue
            add(point(m,x,y,base(x,y),moves=mouth_motion(x,y)))
    out,_,tris,mapping,_,_=geometry.delaunay_2d_cdt(points,edges,[],1,.0001)
    assert all(mapping), 'intersecting orbital contours'
    for tri in tris:
        center=sum((out[i] for i in tri),V((0,0)))/3
        if valid(*center):m.face(*(ids[mapping[i][0]] for i in tri))
    return m

def ears():
    m=Surface('Skandar • Ear folds and crest','head')
    # x and y are the inside and outside edges of each fold on the atlas.
    # Six-point cross section curls around a darker inner surface.
    for side in (-1,1):
        suffix=' L' if side>0 else ' R'
        anchors=[(98,187,184,258,-32,41),(151,137,193,222,-22,68),
            (180,88,221,152,7,73),(214,17,243,59,66,100),
            (238,29,282,44,115,154),(212,152,312,108,125,170),
            (226,246,359,214,116,177),(246,344,382,333,116,180),
            (237,421,402,444,109,178),(245,554,385,573,115,192),
            (230,702,365,680,149,209),(248,807,318,821,178,218),
            (271,925,276,925,209,216)]
        rows=[]
        for j,(u,a,v,b,z1,z2) in enumerate(anchors):
            row=[]
            for t,bulge in [(0,0),(.32,23),(.69,13),(.88,19),(1,0),(.77,-39),(.26,-37)]:
                x,y=lerp(u,v,t),lerp(a,b,t)
                z=lerp(z1,z2,t)+bulge*(.12 if j==12 else 1)
                w=clamp((j-1)/10)
                f=clamp((j-4)/8)
                keys={'Ear fan'+suffix:(side*140*w,-106*f,62*w),
                      'Ear fold'+suffix:(-side*66*f,31*w,-134*f),
                      'Length':(side*16*f,80*f,-7*f)}
                # The back uses the same ear pigment, inset from the silhouette.
                uv=(539+side*lerp(u,v,.05+.88*t),y)
                if j>=4:
                    lo,hi=interp([(27,241,256),(55,235,270),(118,221,289),(160,212,316),(219,213,343),
                          (315,239,373),(433,246,399),(546,248,390),(690,234,365),(800,245,316),(919,270,280)],y)
                    uv=(539+side*lerp(lo,hi,.09+.79*t),y)
                row.append(point(m,x*side,y,z,'skin',uv,keys))
            rows.append(row)
        m.strip(rows,True,True)
    for off,w,tip,h in [(0,59,-16,79),(-50,37,-69,120),(53,39,61,121)]:
        rows=[]
        for t,r in [(0,.04),(.38,.71),(.69,1),(1,.55)]:
            row=[]
            for j in range(8):
                a=j*TAU/8
                x=lerp(tip,off,t)+cos(a)*r*w
                y=lerp(h,209,t)+sin(a)*10*t
                z=lerp(27,149,t)+r*39*sin(a)
                uv=(539+off*.87+cos(a)*r*w*.72,max(92,y+10))
                row.append(point(m,x,y,z,'crest',uv,{'Tuft':(off*.17*(1-t),-43*(1-t),36*(1-t))}))
            rows.append(row)
        m.strip(rows,True,True)
    # Lateral cheek tufts follow the soft jaw contour.
    for s in (-1,1):
        for j,(x,y) in enumerate([(192,454),(175,495)]):
            ids=[]
            for dx,dy,z in [(-50,-35,112),(0,0,80),(-50,10,142),(-27,-9,123),(-43,13,60)]:
                px=s*(x+dx)
                ids.append(point(m,px,y+dy,z,'skin',(539+px*.94,y+dy-4),mouth_motion(px,y+dy)))
            a,b,c,d,e=ids
            m.face(a,b,d);m.face(b,c,d);m.face(c,a,d);m.face(b,a,e);m.face(a,c,e);m.face(c,b,e)
    return m
