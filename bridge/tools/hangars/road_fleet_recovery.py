"""Build the recovery vehicle and its editable action study with Blender 4.5.

From bridge, run the following with one scratch directory, separate from
the coaches' paint bake. Only the final step needs the bpy environment.

    python3 tools/hangars/road_fleet_recovery_paint.py OUT
    node tools/hangars/road_fleet_replay.mjs OUT
    python3 tools/hangars/road_fleet_recovery.py OUT

To refresh only animation on a hand-edited source, run the replay tool
and then road_fleet_recovery.py OUT --poses. The GLB is pose-independent.
"""
import json
import sys
from math import sin,cos,pi
from pathlib import Path
import bpy

import road_fleet as r
from road_fleet import Model,side,end,roof

base=r.base
scratch=Path(sys.argv[1])
source=base/'docs/hangars/ships/spill-kit.blend'


def animate(ob,keys):
    ob.animation_data_clear()
    ob.rotation_mode='QUATERNION'
    previous=None
    for key in keys:
        f,values=key[0],key[1:]
        # Keep adjacent quaternions on the same side of the unit sphere.
        if previous and sum(a*b for a,b in zip(values[3:7],previous[3:7]))<0:
            values[3:7]=[-a for a in values[3:7]]
        ob.location=values[:3]
        ob.rotation_quaternion=values[3:7]
        ob.scale=values[7:]
        for attr in ('location','rotation_quaternion','scale'):
            ob.keyframe_insert(data_path=attr,frame=f)
        previous=values
    for curve in ob.animation_data.action.fcurves:
        for k in curve.keyframe_points:
            k.interpolation='LINEAR'


def road_action():
    """Preview-only lane and light. Neither enters the instanced GLB."""
    cues=json.loads((scratch/'road.json').read_text())
    carrier=bpy.data.objects.get('Road • approach and departure')
    if not carrier:
        carrier=bpy.data.objects.new('Road • approach and departure',None)
        carrier.empty_display_size=.1
        bpy.context.scene.collection.objects.link(carrier)
    animate(carrier,cues['travel'])
    for name in poses:
        bpy.data.objects['Take • '+name].parent=carrier
    alarm=bpy.data.objects['Take • Alarm.0']
    slot=alarm.material_slots[0]
    if slot.link!='OBJECT':
        mat=slot.material.copy()
        mat.name='Recovery • beacon'
        slot.link='OBJECT'
        slot.material=mat
    tree=slot.material.node_tree
    tree.animation_data_clear()
    power=tree.nodes['Principled BSDF'].inputs['Emission Strength']
    for f,value in cues['beacon']:
        power.default_value=value
        power.keyframe_insert(data_path='default_value',frame=f)
    for channel in tree.animation_data.action.fcurves:
        for key in channel.keyframe_points:
            key.interpolation='LINEAR'


poses=json.loads((scratch/'pose.json').read_text())
if '--poses' in sys.argv:
    bpy.ops.wm.open_mainfile(filepath=str(source))
    bpy.context.preferences.filepaths.save_version=0
    for name,keys in poses.items():
        animate(bpy.data.objects['Take • '+name],keys)
    road_action()
    bpy.context.scene.frame_set(63)
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
    sys.exit()

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
r.enamel=r.material(scratch)
r.enamel.name='Breakwater • enamel, glass and running lights'
for im in bpy.data.images:
    if im.name.startswith('Apron_'):
        im.name=im.name.replace('Apron_','Breakwater_')
        im.filepath='//textures/'+im.name
r.kit=bpy.data.collections.new('01 • Export parts')
scene.collection.children.link(r.kit)
sides=(-1,1)
def ring(m,rows,surface,caps='steel',n=12,x=0,z=0):
    rings=[[(x+rad*cos(i*2*pi/n),y,z+rad*sin(i*2*pi/n)) for i in range(n)] for y,rad in rows]
    for k,(a,b) in enumerate(zip(rings,rings[1:])):
        for i in range(n):
            t=(i+.5)*2*pi/n
            j=(i+1)%n
            key=surface if type(surface)==str else surface[k]
            if key=='jack':key=('jack',lambda p: (i/n if p in (tuple(round(k,6) for k in a[i]),tuple(round(k,6) for k in b[i])) else (i+1)/n,1-p[1]))
            m.quad(a[i],a[j],b[j],b[i],key,(cos(t),0,sin(t)))
    m.face(rings[0],caps,(0,-1,0))
    m.face(rings[-1],caps,(0,1,0))

# Pressed alloy chassis. Fit the exposed undercarriage with a removable
# service pan, cable runs, three real axles and a pair of screw jack mounts.
m=Model('Hauler')
m.hull([(-2.495,.544,.264,.684),(-2.258,.689,.198,.722),
        (2.266,.689,.198,.722),(2.50,.582,.283,.638)],
        'steel','black','tow','tow',(.105,.063),underside='dark')
m.box(.043,.205,0,4.194,.041,.851,'steel',bottom=roof('underside',-2.054,2.14,.4255))
for s in sides:
    m.box(.02,.186,s*.472,4.225,.061,.086,'teal')
    m.box(.091,.496,s*.787,1.184,.346,.276,'dark',facing='storage')
    m.box(.913,.526,s*.758,.472,.331,.333,'steel',facing='fork')
    m.box(-2.327,.475,s*.792,.316,.386,.289,'dark',facing='chock')
    m.box(2.266,.475,s*.782,.382,.386,.312,'dark',facing='chock')
    m.box(-2.477,.561,s*.56,.031,.184,.457,'dark')
    m.quad((-2.494,.519,s*.56-.176),(-2.494,.519,s*.56+.176),
           (-2.494,.603,s*.56+.176),(-2.494,.603,s*.56-.176),'red',(-1,0,0))
for x in [-1.846,-1.017,1.685]:
    m.box(x,.308,0,.246,.214,1.42,'steel',facing='silver')
    m.box(x,.215,0,.343,.113,.357,'dark')
    m.box(x,.171,0,.215,.047,.248,'teal',bottom='pad')
    for s in sides:
        m.box(x,.700,s*.824,.777,.048,.329,'dark',facing='amber')

# Cab: swept windscreen, raised equipment roof and amber beacon sockets.
m.hull([(.583,.746,.71,1.936),(.681,.866,.685,2.012),(.791,.935,.671,2.049),
        (2.215,.935,.673,2.035,.244),(2.381,.871,.683,2.02,.247),(2.488,.761,.738,1.963,.221)],
        side('cab',.535,2.456,.658,2.102),roof('roof',.54,2.293,.922),
        end('rear',.776,.707,1.939),end('face',.761,.738,1.963),(.061,.169),underside='dark')
m.hull([(.677,.547,1.987,2.063),(.82,.651,1.99,2.101),
        (1.951,.651,1.99,2.101),(2.042,.534,1.99,2.061)],
        'teal',roof('roof',.672,2.046,.65),'steel','silver',(.012,.038),underside='black')
for s in sides:
    m.box(1.304,2.094,.553*s,.383,.102,.279,'dark',top='silver')
    m.box(.83,1.406,s*.94,.082,.969,.045,'steel')
    m.box(2.036,1.503,.95*s,.216,.173,.084,'dark',facing='silver',top='amber')
    m.box(.901,.741,s*.902,.388,.127,.152,'steel',facing='fork')
    m.box(1.031,.355,s*.841,.41,.081,.281,'silver',facing='amber')
    m.box(2.374,.675,s*.548,.236,.138,.597,'steel',front='stripe')
m.box(2.44,.637,0,.113,.154,1.477,'dark',front='stripe')
m.box(2.467,.544,0,.065,.103,1.289,'silver')
# The outboard edge is divided into matching slots. The travelling forks
# form part of the deck when retracted. The gate has its own outer channel.
m.box(-.94,.744,0,3.12,.099,1.854,'steel',facing='stripe',top='dark')
m.box(-.94,.824,-.419,3.12,.072,1.013,'teal',top=roof('bed',-2.5,.62,.931))
m.box(-.94,.964,-.888,3.12,.212,.086,'teal',facing='stripe',top='ivory')
x=-2.50
for u in [-1.87,-.86,.15,.931]:
    for v in [-.208,.208]:
        x1=min(.559,u+v-.071)
        if x1>x:
            m.box((x+x1)*.5,.824,.505,x1-x,.072,.835,'dark',top=roof('bed',-2.5,.559,.931))
        x=u+v+.071
m.box(-2.41,.956,-.024,.105,.213,1.786,'dark',top='amber',front='stripe')
m.box(-2.365,.973,.871,.21,.237,.104,'teal',facing='red')
m.box(-2.436,.738,.561,.128,.11,.437,'steel')
m.box(.556,.977,-.23,.079,.242,1.217,'dark',top='amber')
for x in [-2.32,2.274]:
    m.box(x,.675,.881,.223,.216,.118,'steel',facing='pad')
m.finish(1004)

# Hub and tread contact radius agree with spill-kit.js at all angles.
m=Model('Axle')
for s in sides:
    n=24
    def disc(r,z):return [(r*cos(i*2*pi/n),r*sin(i*2*pi/n),s*z) for i in range(n)]
    a,b=disc(.338,.695),disc(.338,1)
    def hub(p):return (.5+p[0]/.676,.5-p[1]/.676)
    for i in range(n):
        j=(i+1)%n
        t=(i+.5)*2*pi/n
        def tread(p):
            same=abs(p[0]-a[i][0])+abs(p[1]-a[i][1])<.001
            return (abs(p[2])-.695)/.305,(i%12+(0 if same else 1))/12
        m.quad(a[i],a[j],b[j],b[i],('rubber',tread),(cos(t),sin(t),0))
    m.face(b,('wheel',hub),(0,0,s))
    m.face(a,('wheel',hub),(0,0,-s))
m.finish(184)

m=Model('Lock')
m.box(-.79,.968,.963,2.64,.216,.053,'teal',facing='lock',top='amber')
for x in (-1.87,-.86,.15):
    m.quad((x-.083,.8935,.996),(x+.083,.8935,.996),
           (x+.083,.9685,.996),(x-.083,.9685,.996),'silver',(0,0,1))
m.finish(48)
m=Model('Fork')
for s in sides:
    m.box(s*.208,.829,.512,.134,.062,.858,'amber',top='fork',front='silver')
m.finish(24)
m=Model('Alarm')
for s in sides:
    ring(m,[(2.141,.111),(2.226,.104),(2.253,.077)],['beacon','amber'],'beacon',8,1.304,.553*s)
m.finish(88)

# Reversible cargo cases with reinforced corner rails and recessed handles.
m=Model('Freight')
def corners(h,hx,hz,k):
    return [(-hx+k,h,hz),(hx-k,h,hz),(hx,h,hz-k),(hx,h,k-hz),
            (hx-k,h,-hz),(k-hx,h,-hz),(-hx,h,k-hz),(-hx,h,hz-k)]
rings=[corners(y,w,d,k) for y,w,d,k in ((-.29,.339,.302,.043),
       (-.26,.355,.32,.052),(.26,.355,.32,.052),(.29,.339,.302,.043))]
for n,(a,b) in enumerate(zip(rings,rings[1:])):
    for i in range(8):
        j=(i+1)%8
        mat='steel' if i%2 or n!=1 else 'case'
        m.quad(a[i],a[j],b[j],b[i],mat,(a[i][0]+a[j][0],0,a[i][2]+a[j][2]))
m.face(rings[0],'cap',(0,-1,0))
m.face(rings[-1],'cap',(0,1,0))
m.finish(60)

m=Model('Hydraulic')
ring(m,[(0,.036),(.089,.068),(.49,.068),(.53,.054),(.546,.043),(1,.043)],'jack','silver',8)
m.finish(92)
m=Model('Pad')
m.hull([(-.189,.123,0,.046),(-.152,.156,0,.046),(.152,.156,0,.046),(.189,.123,0,.046)],
       'steel',roof('pad',-.189,.189,.156),'dark','dark',(.009,.014),underside='black')
m.finish(60)

# The packed source keeps an animation study separate from the eight
# identity mesh pivots used to batch any number of shots in the renderer.
preview=bpy.data.collections.new('00 • Take − curbside recovery')
scene.collection.children.link(preview)
scene.frame_start=1
scene.frame_end=808
scene.render.fps=24
for name,t in [('Swerve',-2.17),('Trip',0),('Roll',1),('Stopped',3),('Brace',14),('Rise',15.7),('Left case',19),('Middle case',21),('Right case',23),('Departure',30)]:
    scene.timeline_markers.new(name,frame=64+round(24*t))
for name,keys in poses.items():
    part,index=name.split('.')
    ob=r.parts[part].copy()
    ob.name='Take • '+name
    ob.rotation_mode='QUATERNION'
    preview.objects.link(ob)
    if part=='Freight':
        mat=r.enamel.copy()
        mat.name=['Dive','Sun','Cherry'][int(index)]
        graph=mat.node_tree
        bsdf=graph.nodes.get('Principled BSDF')
        base_input=bsdf.inputs['Base Color']
        mapout=base_input.links[0].from_socket
        mult=graph.nodes.new('ShaderNodeMixRGB')
        mult.location=(35,588)
        mult.blend_type='MULTIPLY'
        mult.inputs[0].default_value=1
        mult.inputs[2].default_value=[(.216,.928,.742,1),(1,.486,.059,1),(1,.194,.117,1)][int(index)]
        graph.links.new(mapout,mult.inputs[1])
        graph.links.new(mult.outputs[0],base_input)
        ob.material_slots[0].link='OBJECT'
        ob.material_slots[0].material=mat
    animate(ob,keys)
road_action()
scene.frame_set(63)
for ob in r.parts.values():ob.hide_set(True);ob.hide_render=True
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.shading.color_type='TEXTURE'
            view.region_3d.view_distance=8.31
            view.region_3d.view_location=(0,-1.6,1.08)
notes=bpy.data.texts.new('README • Spill kit')
notes.write('Breakwater three-case service hauler. The Take collection is an animated contact study in metres. Scrub frames 1 through 808. A 6 m/s approach and swerve precede impact at frame 64. The Road empty carries the approach and departure. The body, freight, lights and rams have independent tracks. Edit linked meshes in Edit Mode. The game applies its own odometry, dock location, steering, seed colours and replay clock. The original eight meshes in Export parts use game pivots. Use the included export text to write the GLB next to this file. All four PBR images are packed.')
export_code='''import bpy
bpy.ops.object.select_all(action='DESELECT')
slots=bpy.data.collections['01 • Export parts'].objects
for part in slots:
    part.hide_set(False)
    part.hide_render=False
    part.select_set(True)
bpy.ops.export_scene.gltf(filepath=bpy.path.abspath('//spill-kit.glb'),export_format='GLB',
    use_selection=True,export_materials='EXPORT',export_image_format='AUTO',
    export_yup=True,export_cameras=False,export_lights=False,export_animations=False)
for part in slots:
    part.hide_set(True)
    part.hide_render=True
'''
bpy.data.texts.new('Export toolkit.py').write(export_code)
bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)
exec(export_code.replace("bpy.path.abspath('//spill-kit.glb')","str(base/'client/assets/hangar/spill-kit.glb')"))
