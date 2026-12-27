"""Build the editable deck crew library in Blender 4.5 LTS.

Run with blender -b -P tools/peoples/deck-blender.py -- INPUT.json.gz OUTPUT.blend
Add --render for a PNG contact sheet or --verify for a saved-file pose check.
The same arguments work with the standalone bpy interpreter.
"""
from base64 import b64decode
from collections import defaultdict
from tempfile import TemporaryDirectory
from math import pi, sin, cos
import gzip
import json
from pathlib import Path
from runpy import run_path
import sys
import bpy
from mathutils import Matrix, Vector, Quaternion

args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
source, output = (Path(x).resolve() for x in args[:2])
with gzip.open(source, 'rt') as src:
    data=json.load(src)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.fps=data['fps']
scene.frame_start, scene.frame_end = 1, data['frames']
scene.unit_settings.system='METRIC'
scene.render.resolution_percentage=100
scene.render.engine='CYCLES'
scene.cycles.samples=6
scene.cycles.use_denoising=True
scene.cycles.max_bounces=2
scene.view_settings.view_transform='Standard'
scene.world=bpy.data.worlds.new('Bay • ambient')
scene.world.color=(.009,.016,.029)
bpy.context.preferences.filepaths.save_version=0
# Y up, +Z forward in the engine -> Z up, -Y forward in the editor.
C=Matrix.Rotation(pi/2,4,'X')

def collection(title):
    group=bpy.data.collections.new(title)
    scene.collection.children.link(group)
    return group

def obj(group,title,resource,where=(0,0,0)):
    o=bpy.data.objects.new(title,resource)
    o.location=where
    group.objects.link(o)
    return o

def packed_image(i,url):
    header,encoded=url.split(',',1)
    suffix={'data:image/png;base64':'png','data:image/webp;base64':'webp',
            'data:image/jpeg;base64':'jpg'}[header]
    with TemporaryDirectory() as directory:
        path=Path(directory)/f'Deck-{i+1:02d}.{suffix}'
        path.write_bytes(b64decode(encoded,validate=True))
        image=bpy.data.images.load(str(path))
        image.colorspace_settings.name='sRGB'
        image.pack()
        image.filepath_raw='//'+path.name
        return image

atlases=[packed_image(i,url) for i,url in enumerate(data['images'])]
finish=run_path(str(Path(__file__).with_name('deck-finishes.py')))['finish']

def material(title,light=False,base=None,metal=0,image=None):
    mat=bpy.data.materials.new(title)
    mat.use_nodes=True
    nodes,links=mat.node_tree.nodes,mat.node_tree.links
    shader=nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value=.49 if metal else .74
    shader.inputs['Metallic'].default_value=metal
    shader.inputs['Specular IOR Level'].default_value=.21 if base is None else .025
    target=shader.inputs['Emission Color' if light else 'Base Color']
    if light:
        shader.inputs['Emission Strength'].default_value=1.55
        shader.inputs['Base Color'].default_value=(.006,.009,.011,1)
    if base is None:
        paint=nodes.new('ShaderNodeVertexColor')
        paint.layer_name='Pigment'
        paint.location=(-380,260)
        color=paint.outputs['Color']
        if image is not None:
            paint.location=(-700,260)
            texture=nodes.new('ShaderNodeTexImage')
            texture.location=(-700,100)
            texture.image=image
            mix=nodes.new('ShaderNodeMixRGB')
            mix.blend_type='MULTIPLY'
            mix.inputs[0].default_value=1.
            mix.location=(-360,220)
            links.new(color,mix.inputs[1])
            links.new(texture.outputs['Color'],mix.inputs[2])
            color=mix.outputs['Color']
        links.new(color,target)
    else:
        mat.diffuse_color=target.default_value=(*base,1)
    return mat

luminous=material('Crew • instruments and light',True)

def matrix(frame,i,rest=False):
    j=1+i*10
    scale=(1,1,1) if rest else tuple(max(1e-6,v) for v in frame[j+7:j+10])
    return Matrix.LocRotScale(Vector(frame[j:j+3]),Quaternion(frame[j+3:j+7]),Vector(scale))

def world(skeleton,frame,rest=False):
    transforms=[]
    for i,bone in enumerate(skeleton):
        p=bone['parent']
        transforms.append((C if p<0 else transforms[p]) @ matrix(frame,i,rest))
    return transforms

def bind_transforms(actor):
    # A Cervical helper shares either Thorax or Head coordinates,
    # depending on which end of the neck the artist modeled first.
    # The first idle sample may already contain a pitch and translation,
    # so reconstruct their common rest before building the skin.
    skeleton=actor['skeleton']
    rest=world(skeleton,actor['bind'],rest=True)
    ids={b['name']:i for i,b in enumerate(skeleton)}
    for i,b in enumerate(skeleton):
        if 'bindSpace' in b:
            rest[i]=rest[ids[b['bindSpace']]].copy()
    return rest

def category(name):
    if name.startswith(('Signal.','Transit','Work','Torque','Arc','Ball','Prop','Juggle','Cascade',
                        'Mess cup','Extinguisher','Scan line','Touch indicator','Foam nozzle','Handoff')): return 'Equipment'
    if name.startswith(('Arm','Elbow','Hand','Grip','Index','Upper','Forearm','Wrist','Palp')):
        return 'Lower arms' if 'Low' in name or 'Aux' in name else 'Arms'
    if name.startswith(('Thigh','Foot','Knee','Shin','Patella','Hamstring','Calf','UpperThigh','Toe','Coxa','Tarsus','Femur','Tibia','Leg')):return 'Locomotion'
    if name.startswith(('Coat','Wrap','Caudal','Tail ')):return 'Drape and tail'
    return 'Core and face'

def control_shape(name,planes,n=24):
    # These are pose widgets only. They have no scene objects or materials
    # in the render layers and can be shown without un-hiding equipment.
    vertices=[]
    edges=[]
    for plane in planes:
        base=len(vertices)
        for i in range(n):
            p=[0,0,0]
            p[plane[0]]=cos(2*pi*i/n)
            p[plane[1]]=sin(2*pi*i/n)
            vertices.append(p)
            edges.append((base+i,base+(i+1)%n))
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,edges,[])
    return bpy.data.objects.new(name,mesh)
ring=control_shape('Outline • base',[(0,2)])
handle=control_shape('Outline • endpoint',[(0,1),(1,2),(0,2)],8)

def control_layer(bone,helpers):
    # Collection visibility only. Keep the actual chain directions and
    # constraint axes independent of how the artist browses the rig.
    name=bone.name
    if not bone.use_deform:return 'Reach targets'
    if name in helpers:return 'Deformation helpers'
    if name.startswith(('Talon ', 'Spur ', 'Dewclaw.', 'Middle.', 'Outer.', 'Index.', 'Grip.')):
        return 'Fingers and claws'
    if name.startswith(('Head','Chelicera.','Palp.','Orbit','Sensillum.','Flagellum.',
                        'Iris drive','Focus index','Gimbal','Bearing.','Receiver',
                        'Deflector.','Signal bank')):
        return 'Face and sensors'
    if name.startswith(('Flute ', 'Solar sail ', 'Mantle ', 'Pectoral','Oath cord','Revel sash','Elytron.')):
        return 'Drape and tail'
    if name.startswith(('Lift rotor','Trim pod ')):return 'Propulsion'
    part=category(name)
    return 'Body' if part=='Core and face' else part

def armature(group,label,skeleton,rest):
    data=bpy.data.armatures.new(label)
    rig=obj(group,label,data)
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    names=[]
    reaches=[]
    fitted=any(b['name'].startswith('Quadriceps.') for b in skeleton)
    for i,b in enumerate(skeleton):
        bone=data.edit_bones.new(b['name'])
        names.append(bone.name)
        p=b['parent']
        if p>=0:bone.parent=data.edit_bones[names[p]]
        m=rest[i]
        bone.head=m.translation
        # Aim the working chains at the adjacent joint so IK can use real
        # elbow/knee axes. Leave optical shutters on the native stretch axes.
        nxt=next((j for j,t in enumerate(skeleton) if t['parent']==i and
                  category(t['name'])==category(b['name']) and
                  category(b['name']) in ('Arms','Lower arms','Locomotion')),None)
        axes=m.to_3x3()
        direction=axes@Vector((0,1,0))
        roll=axes@Vector((0,0,1))
        # In these rigs, a straight upwards parent and a nearly vertical
        # downwards child lose precision in Blender's edit-to-rest basis.
        # Point the pelvis and shoes forwards. Turn the hidden knee and
        # ankle helpers across the joint. Use whole local axes to preserve
        # the independent stretch channels through deep folds.
        if fitted:
            if b['name']=='Pelvis' or b['name'].startswith('Foot.'):
                direction,roll=roll,direction
            elif b.get('bindSpace')=='Pelvis' and skeleton[p]['name'].startswith(('Thigh.', 'Shin.')):
                direction=axes@Vector((1,0,0))
        length=.08
        if nxt is not None and (rest[nxt].translation-bone.head).length>.012:
            bone.tail=rest[nxt].translation
        else:
            bone.tail=bone.head+direction*length
        bone.align_roll(roll)
        if p>=0 and (bone.head-bone.parent.tail).length<.00001 and category(b['name']) in ('Arms','Lower arms','Locomotion'):
            bone.use_connect=True
        # The wrist is a skin-space helper on the shared arm rig. One
        # optional reach per endpoint, including the eight numbered feet.
        if ('bindSpace' not in b and b['name'].startswith(('Hand.','Foot.','Wrist.','Tarsus.','Tarsus '))
                and p>=0 and skeleton[p]['parent']>=0):
            reaches.append((p,bone.head.copy(),b['name']))
    targets=[]
    for i,point,name in reaches:
        tip=data.edit_bones.new('Reach.'+name)
        tip.head=point
        tip.tail=point+Vector((0,-.115,0))
        tip.use_deform=False
        tip.parent=data.edit_bones[names[0]]
        targets.append((names[i],tip.name))
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.select_set(False)
    data.display_type='STICK'
    rig.show_in_front=True
    groups={}
    helpers={b['name'] for b in skeleton if 'bindSpace' in b}
    for bone in data.bones:
        part=control_layer(bone,helpers)
        if part not in groups:groups[part]=data.collections.new(part)
        groups[part].assign(bone)
        bone.color.palette={'Arms':'THEME04','Lower arms':'THEME09','Locomotion':'THEME03',
                            'Face and sensors':'THEME06','Fingers and claws':'THEME09',
                            'Drape and tail':'THEME08','Deformation helpers':'THEME13',
                            'Reach targets':'THEME01','Equipment':'THEME02'}.get(part,'THEME05')
    for pose in rig.pose.bones:
        if pose.name.startswith(('Reach.','Hand','Foot','Tarsus')) or pose.name=='Deck':
            base=pose.name=='Deck'
            radius=.42 if base else .078 if pose.name.startswith('Reach.') else .046
            pose.custom_shape=ring if base else handle
            pose.use_custom_shape_bone_size=False
            pose.custom_shape_scale_xyz=(radius,radius,radius)
    for end,name in targets:
        constraint=rig.pose.bones[end].constraints.new('IK')
        constraint.name='Optional reach'
        constraint.target=rig
        constraint.subtarget=name
        constraint.chain_count=2
        constraint.use_stretch=False
        constraint.influence=0
    if targets:groups['Reach targets'].is_visible=False
    if 'Equipment' in groups:groups['Equipment'].is_visible=False
    if 'Deformation helpers' in groups:groups['Deformation helpers'].is_visible=False
    if 'Body' in groups:data.collections.active=groups['Body']
    rig['Blink']=0.
    rig.id_properties_ui('Blink').update(min=0.,max=1.,default=0.,description='Close both lids or optical shutters')
    return rig,names

def skin(group,rig,names,rest,part,actor):
    pts=part['points']
    indices=part['indices']
    colors=part['colors']
    joints=part['joints']
    verts=[]
    weights=defaultdict(lambda:defaultdict(list))
    mixed=dict(part['mixed'])
    for k,j in enumerate(joints):
        # All positive influences must use a common local bind space.
        # Otherwise a single Blender rest vertex cannot represent them.
        for bone,value in mixed.get(k,((j,1.),)):
            if bone!=j and rest[bone]!=rest[j]:
                raise ValueError(('Incompatible local coordinates',part['name'],k,names[bone],names[j]))
            weights[bone][value].append(k)
        verts.append(rest[j]@Vector(pts[k*3:k*3+3]))
    mesh=bpy.data.meshes.new(part['name'])
    # Welding a mirrored portrait seam can collapse triangles onto one
    # edge. Exclude those zero-area faces before Blender computes normals.
    faces=[indices[k:k+3] for k in range(0,len(indices),3)
           if len(set(indices[k:k+3]))==3]
    mesh.from_pydata(verts,[],faces)
    mesh.validate()
    mesh.update()
    mesh.polygons.foreach_set('use_smooth',[True]*len(mesh.polygons))
    # UV seams at the jaw retain the same shading as the live mesh.
    if part['normals']:
        norms=part['normals']
        axes=[m.to_3x3() for m in rest]
        mesh.normals_split_custom_set_from_vertices(
            [axes[j]@Vector(norms[k*3:k*3+3]) for k,j in enumerate(joints)])
    model=obj(group,rig.name+' • '+part['name'],mesh)
    part['object']=model.name
    model.parent=rig
    for j,by_value in weights.items():
        group_index=model.vertex_groups.new(name=names[j])
        for value,ids in by_value.items():group_index.add(ids,value,'REPLACE')
    mod=model.modifiers.new('Deck • pose','ARMATURE')
    mod.object=rig
    mod.use_deform_preserve_volume=False
    paint=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    paint.data.foreach_set('color',[v for i in range(0,len(colors),3) for v in (*colors[i:i+3],1)])
    if 'atlas' in part:
        coords=part['uv']
        uv=mesh.uv_layers.new(name='Atlas')
        loops=[0]*len(mesh.loops)
        mesh.loops.foreach_get('vertex_index',loops)
        uv.data.foreach_set('uv',[v for i in loops for v in coords[2*i:2*i+2]])
    image=atlases[part['atlas']] if 'atlas' in part else None
    finish(model,names,part,actor,image,material,luminous)
    if part['blink']:
        model.shape_key_add(name='Basis')
        key=model.shape_key_add(name='Blink')
        delta=part['blink']
        for k,j in enumerate(joints):
            offset=Vector(delta[k*3:k*3+3])
            if offset.length_squared:key.data[k].co+=rest[j].to_3x3()@offset
        drive_key(key,rig,'["Blink"]')
    for name,rows in part.get('expressions',{}).items():
        key=model.shape_key_add(name=name,from_mix=False)
        key.slider_min=-1.
        for index,x,y,z in rows:
            key.data[index].co+=rest[joints[index]].to_3x3()@Vector((x,y,z))

def drive_key(key,rig,path,channel='value'):
    driver=key.driver_add(channel).driver
    driver.type='AVERAGE'
    source=driver.variables.new()
    source.type='SINGLE_PROP'
    source.targets[0].id=rig
    source.targets[0].data_path=path
    return driver

# The clips are linear between sampled frames. Retain a key at each turn
# and remove a run only if interpolation reproduces every original sample
# to within 1e-7. A constant curve still needs its first key so switching
# duties can clear the previous action's value.
def linear_points(values):
    if max(values)-min(values)<1e-6:return [1,values[0]]
    start=0
    keys=[1,values[0]]
    lo,hi=-float('inf'),float('inf')
    for i in range(1,len(values)):
        slope=(values[i]-values[start])/(i-start)
        if not lo<=slope<=hi:
            start=i-1
            keys.extend((i,values[start]))
            lo,hi=-float('inf'),float('inf')
            slope=values[i]-values[start]
        radius=1e-7/(i-start)
        lo=max(lo,slope-radius)
        hi=min(hi,slope+radius)
    keys.extend((len(values),values[-1]))
    return keys

LINEAR=bpy.types.Keyframe.bl_rna.properties['interpolation'].enum_items['LINEAR'].value

def curve(action,group,path,channel,values):
    points=linear_points(values)
    fc=action.fcurves.new(path,index=channel,action_group=group)
    # linear_points already emits sorted, unique frames. Skip fc.update()
    # so Blender needn't store two unused Bézier handles per linear key.
    # The handles stay automatic and regenerate on edits in the Graph Editor.
    keys=fc.keyframe_points
    keys.add(len(points)//2)
    keys.foreach_set('co',points)
    keys.foreach_set('interpolation',[LINEAR]*len(keys))

def fit_costume(o,seat):
    # Work on the appended deck copy only. Match the corner-angle shading
    # of the runtime exporter while retaining crisp soles, lips and clasps.
    mesh=o.data
    textile={'coat','pants','leather','boot','border','braid','edge','sash','wrist','cuff','clasp'}
    ids={i for i,mat in enumerate(mesh.materials) if mat.name in textile}
    if not ids:return
    def match(patches):
        changes={}
        for name,entries in patches.items():
            for pos,fitted,influences in entries:
                key=(name,tuple(pos))
                if key in changes and changes[key]!=(fitted,influences):
                    raise ValueError(('Conflicting seam',o.name,key))
                changes[key]=(fitted,influences)
        seen=set()
        updates={}
        for face in mesh.polygons:
            mat=mesh.materials[face.material_index].name
            for i in face.vertices:
                key=(mat,tuple(mesh.vertices[i].co))
                if key in changes:
                    if i in updates and updates[i]!=changes[key]:
                        raise ValueError(('Conflicting S2 corner',o.name,i))
                    updates[i]=changes[key]
                    seen.add(key)
        if len(seen)!=len(changes):
            raise ValueError(('Unmatched cloth vertices',o.name,len(changes)-len(seen)))
        return updates

    # Match both passes against the unaltered source corners. The shape
    # key itself is relative to the fitted garment on the appended rig.
    folds=match(seat['patches'][o.name]) if o.name in seat['patches'] else {}
    if o.name in data['tailoring']:
        updates=match(data['tailoring'][o.name])
        for i,(co,influences) in updates.items():
            mesh.vertices[i].co=co
            if influences:
                for g in list(group.group for group in mesh.vertices[i].groups):
                    o.vertex_groups[g].remove([i])
                for name,weight in influences:
                    o.vertex_groups[name].add([i],weight,'REPLACE')
        print('Fitted',o.name,len(updates),'vertices',flush=True)
    if folds:
        # The runtime inverse for these offsets uses linear skinning.
        # Dual quaternions lift the hem away from the seat. Match the
        # linear blend on this garment only, leaving the source intact.
        for mod in o.modifiers:
            if mod.type=='ARMATURE':mod.use_deform_preserve_volume=False
        if not mesh.shape_keys:o.shape_key_add(name='Basis')
        key=o.shape_key_add(name='Seat fold',from_mix=False)
        for i,(offset,probe) in folds.items():
            key.data[i].co=mesh.vertices[i].co+Vector(offset)
        seat['vertices'][o.name]=[(i,probe) for i,(_,probe) in folds.items()]
        print('Seat fold',o.name,len(folds),'vertices',flush=True)
    for face in mesh.polygons:
        if face.material_index in ids:face.use_smooth=True
    mesh.set_sharp_from_angle(angle=pi/3)
    mesh.update()

def skandar(group,label,actor):
    # The original S2 lives in its scene's master collection. Append all
    # character objects with their native weights, keys, shaders and NLA.
    file=Path(__file__).resolve().parents[2]/'docs/peoples/skandar.blend'
    with bpy.data.libraries.load(str(file),link=False) as (src,dst):
        dst.objects=[n for n in src.objects if n not in ('Full body','Hail','Key','Fill','Rim')]
        dst.texts=['S2 • Posing']
    seat=actor['seat']
    seat['vertices']={}
    for o in dst.objects:
        group.objects.link(o)
        if o.type=='MESH':fit_costume(o,seat)
    missing=(set(data['tailoring'])|set(seat['patches']))-{o.name for o in dst.objects}
    if missing:raise ValueError(('No matching S2 object',missing))
    if seat['vertices'].keys()!=seat['patches'].keys():raise ValueError('Missing S2 seat fold')
    rig=next(o for o in dst.objects if o.name=='S2')
    actor['source_meshes']={o.name:(len(o.data.vertices),len(o.data.polygons),len(o.vertex_groups))
                            for o in dst.objects if o.type=='MESH'}
    rig.name=label
    for track in rig.animation_data.nla_tracks:track.mute=True
    for bone in rig.pose.bones:bone.matrix_basis=Matrix.Identity(4)
    skeleton=actor['skeleton']
    names=[b['name'] for b in skeleton]
    rest=[]
    equipment=[]
    for i,(name,b) in enumerate(zip(names,skeleton)):
        if name in rig.data.bones:
            rest.append(rig.data.bones[name].matrix_local.copy())
        elif category(name)=='Equipment' and b['parent']>=0:
            rest.append(rest[b['parent']]@matrix(actor['bind'],i,rest=True))
            equipment.append(i)
        else:
            raise ValueError('No matching S2 bone for '+name)
    rig.select_set(True)
    bpy.context.view_layer.objects.active=rig
    bpy.ops.object.mode_set(mode='EDIT')
    # The runtime also keys translations of the shoulder joints
    # and the forearm, palm, shin and sole for extended reaches. Keep the same parent and rest
    # matrices, but unlock those offsets on the appended copy.
    for bone in rig.data.edit_bones:
        if bone.name.startswith(('Arm.', 'Forearm.', 'Hand.', 'Thigh.', 'Shin.', 'Foot.')):
            bone.use_connect=False
    for i in equipment:
        m=rest[i]
        bone=rig.data.edit_bones.new(names[i])
        bone.parent=rig.data.edit_bones[names[skeleton[i]['parent']]]
        bone.head=m.translation
        bone.tail=bone.head+m.to_3x3()@Vector((0,.065,0))
        bone.align_roll(m.to_3x3()@Vector((0,0,1)))
    bpy.ops.object.mode_set(mode='OBJECT')
    rig.select_set(False)
    tools=rig.data.collections.new('Equipment')
    for i in equipment:
        bone=rig.data.bones[names[i]]
        tools.assign(bone)
        bone.color.palette='THEME02'
        rig.pose.bones[names[i]].scale=matrix(actor['bind'],i).to_scale()
    tools.is_visible=False
    return rig,names,rest

def face_keys(rig,actor,library):
    help_text={'GazeX':'Look along local X','GazeY':'Look along local Y',
               'Signal':'Speech or indicator intensity','Focus':'Concentration to the right, surprise to the left',
               'Smile':'Raise the corners of the mouth','Brow':'Raise or lower the brow'}
    shapes=defaultdict(list)
    for o in rig.children:
        if o.type=='MESH' and o.data.shape_keys:
            for key in o.data.shape_keys.key_blocks:shapes[key.name].append(key)
    start=1+len(actor['skeleton'])*10
    for i,name in enumerate(actor['morphs'],start):
        values={d:[f[i] for f in frames] for d,frames in actor['clips'].items()}
        if actor['species']=='skandar' and all(abs(v)<1e-6 for track in values.values() for v in track):continue
        if name not in shapes:raise ValueError('No matching facial shape for '+name)
        label='Face • '+name
        path=f'["{label}"]'
        rig[label]=0.
        for key in shapes[name]:
            key.slider_min=min(key.slider_min,min(map(min,values.values())))
            key.slider_max=max(key.slider_max,max(map(max,values.values())))
        rig.id_properties_ui(label).update(min=min(k.slider_min for k in shapes[name]),
                                           max=max(k.slider_max for k in shapes[name]),
                                           description=help_text.get(name,name))
        for key in shapes[name]:drive_key(key,rig,path)
        for duty,track in values.items():curve(library[duty],'Face',path,0,track)

def actions(rig,names,rest,actor):
    # M[i] is a runtime bind transform. R[i] is the Blender edit bone.
    # Desired pose = animated world matrix @ inv(M[i]) @ R[i].
    # Cancel the parent's world transform to obtain matrix_basis locally.
    left,right=[],[]
    for i,name in enumerate(names):
        ref=rig.data.bones[name].matrix_local
        p=actor['skeleton'][i]['parent']
        left.append(ref.inverted()@(C if p<0 else rest[p]))
        right.append(rest[i].inverted()@ref)
    rig.animation_data_create()
    clips=actor['clips']
    library={}
    for duty in clips:
        act=bpy.data.actions.new(rig.name+' • '+duty.capitalize())
        act.use_fake_user=True
        library[duty]=act
    for i,name in enumerate(names):
        # Every clip keys the same channels. Omitting a curve which happens
        # to be zero in one duty would leave the last duty's rotation in place.
        tracks={}
        for duty,frames in clips.items():
            samples=[]
            previous=None
            for frame in frames:
                loc,q,scale=(left[i]@matrix(frame,i)@right[i]).decompose()
                if previous and q.dot(previous)<0:q.negate()
                previous=q
                samples.append((*loc,*q,*scale))
            tracks[duty]=list(zip(*samples))
        for k in range(10):
            path,channel=('location',k) if k<3 else ('rotation_quaternion',k-3) if k<7 else ('scale',k-7)
            default=1 if k==3 or k>=7 else 0
            if all(max(abs(v-default) for v in t[k])<1e-6 for t in tracks.values()):continue
            for duty,track in tracks.items():
                curve(library[duty],name,rig.pose.bones[name].path_from_id(path),channel,track[k])
    if actor['skins'][0]['blink']:
        for duty,frames in clips.items():
            curve(library[duty],'Eyes','["Blink"]',0,[f[0] for f in frames])
    if actor['morphs']:face_keys(rig,actor,library)
    if actor.get('seat'):
        rig['Seat fold']=0.
        rig.id_properties_ui('Seat fold').update(min=0.,max=1.,default=0.)
        for name in actor['seat']['vertices']:
            key=bpy.data.objects[name].data.shape_keys.key_blocks['Seat fold']
            drive_key(key,rig,'["Seat fold"]')
        # Write zero as well as one. A cut from Eat to any other action
        # should release the cloth without relying on a previous frame.
        for duty,frames in clips.items():
            curve(library[duty],'Drape','["Seat fold"]',0,[f[-1] for f in frames])
    # Keep the other actions when a numbered actor collection is appended.
    rig['Duties']=library
    rig.animation_data.action=library[actor['role']]
    return right

# Keep the entire photographic set separate so the characters can be
# appended to a shot one collection at a time.
stage=collection('Studio • illuminated flight line')
fixtures=collection('Studio • lighting and cameras')
deck=material('Deck • slate',base=(.037,.058,.088))
inset=material('Deck • recess',base=(.017,.029,.053))
panel=material('Deck • carbon',base=(.009,.017,.029))
registry=material('Deck • registry',True,(.004,.008,.014))
registry.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0,0,0,1)
registry.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=0
edge=material('Deck • aluminium',base=(.087,.131,.199))
letter=material('Deck • lettering',True,(.74,.84,1.))
muted=material('Deck • legend',True,(.32,.43,.59))

def mess_stool(rig):
    # Keep the prop in the studio, outside the numbered actor collection.
    group=bpy.data.collections.new('Props • Mess seating')
    stage.children.link(group)
    # Radius, height and finish up to the next ring. The top matches
    # the pier's 540 mm deck height and 301 mm seat radius.
    profile=[(.289,0,0),(.212,.075,1),(.098,.075,0),(.079,.383,1),
             (.142,.383,1),(.31,.46,1),(.303,.46,2),(.301,.54,2)]
    n=12
    points=[(r*cos(i*2*pi/n),r*sin(i*2*pi/n),z) for r,z,_ in profile for i in range(n)]
    faces=[]
    for j in range(len(profile)-1):
        for i in range(n):
            a,b=j*n+i,j*n+(i+1)%n
            faces.append((a,b,b+n,a+n))
    faces.extend((tuple(reversed(range(n))),tuple(range(len(points)-n,len(points)))))
    mesh=bpy.data.meshes.new('Mess stool')
    mesh.from_pydata(points,[],faces)
    for mat in (panel,edge,material('Seat • garnet',base=(.231,.039,.07))):
        mesh.materials.append(mat)
    for face in mesh.polygons:
        face.material_index=profile[face.index//n][2]
        face.use_smooth=len(face.vertices)==4
    mesh.polygons[-2].material_index=0
    mesh.set_sharp_from_angle(angle=pi/3)
    mesh.update()
    seat=obj(group,'Mess stool • '+rig.name,mesh)
    seat.parent=rig
    for channel in ('hide_viewport','hide_render'):
        driver=drive_key(seat,rig,'["Seat fold"]',channel)
        driver.type='SCRIPTED'
        driver.variables[0].name='fold'
        driver.expression='fold < 0.5'
    return seat.name

def panel_box(name,xyz,dims,surface,bevel=.01):
    w,d,h=(v*.5 for v in dims)
    vertices=[(x,y,z) for z in (-h,h) for x,y in ((-w,-d),(w,-d),(w,d),(-w,d))]
    faces=[(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    o=obj(stage,name,mesh,xyz)
    mesh.materials.append(surface)
    # Solid viewport mode also shows the set in its assigned colors.
    paint=mesh.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    paint.data.foreach_set('color',list(surface.diffuse_color)*len(vertices))
    if bevel:
        mod=o.modifiers.new('Edge break','BEVEL')
        mod.width=bevel
        mod.segments=2
    return o

def type_line(x,y,z,txt,size,surface,align='LEFT',spacing=1.03):
    font=bpy.data.curves.new('Label','FONT')
    font.body=txt.upper()
    font.align_x=align
    font.align_y='CENTER'
    font.space_character=spacing
    font.size=size
    font.resolution_u=5
    o=obj(stage,txt,font,(x,y,z))
    o.rotation_euler.x=pi/2
    o.color=surface.diffuse_color
    font.materials.append(surface)

def camera(title,center,span,tilt=.127):
    cam=bpy.data.cameras.new(title)
    cam.type='ORTHO'
    cam.ortho_scale=span
    o=obj(fixtures,title,cam,Vector(center)+Vector((0,-16,16*tilt)))
    o.rotation_euler=(Vector(center)-o.location).to_track_quat('-Z','Y').to_euler()
    return o

def light(title,power,where,point,rgb,size,height=None):
    lamp=bpy.data.lights.new(title,'AREA')
    lamp.shape='RECTANGLE' if height else 'DISK'
    lamp.size=size
    if height:lamp.size_y=height
    lamp.color=rgb
    lamp.energy=power
    o=obj(fixtures,title,lamp,where)
    o.rotation_euler=(Vector(point)-o.location).to_track_quat('-Z','Y').to_euler()

def lineup():
    pitch=3.02
    portraits=[]
    for i,(a,rig_name,_,_) in enumerate(actors):
        rig=bpy.data.objects[rig_name]
        x,y,z=((i%4-1.5)*pitch,0,(1-i//4)*2.77)
        if i>=12:
            # The side bays have their own lighting outside the register.
            x,z=8.47,2.77*(0,1,-1)[i-12]
            light('Side rim',74,(x,.82,z+2.2),(x,0,z+1.12),(.31,.66,1),2.25,.73)
            light('Side key',103,(x-1.2,-2.2,z+2.25),(x,0,z+1.13),(1,.82,.708),2.45,1.56)
            light('Side fill',52,(x+1.5,-1.8,z+.75),(x,0,z+1.27),(.54,.71,1),1.75,1.31)
        rig.location=(x,y,z)
        if a.get('seat'):a['seat']['stool']=mess_stool(rig)
        rig.rotation_euler.z=[.06,.38,-.23,-.57,.08,.21,-.27,-.22,.25,.52,-.34,-.28,-.32,-.22,.41][i]
        accent=tuple((int(a['colors'][2][j:j+2],16)/255)**2.2 for j in (1,3,5))
        bar=material('Edge • '+a['post'],True,accent)
        panel_box('Bay',(x,1.42,z+.982),(2.993,.09,2.731),inset,.025)
        panel_box('Inset',(x,1.32,z+.984),(2.87,.16,2.524),deck,.075)
        panel_box('Backplane',(x,1.205,z+.997),(2.62,.094,2.375),inset,.057)
        panel_box('Plinth',(x,.254,z-.172),(2.98,2.15,.344),registry,.028)
        panel_box('Plate',(x,.234,z-.013),(2.914,2.078,.025),deck,.01)
        panel_box('Registry',(x,-.822,z-.331),(2.98,.058,.382),registry,.018)
        for s in (-1,1):
            panel_box('Guide rail',(x+s*1.351,1.147,z+1.098),(.046,.051,1.892),edge,.006)
            panel_box('Approach light',(x+s*1.351,1.114,z+1.781),(.021,.02,.39),bar,.004)
            panel_box('Foot strip',(x+s*1.214,.164,z+.002),(.026,1.802,.006),edge,0)
            for n in range(3):
                panel_box('Index',(x+s*(1.256+.062*n),-.668,z+.003),(.022,.119,.009),bar,0)
        panel_box('Callsign',(x-1.32,-.867,z-.329),(.041,.02,.23),bar,.004)
        title=a['species']+(' · float' if a['form']=='floating' else '')
        type_line(x-1.206,-.861,z-.269,title,.175,letter,spacing=1.086)
        faction=a['post']
        if data.get('wardrobe') and a.get('outfit'):
            faction=a['outfit'].replace('tee','T-shirt').capitalize()+'  /  '+a['sex']
        if data.get('looks'):faction=a['portrait'].capitalize()+'  /  '+str(a['seed'])
        if data.get('anatomy'):faction='Training  /  '+a['sex']
        type_line(x-1.206,-.861,z-.423,faction,.104,muted,spacing=1.12)
        type_line(x+1.293,-.861,z-.355,a['role'],.116,bar,'RIGHT',1.085)
        type_line(x+1.293,-.861,z-.228,f'{i+1:02d}',.086,muted,'RIGHT',1.19)
        floating=a['form']=='floating'
        cam=camera(f"{i+1:02d} • {a['species']} · {a['post']}",(x,y,z+1.115),3.28)
        portraits.append((cam,rig,floating))
    for row in (-1,0,1):
        z=row*2.77
        light('Bay rim',245,(0,.82,z+2.196),(0,0,z+1.12),(.31,.66,1.),11.2,.73)
        light('Bay key',253,(-1.64,-2.63,z+2.14),(.14,0,z+1.13),(1.,.82,.708),9.8,1.56)
        light('Bay fill',103,(3.14,-2.174,z+.78),(2.,0,z+1.27),(.54,.71,1.),5.8,1.31)
    scene.camera=camera('00 • Cast register',(0,0,.826),12.49)
    scene.render.resolution_x,scene.render.resolution_y=2360,1710
    # Measure the assigned duty in each numbered camera, including props
    # and tilted crests. Keep each camera fixed while the clip plays.
    bounds={cam:[0,0,0] for cam,_,_ in portraits}
    for frame in sorted(set([28,*data['checkFrames']])):
        scene.frame_set(frame)
        graph=bpy.context.evaluated_depsgraph_get()
        for cam,rig,_ in portraits:
            lo,hi,half=bounds[cam]
            view=cam.matrix_world.inverted()
            for o in rig.children:
                if o.type!='MESH' or o.hide_render:continue
                mesh=o.evaluated_get(graph)
                transform=view@mesh.matrix_world
                for corner in mesh.bound_box:
                    point=transform@Vector(corner)
                    lo=min(lo,point.y)
                    hi=max(hi,point.y)
                    half=max(half,abs(point.x))
            bounds[cam]=lo,hi,half
    for cam,_,floating in portraits:
        lo,hi,half=bounds[cam]
        aspect=scene.render.resolution_x/scene.render.resolution_y
        cam.data.ortho_scale=max(.68 if floating else 2.12,2.32*half,1.15*aspect*(hi-lo))
        cam.location=cam.matrix_world@Vector((0,(hi+lo)/2,0))

def setup_editor():
    # Present the register on launch. Leave modeling, animation and
    # paint workspaces in their native views with overlays available.
    for screen in bpy.data.screens:
        if screen!=bpy.context.screen:continue
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.region_3d.view_perspective='CAMERA'
            view.region_3d.view_camera_zoom=5
            view.region_3d.view_camera_offset=(0,0)
            view.clip_start=.008
            view.shading.type='MATERIAL'
            view.shading.use_scene_world=True
            view.shading.use_scene_lights=True
    start=bpy.data.objects[actors[0][1]]
    start.select_set(True)
    bpy.context.view_layer.objects.active=start
    guide=bpy.data.texts.new('START HERE • Deck crew')
    guide_text="""FLIGHT DECK     /     CHARACTER LIBRARY

Press Space to preview each crew member's assigned duty.
Open a numbered collection to select the matching armature.
Each actor has its own numbered actions. Skandar adds Juggle.
Use Dope Sheet > Action Editor to switch by number and duty.
Walking is in place. Key the armature object for travel.

Turn on overlays (Shift Alt Z) and enter Pose Mode for bone controls.
Pick a bone collection to isolate the high and low arms, legs or tools.
For a hand or foot target, enable Reach targets. Position its Reach bone
at the wrist, ankle or tarsus. Raise Optional reach on the corresponding
forearm, shin or tibia.
The Blink property drives linked eyelids. Tavi uses the original S2 rig
and facial shapes. Its controls are under Optional IK targets. Set Reach •
blend from FK on a forearm or shin. See S2 • Posing for the source controls.
The original NLA strips are muted while a numbered duty is active.
In 06 Eat, Seat fold tucks the coat onto the studio stool. The stool
appears with the pose and stays in the studio when you append the rig.
Clips are seven-second samples. Copy an action before editing its keys.

Camera 00 shows the lineup. Camera 13 frames the floating Ghost.
Cameras 02 and 14 show the male and female Osari of the Tide Guard.
Each numbered camera frames one actor. All images are embedded.
The two Studio collections contain the presentation set and lights.
Append a numbered collection alone to carry its rig into another scene.
The role on a plinth names its original assignment.
"""
    if data.get('wardrobe'):
        guide_text=guide_text.replace('CHARACTER LIBRARY','CIVILIAN WARDROBE')
        guide_text=guide_text.replace('In 06 Eat','In 14 Eat')
        guide_text=guide_text.replace('Camera 13 frames the floating Ghost.',
                                     'Camera 13 shows the scarf. Camera 14 shows Tavi. Camera 15 shows the short dress.')
        guide_text=guide_text.replace('Cameras 02 and 14 show the male and female Osari of the Tide Guard.',
                                     'Cameras 01 to 06 show Human styles. Cameras 07 to 12 show Osari styles.')
    if data.get('looks'):
        guide_text="""DECK CREW    /    CHARACTER STUDIES

Read each column from top to bottom. The seed, physique, costume and
lighting are held constant. Compare the Classic, Dawn and Dusk cuts.
The same four subjects are in the motion viewer under Compare looks.

01–04 Classic   |   05–08 Dawn   |   09–12 Dusk
Human 31 and 65   /   Osari 31 and 96

Select a rig and change its Action in the Dope Sheet to play Idle,
Greet, Panic, Relief, Pose, Negotiate or Scan. The rig's custom
properties drive the expression shapes. Turn on overlays to pose.
Each outfit is training wear. These studies use the full deck rigs.
"""
    if data.get('anatomy'):
        guide_text="""DECK CREW    /    TRAINING

Twelve Human and Osari rigs in training wear. Use camera 00 for
the whole group. The numbered cameras frame individual actors.
The move on each plinth is the active exercise when the file opens.

Select the armature in the numbered collection and choose an
exercise in the Action Editor. Each rig has its own matching set
of actions. All atlas images are embedded. To carry a single
actor into a different scene append its numbered collection.

The same joints control the torso, hips, knees and elbows under
the full wardrobe. The extra bands in a jacket or plated uniform
follow the body through the turn.
"""
    guide.write(guide_text+"""
EDITING A CREW MEMBER

In the Outliner, choose the numbered camera and press Ctrl Numpad 0.
Camera 00 returns to the register. For fine edits, select the mesh,
toggle overlays with Shift Alt Z and use Numpad / for Local View.

On a deck mesh enter Edit Mode, deselect all, then open Vertex Groups.
Choose a Pick • group and press Select. These locked masks include
overlapping regions and are independent of bone weights. Material
Properties > Select isolates just the faces assigned to one finish.

Each finish multiplies Pigment by the same packed atlas used on deck.
In the Shader Editor, lower Fine relief to zero for a smooth finish.
Make a single-user copy before changing a material shared by actors.

On a deck rig, use Face and sensors or Fingers and claws to find the
small controls. Deformation helpers follow the working bones. They
are hidden initially. Face sliders are in Object > Custom Properties.
Select the Face curves in the Graph Editor to retime a glance or voice.
The original Skandar body retains its own materials, groups and controls.
""")

actors=[]
for i,a in enumerate(data['actors']):
    label=f"{i+1:02d} {a['post']} · {a['species'].capitalize()}"
    if a['form']=='floating':label+=' · Float'
    if a['species']=='osari':label+=' · '+a['sex'].capitalize()
    if data.get('wardrobe') and a.get('outfit'):label+=' · '+a['outfit']
    if data.get('looks'):label+=' · '+a['portrait'].capitalize()
    group=collection(label)
    if a['species']=='skandar':
        rig,names,bind=skandar(group,label,a)
    else:
        bind=bind_transforms(a)
        rig,names=armature(group,label,a['skeleton'],bind)
    for part in a['skins']:skin(group,rig,names,bind,part,a)
    for k in ('faction','species','role','seed','form','sex','stature','uniform','character','outfit','portrait'):
        if a.get(k) is not None:rig[k]=a[k]
    for field,value in a.get('build',{}).items():rig['build.'+field]=value
    correction=actions(rig,names,bind,a)
    actors.append((a,rig.name,names,correction))
    print('Built',label,flush=True)

def verify():
    packed=[im for im in bpy.data.images if im.packed_file]
    source_images=6 if any(a['species']=='skandar' for a in data['actors']) else 0
    if len(packed)<len(data['images'])+source_images:raise ValueError('Missing embedded textures')
    print('Packed images',len(packed),flush=True)
    peak,count=0,0
    skin_peak,skin_count=0,0
    fold_peak,fold_count=0,0
    mask_count=0
    for a,rig_name,_,_ in actors:
        rig=bpy.data.objects[rig_name]
        duties=rig['Duties']
        if set(duties)!=set(a['clips']) or any(
                not act.use_fake_user or act.name!=rig_name+' • '+duty.capitalize()
                for duty,act in duties.items()):
            raise ValueError(('Invalid action library',rig_name))
        for part in a['skins']:
            model=bpy.data.objects[part['object']]
            masks=[g for g in model.vertex_groups if g.name.startswith('Pick • ')]
            if not masks or any(not g.lock_weight or g.name in rig.data.bones for g in masks):
                raise ValueError(('Invalid edit masks',model.name))
            mask_count+=len(masks)
            if len(model.data.vertices)!=len(part['joints']) or not model.data.materials:
                raise ValueError(('Invalid painted mesh',model.name))
        for name,source_counts in a.get('source_meshes',{}).items():
            o=bpy.data.objects[name]
            counts=(len(o.data.vertices),len(o.data.polygons),len(o.vertex_groups))
            if source_counts!=counts or o.parent!=rig:raise ValueError(('Invalid S2 mesh',name))
        if a['species']=='skandar' and len(rig.animation_data.nla_tracks)!=2:
            raise ValueError('Missing S2 source strips')
    print('Edit masks',mask_count,flush=True)
    for duty in dict.fromkeys(k for a in data['actors'] for k in a['clips']):
        for a,rig_name,_,_ in actors:
            if duty not in a['clips']:continue
            bpy.data.objects[rig_name].animation_data.action=bpy.data.actions[rig_name+' • '+duty.capitalize()]
        for frame in data['checkFrames']:
            scene.frame_set(frame)
            graph=bpy.context.evaluated_depsgraph_get()
            for a,rig_name,names,correction in actors:
                if duty not in a['clips']:continue
                rig=bpy.data.objects[rig_name]
                sample=a['clips'][duty][frame-1]
                expected=world(a['skeleton'],sample)
                for i,name in enumerate(names):
                    delta=rig.pose.bones[name].matrix-expected[i]@correction[i]
                    error=max(abs(v) for row in delta for v in row)
                    if error>.0005:raise ValueError((frame,rig_name,duty,name,error))
                    peak=max(peak,error)
                    count+=1
                for part in a['skins']:
                    if part['blink']:
                        keys=bpy.data.objects[part['object']].data.shape_keys.key_blocks
                        if abs(keys['Blink'].value-sample[0])>.0005:
                            raise ValueError((frame,rig_name,duty,'Blink driver'))
                    if not part['probe']:continue
                    model=bpy.data.objects[part['object']].evaluated_get(graph)
                    vertices=model.data.vertices
                    coords=part['checks'][f'{duty}-{frame}']
                    for k,index in enumerate(part['probe']):
                        x,y,z=coords[3*k:3*k+3]
                        error=(vertices[index].co-Vector((x,-z,y))).length
                        if error>.00002:raise ValueError((frame,rig_name,duty,'Skin',index,error))
                        skin_peak=max(skin_peak,error)
                        skin_count+=1
                if abs(rig.get('Blink',0)-sample[0])>.0005:raise ValueError((frame,rig_name,duty,'Blink'))
                if a.get('seat'):
                    seat=a['seat']
                    stool=bpy.data.objects[seat['stool']]
                    if stool.hide_render!=(sample[-1]<.5) or stool.hide_viewport!=stool.hide_render:
                        raise ValueError((frame,rig_name,duty,'Stool visibility'))
                    coords=seat['checks'][f'{duty}-{frame}']
                    for name,probes in seat['vertices'].items():
                        model=bpy.data.objects[name].evaluated_get(graph)
                        if abs(model.data.shape_keys.key_blocks['Seat fold'].value-sample[-1])>.0005:
                            raise ValueError((frame,rig_name,duty,'Seat fold driver'))
                        for index,k in probes:
                            error=(model.data.vertices[index].co-Vector(coords[3*k:3*k+3])).length
                            if error>.00002:raise ValueError((frame,rig_name,duty,'Seat fold',index,error))
                            fold_peak=max(fold_peak,error)
                            fold_count+=1
                for i,key in enumerate(a['morphs'],1+len(names)*10):
                    if abs(rig.get('Face • '+key,0)-sample[i])>.0005:
                        raise ValueError((frame,rig_name,duty,key))
                    if 'Face • '+key in rig:
                        for o in rig.children:
                            keys=o.data.shape_keys
                            if keys and key in keys.key_blocks and abs(keys.key_blocks[key].value-sample[i])>.0005:
                                raise ValueError((frame,rig_name,duty,'Shape driver',key))
    for a,rig_name,_,_ in actors:
        bpy.data.objects[rig_name].animation_data.action=bpy.data.actions[rig_name+' • '+a['role'].capitalize()]
    scene.frame_set(28)
    targets=0
    error_max=0.
    for _,rig_name,_,_ in actors:
        rig=bpy.data.objects[rig_name]
        for end in rig.pose.bones:
            link=end.constraints.get('Optional reach') or end.constraints.get('Reach • blend from FK')
            if not link:continue
            target=rig.pose.bones[link.subtarget]
            desired=end.tail.lerp(end.parent.head,.073)
            # Move towards the parent, within the chain's reach.
            initial=target.matrix.copy()
            goal=initial.copy()
            goal.translation=desired
            target.matrix=goal
            link.influence=1
            bpy.context.view_layer.update()
            error=(end.tail-desired).length
            if error>.005:raise ValueError((rig_name,end.name,'Reach error',error))
            targets+=1
            error_max=max(error,error_max)
            link.influence=0
            target.matrix=initial
            bpy.context.view_layer.update()
    print('Weighted vertex samples',skin_count,'max error mm',1000*skin_peak,flush=True)
    print('Seat fold samples',fold_count,'max error mm',1000*fold_peak,flush=True)
    print('IK targets',targets,'max error mm',1000*error_max,flush=True)
    print('Reopened project.',count,'joint samples. Max matrix error',peak,'actions',len(bpy.data.actions),flush=True)


lineup()
setup_editor()
scene.frame_set(28)
scene.render.image_settings.file_format='PNG'
scene.render.filepath='//'+output.with_suffix('.png').name
bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
if '--verify' in args:
    bpy.ops.wm.open_mainfile(filepath=str(output))
    scene=bpy.context.scene
    verify()
    scene.frame_set(28)
if '--render' in args:
    if '--proof' in args:
        scene.render.resolution_percentage=55
        scene.cycles.samples=3
    scene.render.filepath=str(output.with_suffix('.png'))
    bpy.ops.render.render(write_still=True)
