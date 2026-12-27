"""Assemble the original fleet in Blender at yard scale.

Use diplomats.mjs then diplomats_paint.py first with an ordinary Python interpreter.
Run this file with the bpy interpreter, a working folder and --publish.
Use --export --publish alone to export hand edits to the packed master.
"""
import json
import sys
from math import pi,cos,sin
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector, Matrix

sys.path.insert(0,str(Path(__file__).resolve().parent))
from diplomats_mesh import FLEET, GAP, Ship, airframe

ROOT=Path(__file__).resolve().parents[2]
def xyz(p):
    x,y,z=p
    return Vector((x,-z,y))


def finish(folder):
    mat=bpy.data.materials.new('Fleet • plated hulls and field emitters')
    mat.use_nodes=True
    mat.use_backface_culling=True
    shader=mat.node_tree.nodes['Principled BSDF']
    link=mat.node_tree.links.new
    def texture(filename,y,raw=False):
        image=bpy.data.images.load(str(folder/filename))
        if raw:image.colorspace_settings.name='Non-Color'
        image.pack()
        image.filepath_raw='//'+filename
        node=mat.node_tree.nodes.new('ShaderNodeTexImage')
        node.location=(-732,y)
        node.image=image
        node.label=filename
        return node.outputs['Color']
    link(texture('Livery.jpg',372),shader.inputs['Base Color'])
    surface=mat.node_tree.nodes.new('ShaderNodeSeparateColor')
    surface.location=(-403,124)
    link(texture('Alloy.jpg',49,True),surface.inputs['Color'])
    link(surface.outputs[1],shader.inputs['Roughness'])
    link(surface.outputs[2],shader.inputs['Metallic'])
    normal=mat.node_tree.nodes.new('ShaderNodeNormalMap')
    normal.location=(-403,-113)
    normal.inputs['Strength'].default_value=.79
    link(texture('Relief.jpg',-288,True),normal.inputs['Color'])
    link(normal.outputs['Normal'],shader.inputs['Normal'])
    link(texture('Fields.png',-601),shader.inputs['Emission Color'])
    shader.inputs['Emission Strength'].default_value=3.0
    return mat



def build_part(part,regions,mat):
    mesh=bpy.data.meshes.new(part.name)
    mesh.from_pydata([xyz(p) for p in part.verts],[],[row[0] for row in part.faces])
    mesh.materials.append(mat)
    uv=mesh.uv_layers.new(name='Original livery')
    normals=[]
    size=regions['_size']
    for face,(indices,key,coords,shade) in zip(mesh.polygons,part.faces):
        x0,y0,x1,y1,turn=regions[key]
        for index,(u,v) in zip(face.loop_indices,coords):
            if turn:u,v=v,1-u
            uv.data[index].uv=((x0+(x1-x0)*u)/size,1-(y0+(y1-y0)*v)/size)
        if shade is not None:
            face.use_smooth=True
            normals.extend(xyz(p) for p in shade)
        else:normals.extend([face.normal.copy()]*len(indices))
    if mesh.validate():raise ValueError('Invalid geometry on '+part.name)
    mesh.update()
    mesh.normals_split_custom_set(normals)
    obj=bpy.data.objects.new(part.name,mesh)
    if part.parts:
        assert min(part.hinges)>0 and max(part.hinges)==len(part.parts)
        ids=mesh.attributes.new('_hinge','FLOAT','POINT')
        ids.data.foreach_set('value',np.asarray(part.hinges,dtype=np.float32))
        obj['parts']=part.parts
    return obj

def landing_rig(line,stock,root,obj,part):
    """One editable shared mesh. Masked instances preview the exact links
    baked onto that mesh, with the technician car boarding independently."""
    stock.objects.link(obj)
    line.objects.unlink(obj)
    for link in part.parts:
        group=obj.vertex_groups.new(name=link['name'])
        group.add([i for i,k in enumerate(part.hinges) if k==link['id']],1.,'REPLACE')
    for link in part.parts:
        label=part.name+' '+link['name']
        arm=bpy.data.objects.new(label,None)
        arm.parent=root
        arm.empty_display_size=.2
        line.objects.link(arm)
        piece=obj.copy()
        piece.name=label+' • skin'
        del piece['parts']
        line.objects.link(piece)
        piece.parent=arm
        piece.modifiers.new('Rigid mechanism','MASK').vertex_group=link['name']
        pivot=xyz(link['pivot'])
        piece.location=-pivot
        # One common lift clock followed by the landing gear clock.
        if link['name'].startswith('lift'):
            frames=(168,194,313,339)
        else:frames=(195,248,259,312)
        a,b,c,d=frames
        for u in (0,1):
            t=link['end'] if u else link['start']
            arm.location=pivot+xyz(link['travel'])*u
            arm.rotation_euler=xyz(link['axis'])*(link['radians']*u)
            for frame in (a+(b-a)*t,d-(d-c)*t):
                arm.keyframe_insert(data_path='rotation_euler',frame=frame)
                arm.keyframe_insert(data_path='location',frame=frame)
        for curve in arm.animation_data.action.fcurves:
            for point in curve.keyframe_points:point.interpolation='LINEAR'

def assembly(scene,folder):
    positions={
        'crown':(0,0,288),'epsilon':(-213,0,-113),'hearthline':(-44,0,-105),
        'bastion':(67,0,-60),'frontier':(57,0,-183),'sounder':(160,0,-183),
        'lantern':(161,0,-57),'patrol':(237,0,-146)}
    regions=json.loads((folder/'regions.json').read_text())
    mat=finish(folder)
    far=bpy.data.collections.new('Distance models')
    scene.collection.children.link(far)
    stock=bpy.data.collections.new('Landing gear masters')
    scene.collection.children.link(stock)
    scene.frame_start,scene.frame_end=1,339
    scene.render.fps=24
    notes={}
    for name in FLEET:
        ship=Ship(folder,name)
        parts=airframe(ship,regions)
        low=airframe(ship,regions,True)[0]
        parts=[part for part in (*parts,low) if part]
        line=bpy.data.collections.new(name.title())
        scene.collection.children.link(line)
        root=bpy.data.objects.new(name.title()+' origin',None)
        root.empty_display_size=1.1
        root.location=xyz(positions[name])
        line.objects.link(root)
        for part in parts:
            obj=build_part(part,regions,mat)
            if part.name.endswith('-far'):
                far.objects.link(obj)
                obj.location=root.location
                continue
            line.objects.link(obj)
            obj.parent=root
            if part.parts:
                landing_rig(line,stock,root,obj,part)
                continue
            if not part.name.endswith('-work'):continue
            control=bpy.data.objects.new(ship.job['job'],None)
            line.objects.link(control)
            control.parent=root
            obj.parent=control
            for key,value in ship.job.items():obj[key]=value
            p=xyz(ship.job['pivot'])
            obj.location=-p
            for frame,t in [(1,0),(18,0),(68,1),(100,1),(151,0),(168,0)]:
                control.location=p+xyz(ship.job['travel'])*t
                control.rotation_euler=xyz(ship.job['axis'])*(ship.job['radians']*t)
                control.keyframe_insert(data_path='rotation_euler',frame=frame)
                control.keyframe_insert(data_path='location',frame=frame)
        measures={p.name.split('-')[-1]:p.tris for p in parts}
        notes[name]={**ship.job,'source':ship.triangles(),'triangles':measures}
        print(name,ship.triangles(),measures)
    (folder/'measurements.json').write_text(json.dumps(notes,indent=2))
    far.hide_viewport=far.hide_render=True
    stock.hide_viewport=stock.hide_render=True
    for f,label in [(1,'Rest'),(18,'Begin cycle'),(68,'Service position'),(100,'Return'),
                    (168,'Boarded'),(195,'Retract feet'),(248,'Flight'),
                    (259,'Lower feet'),(312,'Touchdown'),(339,'Disembark')]:
        scene.timeline_markers.new(label,frame=f)
    scene.frame_set(1)
    bpy.context.view_layer.update()

def studio(scene):
    scene.world=bpy.data.worlds.new('Dry dock')
    scene.world.color=(.218,.25,.306)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.use_denoising=True
    scene.cycles.max_bounces=2
    scene.render.threads_mode='FIXED'
    scene.render.threads=2
    scene.render.resolution_x,scene.render.resolution_y=1640,1170
    scene.render.resolution_percentage=100
    scene.render.filepath='//Yard-'
    rig=bpy.data.collections.new('Inspection')
    scene.collection.children.link(rig)
    def place(data,eye):
        obj=bpy.data.objects.new(data.name,data)
        rig.objects.link(obj)
        obj.location=xyz(eye)
        obj.rotation_euler=(xyz((0,0,0))-obj.location).to_track_quat('-Z','Y').to_euler()
        return obj
    scene.camera=place(bpy.data.cameras.new('Fleet'),(186,946,-1024))
    scene.camera.data.type='ORTHO'
    scene.camera.data.ortho_scale=932
    for i,(eye,power,colour) in enumerate([
            ((263,329,-316),2.11,(1,.914,.836)),
            ((-430,260,-126),1.03,(.811,.885,1)),
            ((-121,226,311),2.27,(.791,.913,1))]):
        lamp=bpy.data.lights.new('Light '+str(i),'SUN')
        lamp.color=colour
        lamp.energy=power
        lamp.angle=.224
        place(lamp,eye)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            view=area.spaces.active
            view.clip_end=7500
            view.shading.type='SOLID'
            view.shading.color_type='TEXTURE'
            view.overlay.show_overlays=False
            view.region_3d.view_distance=783
            view.region_3d.view_rotation=scene.camera.rotation_euler.to_quaternion()

def export(path):
    bpy.data.collections['Landing gear masters'].hide_viewport=False
    bpy.data.collections['Distance models'].hide_viewport=False
    bpy.data.collections['Distance models'].hide_render=False
    bpy.context.view_layer.update()
    bpy.ops.object.select_all(action='DESELECT')
    for name in FLEET:
        for part in ('hull','work','gear','far'):
            if name=='crown' and part=='gear':continue
            obj=bpy.data.objects[name+'-'+part]
            obj.parent=None
            obj.matrix_world=Matrix.Identity(4)
            obj.select_set(True)
    bpy.context.view_layer.update()
    bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,
                              export_materials='EXPORT',export_image_format='AUTO',export_extras=True,export_attributes=True,
                              export_animations=False,export_yup=True,export_normals=True,
                              export_cameras=False,export_lights=False)

def main():
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    folder=Path(next((a for a in args if not a.startswith('--')),'.')).resolve()
    master=(ROOT/'docs/hangars/ships' if '--publish' in args else folder)/'diplomats.blend'
    asset=(ROOT/'client/assets/hangar' if '--publish' in args else folder)/'diplomats.glb'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    if '--export' not in args and '--proof-only' not in args and '--inspect-only' not in args:
        scene=bpy.context.scene
        assembly(scene,folder)
        studio(scene)
        bpy.ops.wm.save_as_mainfile(filepath=str(master),compress=True)
    else:bpy.ops.wm.open_mainfile(filepath=str(master))
    if '--proof-only' not in args and '--inspect-only' not in args:export(asset)
    if '--proof' in args or '--proof-only' in args:
        from diplomats_proof import compare
        bpy.ops.wm.open_mainfile(filepath=str(master))
        compare(bpy.context.scene,folder)
    if '--inspect' in args or '--inspect-only' in args:
        from diplomats_proof import details
        bpy.ops.wm.open_mainfile(filepath=str(master))
        details(bpy.context.scene,folder)

if __name__=='__main__':main()
