"""Shared orthographic texture baker for the original apron assets.

Use a packed, editable Blender master as the source. Separate the faces
that require their own visibility (a hatch, the ramp, the ship's deck).
Bake paint, self-occlusion, window light and engraving into a single atlas
for a deliberately simplified silhouette. No external image files.
"""
from pathlib import Path
import tempfile
import numpy as np
from salvager_studio import *

# Each direction lists the two signed axes seen by the inspection lens.
# The cross product of right and up points towards the camera.
VIEWS={'left':(3,2),'right':(-3,2),'near':(1,2),'away':(-1,2),'top':(1,-3),'base':(1,3)}
X,Y,Z=Vector((1,0,0)),Vector((0,1,0)),Vector((0,0,1))
BASIS={i:a for i,a in zip((1,2,3,-1,-2,-3),(X,Y,Z,-X,-Y,-Z))}
BACK=C.inverted()


def coated(scene,reach):
    # Use the authored pigment and emission inputs. An occlusion pass
    # captures the small bevels without imprinting any particular sun.
    for mat in bpy.data.materials:
        if not mat.use_nodes or not mat.name.startswith('Dockyard'):continue
        tree=mat.node_tree
        bs=tree.nodes.get('Principled BSDF')
        paint=bs.inputs['Base Color'].links[0].from_socket
        light=bs.inputs['Emission Color'].links[0].from_socket
        output=tree.nodes.get('Material Output')
        ao=tree.nodes.new('ShaderNodeAmbientOcclusion')
        ao.samples=6
        ao.inputs['Distance'].default_value=reach
        tree.links.new(paint,ao.inputs['Color'])
        mix=tree.nodes.new('ShaderNodeMixRGB')
        mix.blend_type='MIX'
        mix.inputs[0].default_value=.67
        tree.links.new(paint,mix.inputs[1])
        tree.links.new(ao.outputs['Color'],mix.inputs[2])
        hot=tree.nodes.new('ShaderNodeMixRGB')
        hot.blend_type='ADD'
        hot.inputs[0].default_value=1.
        tree.links.new(mix.outputs[0],hot.inputs[1])
        tree.links.new(light,hot.inputs[2])
        emit=tree.nodes.new('ShaderNodeEmission')
        tree.links.new(hot.outputs[0],emit.inputs['Color'])
        tree.links.new(emit.outputs[0],output.inputs[0])
    scene.render.engine='CYCLES'
    scene.cycles.samples=3
    scene.cycles.use_denoising=False
    scene.cycles.max_bounces=1
    scene.render.threads_mode='FIXED'
    scene.render.threads=5
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='Standard'
    scene.view_settings.look='None'
    scene.render.film_transparent=True
    scene.render.image_settings.color_mode='RGBA'


class Sheet:
    def __init__(self,source,width,height,reach):
        self.source,self.w,self.h,self.reach=source,width,height,reach
        self.tiles={}

    def chart(self,name,section,face,box,uv,frame,filter_fn,eye=200):
        x,y,w,h=box
        assert x>=0 and y>=0 and x+w<=self.w and y+h<=self.h
        u,v=VIEWS[face]
        low,high,bottom,top=uv
        span=max(high-low,(top-bottom)*w/h)
        pad=span*1.007
        cu,cv=(low+high)/2,(bottom+top)/2
        tile=dict(x=x,y=y,w=w,h=h,u=u,v=v,cu=cu,cv=cv,span=pad,frame=frame,filter=filter_fn,eye=eye)
        self.tiles[name]=tile

    def coord(self,name,pos):
        t=self.tiles[name]
        w,h=t['w'],t['h']
        a=(pos.dot(BASIS[t['u']])-t['cu'])*w/t['span']+w/2
        b=(pos.dot(BASIS[t['v']])-t['cv'])*w/t['span']+h/2
        return ((t['x']+min(w-1.8,max(1.8,a)))/self.w,
                (t['y']+min(h-1.8,max(1.8,b)))/self.h)

    def bake(self,path):
        bpy.ops.wm.open_mainfile(filepath=str(ROOT/'docs/hangars/ships'/(self.source+'.blend')),load_ui=False)
        scene=bpy.context.scene
        coated(scene,self.reach)
        actor=[o for o in scene.objects if o.type=='MESH' and o.parent]
        for o in scene.objects:
            if not o.parent:o.hide_render=True
        camera=bpy.data.cameras.new('Projection')
        camera.type='ORTHO'
        camera.sensor_fit='HORIZONTAL'
        camera.clip_end=1200
        lens=bpy.data.objects.new(camera.name,camera)
        scene.collection.objects.link(lens)
        scene.camera=lens
        sheet=np.zeros((self.h,self.w,4),dtype='f')
        sheet[:,:,:]=(.017,.025,.037,1)
        with tempfile.TemporaryDirectory() as temp:
            scene.render.filepath=str(Path(temp)/'shot.png')
            for key,t in self.tiles.items():
                print('Baking',key,flush=True)
                scene.frame_set(t['frame'])
                for o in actor:o.hide_render=not t['filter'](o.parent.name,o.name)
                r=xyz(BASIS[t['u']])
                up=xyz(BASIS[t['v']])
                n=r.cross(up)
                lens.matrix_world=Matrix([r,up,n]).transposed().to_4x4()
                # Interior charts are shot from the aisle. This keeps the
                # opposite hull or roof from projecting through the hold.
                lens.location=r*t['cu']+up*t['cv']+n*t['eye']
                camera.ortho_scale=t['span']
                x,y,w,h=t['x'],t['y'],t['w'],t['h']
                scene.render.resolution_x,scene.render.resolution_y=w,h
                bpy.ops.render.render(write_still=True)
                image=bpy.data.images.load(scene.render.filepath,check_existing=False)
                data=np.empty(w*h*4,dtype='f')
                image.pixels.foreach_get(data)
                data=data.reshape(h,w,4)
                bpy.data.images.remove(image)
                # Restore the contrast of the painted plates in the
                # emission-only pass. The destination receives direct
                # hangar light again when rendered by the game.
                data[:,:,:3]=np.power(np.maximum(data[:,:,:3],0),1.72)
                # Propagate the edge paint so filtering does not introduce
                # dark outlines around the silhouettes of inclined plates.
                valid=data[:,:,3]>.45
                for k in range(4):
                    mask=valid.copy()
                    for d in (-1,1):
                        for axis in (0,1):
                            use=np.roll(mask,d,axis)&~valid
                            data[use]=np.roll(data,d,axis)[use]
                            valid[use]=True
                target=sheet[y:y+h,x:x+w]
                target[valid]=data[valid]
                target[:,:,3]=1
        baked=bpy.data.images.new('Plate',width=self.w,height=self.h,float_buffer=True)
        baked.pixels.foreach_set(sheet.ravel())
        scene.render.image_settings.file_format='JPEG'
        scene.render.image_settings.color_mode='RGB'
        scene.render.image_settings.quality=92
        baked.save_render(str(path),scene=scene)


class Coarse(Part):
    def build(self):
        if not self.faces:return
        super().build()
        mesh=self.studio.objects[self.rig][-1].data
        uv=mesh.uv_layers.active.data
        sheet=self.studio.sheet
        for f in mesh.polygons:
            n=BACK @ f.normal
            k=max(range(3),key=lambda i:abs(n[i]))
            face=(('left','right'),('base','top'),('away','near'))[k][n[k]>0]
            views=self.studio.patches[self.tiles[f.index]]
            tile=views.get(face,views.get('all'))
            assert tile in sheet.tiles,(self.name,tile,face)
            for i in f.loop_indices:
                pos=BACK @ mesh.vertices[mesh.loops[i].vertex_index].co
                uv[i].uv=sheet.coord(tile,pos)
        mesh.update()


class Low(Studio):
    def __init__(self,name,sheet,args):
        self.work=tempfile.TemporaryDirectory()
        directory=Path(args[args.index('--cache')+1]) if '--cache' in args else Path(self.work.name)
        directory.mkdir(parents=True,exist_ok=True)
        path=directory/(name+'.jpg')
        if '--reuse' not in args or not path.exists():sheet.bake(path)
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.sheet,self.name,self.repeat,self.rng=sheet,name,1,random.Random(32)
        self.scene=bpy.context.scene
        self.context=self.scene.collection
        self.objects,self.controls,self.parts,self.patches={},{},[],[]
        mat=bpy.data.materials.new(name+' | baked enamel')
        mat.use_nodes=True
        mat.use_backface_culling=True
        tree=mat.node_tree
        color=tree.nodes.new('ShaderNodeTexImage')
        color.image=bpy.data.images.load(str(path))
        color.image.pack()
        color.extension='EXTEND'
        p=tree.nodes.get('Principled BSDF')
        tree.links.new(color.outputs['Color'],p.inputs['Base Color'])
        tree.links.new(color.outputs['Color'],p.inputs['Emission Color'])
        p.inputs['Emission Strength'].default_value=.084
        p.inputs['Roughness'].default_value=.627
        p.inputs['Metallic'].default_value=.17
        self.shader=mat

    def part(self,name,rig='Hull'):
        p=Coarse(self,name,rig,0,1)
        self.parts.append(p)
        return p

    def patch(self,**mapping):
        self.patches.append(mapping)
        return len(self.patches)-1
