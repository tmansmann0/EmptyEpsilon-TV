"""Original articulated passenger link and propellant feed.
python3 tools/hangars/transfer_bridge_texture.py /tmp/bridge-skin
blender -b -P tools/hangars/transfer_bridge.py -- /tmp/bridge-skin --publish
The editable file previews a 24 m connection. Browser sleeves slide
independently from a linked master, aligned to each actual ship socket.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import Studio,Part,bpy,xyz,Vector,sin,cos,pi

CREAM,INK,GREEN,SLATE,SKY,IRON,RUBBER,AMBER,RUST,ICE,WARM=range(11)
WINDOW,ROOF,KEEL,HOSE,BAND,DOOR,COUPLER=range(11,18)
SECTIONS=5
LENGTH=24.
TIP=.68
RECESS=.484


class Sleeve(Part):
    """A longitudinal panel island and an independently unwrapped cuff."""
    def build(self):
        super().build()
        data=self.studio.objects[self.rig][-1].data
        coords=data.uv_layers.active.data
        for f in data.polygons:
            tile=self.tiles[f.index]
            corners=[self.verts[v] for v in f.vertices]
            def span(i):
                lo,hi=min(v[i] for v in corners),max(v[i] for v in corners)
                return lambda t:(t[i]-lo)/max(hi-lo,.00001)
            along,high,across=span(2),span(1),span(0)
            for idx in f.loop_indices:
                k=data.loops[idx].vertex_index
                p=self.verts[k]
                u,v=along(p),1-high(p)
                if tile==WINDOW:x,y=5+1014*u,6+266*v
                elif tile==ROOF:x,y=6+1012*u,289+278*across(p)
                elif tile==KEEL:x,y=6+785*u,581+93*across(p)
                elif tile==DOOR:x,y=807+101*across(p),580+94*v
                elif tile==COUPLER:x,y=925+88*across(p),584+88*v
                elif tile==HOSE:
                    step=k%12
                    if step==0 and f.index%12==11:step=12
                    x,y=6+1012*u,684+215*step/12
                elif tile==BAND:
                    count=8 if self.rig.startswith('Air') else 12
                    step=k%count
                    if step==0 and f.index%count==count-1:step=count
                    x,y=6+1012*step/count,913+45*u
                else:
                    x,y=tile*92+17+55*u,982+28*v
                coords[idx].uv=(x/1024,1-y/1024)
        data.update()


def square(z,w,h,k):
    return [(x,y,z) for x,y in [(w-k,h),(-w+k,h),(-w,h-k),(-w,-h+k),
        (-w+k,-h),(w-k,-h),(w,-h+k),(w,h-k)]]


def tube(z,r):
    return [(r*cos(t*pi/6),r*sin(t*pi/6),z) for t in range(12)]


def build(b):
    def part(name,rig):
        p=Sleeve(b,name,rig,0,1)
        b.parts.append(p)
        return p

    # Narrow returns at the sleeve ends sit on the next smaller shell.
    # The other end lives underneath the previous section.
    air=part('Walkway | pressure sleeve','Air')
    faces=[ROOF,SLATE,WINDOW,INK,KEEL,INK,WINDOW,SLATE]
    air.loft(lambda i,j:faces[i] if j==0 else [IRON,CREAM,INK,GREEN,SLATE][j],
        [square(-1,1.549,1.176,.209),square(-.067,1.549,1.176,.209),
         square(-.061,1.59,1.206,.218),square(-.026,1.59,1.206,.218),
         square(-.015,1.587,1.204,.216),square(0,1.492,1.127,.192)],False)

    fuel=part('Refuelling | braided process line','Fuel')
    fuel.loft(lambda i,j:[HOSE,IRON,GREEN,INK][j],
              [tube(-1,.556),tube(-.049,.556),tube(-.042,.577),
               tube(-.017,.577),tube(0,.527)],False)

    air=part('Walkway | ship gasket and clamps','AirSeal')
    air.loft(lambda i,j:[INK,IRON,BAND,INK,CREAM,GREEN,RUBBER,INK][j],
        [square(-TIP,1.434,1.086,.195),square(-.554,1.605,1.196,.227),
         square(-.503,1.636,1.218,.256),square(-.281,1.636,1.218,.256),
         square(-.234,1.583,1.189,.241),square(-.126,1.583,1.189,.241),
         square(-.103,1.559,1.151,.23),square(-.042,1.559,1.151,.23),
         square(0,1.498,1.12,.219)],False)
    air.loft(RUBBER,[square(-.098,1.501,1.103,.221),square(-.063,1.491,1.099,.214)])
    for side in (-1,1):
        air.box(INK,side*.629,-.029,-.045,1.231,2.081,.044)
        air.panel(DOOR,side*.629,-.029,-.018,1.208,2.049)
        air.panel(RUBBER,side*.629,.301,-.015,.807,.569)
        air.panel(SKY,side*.629,.301,-.008,.731,.493)
        air.panel(ICE,side*1.314,.019,-.012,.059,1.473)
        air.box(ICE,side*1.64,0,-.379,.044,1.174,.104)

    fuel=part('Refuelling | rotary lock and seal','FuelSeal')
    fuel.loft(lambda i,j:COUPLER if j==-2 else [INK,IRON,BAND,RUST,SLATE,RUBBER,INK,IRON][j],
        [tube(-TIP,.497),tube(-.572,.569),tube(-.532,.612),tube(-.287,.612),
         tube(-.222,.592),tube(-.148,.55),tube(-.037,.55),tube(0,.489),tube(-.061,.429)])
    b.finish()


def linked(b):
    for name in ('Air','Fuel'):
        for j in range(1,SECTIONS):
            copy=b.objects[name][0].copy()
            b.context.objects.link(copy)
            copy.parent=b.control(name+' %02d'%j)


def pose(b,t):
    f=min(1,max(0,(min(t,16-t)-.85)/5.23))
    end=.007+(LENGTH-.007)*f*f*(3-2*f)
    cover=min(end/TIP,1)
    travel=max(.0001,end-cover*RECESS)
    section=(LENGTH-RECESS)/SECTIONS
    for name,x,y in [('Air',-1.721,1.29),('Fuel',1.39,.639)]:
        for j in range(SECTIONS):
            depth=min(travel,(j+1)*section)
            radius=1-.017*j
            title=name if j==0 else name+' %02d'%j
            span=min(depth,section+.064)
            b.pose(title,(x,y,depth),scale=(radius,radius,span),key=True)
        b.pose(name+'Seal',(x,y,end),scale=(1,1,cover),key=True)


def studio(b):
    scene=b.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=20
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.threads_mode='FIXED'
    scene.render.threads=5
    scene.world=bpy.data.worlds.new('Dockyard')
    scene.world.color=(.22,.265,.32)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    stage=bpy.data.collections.new('Inspection studio | render only')
    scene.collection.children.link(stage)
    focus=xyz((-.389,1.03,13.85))
    def place(o,p):
        stage.objects.link(o)
        o.location=xyz(p)
        o.rotation_euler=(focus-o.location).to_track_quat('-Z','Y').to_euler()
        return o
    scene.camera=place(bpy.data.objects.new('Inspection',bpy.data.cameras.new('Inspection')),(13,9,30))
    scene.camera.data.lens=39
    for i,(pos,tint,w,energy) in enumerate([((3,13,7),(1,.878,.723),9,2530),
              ((-9,5,15),(.636,.782,1),6,2700),((7,5,24),(.812,.862,1),5,1250)]):
        lamp=bpy.data.lights.new('Bay %d'%i,'AREA')
        lamp.energy=energy
        lamp.color=tint
        lamp.size=w
        place(bpy.data.objects.new(lamp.name,lamp),pos)
    plane=bpy.data.meshes.new('Deck')
    plane.from_pydata([xyz((x,0,z)) for x,z in [(-100,-100),(-100,100),(100,100),(100,-100)]],[],[(0,1,2,3)])
    mat=bpy.data.materials.new('Concrete')
    mat.diffuse_color=(.026,.044,.063,1)
    plane.materials.append(mat)
    stage.objects.link(bpy.data.objects.new('Floor',plane))
    stage.hide_viewport=True
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        view=area.spaces.active
        view.shading.type='MATERIAL'
        view.overlay.show_overlays=False
        view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()
        view.region_3d.view_distance=23
        view.region_3d.view_location=focus
    for f,title in [(1,'Stowed'),(42,'Release'),(90,'Extend nested sleeves'),
                   (154,'Coupled'),(245,'Return'),(373,'Secure')]:
        scene.timeline_markers.new(title,frame=f)
    bpy.context.view_layer.update()


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('transfer-bridge',args[0],5.4)
    build(b)
    linked(b)
    # Key the nested sections together so the first contact of adjacent
    # sleeves is exact even on frames around each mechanical stop.
    b.animate(16,lambda t:pose(b,t),7,stride=1)
    studio(b)
    if '--publish' in args:
        path=Path(__file__).resolve().parents[2]/'docs/hangars/ships/transfer-bridge.blend'
        path.parent.mkdir(parents=True,exist_ok=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(path),compress=True)
    if '--preview' in args:b.preview(args[args.index('--preview')+1])
    if '--publish' in args:b.export()
