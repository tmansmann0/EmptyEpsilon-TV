"""Build the full S2 Skandar in Blender and export only the visible hail geometry.

Run from bridge with blender -b -t 4 -P tools/skandar.py
Append -- --export-only after sculpting in docs/peoples/skandar.blend.
Append -- --glb /path/to/new.glb to include the complete animated body.
"""
from pathlib import Path
import sys
import json
from math import pi, radians, sin
import bpy
from mathutils import Vector as V, Quaternion
sys.path.insert(0,str(Path(__file__).resolve().parent))
from skandar_mesh import ROOT, MATERIALS, PAINTED, PIGMENTS, make_materials, scene, game, offset
from skandar_face import face, ears
from skandar_body import bones, SIDES, LEVELS

FILE=ROOT/'docs/peoples/skandar.blend'
MODULE=ROOT/'client/space/cast/aliens/skandar-model.js'

def armature(chain):
    data=bpy.data.armatures.new('Skandar • four arms')
    arm=bpy.data.objects.new('S2',data)
    bpy.context.collection.objects.link(arm)
    arm.select_set(True)
    bpy.context.view_layer.objects.active=arm
    bpy.ops.object.mode_set(mode='EDIT')
    for name,p,q,parent in chain:
        b=data.edit_bones.new(name)
        b.head,b.tail=scene(p),scene(q)
        if parent:
            b.parent=data.edit_bones[parent]
            b.use_connect=(b.head-b.parent.tail).length<.00001
        b.use_deform=True  # Keep the motion root in glTF alongside the weighted bones.
        if not name.endswith(('.L','.R')):b.align_roll(V((0,-1,0)))
        else:b.align_roll(V((0,0,1)))
    goals={}
    for name,_,end,_ in chain:
        if not name.startswith(('Forearm.','Shin.')):continue
        control=data.edit_bones.new('Reach.'+name)
        control.head=scene(end)
        control.tail=control.head+V((0,-.09,0))
        control.parent=data.edit_bones['Root']
        control.use_deform=False
        goals[name]=control.name
    bpy.ops.object.mode_set(mode='OBJECT')
    controls=data.collections.new('Optional IK targets')
    for name,target in goals.items():
        b=data.bones[target]
        controls.assign(b)
        b.color.palette='THEME03'
        ik=arm.pose.bones[name].constraints.new('IK')
        ik.name='Reach • blend from FK'
        ik.target=arm
        ik.subtarget=target
        ik.chain_count=2
        ik.use_stretch=False
        ik.influence=0
    controls.is_visible=False
    data.display_type='STICK'
    arm.show_in_front=True
    groups={}
    for b in data.bones:
        if b.name in goals.values():continue
        if b.name=='Belt' or b.name.startswith(('Panel.','Tie.')):
            group='Waist and drape'
        elif b.name.endswith(('.L','.R')):
            if '.High.' in b.name or '.Low.' in b.name:
                part='Fingers' if b.name.startswith(('Index','Middle','Outer','Thumb')) else 'Arms'
                group=part+' • '+b.name.split('.')[-2]
            else:group='Legs'
        else:group='Spine and head'
        if group not in groups:groups[group]=data.collections.new(group)
        groups[group].assign(b)
        b.color.palette='THEME04' if 'High' in group else 'THEME09' if 'Low' in group else 'THEME03'
    return arm

def actions(arm):
    """Store local rotations. Direction changes never break the joint hierarchy."""
    arm.animation_data_create()
    rig=arm.pose.bones
    rest={b.name:b.matrix_local.to_quaternion() for b in arm.data.bones}
    def rotate(name,q):
        bone=rig[name]
        bone.rotation_quaternion=rest[name].inverted()@q@rest[name]
    def aim(name,direction):
        # Each desired direction is specified in armature space.
        b=arm.data.bones[name]
        delta=(b.tail_local-b.head_local).rotation_difference(offset(direction))
        parent=poses.get(b.parent.name,Quaternion())
        rotate(name,parent.inverted()@delta)
        poses[name]=delta
    for title,gesture in [('S2 • At ease',False),('S2 • Four-hand greeting',True)]:
        action=bpy.data.actions.new(title)
        action.use_fake_user=True
        arm.animation_data.action=action
        for frame in range(1,122,6):
            phase=(frame-1)*pi/60
            a=.5-.5*sin(phase+pi/2)
            poses={}
            spread=(1-(1-a)**3) if gesture else .05*a
            for sign,s in SIDES:
                for name,*_ in LEVELS:
                    label='.'+name+s
                    high=name=='High'
                    wave=sin(phase*3+sign*.5)*spread
                    if high:
                        aim('Arm'+label,(sign*(91+9*spread),79-40*spread,8+13*spread))
                        aim('Forearm'+label,(sign*(62-43*spread+wave*16),59-162*spread,48+25*spread))
                        aim('Hand'+label,(sign*(41-39*spread+wave*36),42-117*spread,21-8*spread))
                    else:
                        aim('Arm'+label,(sign*(46+25*spread),90-19*spread,22-7*spread))
                        aim('Forearm'+label,(sign*(11-91*spread),86-26*spread,59+13*spread))
                        aim('Hand'+label,(sign*(20-52*spread),61,25-18*spread))
                    for k,digit in enumerate(('Thumb','Index','Middle','Outer')):
                        for i in range(1,4):
                            b=rig[digit+'.'+str(i)+label]
                            angle=(.11+k*.023)*(.92+sign*.25+(.5+.5*wave if high else .85*spread))
                            local=rest[b.name].inverted()@V((0,-1,0))
                            b.rotation_quaternion=Quaternion(V((local.z,0,-local.x)).normalized(),angle)
            for end,lag in [('Short',.4),('Long',0.)]:
                for j in range(3):
                    # The tail follows the preceding joint with a small delay.
                    rotate('Tie.'+end+'.'+str(j+1),Quaternion((0,1,0),
                            .022*sin(phase-lag-j*.43)*(.4+.6*spread)))
            rig['Chest'].rotation_quaternion=Quaternion((1,0,0),.023*a)
            rig['Ribs'].rotation_quaternion=Quaternion((0,1,0),.031*sin(phase))
            rig['Head'].rotation_quaternion=Quaternion((0,1,0),.14*sin(phase)*spread)@Quaternion((1,0,0),.08*a)
            for b in rig:
                if b.name not in ('Root','Pelvis') and not b.name.startswith(('Reach.','Thigh','Shin','Foot','Toe')):
                    b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
        track=arm.animation_data.nla_tracks.new()
        track.name=title
        track.strips.new(title,1,action)
        track.mute=True
        arm.animation_data.action=None
    arm.animation_data.nla_tracks[-1].mute=False
    scene_data=bpy.context.scene
    scene_data.render.fps=24
    scene_data.frame_start=1
    scene_data.frame_end=120
    for name,n in [('At ease',1),('Offer',31),('Four hands',61),('Settle',97)]:
        scene_data.timeline_markers.new(name,frame=n)
    scene_data.frame_set(61)

def studio(arm):
    sc=bpy.context.scene
    sc.render.resolution_x,sc.render.resolution_y=800,1050
    sc.render.resolution_percentage=100
    sc.render.engine='CYCLES'
    sc.cycles.samples=5
    sc.cycles.use_denoising=False
    sc.cycles.max_bounces=2
    sc.view_settings.view_transform='Standard'
    sc.world=bpy.data.worlds.new('Workshop')
    sc.world.color=(.065,.074,.112)
    for name,target,scale in [('Full body',(0,0,1),2.12),('Hail',(0,0,1.70),.62)]:
        camera=bpy.data.cameras.new(name)
        camera.type='ORTHO'
        camera.ortho_scale=scale
        obj=bpy.data.objects.new(name,camera)
        sc.collection.objects.link(obj)
        obj.location=(0,-5,target[2])
        obj.rotation_euler=(pi/2,0,0)
        if name=='Full body':sc.camera=obj
    for name,power,position,color in [('Key',185,(-2,-3,3.5),(1,.84,.73)),('Fill',100,(3,-2,2),(.72,.83,1)),
                                          ('Rim',195,(1.5,1.6,2.3),(1,.61,.32))]:
        data=bpy.data.lights.new(name,'AREA')
        data.shape='DISK'
        data.size=2
        data.energy=power
        data.color=color
        light=bpy.data.objects.new(name,data)
        sc.collection.objects.link(light)
        light.location=position
        light.rotation_euler=(V((0,0,1.1))-V(position)).to_track_quat('-Z','Y').to_euler()
    for ui in bpy.data.screens:
        for area in ui.areas:
            if area.type=='VIEW_3D':
                space=area.spaces.active
                space.region_3d.view_perspective='CAMERA'
                space.region_3d.view_camera_zoom=7
                space.shading.color_type='TEXTURE'
                space.shading.light='FLAT'
                space.overlay.show_overlays=False
            if area.type=='PROPERTIES':area.spaces.active.context='DATA'
    arm['Instructions']='Enable overlays and Pose Mode for FK. Toggle the two NLA strips to change performance. Shape keys are on Face and Ear folds.'
    notes=bpy.data.texts.new('S2 • Posing')
    notes.write("""SKANDAR    /    S2
Space plays the four-hand greeting. Frame 61 is the open pose.
Choose one NLA track at a time. Mute both for the rest pose.
Enable Show Overlays in the viewport and enter Pose Mode on S2.
High and Low distinguish the two arm pairs. Rotate bones for FK.
To pin a wrist or ankle, show Optional IK targets in Bone Collections.
Position the matching Reach bone at the desired joint. On that Forearm
or Shin raise the Reach constraint influence from 0 to 1. Key both the
target and influence when switching in an animation. Rotate Hand or
Foot for orientation. Fingers have three joints per digit.
Waist and drape contains Belt, both riding panels and both three-link
sash ties. Keep the belt on the pelvis. Rotate Panel.L and Panel.R
forward over raised thighs, then lay Tie.Short and Tie.Long over them.
Each tie has independent base, bend and tip controls.
Select Face then Object Data Properties for the mouth and all four lids.
Look moves the main eyes. Track moves the upper pair. The ear folds
and crest have their own object and keys. Reset shape keys before export.
""")
    bpy.context.preferences.filepaths.save_version=0

def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    make_materials()
    chain,parts=bones()
    rig=armature(chain)
    for m in [face(),ears()]+parts:m.build(rig)
    actions(rig)
    studio(rig)
    bpy.ops.wm.save_as_mainfile(filepath=str(FILE),compress=True)

def export_hail():
    # Discard the lower body, all bones and off-camera triangles. Export
    # the stationary shoulders separately from the turning facial rig.
    data={name:dict(points=[],indices=[],keys={}) for name in ('head','body')}
    for ob in bpy.context.scene.objects:
        if ob.get('hail_part') not in data:continue
        part=data[ob['hail_part']]
        mesh=ob.data
        mesh.calc_loop_triangles()
        ids={}
        for tri in mesh.loop_triangles:
            if min(game(mesh.vertices[i].co)[1] for i in tri.vertices)>545:continue
            slot=list(PIGMENTS).index(mesh.materials[tri.material_index].name)
            for loop in tri.loops:
                i=mesh.loops[loop].vertex_index
                u,v=mesh.uv_layers[0].data[loop].uv
                key=(i,round(u*1536,2),round((1-v)*1024,2),slot)
                if key not in ids:
                    ids[key]=len(part['points'])
                    part['points'].append([*game(mesh.vertices[i].co),*key[1:]])
                part['indices'].append(ids[key])
        if mesh.shape_keys:
            keys=mesh.shape_keys.key_blocks
            for key in list(keys)[1:]:
                delta=part['keys'].setdefault(key.name,[])
                for (i,*_),idx in ids.items():
                    v=(key.data[i].co-keys[0].data[i].co)*905
                    d=[round(x,2) for x in (v.x,v.z,-v.y)]
                    if any(d):delta.extend([idx,*d])
    payload=dict(palette=PIGMENTS,painted=sorted(PAINTED),**data)
    lines=json.dumps(payload,separators=(',',':')).replace('],[','],\n[').replace('],"','],\n"')
    MODULE.write_text('// Blender export from docs/peoples/skandar.blend via tools/skandar.py\nexport default '+lines+'\n')
    for k,m in data.items():print(k,len(m['points']),'vertices',len(m['indices'])//3,'triangles',len(m['keys']),'keys')

def export_glb(filename):
    # Convert the packed WebP to a core glTF texture in memory, leaving
    # the source file untouched. Use the two performance tracks as clips.
    sc=bpy.context.scene
    sc.frame_set(1)
    for track in bpy.data.objects['S2'].animation_data.nla_tracks:track.mute=False
    bpy.ops.export_scene.gltf(filepath=str(filename),export_format='GLB',export_image_format='JPEG',export_jpeg_quality=97,
          export_animations=True,export_animation_mode='NLA_TRACKS',export_force_sampling=True,
          export_skins=True,export_def_bones=True,export_morph=True,export_morph_normal=False,export_yup=True,
          export_cameras=False,export_lights=False,export_extras=False,export_hierarchy_full_collections=False)

if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    if '--export-only' in args:bpy.ops.wm.open_mainfile(filepath=str(FILE))
    else:build()
    export_hail()
    if '--glb' in args:export_glb(Path(args[args.index('--glb')+1]))
