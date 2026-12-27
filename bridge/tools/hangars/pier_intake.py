"""Pier equipment in metres. The mesh origin is the scanner bench on the pier.

python3 tools/hangars/pier_intake_texture.py /tmp/intake
blender -b -P tools/hangars/pier_intake.py -- /tmp/intake --proof
Add --publish to replace the packed master and game mesh in the project.
After manual edits to the packed master, --export --publish updates the GLB.
"""
import sys
import json
from pathlib import Path
from math import sin, cos, tau
import bpy
from mathutils import Vector

ROOT=Path(__file__).resolve().parents[2]
SIDES=(-1,1)

def xyz(p):
    return Vector((p[0],-p[2],p[1]))

def chamfer(x0,x1,y0,y1,r,z):
    return [(a,b,z) for a,b in [(x0+r,y0),(x1-r,y0),(x1,y0+r),(x1,y1-r),
                                  (x1-r,y1),(x0+r,y1),(x0,y1-r),(x0,y0+r)]]

class Body:
    def __init__(self):
        self.lookup={}
        self.positions=[]
        self.faces=[]
        self.charts=[]

    def face(self,tile,points,uv=None):
        if not tile:return
        ids=[]
        for p in points:
            if p not in self.lookup:
                self.lookup[p]=len(self.positions)
                self.positions.append(p)
            ids.append(self.lookup[p])
        if uv is None:
            p,q,r=map(Vector,points[:3])
            n=(q-p).cross(r-p)
            axis=max(range(3),key=lambda i:abs(n[i]))
            sx,sy=[(2,1),(0,2),(0,1)][axis]
            def span(a):
                d=[p[a] for p in points]
                return min(d),max(d)-min(d)
            x,w=span(sx)
            y,h=span(sy)
            uv=[]
            for p in points:
                u,v=(p[sx]-x)/w,(p[sy]-y)/h
                if axis!=1 and ((n[axis]>0)==(axis==0)):u=1-u
                if axis!=1 or n[1]<0:v=1-v
                uv.append((u,v))
        self.faces.append(ids)
        self.charts.append((tile,uv))

    def shell(self,back,front,edge,cap=None,end=None):
        # Faces wind counterclockwise when viewed from the user (+Z).
        n=len(back)
        for i in range(n):
            j=(i+1)%n
            self.face(edge if isinstance(edge,str) else edge[i],
                      [back[i],back[j],front[j],front[i]])
        self.face(cap,front)
        self.face(end,back[::-1])

    def box(self,x0,x1,y0,y1,z0,z1,edge,cap=None,end=None):
        def loop(z):return [(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]
        self.shell(loop(z0),loop(z1),edge,cap,end)

    def create(self,tiles,material):
        mesh=bpy.data.meshes.new('Bonded intake and parts issue')
        mesh.from_pydata([xyz(v) for v in self.positions],[],self.faces)
        if mesh.validate():raise ValueError('Invalid intake geometry')
        mesh.materials.append(material)
        uv=mesh.uv_layers.new(name='Pier enamel')
        for poly,(tile,pairs) in zip(mesh.polygons,self.charts):
            x,y,r,b=tiles[tile]
            assert len(pairs)==len(poly.loop_indices)
            for i,(u,v) in zip(poly.loop_indices,pairs):
                uv.data[i].uv=((x+(r-x)*u)/1024,1-(y+(b-y)*v)/1024)
        mesh.update()
        print('Fixture triangles',sum(len(f)-2 for f in self.faces))
        return bpy.data.objects.new('Intake',mesh)


def locker(m):
    # Deep-set pickup cassette on the mechanic's approach side. The existing
    # moving service light occupies the recessed black rail above the screen.
    x=-1.5
    def panel(w,y,b,z,r=.046):
        return chamfer(x-w,x+w,y,b,r,z)
    m.box(x-.575,x+.575,0,.223,-5.958,-5.339,(None,'gasket',None,'gasket'),'gasket','gasket')
    back=panel(.665,.114,2.336,-6.036,.117)
    front=panel(.665,.114,2.336,-5.418,.117)
    rim=panel(.597,.195,2.272,-5.298,.083)
    m.shell(back,front,('iron','navy','side','ivory','roof','ivory','side','navy'),end='rear')
    m.shell(front,rim,('rubber','coat','coat','ivory','ivory','ivory','coat','coat'))
    m.shell(rim,panel(.56,.239,2.245,-5.439,.062),'iron','rubber')
    m.box(x-.557,x+.557,.241,.823,-5.451,-5.276,('navy','navy',None,'navy'),'drawer')
    # The two vertical slides enclose a real, shaded shelf. Fingers can
    # reach over the lip without passing through the instrument fascia.
    for s in SIDES:
        a=x+s*.515
        m.box(a-.049,a+.049,.808,1.347,-5.46,-5.287,(None,'iron',None,'iron'),'orange')
    m.face('bin',[(x+u,v,-5.432) for u,v in
                  [(-.472,.832),(.472,.832),(.472,1.319),(-.472,1.319)]])
    m.box(x-.532,x+.532,.81,.891,-5.45,-5.214,
          ('iron','navy','metal','navy'),'safety')
    m.box(x-.493,x+.493,.89,.958,-5.228,-5.186,'metal','orange','navy')
    m.box(x-.488,x+.488,1.285,1.341,-5.46,-5.277,('lamp','iron',None,'iron'),'metal')
    # A tilted CRT and key group with a pale impact bumper. The cover
    # overhangs the screen, keeping the glass in partial shade.
    a=panel(.564,1.31,2.042,-5.452,.046)
    b=[(u,v,-5.183-(v-1.311)*.153) for u,v,_ in panel(.578,1.305,2.041,0,.057)]
    m.shell(a,b,('iron','ivory','orange','ivory','ivory','ivory','orange','ivory'),'issue')
    m.box(x-.563,x+.563,2.043,2.256,-5.45,-5.286,(None,'navy',None,'navy'),'brow')
    m.box(x-.537,x+.537,2.241,2.324,-5.448,-5.197,
          ('iron','orange','ivory','orange'),'ivory')


def customs(m):
    # The shutter at z=-2.558 slides in a 94 mm clear slot ahead of the
    # reveal. A conveyor can feed straight into the vault behind it.
    m.face('slats',[(-.676,0,-2.611),(.676,0,-2.611),
                    (.676,.944,-2.611),(-.676,.944,-2.611)])
    m.face('trunk',[(.676,0,-4.203),(-.676,0,-4.203),
                    (-.676,.944,-4.203),(.676,.944,-4.203)])
    m.box(-.702,.702,.806,2.711,-4.234,-4.028,
          (None,'navy','navy','navy'),'deep','rear')
    for s in SIDES:
        a=s*.631
        inside,outside=('deep','vault') if s>0 else ('vault','deep')
        m.box(a-.078,a+.078,0,2.718,-4.206,-2.606,
              (None,outside,'iron',inside),'track')
        m.box(a-.066,a+.066,.863,2.659,-2.619,-2.48,
              ('iron','navy','metal','navy'),'bay')
    m.box(-.697,.697,2.343,2.704,-4.209,-2.617,
          ('lamp',None,'roof',None),'iron')
    m.box(-.553,.553,.919,1.071,-4.04,-2.612,(None,None,'iron',None),'trunk')
    # Housing for the roller shutter, with a canted crest, warning stencil
    # and a warm work light under the lintel.
    a=chamfer(-.69,.69,2.154,2.715,.056,-2.497)
    b=chamfer(-.684,.684,2.169,2.699,.079,-2.369)
    m.shell(a,b,('lamp','orange','ivory','ivory','navy','ivory','ivory','orange'),
            'manifest','iron')
    # Return trunk and guide strip. The two runners under the parcel
    # project 1 mm beyond the lid strips and rest on the roller crowns.
    m.box(-.554,.554,.742,1.078,-4.047,.676,
          ('rubber','trunk','iron','trunk'),'navy')
    for s in SIDES:
        a=.579*s
        m.box(a-.033,a+.033,.744,1.102,-2.549,.653,
              ('iron','rail','metal','rail'),'metal')
    high=1.0805
    for j in range(4):
        z=.627-j*1.157
        m.face('rollers',[(-.546,high,z),(.546,high,z),
                          (.546,high,z-1.157),(-.546,high,z-1.157)])
    # Only the rounded leading roller is exposed at eye level.
    for j in range(5):
        def edge(k,s):
            a=k*tau/10
            return .546*s,high+.0625*(cos(a)-1),.627+.0625*sin(a)
        m.face('metal',[edge(j,-1),edge(j+1,-1),edge(j+1,1),edge(j,1)])


def scanner(m):
    # Retain the open leg space under the narrow transfer section.
    m.box(-.572,.604,0,.191,-.61,.672,
          (None,'gasket',None,'gasket'),'gasket','gasket')
    m.box(-.615,.666,.137,.938,-.672,.609,
          ('iron','base','navy','base'),None,'box')
    a=chamfer(-.714,.714,.134,1.004,.124,.589)
    b=chamfer(-.641,.641,.187,.926,.089,.713)
    m.shell(a,b,('iron','navy','orange','orange','iron','orange','orange','navy'),'feed','navy')
    for side in SIDES:
        x=.671 if side>0 else -.618
        m.box(x-.048,x+.048,.301,.404,-.706,.596,
              ('rubber','iron','rubber','iron'),'iron','iron')
    # Mushroom stop and a raised tubular guard, outside the transfer lane.
    for i,r in enumerate((.093,.081)):
        z=(.713,.751)[i]
        circle=[(.504+r*cos(k*tau/8),.701+r*sin(k*tau/8),z) for k in range(8)]
        if i:m.shell(before,circle,'iron','switch')
        before=circle
    # Chamfered gate. The pillars contain opposing optical strips. Leave the
    # front rail free for the existing approval and quarantine indicators.
    for s in SIDES:
        x=.61*s
        inside,outside=('optic','entry') if s>0 else ('entry','optic')
        m.box(x-.098,x+.098,1.116,1.919,-.711,-.488,
              (None,outside,None,inside),'column','track')
        m.box(x-.105,x+.105,.789,1.129,-.735,-.465,
              ('iron','coat','metal','coat'),'iron','iron')
        m.box(x-.101,x+.101,1.892,2.139,-.716,-.449,
              ('iron','orange','orange','orange'),'ivory','navy')
    a=chamfer(-.701,.701,1.989,2.282,.074,-.731)
    b=chamfer(-.664,.664,2.017,2.264,.062,-.441)
    m.shell(a,b,('lamp','iron','orange','orange','coat','orange','orange','iron'),
            'scanner','slats')


def finish(folder):
    mat=bpy.data.materials.new('Pier • fired enamel and oiled steel')
    mat.use_nodes=True
    mat.use_backface_culling=True
    nodes=mat.node_tree.nodes
    link=mat.node_tree.links.new
    main=nodes['Principled BSDF']
    def texture(name,y,raw=False):
        image=bpy.data.images.load(str(folder/name))
        if raw:image.colorspace_settings.name='Non-Color'
        image.pack()
        image.filepath_raw='//'+name
        node=nodes.new('ShaderNodeTexImage')
        node.location=(-771,y)
        node.image=image
        return node.outputs['Color']
    link(texture('Pier.jpg',362),main.inputs['Base Color'])
    split=nodes.new('ShaderNodeSeparateColor')
    split.location=(-373,79)
    link(texture('Steel.jpg',33,True),split.inputs['Color'])
    link(split.outputs[1],main.inputs['Roughness'])
    link(split.outputs[2],main.inputs['Metallic'])
    normal=nodes.new('ShaderNodeNormalMap')
    normal.location=(-383,-128)
    normal.inputs['Strength'].default_value=.79
    link(texture('Stamp.jpg',-286,True),normal.inputs['Color'])
    link(normal.outputs['Normal'],main.inputs['Normal'])
    link(texture('Service.png',-611),main.inputs['Emission Color'])
    main.inputs['Emission Strength'].default_value=1.77
    return mat

def rig(scene,name,data):
    obj=bpy.data.objects.new(name,data)
    scene.collection.objects.link(obj)
    return obj

def studio(scene):
    scene.world=bpy.data.worlds.new('Flight deck')
    scene.world.color=(.168,.206,.257)
    scene.render.engine='CYCLES'
    scene.cycles.samples=8
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=3
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.render.resolution_x=1072
    scene.render.resolution_y=728
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=93
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.camera=rig(scene,'At the pier',bpy.data.cameras.new('Inspection camera'))
    scene.camera.data.lens=41
    for i,(p,d,energy,color) in enumerate((
        ((4.685,6.52,1.751),4,846,(1,.93,.821)),
        ((-4.717,4.35,-2.774),2.36,515,(.79,.879,1.0)),
        ((0,4.612,-8.548),2.97,597,(1.0,.809,.619)))):
        light=bpy.data.lights.new('Work light '+str(i+1),'AREA')
        light.shape='DISK'
        light.energy=energy
        light.size=d
        light.color=color
        obj=rig(scene,light.name,light)
        obj.location=xyz(p)
        obj.rotation_euler=(xyz((-.646,1.1,-3))-obj.location).to_track_quat('-Z','Y').to_euler()
    position(scene.camera,(4.939,4.878,5.793),(-.681,1.121,-2.523),39)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            view=area.spaces.active
            view.shading.color_type='TEXTURE'
            view.overlay.show_overlays=False
            view.region_3d.view_distance=6.7
            view.region_3d.view_location=xyz((-.671,1.183,-2.171))
            view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()

def position(cam,eye,target,lens):
    cam.location=xyz(eye)
    cam.rotation_euler=(xyz(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=lens

def proof(scene,folder,prefix=''):
    bpy.ops.mesh.primitive_plane_add(size=64,location=(0,0,-.002))
    floor=bpy.data.materials.new('Apron')
    floor.diffuse_color=(.085,.113,.15,1.)
    bpy.context.object.data.materials.append(floor)
    for name,eye,at,lens in (
        ('scan',(-1.62,1.62,2.89),(0,1.29,-.87),39),
        ('locker',(-2.415,1.54,-2.73),(-1.5,1.23,-5.68),37),
        ('aisle',(-4.918,1.611,.848),(-.391,1.255,-2.388),35),
        ('vault',(1.443,1.771,-.811),(-.129,1.659,-2.706),30),
        ('reverse',(4.387,2.291,-8.028),(-.685,1.265,-2.477),37),
        ('belt',(.739,2.181,1.544),(.061,.936,.06),38)):
        position(scene.camera,eye,at,lens)
        scene.render.filepath=str(folder/(prefix+name+'.jpg'))
        bpy.ops.render.render(write_still=True)

def main():
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    folder=Path(next((a for a in args if not a.startswith('--')),'.')).resolve()
    master=(ROOT/'docs/hangars/ships' if '--publish' in args else folder)/'pier-intake.blend'
    asset=(ROOT/'client/assets/hangar' if '--publish' in args else folder)/'pier-intake.glb'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    if '--export' in args:
        bpy.ops.wm.open_mainfile(filepath=str(master))
    else:
        body=Body()
        locker(body)
        customs(body)
        scanner(body)
        mesh=body.create(json.loads((folder/'pier.json').read_text()),finish(folder))
        scene=bpy.context.scene
        scene.collection.objects.link(mesh)
        studio(scene)
        bpy.ops.wm.save_as_mainfile(filepath=str(master),compress=True)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.data.objects['Intake'].select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',use_selection=True,
                              export_materials='EXPORT',export_image_format='AUTO',
                              export_animations=False,export_yup=True,export_normals=True,
                              export_cameras=False,export_lights=False)
    if '--proof' in args:proof(bpy.context.scene,folder)

if __name__=='__main__':main()
