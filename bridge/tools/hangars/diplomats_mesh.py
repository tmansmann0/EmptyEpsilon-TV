"""Preserve the Eight as built in models.js. Recover their indexed lofts,
bake the original Shell paint into UV space and add removable yard fittings.
All dimensions and mechanism axes in this file use Y-up game coordinates.
"""
from pathlib import Path
from math import cos,sin,tau
import json
import numpy as np

FLEET=('epsilon','bastion','frontier','sounder','hearthline','crown','lantern','patrol')
GAP=dict(zip(FLEET,(5.2,3.8,2.6,3.4,4.7,0,1.85,1.15)))
SIDES=(-1,1)
DTYPES={'Float32Array':'<f4','Uint16Array':'<u2','Uint32Array':'<u4'}
# Only the physical moving component and its original surface markings.
ACTIVE={'epsilon':(), 'bastion':(159,), 'frontier':(13,14,15,16),
        'sounder':(8,), 'hearthline':(53,), 'crown':(70,), 'lantern':(26,), 'patrol':(9,10,11)}
# Service part stock. The ship livery always comes directly from the buffers.
STOCK={'sole':('metal','191c21'),'iron':('metal','293445'),'piston':('metal','a4b1b8'),
       'steel':('metal','556374'),'white':('enamel','e8e7dc'),'red':('enamel','d15020'),
       'brass':('metal','c68c4b'),'black':('metal','231c2b'),'violet':('enamel','625589'),
       'teal':('metal','297578'),'jade':('metal','1e8679'),'gold':('enamel','f6ad30'),
       'cream':('enamel','ead6ae'),'gilt':('metal','edb669'),
       'warm':('light','ffbe66'),'signal':('light','64dcff'),'emerald':('light','42ffca'),
       'ember':('light','ff5116'),'lilac':('light','d19fff')}

def unit(v):
    return v/max(1e-10,np.linalg.norm(v))

def planar(points):
    q=np.asarray(points)
    normal=np.cross(q[1]-q[0],q[2]-q[0])
    dims=((2,1),(0,2),(0,1))[np.abs(normal).argmax()]
    u=(q[:,dims]-q[:,dims].min(0))/np.maximum(1e-8,np.ptp(q[:,dims],axis=0))
    u[:,1]=1-u[:,1]
    return u

def pigment(finish,linear):
    return finish+'_'+'_'.join(str(round(float(c)*2048)) for c in linear)

class Patch:
    def __init__(self,ship,meta):
        self.__dict__.update(meta)
        self.paint=meta.get('paint')
        self.method=meta.get('method')
        data=ship.channels[self.finish]
        begin=self.start
        end=begin+self.rows*self.cols
        self.positions=data['position'][begin:end]
        self.normals=data['normal'][begin:end]
        self.rgb=data['color'][begin]
        self.indices=data['indices'][self.offset:self.offset+self.count].astype(int)-begin
        self.ink=pigment(self.finish,self.rgb)
        self.key=f'{ship.name}.{self.index}'
        self.bands=[]
        self.rings=self.positions.reshape((self.rows,self.cols,3))
        self.shading=self.normals.reshape((self.rows,self.cols,3))
        self.size=np.ptp(self.positions,axis=0)
        self.painted=False

    def coordinates(self):
        # A degree wrapping a square shoulder covers far more plating than a
        # degree around a corner. Allocate paint by the measured edge lengths.
        # The original angle still controls placement of authored stripes.
        widths=np.linalg.norm(np.roll(self.rings,-1,axis=1)-self.rings,axis=2).mean(axis=0)
        self.wrap=np.r_[0.,np.cumsum(widths/widths.sum())]
        self.wrap=.83*self.wrap+.17*np.linspace(0.,1.,self.cols+1)
        self.wrap[-1]=1.
        stations=np.asarray(getattr(self,'stations',range(self.rows)),dtype=float)
        linear=(stations-stations[0])/(stations[-1]-stations[0])
        runs=np.linalg.norm(np.diff(self.rings,axis=0),axis=2).mean(axis=1)
        self.run=.77*np.r_[0.,np.cumsum(runs/runs.sum())]+.23*linear
        self.run[-1]=1.
        # Each genuinely symmetric hull can spend its full cross-section
        # resolution on one flank. Keep separate foil and asymmetric lights.
        pairs={(min(b.paint['a'],b.paint['b']),max(b.paint['a'],b.paint['b']),
                b.paint['from'],b.paint['to'],b.ink) for b in self.bands}
        self.mirror=(self.method=='hull' and not self.cols%2 and
                     all((-b,-a,i,j,k) in pairs for a,b,i,j,k in pairs))
        if self.mirror:
            half=self.cols//2
            self.wrap[:half+1]/=self.wrap[half]
            self.wrap[half:]=self.wrap[half::-1]

class Ship:
    def __init__(self,directory,name):
        self.name=name
        info=json.loads((directory/(name+'.json')).read_text())
        self.size=np.asarray(info['size'])
        self.length=info['metres']
        self.center=np.asarray(info['center'])
        self.factor=info['factor']
        self.offset=np.array([0,self.size[1]*.5+GAP[name],0])
        data=(directory/(name+'.bin')).read_bytes()
        self.channels={}
        for surface,refs in info['layers'].items():
            layer=self.channels[surface]={}
            for field,(offset,n,kind) in refs.items():
                a=np.frombuffer(data,dtype=DTYPES[kind],count=n,offset=offset)
                layer[field]=a if field=='indices' else a.reshape(-1,2 if field=='uv' else 3)
            layer['position']=layer['position'].astype(float)*self.length+self.offset
        self.patches=[Patch(self,p) for p in info['patches']]
        for patch in self.patches:
            if patch.paint:self.patches[patch.paint['base']].bands.append(patch)
        for patch in self.patches:
            if patch.closed and not patch.paint:patch.coordinates()
        self.job=job(self)
        # Crown's outermost source vertices are raised strips, now painted.
        # Restore the 640 m span by one uniform transform about the bare body.
        self.recenter=np.zeros(3)
        self.uniform=1.
        if name=='crown':
            body=np.concatenate([p.positions for p in self.patches if not p.paint])
            self.recenter=(body.min(0)+body.max(0))*.5
            self.recenter[1]=body[:,1].min()
            self.uniform=self.length/np.ptp(body,axis=0).max()
            for key in ('pivot','contact'):
                self.job[key]=((self.job[key]-self.recenter)*self.uniform).tolist()
        # A changed upstream id must fail loudly instead of detaching some
        # unrelated strip of plating when a source is rebuilt.
        for index in ACTIVE[name]:
            assert self.patches[index].closed,(name,index)
    def game(self,x,y,z):
        return (np.array([x,y,z])-self.center)*self.factor+self.offset
    def triangles(self):
        return sum(len(layer['indices'])//3 for layer in self.channels.values())
    def underside(self,x,z):
        """First downward-facing skin at an actual foot attachment."""
        heights=[]
        for layer in self.channels.values():
            a,b,c=layer['position'][layer['indices']].reshape(-1,3,3).transpose(1,0,2)
            d=b-a;e=c-a
            det=d[:,0]*e[:,2]-d[:,2]*e[:,0]
            f=np.abs(det)>1e-7
            det=np.where(f,det,1.)
            u=((x-a[:,0])*e[:,2]-(z-a[:,2])*e[:,0])/det
            v=(d[:,0]*(z-a[:,2])-d[:,2]*(x-a[:,0]))/det
            mask=f&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)
            if mask.any():heights.append(np.min((a[:,1]+u*d[:,1]+v*e[:,1])[mask]))
        if not heights:raise ValueError((self.name,x,z))
        return float(min(heights))

def job(ship):
    g=ship.game
    x,y=(1,0,0),(0,1,0)
    none=(0,0,0)
    motions={
      'epsilon':('service-lift',g(0,-6.9,3),g(0,-6.9,3),y,0,(0,-4.83,0)),
      'bastion':('mast-service',g(0,26,31),g(0,37,31),x,1.36,none),
      'frontier':('drive-exchange',g(24,2,40),g(24,2,44.96),y,0,(0,0,6.2)),
      'sounder':('dish-calibration',g(0,22,12),g(0,22,9),y,1.18,none),
      'hearthline':('freight-hoist',g(0,9,26.725),g(0,13.33,26.725),y,0,(0,10.6,0)),
      'crown':('collector-flare',g(2,3,17),g(9,28,-29),x,.178,none),
      'lantern':('vane-trim',g(0,8,-6),g(0,16,26),x,-.247,none),
      'patrol':('iris-focus',g(0,0,-19),g(0,0,-21),y,0,(0,0,-1.3)),
    }
    name,pivot,contact,axis,angle,travel=motions[ship.name]
    return dict(job=name,pivot=pivot.tolist(),axis=list(axis),radians=angle,
                travel=list(travel),contact=contact.tolist())

class Part:
    def __init__(self,name):
        self.name=name
        self.verts=[]
        self.lookup={}
        self.faces=[]
        self.tris=0
        self.parts=[]
        self.hinges=[]
    def linkage(self,name,pivot,axis=(1,0,0),radians=0.,travel=(0,0,0),start=0.,end=1.):
        # Rigid link assignments belong to vertices, including vertices
        # split on a common seam when the two surfaces pivot independently.
        vec=lambda p:[float(q) for q in p]
        self.parts.append(dict(id=len(self.parts)+1,name=name,pivot=vec(pivot),
            axis=vec(axis),radians=float(radians),travel=vec(travel),start=start,end=end))
    def vertex(self,p):
        k=(len(self.parts),*p)
        if k not in self.lookup:
            self.lookup[k]=len(self.verts)
            self.verts.append(tuple(p))
            self.hinges.append(len(self.parts))
        return self.lookup[k]
    def face(self,tile,points,uv=None,normals=None):
        if not tile:return
        indices=[self.vertex(p) for p in points]
        if len(indices)!=len(set(indices)):raise ValueError((self.name,tile,points))
        if uv is None:uv=planar(points)
        self.faces.append((indices,tile,uv,normals))
        self.tris+=len(indices)-2
    def loop(self,a,b,tile,start=None,end=None):
        """Counter-clockwise cross sections viewed along the working axis."""
        n=len(a)
        self.face(start,a[::-1])
        for i in range(n):
            j=(i+1)%n
            self.face(tile,[a[i],a[j],b[j],b[i]],[(0,0),(0,1),(1,1),(1,0)])
        self.face(end,b)
    def rod(self,p,q,r,tile,n=8,r2=None,cap=None,sealed=None):
        if self.name.endswith('-gear'):
            n=6 if n>6 else 5
        if sealed is None:sealed=not self.name.endswith('-gear')
        p,q=np.array(p),np.array(q)
        d=unit(q-p)
        u=unit(np.cross(d,(1,0,0) if abs(d[0])<.8 else (0,0,1)))
        v=np.cross(d,u)
        angles=np.arange(n)*tau/n
        ring=np.outer(np.cos(angles),u)+np.outer(np.sin(angles),v)
        self.loop(p+ring*r,q+ring*(r if r2 is None else r2),tile,
                  tile if sealed else None,cap if cap else tile if sealed else None)
    def deck(self,x,y,z,w,h,d,tile,top=None,cut=.14,taper=1,bottom=None):
        # Chamfered planform shoe with a distinct upper contact.
        k=min(w,d)*cut
        sx,sz=w*.5,d*.5
        pts=[(-sx+k,-sz),(-sx,-sz+k),(-sx,sz-k),(-sx+k,sz),
             (sx-k,sz),(sx,sz-k),(sx,-sz+k),(sx-k,-sz)]
        a=[(x+u,y-h/2,z+v) for u,v in pts]
        b=[(x+u*taper,y+h/2,z+v*taper) for u,v in pts]
        if bottom is None:bottom=abs(y-h/2)>1e-6
        square=top=='walkway'
        self.loop(a,b,tile,tile if bottom else None,None if square else (top or tile))
        if not square:return
        # Nine independent nonslip plates on the passenger car. Chamfer
        # each *outer* corner once and keep the rest of the joins straight.
        corners=((-1,-1),(-1,1),(1,1),(1,-1))
        for i in (-1,0,1):
            for j in (-1,0,1):
                ring=[]
                for u,v in corners:
                    xx=x+sx*(2*i+u)/3
                    zz=z+sz*(2*j+v)/3
                    if i==u and j==v:
                        ring.extend([(xx-u*k,zz),(xx,zz-v*k)][::u*v])
                    else:ring.append((xx,zz))
                self.face(top,[(a,y+h/2,b) for a,b in ring])
    def panel(self,x,y,z,w,h,d,tile,top=None):
        a=[(x-w/2,y-h/2,z-d/2),(x-w/2,y-h/2,z+d/2),
           (x+w/2,y-h/2,z+d/2),(x+w/2,y-h/2,z-d/2)]
        b=[(i,j+h,k) for i,j,k in a]
        self.face(tile,a[::-1])
        for i in range(4):
            j=(i+1)%4
            self.face(tile,[a[i],a[j],b[j],b[i]])
        self.face(top or tile,b)

def even_indices(n,m):
    return np.rint(np.arange(m)*n/m).astype(int)

def reduced_rows(rings,limit):
    # Preserve extremal bends of the original splines under decimation.
    keep=[0,len(rings)-1]
    while len(keep)<limit:
        best=-1
        for a,b in zip(keep,keep[1:]):
            for i in range(a+1,b):
                span=rings[a]+(rings[b]-rings[a])*((i-a)/(b-a))
                err=np.linalg.norm(rings[i]-span,axis=1).max()
                if err>best:best=err;pick=i
        if best<1e-6:break
        keep=sorted(keep+[pick])
    return keep

def topology(ship,p,far):
    """Return ring and perimeter sample counts without distorting source XYZ."""
    n,m=p.rows,p.cols
    largest=max(p.size)/ship.length
    if not far:
        if ship.name=='epsilon':
            if p.index in (271,272,273,274,275,276,319,320,321,322,323,324,
                           544,545,546,547,548,549,649,650,651,652,653,654):m=12
            elif m>=28:m=m//2 if m%8==0 else 20
            elif p.index in (448,449,450):m=12
            elif m in (20,24):m=16
            elif m==5:m=4
        elif p.method is None and m==14:m=10
        elif p.method is None and m==16:m=12
        elif p.method=='blade':
            if n>16:n=17
            elif n==15:n=12
            elif n==13:n=11
            elif ship.name=='lantern' and n==8:n=6
            elif n in (8,10,11):n=n-1
        elif ship.name in ('frontier','hearthline','bastion','sounder') and m>=20:m=16
        elif ship.name=='hearthline' and p.index in (114,116,118,120,188,190,192,194):m=12
        return n,m
    if not p.method:
        if ship.name=='sounder' and p.index==8:return 2,8
        if p.finish=='light' and largest<.047:return 0,0
        if ship.name=='epsilon' and p.cols==5:return 0,0
        if largest<.052:return 0,0
        return n,6 if m>10 else 4
    if ship.name=='epsilon':
        if p.index in (270,272,273,274,275,320,321,322,323,385,408,469,545,546,547,548,
                       574,650,651,652,653):return 0,0
        if p.index in (0,163,255):return 6,10
        if p.index in (472,477,536,577,582,641):return 5,8
        return min(n,4),6
    if p.method=='blade':
        if ship.name=='patrol':return min(n,8),6
        if largest>.52:return min(n,10),8
        if largest>.19:return min(n,6),6
        return min(n,4),4
    if largest>.67:return min(n,6),10
    if largest>.32:return min(n,5),8
    return min(n,4),6

def loft(part,ship,p,regions,far):
    rows,cols=topology(ship,p,far)
    if not cols:return
    rings=p.rings
    if ship.name=='sounder' and p.index in (9,99) and not far:
        # Set the old blind end cap back behind the protected lens cells.
        rings=rings.copy()
        rings[0,:,2]=ship.game(0,0,-46.946)[2]
    normals=p.shading
    rowids=reduced_rows(rings,rows) if rows<p.rows else range(rows)
    columns=even_indices(p.cols,cols)
    uvkey=p.key if p.key in regions else p.ink
    station=p.run
    for a,b in zip(rowids,rowids[1:]):
        for i,c in enumerate(columns):
            d=columns[(i+1)%cols]
            v,w=p.wrap[c],p.wrap[d or p.cols]
            uv=[(station[a],v),(station[b],v),(station[b],w),(station[a],w)]
            points=[rings[a,c],rings[b,c],rings[b,d],rings[a,d]]
            shade=[normals[a,c],normals[b,c],normals[b,d],normals[a,d]]
            if not far and ship.name=='epsilon' and p.index==269 and .21<c/p.cols<.78:
                # The camera passes within arm's reach of this 124 m keel.
                # Give each pressure bay a separate run of underside paint.
                # Split along the exact ruled surfaces before the lift cut.
                def across(q,t):
                    return (q[0]*(1-t)+q[1]*t,q[3]*(1-t)+q[2]*t)
                count=5
                for j in range(count):
                    u0,u1=j/count,(j+1)/count
                    def corners(q):
                        l,r=across(q,u0)
                        m,n=across(q,u1)
                        return [l,m,n,r]
                    tile='keel' if .34<c/p.cols<.66 else 'belly'
                    if (j+i)%5==1:tile='hullwhite'
                    part.face(tile,corners(points),[(0,0),(1,0),(1,1),(0,1)],corners(shade))
                continue
            part.face(uvkey,points,uv,shade)
    for end in (0,-1):
        if omit_cap(ship,p,end,far):continue
        key=p.key+'.'+('bow' if not end else 'stern')
        ids=columns if not end else columns[::-1]
        if not far and key=='crown.105.stern':
            # The flagship receives tenders in vacuum. A recessed collar
            # occupies the unarmed central stem between both drives.
            a=rings[end,ids]
            pin=a.mean(0)
            lip=pin+(a-pin)*.874
            inner=pin+(a-pin)*.803-(0,0,2.68)
            part.loop(a,lip,'gilt')
            part.loop(lip,inner,'iris')
            part.face('dock',inner)
            continue
        part.face(key if key in regions else p.ink,rings[end,ids])

def omit_cap(ship,p,end,far):
    # Inner faces of stepped exhaust stacks and nested ribs face solid metal.
    k=p.index
    if ship.name in ('bastion','frontier','sounder'):
        base={'bastion':[90,155],'frontier':[5,13,18],'sounder':[95,185,189]}[ship.name]
        if any(start<=k<=start+3 for start in base):
            return end==0 and k not in base
    if ship.name=='epsilon':
        for start in (271,319,544,649):
            if start<=k<start+6:
                return end==0 and k>start or end==-1 and k in (start+2,start+3)
        if p.cols==5:return True
    if ship.name=='hearthline' and k in (123,124,125,197,198,199):return end==0
    return False

def airframe(ship,regions,far=False):
    from diplomats_refit import enhance
    from diplomats_systems import access,replace
    from diplomats_gear import retractors
    name=ship.name
    hull=Part(name+('-far' if far else '-hull'))
    work=None if far else Part(name+'-work')
    gear=None if far or name=='crown' else Part(name+'-gear')
    for patch in ship.patches:
        if patch.paint:continue
        if not far and replace(ship,patch,hull,work):continue
        if not far and name=='bastion' and any(a<=patch.index<a+6 for a in (2,9,16,23)):
            continue
        if not far and name=='hearthline' and patch.index in (50,51,52):continue
        if name=='hearthline' and patch.index==53 and not far:
            container(ship,patch,hull,work)
            continue
        part=work if not far and patch.index in ACTIVE[name] else hull
        if patch.closed:
            loft(part,ship,patch,regions,far)
        else:
            if far and max(patch.size)<ship.length*.045:continue
            # These are unprojected faces such as box slabs, cabin lights and
            # the Epsilon roundel. Preserve the actual triangle buffer.
            key=patch.key if patch.key in regions else patch.ink
            for ids in patch.indices.reshape(-1,3):
                part.face(key,patch.positions[ids],normals=patch.normals[ids])
    if not far:
        fittings(ship,hull,work,gear)
    enhance(ship,hull,work,gear,far)
    if not far:
        access(ship,hull,gear)
        retractors(ship,hull,gear)
    if ship.name=='crown':
        for part in (hull,work):
            if part:
                part.verts=(np.asarray(part.verts)-ship.recenter)*ship.uniform
    return hull,work,gear


def container(ship,p,hull,work):
    # The outer shoulders stay put, carrying the transfer lock and the
    # two watch walks. Cut the actual upper skin away behind each rail.
    bed=ship.game(0,9.71,0)[1]
    cheeks=[]
    module=[]
    for ring in p.rings:
        centre=ring[0]
        right=centre+(ring[1]-centre)*9.73/ring[1,0]
        left=centre+(ring[-1]-centre)*9.73/abs(ring[-1,0])
        z=centre[2]
        edge=15.12
        def cut(a,b):
            return a+(b-a)*(edge-abs(a[0]))/(abs(b[0])-abs(a[0]))
        cheeks.append([(-edge,bed,z),(edge,bed,z),cut(ring[1],ring[2]),
                       *ring[2:-1],cut(ring[-1],ring[-2])])
        module.append([centre,right-[.06,.005,0],(9.67,bed+.055,z),(-9.67,bed+.055,z),left+[.06,-.005,0]])
    for obj,sections in [(hull,cheeks),(work,module)]:
        obj.face('cargo-end' if obj is work else p.ink,sections[0])
        obj.face('cargo-end' if obj is work else p.ink,sections[-1][::-1])
        for i,(a,b) in enumerate(zip(sections,sections[1:])):
            for j in range(len(a)):
                k=(j+1)%len(a)
                if obj is hull and j==0:
                    # Plate density follows the crew's route. No single
                    # image stretches across the whole 30 m freight bed.
                    xs=(-15.12,-12.58,-10.04,-6.69,-3.345,0,3.345,6.69,10.04,12.58,15.12)
                    zs=np.linspace(a[0][2],b[0][2],2 if i==0 else 5)
                    for l,r in zip(xs,xs[1:]):
                        outside=abs((l+r)*.5)>10
                        for bow,stern in zip(zs,zs[1:]):
                            obj.face('walkway' if outside else 'tread',
                                [(l,bed,bow),(l,bed,stern),(r,bed,stern),(r,bed,bow)])
                    continue
                if obj is hull and j in (1,len(a)-1):
                    # Each bay gets a sill, a waist-height hand plate,
                    # and glazed fittings clear of the freight envelope.
                    points=np.array([a[j],b[j],b[k],a[k]])
                    count=1 if i==0 else 4
                    for l in range(count):
                        def across(t):
                            return points[[0,3]]*(1-t)+points[[1,2]]*t
                        la,lb=across(l/count)
                        ra,rb=across((l+1)/count)
                        mid=(la+lb)*.5
                        edge=(ra+rb)*.5
                        for segment in ([la,ra,edge,mid],[mid,edge,rb,lb]):
                            key='wall' if np.mean(segment,axis=0)[1]<bed+3.02 else 'hold'
                            obj.face(key,segment)
                    continue
                if obj is work:
                    key='cargo-cover' if j in (0,4) else 'cargo-end'
                else:
                    key='freight'
                obj.face(key,[a[j],b[j],b[k],a[k]],[(0,0),(1,0),(1,1),(0,1)])
    for s in SIDES:
        # Guide beam, raised safety rail and compact aft-facing pressure
        # lock. The sill is flush with the worker's walk at 57.006 m.
        hull.panel(s*8.63,bed+.018,55.16,.27,.074,11.43,'iron','steel')
        hull.panel(s*12.68,bed+1.458,48.716,4.866,3.30,2.094,'freight','hold')
        hull.face('doors',[(12.68*s+u,bed+v,49.769) for u,v in (
            (-1.089,.003),(1.089,.003),(1.089,2.688),(-1.089,2.688))])
        hull.panel(s*12.68,bed+2.806,49.79,2.518,.117,.223,'warm')
        for side in SIDES:
            hull.panel(s*12.68+side*1.158,bed+1.364,49.787,.111,2.749,.128,'steel')
        hull.panel(s*14.193,bed+1.339,49.779,.363,.576,.175,'iron')
        hull.face('keypad',[(s*14.193+u,bed+v,49.87) for u,v in (
                   (-.16,1.07),(.16,1.07),(.16,1.604),(-.16,1.604))])
        for z in (49.787,53.505,57.118,60.793):
            hull.panel(s*10.04,bed+.487,z,.098,1.026,.11,'steel')
        hull.panel(s*10.04,bed+.994,55.29,.116,.106,11.109,'gold')
        hull.panel(s*10.04,bed+.474,55.29,.053,.051,11.109,'steel')
        hull.panel(s*12.55,bed+.994,60.793,5.094,.106,.116,'gold')
        hull.panel(s*12.55,bed+.489,60.793,.102,1.033,.11,'steel')
        for z in (50.8,59.52):
            x=s*7.859
            work.rod((x,bed-11.12,z),(x,bed+.119,z),.52,'piston',8)
            hull.rod((x,bed-.26,z),(x,bed+.038,z),.798,'iron',8,cap='red')
            work.panel(x,bed+7.035,z,1.025,.24,1.392,'iron','brass')

def epsilon_fittings(ship,h,w,g):
    # Split bogies under the ivory keel leave room for the lift.
    for s in SIDES:
        for x,z in ((11,-58),(12,46)):
            x*=s
            y=ship.underside(x,z)
            foot=x+s*5.34
            for off in (-2.41,2.41):
                g.deck(foot,.373,z+off,4.21,.746,4.56,'sole','steel',.27,.83)
            g.deck(foot,1.071,z,3.63,.736,7.15,'iron','white',.21,.87)
            g.rod((foot,.971,z),(x,y+1,z),.673,'piston',8)
            g.rod((foot-s*2.087,4.793,z),(x,y+1.279,z),1.047,'white',8,1.286)
            g.rod((foot-s*2.087,4.793,z),(foot-s*2.299,5.195,z),1.091,'red',8)
            g.rod((foot,1.26,z-2.674),(x+s*.941,y+.71,z-4.42),.421,'steel',6)
            g.rod((foot,1.26,z+2.674),(x+s*.941,y+.71,z+4.42),.421,'steel',6)
            g.rod((foot-1.557,1.648,z),(foot+1.557,1.648,z),.62,'iron',8,cap='piston',sealed=True)
    # The elevator carries a person or inspection trolley under the ship.
    # Lowering it exposes its guides, which slide into the keel at rest.
    _,y,z=ship.job['contact']
    w.deck(0,y-.144,z,6.25,.288,6.37,'red','walkway',.052)
    for s in SIDES:
        x=s*2.941
        w.panel(x,y+.019,z,.257,.084,6.24,'iron','rail')
        for off in (-2.621,2.621):
            w.rod((x,y,z+off),(x,y+6.144,z+off),.135,'piston',6)
            h.rod((x,y-.115,z+off),(x,y+6.21,z+off),.208,'steel',8,cap='iron')
            w.panel(.93*x,y+.083,z+off,.201,.19,.177,'signal')

def bastion_fittings(ship,h,w,g):
    # Low armour shoes spread the load across separate fore and aft plates.
    for s in SIDES:
        for x,z in ((8,-30),(11,27)):
            x*=s
            y=ship.underside(x,z)
            g.deck(x,.515,z,6.231,1.03,10.273,'sole','steel',.154,.94)
            for off in (-2.849,2.849):
                g.deck(x,1.509,z+off,4.914,.984,3.764,'steel','gold',.12,.827,False)
                g.rod((x,1.798,z+off),(x,y+1.57,z+off),1.173,'piston',8)
                g.rod((x,2.959,z+off),(x,y+1.57,z+off),1.602,'iron',8,1.837)
            g.panel(x+2.643*s,1.2,z,.467,.931,7.977,'gold','rail')
    x,y,z=ship.job['pivot']
    h.rod((x-2.237,y,z),(x+2.237,y,z),1.298,'iron',10,cap='gold')
    w.rod((x,y+.81,z),(x,y+1.393,z),1.118,'gold',8)
    for dy in (4.12,7.631):
        w.rod((x,y+dy,z),(x,y+dy+.194,z),.786,'steel',8,cap='gold')

def frontier_fittings(ship,h,w,g):
    x,y,z=ship.job['pivot']
    # Draw out the actual hot end. The four rails park inside the pod.
    for a in (.2,1.77,3.34,4.91):
        u,v=x+4.174*cos(a),y+4.174*sin(a)
        w.rod((u,v,z-5.796),(u,v,z+1.019),.219,'piston',6,sealed=False)
        h.rod((u,v,z-1.73),(u,v,z+2.789),.329,'violet',6,cap='steel')

def sounder_fittings(ship,h,w,g):
    # Independent cradles leave the space between pontoons open.
    for s in SIDES:
        for z in (-24,13):
            x=17.82*s
            y=ship.underside(x,z)
            g.deck(x,.307,z,5.612,.614,8.62,'sole','teal',.207,.87)
            for side in SIDES:
                a=x+1.661*side
                b=x+4.221*side
                hit=ship.underside(b,z)
                g.rod((a,.454,z),(b,hit+.65,z),.623,'teal',6,.834)
                g.rod((b,hit+.45,z-2.379),(b,hit+.45,z+2.379),.674,'white',6,sealed=True)
            g.rod((x,.548,z),(x,y+.398,z),.759,'piston',8)
    x,y,z=ship.job['pivot']
    h.rod((x,y-10.219,z),(x,y-8.871,z),1.444,'teal',8,1.212,'steel',False)
    w.rod((x,y-9.191,z),(x,y-8.647,z),1.351,'iron',8,cap='signal',sealed=False)
    # Distinct feed cage and receiver are attached to the dish.
    for a in (0,tau/3,2*tau/3):
        w.rod((x+8.767*cos(a),y+8.767*sin(a),z-2.83),(x,y,z-5.427),.117,'white',5,sealed=False)
    w.rod((x,y,z-5.176),(x,y,z-5.886),.49,'teal',8,.315,'signal')

def hearthline_fittings(ship,h,w,g):
    # Docking bumpers and a steel sill around the cargo lock. The aperture
    # takes a 19.34 m load and has its own seal below the two crew walks.
    for side in SIDES:
        h.panel(side*12.36,36.58,61.873,1.189,21.634,1.014,'iron')
    h.panel(0,47.039,61.881,25.748,1.25,1.133,'freight')
    h.panel(0,26.104,62.271,25.748,1.063,2.126,'steel','rail')
    # The original longitudinal belly cylinders can take a long freight skid.
    for s in SIDES:
        x=23.77*s
        for z in (-15,33):
            y=ship.underside(x,z)
            g.deck(x,.554,z,8.713,1.108,13.836,'sole','brass',.142,.9)
            g.deck(x,1.698,z,7.437,1.18,11.619,'iron','steel',.127,.831,False)
            for off in (-3.768,3.768):
                g.rod((x,2,z+off),(x,y+1.627,z+off),1.36,'piston',8)
                g.rod((x,3.472,z+off),(x,y+1.627,z+off),1.813,'red',8,2.027)
            g.panel(x+3.71*s,.982,z,.22,.341,8.279,'warm')

def lantern_fittings(ship,h,w,g):
    x,y,z=ship.job['pivot']
    h.rod((x-1.061,y,z),(x+1.061,y,z),.652,'brass',8,cap='emerald')

def patrol_fittings(ship,h,w,g):
    x,y,z=ship.job['pivot']
    w.rod((x,y,z+3.542),(x,y,z-.018),2.382,'black',10,2.46,sealed=False)

def fittings(ship,h,w,g):
    if ship.name=='crown':return
    {'epsilon':epsilon_fittings,'bastion':bastion_fittings,
     'frontier':frontier_fittings,'sounder':sounder_fittings,
     'hearthline':hearthline_fittings,'lantern':lantern_fittings,
     'patrol':patrol_fittings}[ship.name](ship,h,w,g)
