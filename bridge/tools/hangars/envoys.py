"""Blender 4.5 shipyard for the six native faction lines.

Input comes from envoys-source.mjs. The geometry here is a reduction of
the actual Yard sections used on the bridge. Points are in Three's axes
until a final change of basis for the editable Blender scene.
"""
from pathlib import Path
from math import pi, cos, sin, radians, dist, sqrt
from collections import defaultdict
import json
import sys

sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio, Part, xyz, C, Matrix, Vector, bpy, bmesh, S

LINES=('votive','meridian','needle','carapace','queen','relay')
CLEARANCE=(3.7,1.12,.84,1.26,5.82,.38)
# Atlas coordinates mirror the painter. Each row belongs to one design.
SKIN,SWEEP,INLAY,RADIANT,BEAD,PLAIN,WINDOW,COLOR=range(8)
CHARTS=[(4,4,699,251),(708,4,1467,251),(1476,4,1851,251),
        (1860,4,2043,75),(1860,85,2043,139),(1860,149,2043,251)]
GRAPHITE=(4,1540,699,1787)
STEEL=(708,1540,1211,1787)
GILLS=(1220,1540,1723,1787)
TURBINE=(1732,1540,2043,1787)
CANOPY=(4,1796,443,2043)
WELL=(452,1796,699,2043)
CARBON=(708,1796,955,2043)
YOKE=(964,1796,1211,2043)
BONE=(1220,1796,1467,2043)
SOLE=(1476,1796,1723,2043)
HIVE=(1732,1796,2043,2043)
DOOR=(5,2565,506,2810)
LOCK=(15,2572,245,2803)
DRIVES=((3,9),(),(3,10,15),(5,13),(5,13),(6,))
CONSOLE=(517,2565,1018,2810)
OPTIC=(1030,2566,1274,2809)
SEAL=(1286,2566,1530,2809)
PIPE=(1542,2566,2041,2809)
VENT=(5,2821,698,3066)
WHITE=(709,2821,1274,3066)
TAPE=(1285,2821,1594,3066)
BLACK,IRON,SLATE,IVORY,RUST,AMBER,ICE,RED=[
    (1608+112*(i%4),2824+128*(i//4),1704+112*(i%4),2935+128*(i//4)) for i in range(8)]


class Sheet(Part):
    """Quad-rich strips with explicit UV coordinates, one opaque material."""
    def __init__(self,line,suffix):
        super().__init__(line.studio,line.name+'-'+suffix,None,0,0)
        self.line=line
        self.charts={}
        self.info={}
        self.rounded=set()
        self.hinges=[]
        self.hinge_index={}

    def hinge(self,start,name,pivot=(0,0,0),axis=(1,0,0),angle=0,travel=(0,0,0)):
        tag=len(self.hinges)+1
        self.hinges.append(dict(name=name,id=tag,pivot=list(map(float,pivot)),axis=list(map(float,axis)),
                                radians=float(angle),travel=list(map(float,travel))))
        for i in range(start,len(self.verts)):self.hinge_index[i]=tag

    def face(self,indices,tile,uv=None):
        if uv is not None:self.charts[len(self.faces)]=dict(zip(indices,uv))
        self.faces.append(tuple(indices))
        self.tiles.append(tile)

    def polygon(self,tile,points):
        i=len(self.verts)
        self.verts.extend(points)
        self.face(range(i,i+len(points)),tile)

    def tube(self,c,p,q,r,t=None,n=10):
        # The landing struts enter a shoe or bearing at each end.
        buried=self.name.endswith('-gear')
        super().tube(c,p,q,r,t,min(n,6) if buried else n)
        if buried:
            del self.faces[-2:]
            del self.tiles[-2:]

    def build(self):
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata([xyz(v) for v in self.verts],[],self.faces)
        mesh.materials.append(self.studio.shader)
        mesh.update()
        assert not mesh.validate(),self.name
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        for e in bm.edges:
            e.smooth=e.verts[0].index in self.rounded or e.calc_face_angle(0)<radians(64)
        for f in bm.faces:f.smooth=True
        bm.to_mesh(mesh)
        bm.free()
        uv=mesh.uv_layers.new(name='Pressure skin')
        for f in mesh.polygons:
            tile=self.tiles[f.index]
            if tile in (WINDOW,COLOR):
                a=340*self.line.k+5
                b=2053+(tile-WINDOW)*256
                c,d=a+329,b+245
            elif isinstance(tile,int):
                a,b,c,d=CHARTS[tile]
                b+=256*self.line.k
                d+=256*self.line.k
            else:a,b,c,d=tile
            if tile==WINDOW:
                # The 256 px window strip has three independently lit
                # decks. Short intervals use just one band. Physical sill
                # and lintel heights stay level on a swept or canted bow.
                ys=[self.verts[j][1] for j in f.vertices]
                count=max(1,min(3,int((max(ys)-min(ys)+1.27)/3.27)))
                b=d-84*count
            chart=self.charts.get(f.index)
            if not chart:
                n=C.inverted() @ f.normal
                axes=[(2,1),(0,2),(0,1)][max(range(3),key=lambda i:abs(n[i]))]
                def unit(axis):
                    lo,hi=[fn(self.verts[j][axis] for j in f.vertices) for fn in (min,max)]
                    return {j:(self.verts[j][axis]-lo)/max(hi-lo,1e-8) for j in f.vertices}
                u,v=map(unit,axes)
                chart={j:(u[j],v[j]) for j in f.vertices}
            for loop,j in zip(f.loop_indices,f.vertices):
                u,v=chart[j]
                uv.data[loop].uv=((a+(c-a)*u)/2048,1-(d-(d-b)*v)/3072)
        if self.hinges:
            attribute=mesh.attributes.new('_hinge','FLOAT','POINT')
            for i,tag in self.hinge_index.items():attribute.data[i].value=tag
        # A Yard box is originally six independent faces. Join identical
        # positions, leaving split normals and UV seams at exposed corners.
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000009)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.normal_update()
        for e in bm.edges:
            if e.calc_face_angle(0)>radians(64):e.smooth=False
        bm.to_mesh(mesh)
        bm.free()
        obj=bpy.data.objects.new(self.name,mesh)
        for key,value in self.info.items():obj[key]=value
        if self.hinges:obj['parts']=self.hinges
        return obj


def reduce_section(rings,keep,minimum,wrap):
    """Keep original stations and minimise chord error across every rib.
    Douglas-Peucker applied to a whole bank of parallel polylines."""
    n=len(rings)
    if minimum>=n:return list(range(n))
    picked=set(keep)
    if not wrap:picked.update((0,n-1))
    while len(picked)<minimum:
        cols=sorted(picked)
        if wrap:cols.append(cols[0]+n)
        score,winner=-1,None
        for a,b in zip(cols,cols[1:]):
            for j in range(a+1,b):
                s=(j-a)/(b-a)
                err=0.
                for x,p,y in zip(rings[a%n],rings[j%n],rings[b%n]):
                    delta=sum((p[i]-(x[i]*(1-s)+y[i]*s))**2 for i in range(3))
                    err=max(err,delta)
                if err>score:score,winner=err,j%n
        if winner is None:break
        picked.add(winner)
    return sorted(picked)


class Ship:
    def __init__(self,studio,k,record):
        self.studio,self.k=studio,k
        self.name=LINES[k]
        self.data=record
        self.scale=record['scale']
        self.raise_y=record['height']/2+CLEARANCE[k]
        self.sections=[]
        self.parts={part:Sheet(self,part) for part in ('hull','work','gear','far')}
        if k>=2:self.parts['work2']=Sheet(self,'work2')

        for patch in record['patches']:
            layer=record['layers'][patch['layer']]
            off=patch['offset']*3
            p=layer['positions']
            grid=[]
            for i in range(patch['rows']):
                row=[]
                for j in range(patch['cols']):
                    row.append((p[off]*record['size'],p[off+1]*record['size']+self.raise_y,
                                p[off+2]*record['size']))
                    off+=3
                grid.append(row)
            self.sections.append((patch,grid))
        self.motions()
        self.fit=Refit(self)

    def pt(self,x,y,z):
        X,Y,Z=self.data['centre']
        return ((x-X)*self.scale,(y-Y)*self.scale+self.raise_y,(z-Z)*self.scale)

    def motions(self):
        def motion(job,pivot,contact,axis=(0,0,1),angle=0,travel=(0,0,0),sign=1):
            ob=self.parts['work' if sign==1 else 'work2']
            ob.info=dict(job=job,pivot=list(self.pt(*pivot)),contact=list(self.pt(*contact)),
                         axis=list(map(float,axis)),radians=float(angle),travel=list(map(float,travel)))
        if self.k==0:
            motion('purge',(0,6,-46),(0,13,-32),(1,0,0),-.42)
        if self.k==1:
            motion('align',(0,0,17),(0,-26.65,17),angle=1.72)
        for s in S:
            if self.k==2:
                motion('nozzle',(s*15,0,19),(s*15,0,19+2.3*.24),travel=(0,0,1.448),sign=s)
            if self.k==3:
                x=28+11*sin(.97*3)
                motion('molt',(s*9,0,20),(s*(x+7),4,-2),angle=s*.29,sign=s)
            if self.k==4:
                w=8+12*sin(5.5*.51)
                motion('brood',(s*11.3,4.9,43),
                       (s*w*sin(pi/10)**.82,2+w*.76*cos(pi/10)**.82,43),
                       angle=-s*1.18,sign=s)
            if self.k==5:
                x=s*(19+cos(1.86+(0 if s>0 else 2))*4)
                motion('boot',(x,0,-14),(x+s*4.8,0,-14),travel=(s*5.2,0,0),sign=s)

    def finish(self,t,o,layer):
        if t=='orbit':
            if layer=='light':return RADIANT
            return INLAY
        if layer=='glass':return CANOPY
        if layer=='light':return RADIANT if t!='box' else BEAD
        if t=='blade':return SWEEP
        if t=='wing':return GRAPHITE if layer=='metal' else SWEEP
        if t=='box':return SKIN if o%4==0 else SWEEP
        if t=='rod':
            if self.k==0 and o in (0,6):return INLAY
            if layer=='enamel':return BONE
            return STEEL if self.is_collar(t,o) else CARBON
        if self.k==0:
            if o==0:return GRAPHITE
            if o==11 or o%2==0:return INLAY
            return SKIN
        if self.k==1:
            return SKIN if o==0 else SWEEP if layer=='enamel' else INLAY
        if self.k==2:return SKIN if o==0 else INLAY
        if self.k in (3,4):
            if o==0:return GRAPHITE
            return INLAY if o>12 else SKIN
        return GRAPHITE

    def is_collar(self,t,o):
        return t=='rod' and o in DRIVES[self.k]

    def assigned(self,t,o,col):
        """Work nodes own only the selected parts of the original surface."""
        if self.k==0 and t=='hull' and o in (1,2) and (col<4 or col>=16):return 'work'
        if self.k==1 and t=='orbit' and o==1:return 'work'
        if self.k==2 and t=='rod':
            if o in (2,3,4,5):return 'work2'
            if o in (9,10,11,12):return 'work'
        if self.k==3:
            if (t=='blade' and o==3) or (t=='rod' and o==3):return 'work2'
            if (t=='blade' and o==7) or (t=='rod' and o==11):return 'work'
        if self.k==4 and t=='hull' and o in (11,12):
            if col<4:return 'work'
            if col>=16:return 'work2'
        if self.k==5 and t=='box':
            if o in (2,3):return 'work'
            if o in (22,23):return 'work2'
        return 'hull'

    def pilot_well(self,p,grid):
        """Replace two keel faces with a real well connected along their
        existing edges. The near shell remains continuous around the opening."""
        a,b=grid[1:3]
        edge=[a[8],a[10],a[12],b[12],b[10],b[8]]
        def frame(w,d,y):
            return [(w*u,y,-1.727+d*v) for u,v in [(1,-1),(0,-1),(-1,-1),(-1,1),(0,1),(1,1)]]
        # Two-leaf belly shutter pockets under the skins in front and aft.
        p.loft(lambda i,j:[SKIN,GRAPHITE,CONSOLE if i in (2,5) else CARBON][j],[
            edge,frame(1.21,1.143,4.189),frame(1.084,1.098,4.185),frame(1.071,1.004,6.429)],False)
        p.face(range(len(p.verts)-6,len(p.verts)),LOCK)

    def simplify(self,t,o,grid,far,light):
        rows,cols=len(grid),len(grid[0])
        if t=='box':return [0,1],[0,1]
        if t=='orbit':
            # Keep each cardinal point even on the distant rings.
            step=2 if far else 1
            profile=list(range(8)) if not far and o==0 and self.k==1 else [0,2,4,6]
            if not far and self.k==1 and o:
                return [i for i in range(40) if i%5!=3 and (o==1 or i%10!=2)],profile
            return list(range(0,40,step)),profile
        nr=rows
        nc=cols
        if t=='blade':
            nr=(7 if far else 13) if rows==21 else (5 if far else 8)
            nc=4 if far else 8
        if t=='hull':
            nc=min(cols,6 if far else 12)
            if self.k in (1,5) and cols==8:nc=8
            if self.k==4 and o>12:nc=4 if far else 8
        if t=='wing':nc=4 if far else 8
        if t=='rod':nc=4 if far else (8 if cols>10 else 6)
        if self.k==2 and t=='rod' and not far:nc=min(nc,6)
        if t=='rod' and self.k==5 and o<4:nc=4
        if light and t=='hull':nc=6 if far else 12
        keep={0,cols//2}
        if cols%4==0:keep.update((cols//4,cols*3//4))
        if (self.k==0 and o in (1,2) or self.k==4 and o in (11,12)) and t=='hull':
            keep.update((4,16))
            if self.k==4 and not far:keep.update((1,19))
        keep_rows={0,rows-1}
        # Preserve bent blade extrema in both LODs.
        if t=='blade':
            s=1 if grid[0][0][0]>0 else -1
            i,j=max(((i,j) for i in range(rows) for j in range(cols)),key=lambda q:s*grid[q[0]][q[1]][0])
            keep.add(j)
            keep_rows.add(i)
        R=reduce_section(grid,keep_rows,nr,False)
        J=reduce_section(list(zip(*grid)),keep,nc,True)
        return R,J


    def patch(self,p,grid,far):
        t,o,layer=[p[key] for key in ('type','ordinal','layer')]
        if t=='rod':
            for collar in DRIVES[self.k]:
                if collar-1<=o<=collar+2:
                    if o==collar-1:self.fit.thruster(o,grid,far)
                    return
        light=layer=='light'
        tile=self.finish(t,o,layer)
        grid=self.fit.section(t,o,grid,far)
        # On the matriarch the leading edge of the last scale is buried
        # inside the thorax. Cut a hinge line on that same surface so only
        # material outside the neighbouring scale opens.
        shorten=not far and self.k==4 and t=='hull' and o==11
        if shorten:
            seam=[tuple(.16*a+.84*b for a,b in zip(A,B)) for A,B in zip(*grid[:2])]
            grid=[grid[0],seam,*grid[1:]]
        if t=='box' and light:
            # Preserve the exposed face of each luminous strip. Its backing
            # is already provided by the equipment bank immediately behind it.
            centre=[sum(v[i] for row in grid for v in row)/4 for i in range(3)]
            axis=0 if self.k==0 or o//10 in (0,2) else 1
            if len({round(v[axis],6) for row in grid for v in row})!=1:return
            if self.k==5:
                radius=19+cos((o//2%5)*1.86+o//10)*4
                coord=centre[axis]-(self.raise_y if axis==1 else 0)
                if abs(coord)<(radius+4.59)*self.scale:return
                # Seat the thin strip just outside the original bank face.
                grid=[[tuple(a-((.283 if coord>0 else -.283)*self.scale if i==axis else 0)
                             for i,a in enumerate(v)) for v in row] for row in grid]
            elif abs(centre[axis])<14*self.scale:return
        rows,cols=self.simplify(t,o,grid,far,light)
        m,n=len(grid),p['cols']
        torus=t=='orbit'
        # The latter half of a claw or swept spar travels much farther
        # between stations. Unroll by physical length along the longer
        # edge, rather than magnifying the last band over its entire tip.
        arc=[0.]
        for a,b in zip(grid,grid[1:]):
            arc.append(arc[-1]+max(dist(u,v) for u,v in zip(a,b)))
        local=defaultdict(dict)
        def index(part,i,j):
            key=i,j
            cache=local[part]
            if key not in cache:
                target=self.parts[part]
                cache[key]=len(target.verts)
                target.verts.append(grid[i][j])
            return cache[key]
        def ring(part,i,js):
            return [index(part,i,j) for j in js]
        def segment(j):
            return 'far' if far else self.assigned(t,o,j)
        for r,i in enumerate(rows if torus else rows[:-1]):
            k=rows[(r+1)%len(rows)]
            for q,j in enumerate(cols if p['closed'] else cols[:-1]):
                b=cols[(q+1)%len(cols)]
                part='hull' if shorten and i==0 else segment(j)
                sheet=self.parts[part]
                if self.k==2 and not far and t=='hull' and o==0 and i==1 and 8<=j<12:
                    if j==8:self.pilot_well(sheet,grid)
                    continue
                if self.k==2 and not far and t=='hull' and o==1 and 5<=j<15:
                    # Leave only the outer glass. The buried half would cut
                    # across the standing pilot at full lift extension.
                    continue
                face=[index(part,i,j),index(part,k,j),index(part,k,b),index(part,i,b)]
                chart=tile
                if t=='box':
                    sheet.face(face,self.fit.cassette(o,grid,tile))
                    continue
                # Keep a continuous chart from root to tip on every blade.
                # Place the circumferential seam on the keel. Both flanks
                # get the full vertical resolution of the painted chart.
                u0,u1=i/(m-1),(k or m-1)/(m-1)
                if t in ('blade','wing','hull') and arc[-1]>0:
                    u0,u1=arc[i]/arc[-1],arc[k]/arc[-1]
                v0,v1=[1-abs(2*c/n-1) for c in (j,b)]
                if shorten:
                    stops=[0,.42,.5,1]
                    u0,u1=stops[i],stops[k]
                if torus:
                    # Use ten inset panels per loop, aligned at the aft rim.
                    u0=(r%4)/4
                    u1=u0+.25
                    if far:u0,u1=(r%2)/2,(r%2+1)/2
                    if light and r%8==0:chart=BEAD
                if t=='rod' and not light and layer=='metal' and not self.is_collar(t,o):
                    if self.k==0 and o in (0,6):chart=INLAY
                    elif self.k==5 and o<4:chart=STEEL
                    elif q%2:chart=CARBON
                    else:chart=GRAPHITE
                override=self.fit.panel(t,o,i,j)
                if override is not None:
                    chart=override
                    u0,v0,u1,v1=0,0,1,1
                    # Narrow swept edges get a material strip, not an
                    # entire emblem pinched into a long, narrow triangle.
                    span=dist(grid[i][j],grid[k][j])
                    width=dist(grid[i][j],grid[i][b])
                    if override==COLOR and span>width*3.3:
                        chart=INLAY if self.k not in (2,3) else SWEEP
                        v0,v1=.29,.71
                sheet.face(face,chart,[(u0,v0),(u1,v0),(u1,v1),(u0,v1)])
        if torus:
            for part,verts in local.items():self.parts[part].rounded.update(verts.values())
        if not p['capped']:return
        split=not far and len(local)>1
        for end,i in enumerate((0,m-1)):
            target=segment(0)
            # Interior rod caps hidden inside the body or the next collar
            # contribute no projected surface. Retain the final lip.
            if t=='rod' and end==0 and self.k!=5:continue
            if t=='rod' and far and not end:continue
            if t=='blade' and end==0:continue
            cap=tile if light else TURBINE if self.is_collar(t,o) else tile
            if end and t=='blade':cap=OPTIC
            if end and t=='hull' and self.k==1:cap=TURBINE if o else OPTIC
            if t=='hull' and self.k in (0,3,4) and o>0 and layer=='enamel' and o<11+(self.k==4):
                cap=PLAIN
            if shorten and end==0:
                self.parts['hull'].face(ring('hull',i,cols),cap)
                continue
            if not split:
                self.parts[target].face(ring(target,i,cols),cap)
                continue
            lower=[q for q in cols if 4<=q<=16]
            left=[q for q in cols if q>=16]+[0]
            right=[q for q in cols if q<=4]
            self.parts['hull'].face(ring('hull',i,lower),cap)
            if self.k==0:
                self.parts['work'].face(ring('work',i,left+right[1:]),cap)
            else:
                mid=tuple((a+b)*.5 for a,b in zip(grid[i][4],grid[i][16]))
                for part,js in [('work',right),('work2',left)]:
                    sheet=self.parts[part]
                    centre=len(sheet.verts)
                    sheet.verts.append(mid)
                    sheet.face(ring(part,i,js)+[centre],cap)
        if split and not light:
            # Returned edges at the moving shell cuts read as an actual
            # pressure skin when the plates open on the ground.
            for j in ([4,16] if self.k==0 else [0,4,16]):
                names=['work','work2'] if j==0 else [segment(j if j==16 else j-1)]
                for part in names:
                    sheet=self.parts[part]
                    edge=[]
                    for i in rows[1 if shorten else 0:]:
                        k=index(part,i,j)
                        x,y,z=grid[i][j]
                        cy=(grid[i][0][1]+grid[i][n//2][1])*.5
                        edge.append([k,len(sheet.verts)])
                        sheet.verts.append((x*.947,cy+(y-cy)*.947,z))
                    for a,b in zip(edge,edge[1:]):
                        sheet.face(a+b[::-1],WELL)

    def surface(self):
        for patch,grid in self.sections:
            self.patch(patch,grid,False)
            self.patch(patch,grid,True)

    def services(self):
        hull=self.parts['hull']
        pt=self.pt
        u=self.scale
        if self.k==0:
            # Rising fore scale. Heat exchanger panels sit on the ridge of
            # the original iron keel. Only visible during a pressure purge.
            hull.loft(lambda i,j:WELL if i==0 else CARBON,[
                [pt(-w,y,z),pt(w,y,z),pt(w,y-1.4,z),pt(-w,y-1.4,z)]
                for z,w,y in [(-42,2.31,5.77),(-33.08,5.03,8.027)]])
            member=self.parts['work']
            member.tube(INLAY,pt(-2.621,6,-46),pt(2.621,6,-46),.511,.511,8)
            ports=[]
            for s in S:
                # The pressure relief valve is flanked by paired bronze
                # spray receivers, moving with its heat exchanger.
                def receiver(h,r):
                    return [pt(s*4.491+r*cos(j*pi/4),h,-33.416+r*sin(j*pi/4)) for j in range(8)]
                member.loft(lambda i,j:[GRAPHITE,INLAY,IRON,CARBON][j],
                            [receiver(10.833,1.894),receiver(13.11,1.63),receiver(13.47,1.491),
                             receiver(13.47,1.126),receiver(12.972,.87)],False)
                member.face(range(len(member.verts)-8,len(member.verts)),TURBINE)
                ports.extend(pt(s*4.491,12.972,-33.416))
            member.info['ports']=ports
            for s in S:
                hull.tube(CARBON,pt(s*2.289,3.478,-45.875),pt(s*2.289,6.01,-46),.648,.64,7)
                hull.tube(INLAY,pt(s*2.24,5.749,-42.21),pt(s*5,8.027,-32.78),.157,.321,6)
                hull.tube(RADIANT,pt(s*1.489,5.972,-41.16),pt(s*3.74,7.998,-33.23),.139,.19,6)
        if self.k==1:
            # Index marks orbit with the bright ring and make its axially
            # symmetric movement visible straight along the flight axis.
            member=self.parts['work']
            for i in (0,7,19,31):
                a=i*pi/20
                x,y,z=25.84*sin(a),25.84*cos(a),17+8*sin(a)
                member.tube(INLAY,pt(x,y,z-.85),pt(x,y,z+.89),.829,.78,6)
        if self.k==2:
            # Axial, telescoping diffuser slides. The original barrels move
            # aft off the darker, stationary inner tube.
            for s in S:
                hull.tube(GILLS,pt(15*s,0,14.43),pt(s*15,0,19.28),u*2.269,u*2.112,8)
                hull.tube(STEEL,pt(15*s,0,18.129),pt(s*15,0,18.594),u*2.201,u*2.203,8)
                # Trim rings are backed on both sides by the continuous barrel.
                del hull.faces[-2:],hull.tiles[-2:]
                hull.tube(RADIANT,pt(15*s,0,17.375),pt(s*15,0,17.711),u*2.222,u*2.217,8)
                del hull.faces[-2:],hull.tiles[-2:]
                member=self.parts['work' if s>0 else 'work2']
                member.tube(CARBON,pt(15*s,0,14.41),pt(s*15,0,14.531),u*2.711,u*2.65,8)
        if self.k==3:
            # Articulated rear claws swivel at the original blade roots.
            for s in S:
                hull.tube(CARBON,pt(s*9,0,17),pt(s*9,0,22),u*3.33,u*3.13,9)
                hull.tube(INLAY,pt(s*9,0,21.7),pt(s*9,0,22.21),u*2.873,u*2.81,9)
                member=self.parts['work' if s>0 else 'work2']
                member.tube(OPTIC,pt(s*9,0,22.12),pt(s*9,0,22.44),u*1.675,u*1.514,8)
        if self.k==4:
            # Incubation cells follow the taper of the caudal thorax. The
            # sloped tray and the original hull hide them when sealed.
            hull.loft(lambda i,j:GILLS if i==0 else CARBON,[
                [pt(-w,y,z),pt(w,y,z),pt(w,y-1.27,z),pt(-w,y-1.27,z)]
                for z,w,y in [(41.25,4.218,9.49),(43.98,5.392,9.278),(46.93,4.965,6.717)]])
            for s in S:
                a=s*11.3
                hull.tube(CARBON,pt(a,4.9,41.57),pt(a,4.9,45.136),u*.593,u*.632,7)
                hull.tube(PLAIN,pt(s*4,9.51,41.31),pt(s*5.438,9.364,44.072),u*.263,u*.383,6)
                hull.tube(PLAIN,pt(s*5.438,9.364,44.072),pt(s*4.88,6.803,46.994),u*.384,u*.248,6)
                member=self.parts['work' if s>0 else 'work2']
                member.tube(INLAY,pt(a,4.9,42.572),pt(a,4.9,43.338),u*.749,u*.749,8)
            cells=[]
            for z,h in [(42.98,9.348),(45.89,7.57)]:
                for x in (-3.51,-1.17,1.17,3.51):
                    a,b,c=pt(x,h,z)
                    cells.extend((a,b+.639*u,c))
                    hull.lathe(lambda i,j:RADIANT if j==-2 else HIVE if j==1 else PLAIN,
                               a,b,c,[(-.641*u,1.095*u),(.279*u,.985*u),(.639*u,.644*u)],'y',5)
            hull.info['nursery']=cells
        if self.k==5:
            # Radial transfer rails remain inside the forty original boxes
            # until the port and starboard diagnostic cassettes come out.
            for s in S:
                for y in (-6.92,6.92):
                    hull.tube(GILLS,pt(s*11,y,-14),pt(s*20,y,-14),1.18,.985,6)
                hull.tube(BEAD,pt(s*13,0,-14),pt(s*19.52,0,-14),1.744,1.495,8)


    def interfaces(self,bvh):
        """Connections dictated by the hull and its occupants, in metres."""
        gear,p=self.parts['gear'],self.parts['hull']
        k=self.k
        if k==0:
            # One strung maintenance ladder up to the existing starboard
            # cheek door. The port-side bay is served by an orbital gangway.
            x,z,deck=17.024,3.985,9.716
            self.access=[x,z,1,0,12.641,deck,2.863,1.732]
            gear.loft(lambda i,j:SOLE if j<0 else TAPE if i==1 else INLAY,
                [[(a,y,b) for a,b in [(16.4,.747),(w,1.407),(w,6.683),(16.4,7.104)]]
                 for w,y in [(18.397,9.346),(18.823,deck)]])
            for zz in [1.992,6.38]:
                gear.tube(CARBON,(15.91,8.922,zz),(18.694,9.629,zz),.183,.176,5)
            for sign in S:
                zz=5.302+sign*.496
                gear.tube(INLAY,(20.102,.079,zz),(18.695,deck+.954,zz),.135,.086,5)
            for j in range(29):
                y=.312+.331*j
                a=20.102-1.407*(y-.079)/(deck+.875)
                t=IVORY if j%4==0 else STEEL
                gear.polygon(t,[(a-.07,y,4.821),(a-.07,y,5.781),(a+.077,y,5.781),(a+.077,y,4.821)])
                gear.polygon(t,[(a+.077,y,4.821),(a+.077,y,5.781),(a+.077,y-.094,5.781),(a+.077,y-.094,4.821)])
            gear.tube(AMBER,(18.827,deck+.01,1.488),(18.827,deck+1.04,1.488),.078,.099,5)
            gear.tube(INLAY,(18.827,deck+.967,1.488),(18.827,deck+.967,4.864),.075,.075,5)
        if k==1:
            # Gangway mating face on the nave. The tapered load cone is
            # stationary, clear of both inclined gyroscopes and the floor.
            x,y,z=5.197,27.165,-9.726
            self.access=[x,z,1,0,y+1.67,y-1.67,1.534,0]
            def rim(a,r):
                return [(a,y+r*cos(i*pi/5),z+r*sin(i*pi/5)) for i in range(10)]
            p.loft(lambda i,j:[WHITE,INLAY,STEEL,INLAY,BEAD][j],[
                rim(.772,1.946),rim(4.455,2.174),rim(4.837,1.915),
                rim(x,2.02),rim(x,1.786),rim(x-.329,1.618)],False)
            p.face(range(len(p.verts)-10,len(p.verts)),SEAL)
        if k==2:
            # The only drop-lift. The curved bow and aft spars fold
            # lengthwise, leaving the centreline clear for this pilot.
            x,z=0,-1.727
            high=4.54512357711792
            self.access=[x,z,1,0,2.597,high,.834,1.024]
            def column(y,a,b,dx=0,dz=0):
                return [(x+dz+v*b,y,z-dx-u*a) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))]
            def fork(q,h0,h1,v,b,t,a,c,style):
                gear.loft(style,[column(h0,a,c,q,v),column(h1,a*.76,c*.78,b,t)],False)
            def skin(seq,colors,base=SOLE,cap=STEEL):
                gear.loft(lambda i,j:base if j==-1 else cap if j==-2 else colors[j],seq)
            start=len(gear.verts)
            skin([column(0,.937,1.069),column(.214,.896,.985)],[INLAY],SOLE,TAPE)
            skin([column(.083,.774,.218,0,-.813),column(1.378,.741,.244,0,-.787),
                  column(1.753,.686,.208,0,-.83)],[SKIN,CONSOLE],IRON,CARBON)
            for s in S:
                fork(s*.873,.106,1.172,.817,s*.899,-.646,.072,.098,PLAIN)
            gear.hinge(start,'lift-car',travel=(0,high-.196,0))
            for j in range(3):
                start=len(gear.verts)
                h=high/3
                for s in S:
                    seal=len(gear.verts)
                    fork(s*.915,j*h+.091,(j+1)*h+.378,-.74,s*.915,-.74,
                         .103+.028*j,.131+.037*j,STEEL if j!=1 else CARBON)
                    if j:gear.face(range(seal,seal+4),INLAY)
                gear.hinge(start,'lift-sleeve-'+str(j),travel=(0,high-.33-j*h,0))
            # The fixed manifold seats both telescoping guide rails in the
            # underside of the new well. Its lip carries the shutter track.
            for sign in S:
                gear.loft(STEEL,[column(4.059,.171,.261,sign*.975,-.82),
                                 column(4.265,.191,.298,sign*.975,-.82)],False)
            for sign in S:
                start=len(gear.verts)
                skin([column(4.116,.537,.778,.539*sign,.293),column(4.202,.537,.81,.539*sign,.297)],
                     [INLAY],TAPE,PLAIN)
                gear.hinge(start,'lift-shutter-'+('fore' if sign>0 else 'aft'),
                           travel=(0,0,-sign*1.143))
                gear.hinges[-1].update(start=.013,end=.362)
            self.parts['far'].loft(lambda i,j:PLAIN if j<0 else GRAPHITE if i%2 else INLAY,
                                  [column(0,.903,.873),column(high+.18,.867,.881)])
        if k==3:
            # A low pair of mandibles hinge down from the ventral shell
            # between the front and aft leg pairs. Climbing spurs follow
            # each hooked edge, leaving the middle open to six legs.
            self.access=[0,.923,0,-1,2.235,2.639,1.701,1.154]
            def cross(y,w,d):
                return [(u*w,y,.974+v*d) for u,v in ((-.67,-1),(.67,-1),(1,0),(.718,1),(-.718,1),(-1,0))]
            p.loft(lambda i,j:HIVE if j==-1 else GRAPHITE if j<0 else [INLAY,SKIN][j],
                   [cross(2.235,1.91,1.16),cross(2.342,2.153,1.377),cross(3.297,2.411,1.033)])
            for s in S:
                start=len(gear.verts)
                pivot=(s*1.884,2.331,-.19)
                gear.tube(STEEL,(s*1.286,2.34,-.19),(s*2.178,2.34,-.19),.199,.233,6)
                rings=[[(s*(a+u*w),y,z+v*d) for u,v in [(-1,-1),(-1,1),(1,.714),(1,-.782)]]
                       for a,y,z,w,d in [(1.838,2.48,-.19,.377,.261),(2.154,1.36,.118,.479,.261),
                                          (2.117,.727,.612,.381,.342),(1.747,.321,.929,.175,.221)]]
                gear.loft(lambda i,j:BEAD if j==-2 else [GILLS,SKIN,SWEEP,INLAY][i],rings)
                for y,z in [(1.77,.003),(1.364,.136),(.942,.48),(.637,.704)]:
                    gear.tube(INLAY,(s*1.462,y,z),(s*1.973,y,z),.059,.083,4)
                gear.hinge(start,'mandible-'+('R' if s>0 else 'L'),pivot,(1,0,0),-1.039)
        if k==4:
            # The dorsal cells are the physical transfer point. Access
            # depends on the articulated nursery covers, never the belly.
            x,y,z=p.info['nursery'][18:21]
            self.access=[x,z,0,1,y,y,0,0]
        if k==5:
            # Blind digital umbilicals. No opening or crew vestibule.
            for s in S:
                item=self.parts['work' if s==1 else 'work2']
                x,y,z=item.info['contact']
                def port(d,r):
                    return [(x+s*d,y+r*cos(i*pi/4),z+r*sin(i*pi/4)) for i in range(8)]
                item.loft(lambda i,j:[CARBON,BEAD,GRAPHITE][j],
                          [port(-.415,2.115),port(.307,1.982),
                           port(.319,1.755),port(.023,1.731)],False)
                item.face(range(len(item.verts)-8,len(item.verts)),OPTIC)
                item.info['contact']=[x+s*.023,y,z]
                if s==1:self.access=[x+s*.023,z,1,0,y,y,0,0]

    def landing(self):
        """Measure the tyre-to-keel span on each of the six actual meshes.
        Feet, heel plates and dampers are removable for later flight use."""
        from mathutils.bvhtree import BVHTree
        gear,far,hull=[self.parts[a] for a in ('gear','far','hull')]
        bvh=BVHTree.FromPolygons(hull.verts,hull.faces)
        self.interfaces(bvh)
        def socket(x,z):
            x,_,z=self.pt(x,0,z)
            p,_,_,_=bvh.ray_cast(Vector((x,0,z)),Vector((0,1,0)))
            assert p is not None,(self.name,x,z)
            return x,p.y,z
        def foot(p,x,z,w,d,h,tile,scale=.75):
            # A broad flat pad with the exposed crown swept back slightly.
            p.loft(lambda i,j:SOLE if j==-1 else tile,
                   [[(x+a*w*f,y,z+b*d*f+drift) for a,b in [(-1,-1),(-1,1),(1,1),(1,-1)]]
                    for y,f,drift in [(0,1,0),(h,scale,d*.11)]])
        def shadow(x,z,w,d,top):
            # The underslung shock has a load spreader seated in the
            # actual belly, in addition to the pad which bears on the deck.
            a,b,c=top
            width=min(2.81,w*.861+.338)
            gear.tube(lambda i,j:INLAY if i%2 else IRON,
                      (a,b-min(.362,b*.21),c),(a,b+.412,c),width*.726,width,4)
            far.loft(CARBON,[[(x-w,0,z-.9*d),(x+w,0,z-.9*d),(x,0,z+d)],
                             [(top[0]-w*.49,top[1]+.29,top[2]-.33*d),
                              (top[0]+w*.49,top[1]+.29,top[2]-.33*d),
                              (top[0],top[1]+.29,top[2]+.4*d)]])
        for s in S:
            if self.k==0:
                # Talon runners nest between the central blade and scythes.
                for ax,az,rake in [(5,-17,-1.91),(31,4,2.96),(6,30,1.69)]:
                    a,b,c=top=socket(s*ax,az)
                    x=a+s*rake
                    z=c-1.94
                    foot(gear,x,z,2.39,4.649,1.187,INLAY)
                    # The box web shares both axes of the inclined strut.
                    gear.loft(lambda i,j:GILLS if i in (1,3) else CARBON,
                              [[(X+v*w,y,Z+u*d) for v,u in [(-1,-1),(1,-1),(1,1),(-1,1)]]
                               for X,y,Z,w,d in [(x,.961,z+.928,1.511,2.13),
                                                  (x*.76+a*.24,1.914,z+.939,1.429,1.612),
                                                  (a,b+.498,c+.429,1.072,1.558)]],False)
                    gear.tube(SKIN,(x,1.13,z-1.963),(a,b+.714,c-.617),.781,1.073,6)
                    shadow(x,z,2.03,4.38,top)
            if self.k==1:
                # Pairs of ceremonial gold cradles bear directly on two
                # petals and the lowest points of the aft meridian.
                for ax,az in [(9.857,-13),(13.88,17+s*13.88/33.1*8)]:
                    a,b,c=top=socket(s*ax,az)
                    x=a+s*(3.78 if az<0 else 1.471)
                    z=c-.843
                    foot(gear,x,z,2.126,3.506,.831,INLAY)
                    gear.tube(INLAY,(x,.649,z),(a,b+.562,c),1.606,.728,8)
                    gear.tube(SWEEP,(x,.662,z-2.14),(a,b+.13,c-.688),.657,.761,6)
                    gear.tube(RADIANT,(x,.841,z+.781),(a,b+.139,c+.526),.184,.294,5)
                    shadow(x,z,1.878,3.091,top)
            if self.k==2:
                # Lightweight angled main shocks and a fork at the bow.
                for ax,az,dz in [(27.533,17.35,.947),(0,-20.75,-.703)]:
                    if az<0 and s<0:continue
                    start=len(gear.verts)
                    a,b,c=top=socket(s*ax,az)
                    x=a+s*.804 if az>0 else 0
                    z=c+dz
                    foot(gear,x,z,.457 if az>0 else .59,.698 if az>0 else .612,.287,SKIN)
                    gear.tube(CARBON,(x,.201,z),(a,b+.169,c),.201,.242,6)
                    gear.tube(INLAY,(x,.207,z),(x*.59+a*.41,.137+.41*b,z*.59+c*.41),.26,.292,6)
                    gear.tube(STEEL,(x,.243,z-.427),(a,b+.08,c),.094,.116,6)
                    if az>0:
                        gear.hinge(start,'shock-'+('R' if s>0 else 'L'),top,(-.8,0,.6*s),radians(51.6))
                    else:gear.hinge(start,'shock-nose',top,(1,0,0),radians(85.1))
                    shadow(x,z,.314,.845,top)
            if self.k in (3,4):
                # Hinged, insect-like tarsi below the arm roots. The
                # matriarch carries three armoured pairs under its belly.
                queen=self.k==4
                for ax,az in ([(8,-17),(12,5),(9,31)] if queen else [(8,-16),(11,16)]):
                    a,b,c=top=socket(s*ax,az)
                    u=self.scale
                    x=a+s*u*(6 if queen else 8)
                    z=c-3.743*u
                    knee=(a+s*8.634*u,b*.716,c+.929*u)
                    start=len(gear.verts)
                    gear.tube(SKIN,(a,b+u,c),knee,1.95*u,1.283*u,6)
                    if not queen:
                        # A paired motion in the same skin. The knee follows
                        # the short chord of the upper arm. Its bearing radius
                        # covers the under-13 cm difference from the arc.
                        angle=radians(22 if az<0 else 27)*s
                        axis=(0,0,1)
                        delta=Vector(knee)-Vector(top)
                        travel=Matrix.Rotation(angle,3,'Z') @ delta-delta
                        suffix=('-fore-' if az<0 else '-aft-')+('R' if s>0 else 'L')
                        gear.hinge(start,'coxa'+suffix,top,axis,angle)
                        start=len(gear.verts)
                    foot(gear,x,z,(2.287 if queen else 1.826)*u,(3.867 if queen else 3.31)*u,.887*u,SWEEP)
                    gear.tube(GRAPHITE,knee,(x,.773*u,z),1.212*u,.718*u,6)
                    gear.tube(RADIANT,knee,(knee[0],knee[1]-.472*u,knee[2]-.438*u),
                              1.359*u,1.399*u,6)
                    if queen:
                        gear.tube(INLAY,(x,.679*u,z+.896*u),(a,b+.017,c),.783*u,.992*u,6)
                        # Deltoid load webs transmit the nursery load to the
                        # aft half of each runner, behind the shiny ram.
                        gear.loft(lambda i,j:WHITE if j==0 else GILLS,[
                            [(X+t*w,H,Z+v*r) for t,v in [(-1,-1),(-1,1),(1,1),(1,-1)]]
                            for X,H,Z,w,r in [(x,.566*u,z+1.47*u,1.128*u,1.241*u),
                                               (knee[0]-.411*s*u,knee[1],knee[2],1.493*u,1.248*u),
                                               (a,b+.66*u,c,1.816*u,1.337*u)]],False)
                    else:
                        gear.tube(INLAY,(knee[0]-s*.6*u,knee[1],knee[2]),
                                  (knee[0]+s*1.621*u,knee[1],knee[2]),1.273*u,.87*u,7)
                        gear.tube(IRON,(x,.721*u,z-1.64*u),knee,.467*u,.636*u,5)
                        gear.hinge(start,'tarsus'+suffix,knee,axis,-s*radians(105),travel)
                    shadow(x,z,1.681*u,3.18*u,top)
            if self.k==5:
                # Grounding shoes directly under the lower cassette bank.
                for az in (-28,28):
                    a,b,c=top=socket(s*8,az)
                    x=a*1.678
                    foot(gear,x,c,3.32,4.421,1.936,GRAPHITE)
                    inner=socket(s*3.74,az)
                    gear.tube(PIPE,(x,1.629,c),(inner[0],inner[1]+.64,inner[2]),1.542,1.436,4)
                    gear.loft(lambda i,j:GILLS if i in (0,2) else SWEEP,[
                        [(X+q*w,y,c+r*w) for q,r in [(-1,-1),(-1,1),(1,1),(1,-1)]]
                        for X,w,y in [(x,1.78,1.631),(a,2.159,b+.716)]])
                    shadow(x,c,3.32,4.42,top)


def preview_gear(obj):
    """The in-game transform groups stay editable in one mesh. Absolute
    keys reproduce the actual sweep for inspection in the Blender timeline.
    Drop the sampled shapes before glTF export, which uses rigid weights."""
    obj.shape_key_add(name='Deck',from_mix=False)
    sk=obj.data.shape_keys
    sk.use_relative=False
    hinges=obj.data.attributes['_hinge']
    for step in range(1,9):
        u=step/8
        transforms=[Matrix.Identity(4)]
        for part in obj['parts']:
            pivot=Vector(xyz(part['pivot']))
            a,b=part.get('start',0),part.get('end',1)
            f=max(0,min(1,(u-a)/(b-a)))
            rotation=Matrix.Rotation(part['radians']*f,4,Vector(xyz(part['axis'])))
            rotation.translation=pivot-rotation@pivot+f*Vector(xyz(part['travel']))
            transforms.append(rotation)
        key=obj.shape_key_add(name='Retraction '+str(step),from_mix=False)
        key.interpolation='KEY_LINEAR'
        for vertex,tag in zip(key.data,hinges.data):
            vertex.co=transforms[int(tag.value)]@vertex.co
    for t,v in ((191,0),(239,key.frame),(259,key.frame),(307,0)):
        sk.eval_time=v
        sk.keyframe_insert(data_path='eval_time',frame=t)


def place(scene,parent,obj,info):
    parent.objects.link(obj)
    if 'pivot' not in info:return
    pivot=Vector(info['pivot'])
    axis=Vector(info['axis'])
    # Sample the circular motion in Blender without duplicating mesh data
    # or baking the display transform into the neutral glTF components.
    for frame in list(range(1,74,3))+list(range(119,192,3)):
        t=(frame-1)/72 if frame<=73 else (191-frame)/72
        u=t*t*(3-2*t)
        a=u*info['radians']
        R=Matrix.Rotation(a,4,axis)
        obloc=xyz(pivot-R@pivot+u*Vector(info['travel']))
        obj.location=obloc
        obj.rotation_euler=(C@R@C.inverted()).to_euler()
        obj.keyframe_insert(data_path='location',frame=frame)
        obj.keyframe_insert(data_path='rotation_euler',frame=frame)


def contact_shadows(ship,parts):
    """Bake local occlusion into vertex colour. The atlas remains shared
    across instruments and repeatable panels, even in differently lit bays.
    Keep opened cells unshadowed by the two removable cover plates."""
    from mathutils.bvhtree import BVHTree
    pos=[];faces=[]
    for obj in parts:
        if obj.name.endswith(('hull','gear')):
            off=len(pos)
            pos.extend(v.co for v in obj.data.vertices)
            faces.extend([off+i for i in face.vertices] for face in obj.data.polygons)
    tree=BVHTree.FromPolygons(pos,faces)
    horizon=min(7.1,max(2.417,ship.data['size']*.096))
    rays=[]
    for j in range(16):
        angle=2.39996323*j
        z=sqrt((j+.5)/16)
        r=sqrt(1-z*z)
        rays.append(Vector((r*cos(angle),r*sin(angle),z)))
    pole=Vector((0,0,1))
    for obj in parts:
        mesh=obj.data
        channel=mesh.color_attributes.new(name='Recess',type='BYTE_COLOR',domain='POINT')
        for vertex,ink in zip(mesh.vertices,channel.data):
            normal=vertex.normal
            if normal.length<.001:
                ink.color=(.84,.84,.84,1)
                continue
            q=pole.rotation_difference(normal)
            start=vertex.co+normal*.027
            occlusion=0.
            for ray in rays:
                _,_,_,d=tree.ray_cast(start,q@ray,horizon)
                if d is not None:occlusion+=1-d/horizon
            k=occlusion/len(rays)
            ink.color=(1-.71*k,1-.683*k,1-.597*k,1)
        mesh.color_attributes.active_color_index=0

def assemble(studio,source):
    scene=studio.scene
    scene.frame_start,scene.frame_end=1,307
    for f,label in [(1,'Landed'),(73,'Service'),(191,'Secured'),(239,'Stowed'),(307,'Gear deployed')]:
        scene.timeline_markers.new(label,frame=f)
    scene.render.fps=24
    scene.timeline_markers.new('Cradled',frame=1)
    scene.timeline_markers.new('Service',frame=73)
    scene.timeline_markers.new('Secure',frame=119)
    far=bpy.data.collections.new('Distant silhouettes')
    scene.collection.children.link(far)
    parts=[]
    for i,name in enumerate(LINES):
        ship=Ship(studio,i,source[name])
        ship.surface()
        ship.services()
        ship.fit.build()
        ship.landing()
        layer=bpy.data.collections.new(name.title())
        scene.collection.children.link(layer)
        root=bpy.data.objects.new(name.title()+' berth',None)
        layer.objects.link(root)
        root.empty_display_size=1.5
        root.location=xyz([(-87,0,-78),(11,0,-78),(82,0,-78),(-90,0,11),
                           (127,0,85),(-27,0,23)][i])
        costs={}
        built=[]
        for suffix,section in ship.parts.items():
            obj=section.build()
            place(scene,far if suffix=='far' else layer,obj,section.info)
            if suffix=='gear':obj['access']=ship.access
            if section.hinges:preview_gear(obj)
            obj.parent=root
            parts.append(obj)
            built.append(obj)
            costs[suffix]=sum(len(f.vertices)-2 for f in obj.data.polygons)
        contact_shadows(ship,built)
        print(name,costs,'near',sum(costs.values())-costs['far'],'original',source[name]['triangles'])
    far.hide_viewport=far.hide_render=True
    scene.frame_set(1)
    bpy.context.view_layer.update()
    return parts,far


def lighting(studio):
    scene=studio.scene
    scene.world=bpy.data.worlds.new('Hangar')
    scene.world.color=(.196,.228,.264)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.engine='CYCLES'
    scene.cycles.samples=10
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=2
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.render.resolution_x,scene.render.resolution_y=1500,980
    scene.render.resolution_percentage=100
    scene.render.filepath='//faction-'
    rig=bpy.data.collections.new('Inspection lights')
    scene.collection.children.link(rig)
    def position(o,at,target=(42,20,17)):
        rig.objects.link(o)
        o.location=xyz(at)
        o.rotation_euler=(xyz(target)-o.location).to_track_quat('-Z','Y').to_euler()
        return o
    scene.camera=position(bpy.data.objects.new('Dry dock',bpy.data.cameras.new('Dry dock')),
                          (-121,422,-361))
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=496
    for j,(eye,power,width,col) in enumerate([((117,319,-206),3100000,191,(1,.86,.765)),
                                              ((-210,160,-77),1540000,133,(.635,.797,1.)),
                                              ((-77,271,313),3120000,212,(.734,.879,1.))]):
        lamp=bpy.data.lights.new('Work light '+str(j),'AREA')
        lamp.energy=power
        lamp.size=width
        lamp.color=col
        lamp.shape='DISK'
        position(bpy.data.objects.new(lamp.name,lamp),eye)


def retire_enclosed(obj):
    """Omit static faces sealed wholly inside a different closed component.

    The authoring meshes remain complete. No depth sampling or view-dependent
    decimation is involved. A face crossing the enclosing skin, or any face
    carried by a different moving member, is ineligible.
    """
    from mathutils.bvhtree import BVHTree
    mesh=obj.data
    groups=[{v.index} for v in mesh.vertices]
    for edge in mesh.edges:
        a,b=(groups[i] for i in edge.vertices)
        if a is b:continue
        if len(a)<len(b):a,b=b,a
        a.update(b)
        for i in b:groups[i]=a
    islands=defaultdict(list)
    for face in mesh.polygons:islands[min(groups[face.vertices[0]])].append(face.index)
    points=[v.co.copy() for v in mesh.vertices]
    polys=[tuple(f.vertices) for f in mesh.polygons]
    centroids=[f.center.copy() for f in mesh.polygons]
    everything=BVHTree.FromPolygons(points,polys,epsilon=.0001)
    retired=set()
    for seed,members in islands.items():
        if len(members)<5:continue
        uses=defaultdict(int)
        for i in members:
            for edge in mesh.polygons[i].edge_keys:uses[edge]+=1
        if any(v!=2 for v in uses.values()):continue
        vs=[points[i] for i in groups[seed]]
        extent=[(min(v[j] for v in vs),max(v[j] for v in vs)) for j in range(3)]
        if min(b-a for a,b in extent)<.06:continue
        inner={i for i,(x,y,z) in enumerate(centroids)
               if extent[0][0]<x<extent[0][1] and extent[1][0]<y<extent[1][1]
               and extent[2][0]<z<extent[2][1]}
        inner.difference_update(members,retired)
        if not inner:continue
        shell=BVHTree.FromPolygons(points,[polys[i] for i in members],epsilon=.0001)
        inner.difference_update(i for _,i in shell.overlap(everything))
        for i in inner:
            # Inside a watertight shell, every outgoing ray must meet the
            # back side of a surface. Require independent directions.
            for ray in ((.213,.984,.351),(-.876,.163,-.751),(.764,-.923,.147)):
                direction=Vector(ray).normalized()
                _,normal,_,distance=shell.ray_cast(centroids[i],direction)
                if normal is None or normal.dot(direction)<.002 or distance<.001:break
            else:retired.add(i)
    if not retired:return
    keep=[i for i in range(len(polys)) if i not in retired]
    uv=mesh.uv_layers.active.data
    loops=[j for i in keep for j in mesh.polygons[i].loop_indices]
    temp=bpy.data.meshes.new(obj.name+' | display')
    temp.from_pydata(points,[],[polys[i] for i in keep])
    temp.materials.append(mesh.materials[0])
    temp.update()
    out=temp.uv_layers.new(name='Pressure skin')
    for j,k in enumerate(loops):out.data[j].uv=uv[k].uv
    temp.normals_split_custom_set([mesh.corner_normals[k].vector[:] for k in loops])
    shadow=temp.color_attributes.new(name='Recess',type='BYTE_COLOR',domain='POINT')
    for a,b in zip(shadow.data,mesh.color_attributes['Recess'].data):a.color=b.color
    temp.color_attributes.active_color_index=0
    obj.data=temp
    print(obj.name,'retired',sum(len(polys[i])-2 for i in retired))


def main():
    out=Path(sys.argv[1])
    source=json.loads((out/'fleet.json').read_text())
    studio=Studio('envoys',out,1)
    studio.shader.name='Diplomatic fleet | original liveries'
    tree=studio.shader.node_tree
    ink=tree.nodes.new('ShaderNodeVertexColor')
    ink.layer_name='Recess'
    ink.location=(-919,642)
    mix=tree.nodes.new('ShaderNodeMixRGB')
    mix.blend_type='MULTIPLY'
    mix.inputs[0].default_value=1
    mix.location=(-410,516)
    paint=tree.nodes.get('Principled BSDF').inputs['Base Color']
    tree.links.new(paint.links[0].from_socket,mix.inputs[1])
    tree.links.new(ink.outputs['Color'],mix.inputs[2])
    tree.links.new(mix.outputs[0],paint)
    parts,far=assemble(studio,source)
    lighting(studio)
    # Render to the working directory only. Inspect the files before
    # replacing an editable master, which may contain hand-authored work.
    master=out/'envoys.blend'
    asset=out/'envoys.glb'
    bpy.ops.wm.save_as_mainfile(filepath=str(master),compress=True)
    far.hide_viewport=far.hide_render=False
    for obj in parts:
        obj.animation_data_clear()
        if obj.data.shape_keys:obj.shape_key_clear()
        obj.parent=None
        obj.matrix_world=Matrix.Identity(4)
        if obj.name.endswith(('-hull','-far')):retire_enclosed(obj)
        obj.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',use_selection=True,
                              export_extras=True,export_attributes=True,export_animations=False,export_yup=True,
                              export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE',
                              export_cameras=False,export_lights=False)




class Refit:
    """Working parts beyond the original pressure hulls. Fitting dimensions
    are in each fleet builder's local units, before the class scale factor."""
    def __init__(self,ship):
        self.ship=ship
        self.p=ship.parts['hull']
        self.f=ship.parts['far']
        self.k,self.u,self.pt=ship.k,ship.scale,ship.pt

    def section(self,t,o,grid,far=False):
        k=self.k
        if k==1 and t=='hull':
            # The stern of each propulsion petal carries a flush heat
            # shield and an induction throat. No tip vertex is a needle.
            for j,r in [(-1,1.43 if o else 1.18),(0,.523 if o else .646)]:
                row=grid[j]
                x,y,z=map(lambda a:sum(a)/len(a),zip(*row))
                side=max(abs(u-x) for u,v,w in row)
                grid=list(grid)
                grid[j]=[(x+(u-x)*r/side,y+(v-y)*r/side,z) for u,v,w in row]
            return grid
        if k==2 and t=='wing' and not far:
            # Retain the dihedral, but the stressed root continues into a
            # longer chord box ahead of the hinge. It has a return edge.
            if o%3 in (0,1):
                end=[]
                for a,b in zip(grid[1],grid[2]):
                    x,y,z=(u*.59+v*.41 for u,v in zip(a,b))
                    end.append((x,y,z-.278))
                return grid[:2]+[end]+grid[2:]
        if k==2 and t=='hull' and o==0:
            return [[(x*2.6,y+(y-self.ship.raise_y)*.56,z) for x,y,z in grid[0]],*grid[1:]]
        if k==0 and t=='blade':
            front=grid[-1]
            x,y,z=[sum(a)/len(a) for a in zip(*front)]
            return grid[:-1]+[[(x+(u-x)*7.17,y+(v-y)*6.13,z+(w-z)*5.12) for u,v,w in front]]
        if k in (3,4) and t=='blade':
            # Keep all blade centrelines, roots and tip contacts. Flatten
            # the scout's cutting blades, leaving the carrier's broad arms.
            out=[]
            for i,row in enumerate(grid):
                a=i/(len(grid)-1)
                x,y,z=[sum(p[j] for p in row)/len(row) for j in range(3)]
                width=[.581,.733,1,.927][o%4] if k==3 else 1.028
                depth=(.706 if k==3 else 1.137)
                if i==len(grid)-1:
                    # Keep the measured rear palp contact for servicing.
                    # Other tips terminate in a reinforced sensor block.
                    if k==4:width,depth=8.73,6.25
                    elif o%4!=3:width,depth=4.2,3.93
                flare=sin(a*pi)
                end=(1.028 if k==4 else [.581,.733,1,.927][o%4]) if i==len(grid)-1 else width
                out.append([(x+(u-x)*width,y+(v-y)*depth+flare*(.61 if k==4 else -.326),
                             z+(w-z)*end) for u,v,w in row])
            return out
        if k==4 and t=='hull' and o>=13:
            # Longer, ivory dorsal vanes rise over the inhabited terraces.
            return [[(x,y+self.u*(2.769 if o%2 else 1.337)*(i/2)**2,z)
                     for x,y,z in row] for i,row in enumerate(grid)]
        return grid

    def panel(self,t,o,i,j):
        k=self.k
        if t=='blade':
            if k==0:
                if i in (4,12,13):return IVORY
                if i in (7,16):return INLAY if j in (2,3,8,9) else GRAPHITE
                if j in (4,7) and i<11:return VENT
            if k==3:
                if i in (3,4):return GRAPHITE
                if j in (1,9) and i>5:return INLAY
            if k==4:
                if i in (3,4):return INLAY
                if j in (4,6):return GRAPHITE
                if i>=8:return PLAIN if j in (0,1,10,11) else INLAY
        if t=='wing' and k==2:
            if o in (2,5):
                if i==1 and j in (0,9):return WHITE
            elif i==1:return GRAPHITE if j in (1,2,5,7,9) else INLAY
            elif i==0 and j in (0,10):return GRAPHITE
        if t=='hull':
            if k==0 and o in (1,3,5,7,9):
                if i==0 and j in (3,15):return COLOR
            if k==1:
                if i==1 and o and j in (0,3):return WINDOW
                if i==0 and not o and j in (1,6):return COLOR
            if k==2 and o in (2,3) and i==1:return GRAPHITE if j%3 else COLOR
            if k in (3,4) and o in (1,3,5,7,9,11):
                if j in (5,13) and i==0:return WINDOW if k==4 else GRAPHITE
                if j in (2,16) and i==0:return COLOR
            if k==4 and o>=13 and i==0:return INLAY if j%3 else PLAIN
            if k==5 and i==1 and j in (1,5):return PIPE
        return None

    def cassette(self,o,grid,tile):
        if self.k!=5 or o%2:return tile
        face=next(i for i in range(3) if len({p[i] for row in grid for p in row})==1)
        bank=(o//2)%5
        if face==2:return VENT if bank in (1,3) else GRAPHITE
        if face==o//10%2:
            return [COLOR,SWEEP,PIPE,WHITE,SKIN][bank]
        return [GRAPHITE,SWEEP,SKIN,GILLS,GRAPHITE][bank]

    def bearings(self):
        """A structural path between each bent arm spar and the thorax.
        Stationary arms wear an annular outer cap, the fore and aft plates
        strap into their roots. The two palp bearings rotate about Z."""
        s=self.ship
        for patch,raw in s.sections:
            if patch['type']!='blade':continue
            o=patch['ordinal']
            if self.k==3 and o%4==3:continue
            section=self.section('blade',o,raw)
            hub=2 if self.k in (3,4) else 4
            row=section[hub]
            a,h,z=[sum(axis)/len(axis) for axis in zip(*row)]
            width=max(p[1] for p in row)-h
            n=6 if self.k==4 else 8
            def circle(level,r):
                return [(a+width*r*cos(i*2*pi/n),h+width*level,z+width*r*sin(i*2*pi/n))
                        for i in range(n)]
            # Recessed pivot flanges, a dark race and the bridge casting.
            mount=[circle(.179,1.031),circle(.962,1.12),circle(1.096,1.023),
                   circle(1.132,.717),circle(1.057,.59)]
            p=self.p
            p.loft(lambda i,j:([GRAPHITE if i%2 else GILLS,INLAY,WHITE,IRON][j]
                    if self.k==4 else [GRAPHITE,INLAY,SKIN,CARBON][j]),mount,False)
            p.face(range(len(p.verts)-n,len(p.verts)),YOKE)
            if self.k==4:continue
            # Bare actuator and its shaft run from the bearing to the
            # pressure vessel. Taper at the sleeve into a separate piston.
            pivot=Vector((a,h+width*.904,z))
            target=Vector(tuple(sum(axis)/len(axis) for axis in zip(*section[0])))
            target[1]+=width*.94
            p.tube(INLAY,target,pivot.lerp(target,.452),width*.391,width*.289,5)
            p.tube(STEEL,pivot.lerp(target,.484),pivot,width*.214,width*.204,5)
            del p.faces[-2:];del p.tiles[-2:]

    def build(self):
        if self.k in (0,3,4):self.bearings()
        [self.votive,self.meridian,self.needle,self.carapace,self.queen,self.relay][self.k]()

    def thruster(self,o,profile,far):
        # A shared axis through each original nested group. The outer
        # cowl returns inside the rim, exposing an annular throat and
        # a raised ceramic pilot. The pilot is Needle's service contact.
        x,y,z=[sum(a)/len(a) for a in zip(*profile[-1])]
        r=dist((x,y,z),profile[-1][0])
        p=self.f if far else self.ship.parts[self.ship.assigned('rod',o,0)]
        n=6 if far else 8
        def ring(d,h):
            return [(x+h*r*cos(t*2*pi/n),y+h*r*sin(t*2*pi/n),z+d*r) for t in range(n)]
        rings=[ring(-2,1.17),ring(.24,.979)]
        if not far:rings.extend([ring(.24,.778),ring(.034,.602),ring(.24,.177)])
        p.loft(lambda i,j:[GRAPHITE if i%2 else GILLS,STEEL,CARBON,RADIANT][j],rings,False)
        p.face(range(len(p.verts)-n,len(p.verts)),RADIANT if far else OPTIC)

    def rod(self,p,tile,a,b,r,d=None,n=6,buried=False):
        p.tube(tile,self.pt(*a),self.pt(*b),self.u*r,self.u*(d if d is not None else r),n=n)
        if buried:
            del p.faces[-2:]
            del p.tiles[-2:]

    def aerofoil(self,p,stations,top,edge,base=GRAPHITE):
        # Clipped, thin airfoil sections. The source station list travels
        # in three dimensions and need not run parallel to the keel.
        rings=[]
        for x,y,z,w,h in stations:
            rings.append([self.pt(x+q*w,y+r*h,z) for q,r in [(-1,0),(0,1),(1,0),(0,-1)]])
        p.loft(lambda i,j:edge if j<0 else top if i<2 else base,rings)

    def blister(self,p,stations,tiles,bow,stern):
        # Angular side pods, decks and raised canopies.
        rings=[]
        for x,y,z,w,h in stations:
            rings.append([self.pt(x+q*w,y+r*h,z) for q,r in
                         [(-.73,1),(.73,1),(1,.371),(1,-.559),(.717,-1),
                          (-.717,-1),(-1,-.559),(-1,.371)]])
        p.loft(lambda i,j:bow if j==-1 else stern if j==-2 else tiles[i],rings)

    def room(self,p,s,x,y,z,w,h,depth,finish,back,ceiling=AMBER,*,skirt=None):
        """Side cutaway. The rear bulkhead, side pockets and deck are
        behind the return of the coaming. Do not cap the opening."""
        def rim(a,b,c):
            return [self.pt(s*a,y+j*c,z+i*b) for i,j in
                    [(-.77,1),(.77,1),(1,.68),(1,-1),(-1,-1),(-1,.68)]]
        rings=[rim(skirt if skirt else x-depth-.34,w*.936,h*.916),rim(x-.16,w,h),rim(x,w*.843,h*.752),
               rim(x-depth,w*.784,h*.719)]
        def paint(i,j):
            if j==0:return finish if i in (0,1,5) else GRAPHITE
            if j==1:return finish if i in (2,4) else TAPE if i==3 else IRON
            return [ceiling,IRON,CONSOLE,GILLS,CONSOLE,IRON][i]
        p.loft(paint,rings,caps=False)
        p.polygon(back,rings[-1])

    def votive(self):
        p,f=self.p,self.f
        # Split armoured citadel wraps the bronze fin. Its illuminated
        # outriggers mark the working height of the command deck.
        deck=[(0,13.412,8.12,3.84,1.24),(0,15.714,14.91,8.54,2.61),
              (0,16.674,22.313,10.769,2.665),(0,15.27,26.87,7.868,1.79)]
        self.blister(p,deck,[SKIN,INLAY,WINDOW,CARBON,IRON,CARBON,WINDOW,INLAY],WINDOW,VENT)
        self.aerofoil(f,[deck[0],deck[2],deck[-1]],SKIN,WINDOW)
        # The immense claws keep clear space on either side of these
        # two pressure rails. Service crews approach the low cooling bays.
        for s in S:
            hood=[(s*13.278,4.518,-23.677,1.477,1.711),
                  (s*16.881,6.66,-15.679,3.083,3.94),
                  (s*17.437,7.14,-4.611,3.318,3.786),
                  (s*15.788,5.76,5.081,2.628,2.31)]
            self.blister(p,hood,[COLOR,SKIN,PIPE,INLAY,CARBON,INLAY,PIPE,SKIN],OPTIC,GRAPHITE)
            self.aerofoil(f,[hood[0],hood[1],hood[-1]],COLOR,INLAY)
            self.rod(p,INLAY,(s*13.2,4.439,-30.731),(s*13.278,4.51,-23.121),.4,1.047)
            self.rod(p,AMBER,(s*13.2,4.439,-30.881),(s*13.2,4.439,-30.57),.409)
            self.room(p,s,17.46,-7.8,11.15,5.17,2.66,1.67,INLAY,WELL,skirt=11.62)
            # The original orange running lights sit on this long cheek
            # extrusion. Three return pipes connect the lower bays.
            self.blister(p,[(s*13.068,-2.015,3.875,1.248,.683),
                            (s*13.068,-2.015,26.691,1.248,.683)],
                         [INLAY,IRON,BLACK,IRON,VENT,IRON,BLACK,IRON],SLATE,SLATE)
            self.room(p,s,17.26,-6.35,.71,4.12,2.5,1.657,WHITE,DOOR,skirt=10.81)
            self.rod(p,INLAY,(s*12.74,-8.287,7.372),(s*13.846,-8.149,23.982),.522,.613)
            self.rod(p,AMBER,(s*12.92,-8.621,8.387),(s*13.599,-8.671,19.901),.113,.142,5)
            self.rod(p,BLACK,(s*13.136,-6.247,-17.388),(s*14.012,-4.204,5.318),1.327,.893)
            self.rod(p,BLACK,(s*8.061,16.731,20.133),(s*8.648,21.357,21.31),.317,.154)
            self.rod(p,RED,(s*8.648,21.357,21.31),(s*8.68,21.61,21.331),.214)
            # Bronze cheek plates with ivory pressure stripes run out over
            # the prow instead of hiding the original blade tips.
            self.aerofoil(p,[(s*28.19,1.354,-30.436,1.1,.716),
                             (s*34.663,2.134,-9.327,2.852,2.437),
                             (s*37.186,1.889,2.69,2.72,2.172)],COLOR,INLAY)
            # A canted, low bridge faces the gap between claw and keel.
            # The illuminated apertures remain readable from the apron.
            bridge=[(s*11.469,-.622,-18.338,1.388,1.383),
                    (s*15.399,-.729,-12.79,3.337,2.233),
                    (s*16.881,-.424,-1.846,2.447,2.773),
                    (s*13.74,-.426,6.115,1.992,2.362)]
            self.blister(p,bridge,[SKIN,INLAY,WINDOW,CARBON,VENT,GRAPHITE,WINDOW,INLAY],WINDOW,GRAPHITE)

    def meridian(self):
        p,f=self.p,self.f
        # Observatory with long stained panes and gold mullions lifted
        # above the innermost leaf, clear of all three complete rings.
        lens=[(0,3.61,-39.654,1.31,.701),(0,6.521,-30.896,3.218,2.742),
              (0,8.429,-22.421,4.462,3.227),(0,9.321,-16.329,3.24,1.331)]
        self.blister(p,lens,[COLOR,WINDOW,WINDOW,INLAY,SKIN,INLAY,WINDOW,WINDOW],OPTIC,VENT)
        self.aerofoil(f,[lens[0],lens[1],lens[-1]],WINDOW,INLAY)
        for s in S:
            self.rod(p,IVORY,(s*1.329,4.188,-38.394),(s*4.246,9.662,-21.79),.179,.376)
        # Six luminous bronze/porcelain bearing houses, tilted exactly
        # with the outboard gold ring. The inner lightband remains free.
        for i in range(6):
            t=pi*(i+.5)/3
            def lug(r,h,z):
                return self.pt(r*sin(t)+h*cos(t),r*cos(t)-h*sin(t),
                               17+8*sin(t)+h*8/31*cos(t)+z)
            rings=[]
            for dz,r,w,h in [(-4.286,31.432,.57,.633),(-.967,30.92,2.064,2.344),
                             (1.619,30.844,1.881,2.252),(3.374,30.917,.574,.961)]:
                rings.append([lug(r+j*w,a*h,dz) for a,j in [(-1,0),(0,1),(1,0),(0,-1)]])
            p.loft(lambda j,k:BEAD if k<0 else [WHITE,SWEEP,INLAY,SKIN][j],rings)
            f.polygon(WHITE,[rings[0][0],rings[1][0],rings[-1][1],rings[1][2]])
        # The stationary bearing is braced to three petals by aft swept
        # stays. They cross the inner orbit behind the full swept volume
        # (z > 26 relative to the builder even at maximum tilt).
        for i in range(3):
            a=pi/6+i*2*pi/3
            def stay(r,w,h,z):
                return [self.pt((r+j*w)*sin(a)+q*h*cos(a),(r+j*w)*cos(a)-q*h*sin(a),z)
                        for q,j in ((0,-1),(1,0),(0,1),(-1,0))]
            p.loft(lambda q,j:[INLAY,SKIN,INLAY,WHITE][q],
                   [stay(30.8,1.22,1.31,17+8*sin(a)),stay(30.16,1.052,.852,26.932),
                    stay(26.15,2.124,.804,30.364),stay(11.393,1.715,1.416,31.067)],False)

        # Segmented magnetic shoes sit just outside the moving bright
        # band. The coil's changing tilt runs along the length of each shoe.
        for i in range(3):
            a=pi/6+2*pi*i/3
            def guide(r,z,w):
                return [self.pt((r+dr)*sin(a)+q*w*cos(a),(r+dr)*cos(a)-q*w*sin(a),z)
                        for dr,q in ((0,-1),(0,1),(2.677,0))]
            p.loft(lambda q,j: BEAD if q==0 else GRAPHITE,
                   [guide(26.909,8.927,1.336),guide(26.909,25.073,1.336)])
        # Six faceted gold foil shields enclose the ends of the original
        # petal drives. The lower pair carry the navigation galleries.
        for i in range(6):
            t=i*pi/3
            x,y=cos(t),sin(t)
            self.aerofoil(p,[(16*x,16*y,2,2.671,2.841),
                             (15.53*x,15.53*y,12,4.032,3.671),
                             (11.752*x,11.752*y,25.5,1.53,1.274)],
                          WINDOW if i in (1,2,4,5) else SWEEP,INLAY,INLAY)
            # The leaf spars are narrow enough to preserve the original
            # negative space between the spindles and the moving halo.
            self.rod(p,INLAY,(6.177*x,6.177*y,-6.586),(16.939*x,16.939*y,.724),
                     .747,.487,4,True)


    def needle(self):
        p,f=self.p,self.f
        # A paired optical fork and black chine rails frame the original
        # long nose and glass bubble. No exposed turret crosses the canopy.
        for s in S:
            chine=[(s*1.164,.286,-47.088,.092,.215),
                   (s*3.747,1.493,-29.477,.882,1.102),
                   (s*5.293,2.721,-16.336,1.238,1.539),
                   (s*4.584,3.611,-9.612,.413,.743)]
            self.aerofoil(p,chine,COLOR,BONE)
            self.aerofoil(f,[chine[0],chine[2],chine[3]],INLAY,BONE)
            self.rod(p,BEAD,(s*1.164,.286,-47.088),(s*3.679,1.984,-29.447),.112,.223)
            # Twin diverging stinger fins, flared outboard ahead of
            # the two sliding maintenance sleeves.
            vane=[(s*14.333,.667,-7.473,.975,.663),
                  (s*15.044,2.641,3.271,2.881,1.817),
                  (s*16.562,3.53,9.378,2.481,1.852),
                  (s*19.842,5.482,16.721,.127,.293)]
            self.aerofoil(p,vane,COLOR,BONE,GRAPHITE)
            self.aerofoil(f,[vane[0],vane[1],vane[-1]],COLOR,BONE)
            self.rod(p,BEAD,(s*15.133,4.386,3.297),(s*19.699,5.591,16.47),.237,.076)
            self.room(p,s,7.148,-1.516,-17.241,2.413,1.361,1.181,WHITE,CONSOLE,BEAD,skirt=4.49)
            # Insulated turbopump and radiator cheeks bracket the
            # cockpit and maintain the open, crossed wing geometry.
            self.aerofoil(p,[(s*3.171,3,-15.207,.596,.56),
                             (s*5.039,2.859,-5.561,.948,1.153),
                             (s*4.718,3.257,3.327,.386,.586)],VENT,PLAIN)
        tail=[(0,4.21,5.273,1.379,.934),(0,6.799,12.931,1.235,3.147),
              (0,9.258,24.744,.174,.593)]
        self.aerofoil(p,tail,WHITE,BEAD)
        self.aerofoil(f,tail,IVORY,PLAIN)
        self.rod(p,RADIANT,(0,8.319,10.201),(0,9.694,24.982),.234,.098)

    def carapace(self):
        p,f=self.p,self.f
        # Scout armour has an independent tooth on the back edge of
        # each knuckle. Teeth travel with the rear pair on inspection.
        for section,grid in self.ship.sections:
            if section['type']!='blade':continue
            o=section['ordinal']
            s=-1 if o<4 else 1
            limb=self.ship.parts[self.ship.assigned('blade',o,0)]
            grid=self.section('blade',o,grid)
            for j in (3,5,7):
                row=grid[j]
                a,b,c=(sum(q[i] for q in row)/len(row) for i in range(3))
                scale=self.u*(1.18 if j!=7 else .815)
                def v(u,h,z):return (a+s*u*scale,b+h*scale,c+z*scale)
                crest=[v(-1.753,.437,-1.836),v(.32,.016,-1.007),v(.721,.671,1.953)]
                tip=v(2.492,4.927,2.682)
                root=[v(-1.34,1.093,-1.83),v(1.611,.928,-.574),v(.58,1.673,1.18)]
                limb.loft(PLAIN,[crest,root],caps=False)
                for k in range(3):
                    limb.polygon([COLOR,GRAPHITE,INLAY][k],[root[k],root[(k+1)%3],tip])
                if j==5:f.polygon(PLAIN,[root[0],root[1],tip])
        # Paired forward compound eyes and cutting jaws occupy the bays
        # between the central shell and the first scythe.
        for s in S:
            lens=[(s*5.129,2.222,-35.612,2.239,1.331),
                  (s*8.624,4.175,-30.104,4.594,3.876),
                  (s*7.15,4.21,-24.967,4.171,2.398)]
            self.blister(p,lens,[COLOR,PLAIN,WINDOW,CARBON,IRON,CARBON,WINDOW,PLAIN],
                         OPTIC,GRAPHITE)
            self.aerofoil(f,lens,WINDOW,OPTIC)
            jaw=[(s*3.876,-3.16,-46.512,.19,.243),(s*10.616,-3.628,-36.07,2.896,1.975),
                 (s*9.173,-.246,-28.91,2.87,2.68),(s*7.141,.487,-22.072,1.48,1.074)]
            self.aerofoil(p,jaw,COLOR,INLAY)
            self.aerofoil(f,[jaw[0],jaw[1],jaw[3]],PLAIN,INLAY)
            self.rod(p,BEAD,(s*3.797,-3.104,-46.463),(s*9.621,-1.847,-34.813),.196,.574)
            self.room(p,s,20.558,-3.974,6.375,4.921,2.716,1.434,PLAIN,CONSOLE,BEAD,skirt=16.42)
        # A large faceted optic and the deep black sensor brow make the
        # small forebody very different to the matriarch's public galleries.
        face=[(0,-.663,-40.741,2.413,1.799),(0,.983,-35.36,6.223,3.128),
              (0,1.243,-29.461,7.846,3.572)]
        self.blister(p,face,[COLOR,PLAIN,WINDOW,GRAPHITE,INLAY,GRAPHITE,WINDOW,PLAIN],OPTIC,BLACK)
        self.aerofoil(f,face,PLAIN,BEAD)
        self.rod(p,BEAD,(-1.886,-.682,-40.776),(1.886,-.682,-40.776),.219,.219)
        # A low swept crest breaks up the four olive dorsal scales.
        for j in range(3):
            z=-26+j*14
            y=(9.7,14.582,17.41)[j]
            mound=[(0,y-2.213,z-2.194,6.218,1.146),(0,y+.103,z,5.14,1.674),
                   (0,y+2.453,z+5.631,1.262,.377)]
            self.aerofoil(p,mound,COLOR,BEAD)
            self.aerofoil(f,mound,PLAIN,BEAD)

    def queen(self):
        p,f=self.p,self.f
        # Full, low abdomen, broadest behind the wing root. The dark
        # bands between the gilded scales are inhabited ring galleries.
        keel=[(0,-4.038,-6.87,13.461,4.334),(0,-5.741,8.284,17.977,6.047),
              (0,-4.96,22.71,21.859,7.854),(0,-3.737,34.617,20.337,8.716),
              (0,-2.988,43.126,15.631,6.858),(0,-1.791,50.443,5.917,2.391)]
        self.blister(p,keel,[SKIN,INLAY,WINDOW,COLOR,GRAPHITE,COLOR,WINDOW,INLAY],VENT,WINDOW)
        self.blister(f,keel[::2]+keel[-1:],[PLAIN,INLAY,WINDOW,WHITE,IRON,WHITE,WINDOW,INLAY],
                     GRAPHITE,WINDOW)
        # The matriarch has a continuous inhabited centre of gravity.
        # Galleries sit under the arms, leaving the original spaces between
        # limbs open, and run forward to separate low access airlocks.
        for s in S:
            # Two long swept shields overlap the third and fourth arm.
            # The inboard scale turns back to frame the movable hatch.
            self.rod(p,INLAY,(s*11.981,8.832,-10.7),(s*15.493,10.382,-8.817),1.947,1.561)
            for n,stations in enumerate([
                    [(12.198,7.566,-6.832,18.672,2.279),
                     (19.11,9.377,-8.342,26.964,4.183),
                     (29.31,11.6,1.024,34.478,3.676),
                     (37.824,13.948,17.625,41.43,2.069),
                     (43.242,17.687,43.086,45.334,.37)],
                    [(13.237,2.968,14.262,33.498,3.943),
                     (22.978,4.193,10.038,40.412,4.522),
                     (30.616,4.964,22.767,43.859,2.717),
                     (34.448,6.827,45.224,47.973,.641)]]):
                fin=[]
                for x,y,a,b,h in stations:
                    fin.append([self.pt(s*x,y+v*h,a+q*(b-a)) for q,v in
                                [(0,0),(.08,.616),(.289,1),(.801,.66),
                                 (1,0),(.84,-.448),(.298,-.885),(.072,-.527)]])
                def paint(i,j):
                    if j<0:return INLAY
                    if i==2 and j==1:return COLOR
                    return [INLAY,PLAIN,SKIN,INLAY,WHITE,PLAIN,GRAPHITE,INLAY][i]
                p.loft(paint,fin)
                f.loft(lambda i,j:INLAY if i in (0,2) else PLAIN,
                       [[r[k] for k in (0,2,4,6)] for r in fin])
            self.blister(p,[(s*12.877,1.197,9.058,3.823,3.28),
                            (s*16.212,2.207,21.464,6.349,5.821),
                            (s*15.337,2.656,32.356,6.239,5.426),
                            (s*9.857,2.026,44.686,3.711,4.96)],
                         [COLOR,PLAIN,INLAY,SKIN,GRAPHITE,PLAIN,INLAY,SKIN],VENT,WINDOW)
            # Deep, illuminated annular galleries hug the lower shell.
            self.room(p,s,23.44,-4.011,23.24,5.302,2.046,1.376,INLAY,WINDOW,skirt=19.81)
            self.room(p,s,22.796,-3.431,33.192,3.683,1.736,1.523,WHITE,DOOR,skirt=18.37)
            gallery=[(s*8.688,-3.67,-25.107,1.762,1.727),
                     (s*12.279,-5.788,-14.261,3.317,3.542),
                     (s*15.42,-6.174,6.896,4.024,3.341),
                     (s*13.427,-5.667,28.684,3.58,2.867),
                     (s*8.361,-3.218,38.159,1.141,1.343)]
            self.blister(p,gallery,[COLOR,INLAY,WINDOW,WHITE,CARBON,WHITE,WINDOW,INLAY],
                         WINDOW,GILLS)
            self.aerofoil(f,[gallery[0],gallery[2],gallery[-1]],INLAY,WINDOW)
            self.room(p,s,21.478,-6.458,4.401,4.38,1.831,1.551,WHITE,DOOR,skirt=17.64)
            self.rod(p,INLAY,(s*14.218,-9.419,-12.97),(s*17.27,-9.371,6.786),.318,.467)
            self.rod(p,INLAY,(s*17.27,-9.371,6.786),(s*14.674,-8.314,28.63),.468,.301)
            # Pale lower mandibles frame a large forward observation hall.
            beak=[(s*1.182,-2.17,-45.517,.181,.19),(s*6.742,-1.679,-36.66,2.81,1.762),
                  (s*8.034,.812,-25.341,2.334,3.065)]
            self.aerofoil(p,beak,INLAY,WHITE)
            self.aerofoil(f,beak,INLAY,IVORY)
        hall=[(0,2.741,-37.906,3.72,1.344),(0,6.038,-31.273,7.115,3.48),
              (0,7.293,-25.781,8.898,3.132)]
        self.blister(p,hall,[COLOR,INLAY,WINDOW,GRAPHITE,IRON,GRAPHITE,WINDOW,INLAY],WINDOW,VENT)
        self.aerofoil(f,hall,WINDOW,INLAY)
        # A pearl-framed nursery spine rises in three steps. Each drum
        # contains warm hexagonal observation panels and a separate cap.
        for j,(z,h,w) in enumerate([(-13,14.05,5.638),(1,17.059,7.26),(15,16.732,6.33)]):
            def cup(t,r):
                return [self.pt(w*r*cos(q*pi/4),h+t,z+5.931*r*sin(q*pi/4)) for q in range(8)]
            cradle=[cup(-3.73,1.062),cup(.331,1.189),cup(1.104,1.146),
                    cup(3.288,.951),cup(3.777,.909),cup(4.691,.639)]
            p.loft(lambda i,q:COLOR if q==-2 else
                   [SKIN,INLAY,WINDOW,INLAY,PLAIN][q] if q>=0 else PLAIN,cradle)
            f.loft(lambda i,q:INLAY if q==1 else PLAIN,[cradle[0],cradle[2],cradle[-1]])
            for s in S:
                self.rod(p,INLAY,(s*w*.366,h+3.897,z-3.072),
                         (s*w*.641,h+5.937,z+.568),.72,.118,5)
        # High-contrast emissive hatch collars, visible to the tenders.
        for s in S:
            collar=[(s*4.876,9.198,38.39,.343,.372),
                    (s*8.872,8.778,40.638,1.277,1.167),
                    (s*11.49,5.042,43.121,.687,.729)]
            self.aerofoil(p,collar,INLAY,BEAD,PLAIN)

    def relay(self):
        p,f=self.p,self.f
        # The relay's collector aperture is faceted all the way to the
        # graphite casing. Paired optical rings and an inset iris replace
        # a large featureless light at the bow.
        def iris(z,r):
            return [self.pt(r*cos(a*pi/6),r*sin(a*pi/6),z) for a in range(12)]
        shell=[iris(-30.6,9.237),iris(-34.015,9.039),iris(-35.375,7.992),
               iris(-35.61,6.813),iris(-34.931,5.838)]
        p.loft(lambda i,j:[GRAPHITE,SLATE,WHITE if i%3 else RADIANT,IRON][j],shell,False)
        f.loft(WHITE,[shell[0],shell[2],shell[-1]],False)
        for s in S:
            # The translating cube exposes banks of terminals and insulated
            # power taps. A recessed room stays in the fixed chassis.
            self.room(p,s,16.974,0,-14,5.211,5.107,2.61,COLOR,CONSOLE,ICE)
            member=self.ship.parts['work' if s>0 else 'work2']
            x=s*(19+cos(1.86+(0 if s>0 else 2))*4)
            self.rod(member,lambda i,j:OPTIC if j==-2 else INLAY,
                     (x+s*4.411,0,-14),(x+s*4.8,0,-14),.877,.767,8)
            # Offset aerials echo the original orthogonal bus layout.
            x=s*12.621
            self.rod(p,CARBON,(x,8.624,-22.344),(x,18.191,-26.927),.965,.553)
            self.rod(p,INLAY,(x,17.744,-26.857),(x,21.951,-27.915),.59,.223)
            self.rod(p,BEAD,(x,20.724,-27.653),(x,22.187,-27.948),.319,.296)
            for y in (-11.131,11.131):
                self.rod(p,RUST,(s*9.12,y,14.3),(s*18.743,y,28.944),.73,.63,4,True)
                self.rod(p,IRON,(s*9.5,y*.9,13.013),(s*18.278,y*.9,28.644),.966,.68,4,True)
        for i in range(8):
            t=(i+.5)*pi/4
            a,b=cos(t),sin(t)
            # White sector keys on the original transfer ring.
            self.rod(p,WHITE,(a*34,b*34,-2.331),(a*34,b*34,1.874),1.717,1.81,4)
        # Lower processor gallery. The green windows are multiplexed
        # instrument lights, isolated behind the front service ports.
        for s in S:
            if s>0:self.room(p,s,28.395,-10.387,12.23,4.194,2.331,1.065,WHITE,WINDOW,BEAD,skirt=25.917)
            else:self.room(p,s,17.744,-10.387,12.23,4.194,2.331,2.984,WHITE,WINDOW,BEAD)
            if s<0:
                self.rod(p,GRAPHITE,(-15.66,-10.19,12.17),(-17.918,-1.27,12.17),
                         1.739,2.228,4,True)
            for axis in (0,1):
                rail=[]
                # Capture every rack with a continuous structural web.
                # The side web steps inward clear of the sliding cassettes.
                stations=[(-30.4,20.29),(-21.2,20.29),(23.6,20.29),(30.4,19.48)]
                if not axis:
                    stations[2:2]=[(-19.929,12.136),(-7.96,12.136),(-6.75,20.17)]
                for z,r in stations:
                    profile=[(s*a,b) for a,b in [(r,-1.662),(r,1.662),(6,2.385),(6,-2.385)]]
                    rail.append([self.pt(a,b,z) if axis==0 else self.pt(b,a,z) for a,b in profile])
                p.loft(lambda i,j:PIPE if i in (1,3) else GRAPHITE,rail)


if __name__=='__main__':main()
