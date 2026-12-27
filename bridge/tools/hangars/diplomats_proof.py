"""Paired native and dockyard proofs on identical orthographic cameras.
Temporary render geometry stays out of both masters and runtime files.
"""
from math import sin,cos,pi
import bpy
from mathutils import Vector
from diplomats_mesh import FLEET,Ship

def xyz(p):
    return (p[0],-p[2],p[1])

def original_material(surface,plate):
    mat=bpy.data.materials.new('Native '+surface)
    mat.use_nodes=True
    tree=mat.node_tree
    shader=tree.nodes['Principled BSDF']
    attr=tree.nodes.new('ShaderNodeVertexColor')
    attr.layer_name='Source colour'
    colour=attr.outputs['Color']
    if surface=='light':
        light=tree.nodes.new('ShaderNodeEmission')
        tree.links.new(colour,light.inputs['Color'])
        tree.links.new(light.outputs['Emission'],tree.nodes['Material Output'].inputs['Surface'])
        return mat
    m,r={'enamel':(.19,.39),'metal':(.54,.32),'glass':(.36,.16)}[surface]
    shader.inputs['Metallic'].default_value=m
    shader.inputs['Roughness'].default_value=r
    if plate:
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=plate
        mul=tree.nodes.new('ShaderNodeMixRGB')
        mul.blend_type='MULTIPLY'
        mul.inputs[0].default_value=1
        tree.links.new(colour,mul.inputs[1])
        tree.links.new(tex.outputs['Color'],mul.inputs[2])
        colour=mul.outputs['Color']
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Distance'].default_value=.011
        tree.links.new(tex.outputs['Color'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    tree.links.new(colour,shader.inputs['Base Color'])
    return mat

def native(scene,ship,plate):
    root=bpy.data.objects.new('Native '+ship.name,None)
    scene.collection.objects.link(root)
    for surface,layer in ship.channels.items():
        mesh=bpy.data.meshes.new('Native '+ship.name+' '+surface)
        ids=layer['indices'].reshape(-1,3)
        mesh.from_pydata([xyz(p) for p in layer['position']],[],ids.tolist())
        if 'uv' in layer:
            uv=mesh.uv_layers.new(name='Native projection')
            for loop,index in zip(uv.data,layer['indices']):loop.uv=layer['uv'][index]
        colour=mesh.color_attributes.new(name='Source colour',type='FLOAT_COLOR',domain='POINT')
        for datum,rgb in zip(colour.data,layer['color']):datum.color=(*rgb,1)
        mesh.materials.append(original_material(surface,plate if 'uv' in layer else None))
        for face in mesh.polygons:face.use_smooth=True
        mesh.update()
        mesh.normals_split_custom_set_from_vertices([xyz(p) for p in layer['normal']])
        obj=bpy.data.objects.new(mesh.name,mesh)
        scene.collection.objects.link(obj)
        obj.parent=root
    return root

def caption(scene,text,size,colour):
    data=bpy.data.curves.new(text,'FONT')
    data.body=text
    data.size=size
    data.align_x='CENTER'
    data.align_y='CENTER'
    mat=bpy.data.materials.new(text)
    mat.use_nodes=True
    tree=mat.node_tree
    light=tree.nodes.new('ShaderNodeEmission')
    light.inputs['Color'].default_value=(*colour,1)
    tree.links.new(light.outputs[0],tree.nodes['Material Output'].inputs['Surface'])
    data.materials.append(mat)
    obj=bpy.data.objects.new(text,data)
    scene.collection.objects.link(obj)
    return obj

def compare(scene,folder):
    scene.cycles.samples=5
    scene.render.resolution_x,scene.render.resolution_y=1664,1440
    scene.render.film_transparent=False
    scene.world.color=(.056,.078,.107)
    scene.camera.data.ortho_scale=53
    scene.frame_set(1)
    plate=bpy.data.images.load(str(folder/'plating.png'))
    plate.colorspace_settings.name='Non-Color'
    roots=[]
    labels=[]
    for i,name in enumerate(FLEET):
        ship=Ship(folder,name)
        x=(i%2-.5)*26.5
        y=(1.5-i//2)*10.96
        roots.append((ship,x-6.39,y,native(scene,ship,plate),bpy.data.objects[name.title()+' origin']))
        labels.append((x-6.39,y-4.87,caption(scene,f'{name.title()}   /   {ship.length} m     •     Original',.543,(.67,.839,1.))))
        labels.append((x+6.39,y-4.87,caption(scene,f'{name.title()}   /   {ship.length} m     •     Yard',.543,(1.,.796,.48))))
    cam=scene.camera
    for label,azimuth,elevation in [('Three-quarter',.728,.558),('Plan',0,pi/2-.0001),('Low-stern',2.451,-.147)]:
        cam.location=(0,96*cos(elevation),96*sin(elevation))
        cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler()
        frame=cam.rotation_euler.to_matrix()
        for ship,x,y,source,target in roots:
            scale=8.995/ship.length
            for i,obj in enumerate([source,target]):
                obj.rotation_euler=(0,0,azimuth)
                obj.scale=(scale,)*3
                obj.location=frame@Vector((x+12.78*i,y+.297,0))-Vector((0,0,ship.offset[1]*scale))
        for x,y,obj in labels:
            obj.location=frame@Vector((x,y,0))
            obj.rotation_euler=cam.rotation_euler
        bpy.context.view_layer.update()
        scene.render.filepath=str(folder/(label+'.png'))
        bpy.ops.render.render(write_still=True)


def details(scene,folder):
    scene.cycles.samples=4
    scene.render.resolution_x,scene.render.resolution_y=776,493
    scene.render.image_settings.file_format='JPEG'
    scene.render.image_settings.quality=91
    scene.frame_set(83)
    cam=scene.camera
    cam.data.type='PERSP'
    cam.data.clip_start=.05
    cam.data.clip_end=2500
    bpy.ops.mesh.primitive_plane_add(size=1800,location=(0,0,-.01))
    floor=bpy.context.object
    floor.visible_shadow=False
    plate=bpy.data.materials.new('Dry dock floor')
    plate.use_nodes=True
    plate.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value=(.117,.146,.161,1)
    floor.data.materials.append(plate)
    # A soft reflected light from the apron makes it possible to inspect
    # the inner surfaces of the shafts and the underside of the hinges.
    lamp=bpy.data.lights.new('Apron bounce','SUN')
    lamp.energy=1.63
    lamp.angle=.39
    bounce=bpy.data.objects.new('Apron bounce',lamp)
    scene.collection.objects.link(bounce)
    bounce.rotation_euler=Vector((-.31,-.327,1)).to_track_quat('-Z','Y').to_euler()
    for name in FLEET:bpy.data.objects[name.title()+' origin'].location=(0,0,0)
    views=[
      ('epsilon',(-1.762,1.673,1.673),(0,2.114,11.653),25),
      ('epsilon-shaft',(1.047,6.729,8.955),(0,6.814,15.406),26),
      ('bastion',(-37,1.66,-84),(0,19.748,-37),30),
      ('bastion-stair',(-2.68,1.651,-30.11),(0,2.893,-18.061),32),
      ('frontier',(35,1.64,59),(21,11.293,42.787),27),
      ('frontier-basket',(-3.311,1.347,-13.722),(0,2.306,-7.803),29),
      ('sounder',(-33,1.63,-69),(-10,15.663,-24),27),
      ('sounder-ramp',(13.44,1.883,-12.974),(17.8,2.464,-4.166),28),
      ('hearthline',(72,1.7,38),(23.8,19,23),29),
      ('hearthline-hoist',(28,86,87),(0,62,45),32),
      ('hearthline-lock',(13.55,58.91,59.386),(11.47,58.22,50.09),29),
      ('hearthline-stern',(51.743,67.218,137.69),(6.1,42.308,56.7),37),
      ('crown',(278,274,-538),(0,129,0),26),
      ('crown-port',(134.741,135.488,406.282),(23,88.09,188),44),
      ('crown-orbit',(-79,21,-271),(-21,99,12),30),
      ('crown-gallery',(-131,20,-69),(-173,63,48),31),
      ('lantern',(44,1.71,-51),(3,12,-2),27),
      ('patrol',(-13,1.67,-28),(0,11.413,-8.31),28),
      ('patrol-iris',(12.3,17.1,-24.5),(0,12.4,-11.8),40)]
    times={'epsilon-shaft':1,'hearthline-stern':1}
    for name,eye,at in [('patrol',(7.15,-1.18,17.2),(0,3.192,9)),
                        ('frontier',(-7.02,-.85,-25.27),(0,3.57,-18.8)),
                        ('lantern',(17.12,-1.4,30.6),(6.24,5.7,21))]:
        for frame in (1,221,241,250):
            key=f'{name}-gear-{frame:03d}'
            views.append((key,eye,at,27))
            times[key]=frame
    for key,eye,at,lens in views:
        name=key.split('-')[0]
        scene.frame_set(times.get(key,83))
        floor.hide_render=name=='crown' or eye[1]<0
        for line in FLEET:bpy.data.collections[line.title()].hide_render=line!=name
        cam.location=xyz(eye)
        cam.rotation_euler=(Vector(xyz(at))-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.lens=lens
        bpy.context.view_layer.update()
        scene.render.filepath=str(folder/('deck-'+key+'.jpg'))
        bpy.ops.render.render(write_still=True)
