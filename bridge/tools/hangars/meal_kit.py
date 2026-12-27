"""Counter service at Tideline. Metres, Y up at the object's underside.
python3 tools/hangars/meal_kit_texture.py /tmp/tideline
blender -b -t 2 -P tools/hangars/meal_kit.py -- /tmp/tideline --publish
Three edible meshes share the same topology. Move the shape keys in
the master to inspect the progressively scalloped cut through each meal.
"""
from pathlib import Path
import sys
from math import acos
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio,Part,Matrix,Vector,bpy,xyz,C,cos,sin,pi,S

BLUE,DARK,WHITE,BLACK,CREAM,HONEY,METAL,RED,WALNUT,AQUA,AMBER,KELP,VIOLET,SOFT=range(14)
LINER,CUP,PLATE,FOIL,WASTE,HOOD,FACE,SIDES=range(14,22)
CHARTS=[(6,398,487,719),(503,397,1015,583),(777,9,1015,247),(776,264,1016,381),
        (501,594,803,945),(815,594,1019,805),(814,817,1019,945),(6,731,488,945)]
BACK=C.inverted()


def ring(x,y,z,a,b,k):
    return [(x+u,y,z+v) for u,v in [(-a+k,-b),(a-k,-b),(a,-b+k),(a,b-k),
                  (a-k,b),(-a+k,b),(-a,b-k),(-a,-b+k)]]


class Piece(Part):
    def build(self):
        super().build()
        data=self.studio.objects[self.rig][-1].data
        uv=data.uv_layers.active.data
        for f in data.polygons:
            p=[self.verts[i] for i in f.vertices]
            normal=BACK @ f.normal
            axis=max(range(3),key=lambda i:abs(normal[i]))
            a,b=[(2,1),(0,2),(0,1)][axis]
            tile=self.tiles[f.index]
            if tile==FOIL:a,b=0,2
            def extent(i):
                points=self.verts if tile==FOIL else p
                low=min(q[i] for q in points)
                return low,max(.00001,max(q[i] for q in points)-low)
            x,w=extent(a)
            y,h=extent(b)
            if tile<14:
                u0,v0=tile*73+9,964
                u1,v1=u0+52,1014
            else:u0,v0,u1,v1=CHARTS[tile-14]
            if axis==1:v0,v1=v1,v0
            for j in f.loop_indices:
                ix=data.loops[j].vertex_index
                q=self.verts[ix]
                u=u0+(u1-u0)*(q[a]-x)/w
                v=v1-(v1-v0)*(q[b]-y)/h
                if tile==CUP:
                    corner=ix%12
                    if not corner and f.index%12==11:corner=12
                    u=u0+(u1-u0)*corner/12
                uv[j].uv=(u/1024,1-v/1024)
        data.update()


def part(b,title,name):
    p=Piece(b,title,name,0,1)
    b.parts.append(p)
    return p


def tableware(b):
    p=part(b,'Runner tray • sea enamel','Tray')
    p.loft(lambda i,j:LINER if j==-2 else [BLUE,HONEY,DARK,DARK][j],
        [ring(0,0,0,.216,.151,.028),ring(0,.026,0,.23,.165,.029),
         ring(0,.026,0,.222,.157,.028),ring(0,.014,0,.209,.144,.025)])
    p=part(b,'Porcelain • first service','Plate')
    p.lathe(lambda i,j:PLATE if j==-2 else BLUE if j==1 else WHITE,
            0,0,0,[(0,.084),(.021,.117),(.013,.092)],'y',12)
    p=part(b,'Orbit Roast • cuff and lid','Cup')
    p.lathe(lambda i,j:[CUP,DARK,CREAM,BLUE,CREAM,BLUE][j],
         0,0,0,[(0,.029),(.122,.039),(.124,.0405),(.136,.0405),(.144,.035)],'y',12)
    p=part(b,'Printed foil • bundled','Wrapper')
    rings=[]
    for j,(y,r) in enumerate([(0,.031),(.032,.051),(.066,.034)]):
        rings.append([(r*cos(i*pi/4+j*.271),y+(0 if j==0 else .009*sin(i*6+j*3)),
                       r*.912*sin(i*pi/4+j*.271)) for i in range(8)])
    p.loft(FOIL,rings)
    # A handful of irregular tetrahedra and two flat pieces of tissue.
    p=part(b,'Crumbs • mixed','Crumbs')
    for i in range(9):
        r=.053+.069*cos(i*1.45)
        x,z=r*sin(i*4.16),r*cos(i*4.16)
        size=.005+.005*(i%3)
        a=len(p.verts)
        p.verts.extend([(x-size,.001,z-size*.4),(x+size,.001,z-size*.73),
                        (x+size*.43,.001,z+size),(x,size*1.15,z)])
        for v in ((0,1,2),(0,3,1),(2,1,3),(0,2,3)):
            p.faces.append(tuple(a+idx for idx in v))
            p.tiles.append([HONEY,CREAM,KELP,RED,SOFT][i%5])
    p.panel(WHITE,-.061,.0023,.051,.032,.026,'y')
    p.panel(RED,.074,.002,.038,.043,.013,'y')


def cleanup(b):
    p=part(b,'Tray return • open throat','Bin')
    shell=[(0,.267,.23,0),(.069,.29,.247,0),(.821,.293,.25,0),(.866,.32,.27,0),
           (.944,.32,.27,0),(.976,.308,.26,0),(.976,.228,.143,.041),(.648,.205,.117,.041)]
    p.loft(lambda i,j:SIDES if j==1 and i in (2,6) else
           [DARK,BLUE,DARK,WHITE,HONEY,METAL,BLACK,DARK,BLACK][j],
           [ring(0,y,z,w,d,.032) for y,w,d,z in shell])
    p.panel(WASTE,0,.45,.251,.502,.62)
    p.panel(WASTE,0,.45,-.251,.5,.619)
    # An open catcher, raised instrument rail and receding rubber boot.
    p.hull(BLUE,(-.283,.99,-.185,.034,.042,.021),(-.24,1.011,-.19,.059,.051,.026),
           (.24,1.011,-.19,.059,.051,.026),(.283,.99,-.185,.034,.042,.021))
    p.panel(AQUA,0,1.021,-.137,.29,.016)
    p.panel(DARK,0,.905,.271,.242,.047)
    for x in (-.071,0,.071):p.panel(AMBER,x,.904,.272,.047,.011)
    p=part(b,'Rinse • low automatic cleaner','Sweeper')
    p.loft(lambda i,j:HOOD if j==-2 else [BLACK,DARK,HONEY,WHITE,DARK][j],
        [ring(0,.014,-.036,.253,.239,.099),ring(0,.057,-.031,.289,.272,.107),
         ring(0,.109,-.03,.306,.28,.106),ring(0,.165,-.038,.289,.251,.061),
         ring(0,.196,-.044,.238,.19,.052)])
    for s in S:
        p.lathe(lambda i,j:METAL if j<0 else BLACK,.242*s,.067,-.137,
                [(-.074,.067),(.074,.067)],'x',10)
        p.box(DARK,.264*s,.066,.215,.035,.067,.132)
        p.box(AQUA,.218*s,.147,.21,.038,.014,.019)
    p.hull(DARK,(.201,.113,0,.055,.15,.024),(.237,.122,0,.056,.127,.023),
            (.26,.121,0,.05,.111,.017),axis='z')
    p.panel(FACE,0,.123,.261,.194,.089)
    p.lathe(lambda i,j:AMBER if j else DARK,0,0,-.179,
            [(.189,.041),(.211,.041),(.23,.031)],'y',8)
    # Split stripes spiral around the rotating pickup. Pivot at shaft.
    p=part(b,'Rinse • spinning brush','Brush')
    p.loft(lambda i,j:DARK if j<0 else [DARK,HONEY,BLUE,WHITE,DARK,BLUE,DARK,HONEY,BLUE,WHITE][i],
           [[(x,.052*cos(i*pi/5+a),.052*sin(i*pi/5+a)) for i in range(10)]
            for x,a in [(-.251,0),(0,.51),(.251,1.02)]])


# A fixed topology lets a partial meal blend between real bite boundaries
# while the unbitten edge stays on the plate. The front chord has three
# shallow indentations left by the diner. The apex stays behind that edge.
N=18
def portion(dish,stage):
    depth=[.912,.533,.085,-.27,-.604,-.856][stage]
    theta=acos(depth)
    outline=[]
    for i in range(12):
        a=theta+(2*pi-2*theta)*i/11
        outline.append((sin(a),cos(a)))
    for i in range(1,7):
        u=i/7
        x=sin(theta)*(u*2-1)
        if stage:
            z=depth-min(.173,(depth+1)*.46)*sin(pi*u)**.42*(.52+.465*sin(i*2.493))
        else:z=(1-x*x)**.5
        outline.append((x,z))
    center=0 if not stage else (-1+(depth+1)*.407)*(.748 if dish==1 else 1)
    vertices=[]
    profile=[[(.92,0),(1,.066),(.774,.087)],[(.792,0),(1,.045),(.81,.071)],
             [(.902,0),(1,.054),(.941,.072)]][dish]
    for j,(r,y) in enumerate(profile):
        for i,(x,z) in enumerate(outline):
            if dish==1:
                x=1.03*abs(x)**.66*(1 if x>=0 else -1)
                z*=.748
            if dish==2 and j==2:y=.072+.012*cos(i*2.13)
            deep=1-(1-r)*(1 if not stage or 0<i<11 else .25)
            vertices.append((.075*x*r,y,.075*(center+(z-center)*deep)))
    vertices.extend([(0,0,.075*center),(0,[.096,.082,.091][dish],.075*center)])
    if stage==5:vertices=[(.63*x,.48*y,z) for x,y,z in vertices]
    return vertices


def edible(b,dish,name):
    verts=portion(dish,0)
    faces=[]
    for j in range(2):
        for i in range(N):
            a,bay=i+j*N,(i+1)%N+j*N
            faces.append((a,bay,bay+N,a+N))
    for i in range(N):
        k=(i+1)%N
        faces.extend([(N*3,k,i),(N*3+1,i+N*2,k+N*2)])
    # Winding in Y up. Surface normals on lid point up.
    mesh=bpy.data.meshes.new(name+' • cut profile')
    mesh.from_pydata([xyz(v) for v in verts],[],faces)
    mesh.update()
    mesh.materials.append(b.shader)
    obj=bpy.data.objects.new(name,mesh)
    b.scene.collection.objects.link(obj)
    uv=mesh.uv_layers.new(name='Meal UV').data
    for f in mesh.polygons:
        for loop in f.loop_indices:
            v=mesh.loops[loop].vertex_index
            x,y,z=verts[v]
            if f.index<N:
                corner=v%N
                if not corner and f.index%N==N-1:corner=N
                u,vv=8+dish*256+238*corner/N,382-115*(v//N)
            else:
                u,vv=128+dish*256+1490*x,128+1460*z
            uv[loop].uv=(u/1024,1-vv/1024)
        f.use_smooth=f.index>=N
    obj.shape_key_add(name='Full')
    for stage in range(1,6):
        key=obj.shape_key_add(name='Bite '+str(stage))
        for p,v in zip(key.data,portion(dish,stage)):p.co=xyz(v)
    return obj


def export(directory):
    b=Studio('meal-kit',directory,.15)
    tableware(b)
    cleanup(b)
    b.finish()
    props={}
    for name,parts in b.objects.items():
        parts[0].parent=None
        bpy.data.objects.remove(b.controls[name],do_unlink=True)
        props[name]=parts[0]
    for i,title in enumerate(['Burger','Wrap','Greens']):props[title]=edible(b,i,title)
    layout={'Tray':(0,.7,0),'Plate':(-.075,.714,0),'Cup':(.134,.714,.052),
            'Burger':(-.075,.727,0),'Wrap':(.20,.699,.288),'Greens':(-.101,.699,.299),
            'Wrapper':(-.331,.699,.254),'Crumbs':(-.329,.699,.1),
            'Sweeper':(0,0,.121),'Brush':(0,.053,.365),'Bin':(-.757,0,.02)}
    for name,obj in props.items():
        obj.name=name
        obj.location=xyz(layout[name])
    b.scene.render.threads_mode='FIXED'
    b.scene.render.threads=2
    target=xyz((-.34,.526,.065))
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        view=area.spaces.active
        view.shading.type='MATERIAL'
        view.overlay.show_overlays=False
        view.region_3d.view_rotation=(target-xyz((.3,1.44,1.23))).to_track_quat('-Z','Y')
        view.region_3d.view_distance=2.05
        view.region_3d.view_location=target
    project=Path(__file__).resolve().parents[2]
    bpy.ops.wm.save_as_mainfile(filepath=str(project/'docs/hangars/ships/meal-kit.blend'),compress=True)
    for o in props.values():o.location=(0,0,0)
    bpy.context.view_layer.update()
    glb=project/'client/assets/hangar/meal-kit.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_animations=False,export_yup=True,
        export_morph=True,export_morph_normal=True,export_image_format='AUTO',export_normals=True,
        export_materials='EXPORT',export_cameras=False,export_lights=False)
    print('Exported',glb,glb.stat().st_size)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    if '--publish' in args:export(args[0])
