"""Four inset eyes, hinged jaw, oral lining and long mobile ear folds.
The central face is triangulated around five separate openings. The
eyelids slide over curved lenses, while both edges of the mouth share
their corners with the surrounding muzzle.
"""
from math import cos, sin, pi, sqrt
from mathutils import Vector as V, geometry
from skandar_mesh import Surface, TAU, lerp, bell, interp, clamp

# Dimensions of the large head on the atlas. X originates on the facial midline.
PROFILE=[(135,18,51,-22),(151,93,101,-99),(171,133,136,-136),(188,156,154,-156),
    (211,180,174,-173),(233,196,185,-186),(254,206,191,-195),(277,213,194,-202),
    (299,219,196,-206),(323,226,194,-206),(344,237,191,-204),(364,243,191,-200),
    (386,233,195,-194),(409,214,204,-184),(436,191,217,-168),(457,178,224,-152),
    (477,168,227,-133),(493,159,228,-108),(509,150,229,-80),(525,137,226,-44),
    (540,123,222,-8),(555,107,217,33),(570,90,211,67),(584,71,203,94),
    (599,52,190,118),(609,34,178,134),(615,14,161,146)]

def curve(rows,x):
    """Cubic Hermite section through the sculpted control stations."""
    if x<=rows[0][0]:return rows[0][1:]
    if x>=rows[-1][0]:return rows[-1][1:]
    for i,(a,b) in enumerate(zip(rows,rows[1:])):
        if x>b[0]:continue
        left,right=rows[max(0,i-1)],rows[min(len(rows)-1,i+2)]
        span=b[0]-a[0]
        t=(x-a[0])/span
        r=t*t*(3-2*t)
        return [a[k]*(1-r)+b[k]*r+span*((b[k]-left[k])/(b[0]-left[0])*t*(1-t)**2
                -(right[k]-a[k])/(right[0]-a[0])*t*t*(1-t)) for k in range(1,len(a))]

def base(x,y):
    w,h,back=curve(PROFILE,y)
    u=min(1,abs(x)/w)
    c=(back+h)*.5
    # Soft lateral arc from temple to chin with a flatter orbital plane.
    z=c+(h-c)*(1-.36*u*u-.64*u**7)
    z+=22*bell(abs(x)-143,78)*bell(y-409,52)
    z-=9*bell(abs(x)-112,70)*bell(y-357,34)
    z+=17*bell(x,38)*bell(y-405,91)+24*bell(x,45)*bell(y-462,32)
    z+=9*bell(abs(x)-32,35)*bell(y-501,27)
    z+=9*bell(x,65)*bell(y-551,32)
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
    steps=30
    rims=[[],[]]
    glass=[]
    outer=[[],[]]
    for i in range(steps+1):
        t=i/steps
        f=sin(pi*t)**.52
        u=start+extent*t
        x=side*u
        hi,lo=curve(arc,t)
        h=lo-hi
        rest=lerp(arc[0][1],arc[-1][1],t)+(7 if small else 20)*sin(pi*t)
        # Set the cornea into a socket whose tangent is determined by
        # the brow, not by the profile of the cheek beneath it.
        def lens(v):
            center=178 if small else 184
            plane=center-(u-(92 if small else 118))*(.48 if small else .46)
            arc=plane+scale*(10-40*(t-.5)**2-24*(v-.5)**2)*f
            # The canthi return into the skull at both ends of the lens.
            return lerp(base(x,lerp(hi,lo,v)),arc,clamp(sin(pi*t)*1.62))
        zc=lens(.5)+5*scale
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
            for k,(extend,rise,motion) in enumerate([(19,0,0),(13,5,.1),(7,10,.51),(2,9,1),(0,5,1)]):
                ux=u+(2*t-1)*extend*.86*scale
                yy=y+sign*extend*f*scale
                xx=side*ux
                anchor=base(xx,yy)
                z=lerp(anchor,lens(layer),[0,.22,.7,.99,1][k])+rise*scale*.77*f
                d=eye_keys(xx,yy,motion,rest-yy,1-layer)
                target=rest+sign*2.7*f*scale if k==3 else rest
                d[blink]=((x-xx)*motion,(target-yy)*motion,(zc-z+(4-k)*scale)*motion)
                uv=(539+xx,yy) if k<=1 else (1536*(.1+.8*t),1024*(.08+.21*k))
                line.append(point(m,xx,yy,z,'ink' if k==3 and layer==0 else 'skin' if k<=1 else 'lid',uv,d))
            rims[layer].append(line)
            outer[layer].append(line[0])
        row=[]
        for j in range(13):
            v=j/12
            y=lerp(hi,lo,v)
            g=sin(v*pi)
            z=lens(v)+2*scale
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
    for j,(y,w,h,back) in enumerate(PROFILE):
        row=[]
        for k in range(21):
            t=k*pi/20
            x=w*cos(t)
            z=lerp(base(w,y),back*.89,sin(t))
            d=mouth_motion(x,y)
            uv=(1536*(.04+.92*k/20),1024*clamp((y-134)/485))
            row.append(point(m,x,y,z,'mane',uv=uv,moves=d))
        skull.append(row)
    m.strip(skull)
    # Tapered temple locks turn the colour boundary into a furline.
    # Start within the cheek, curl over its contour and end at the nape.
    for side in (-1,1):
        for j,(sy,count) in enumerate([(351,8),(405,7),(443,7)]):
            band=[]
            for l in range(count+1):
                f=l/count
                row=[]
                for offset,thick in [(-1,-4),(-.43,6),(.16,10),(.79,3),(1,-5)]:
                    yy=sy+32*f+22*offset*(1-f**2)+5*sin(f*pi)
                    w,h,back=curve(PROFILE,yy)
                    t=-.35+f*(.84+.135*cos(j*3))
                    xx=side*(w*cos(t)+thick*sin(pi*f)*.65+1.2)
                    z=base(w*cos(t),yy) if t<0 else lerp(base(w,yy),back*.89,sin(t))
                    uv=(1536*(.25+.28*f+.018*j),1024*(.13+.09*j+.045*offset))
                    row.append(point(m,xx,yy,z, 'mane',uv,mouth_motion(xx,yy)))
                band.append(row)
            m.strip(band)
    # Split the UV seam at the temples so the texture never crosses an eye
    # on its way to the occiput. Both sides use identical motion weights.
    outline=[]
    for sign in (1,-1):
        for y,w,h,back in (PROFILE if sign==1 else reversed(PROFILE)):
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
                z=lerp(14,149,t)+r*39*sin(a)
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
