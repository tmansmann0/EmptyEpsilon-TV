"""Sculpt the four alternate deck looks from editable Blender ribbon guides.
Run with -- Salon.blend hair-guides.js. To edit, sculpt guide curves
in a copy and repeat with --edited. Camera front is along +Y. Point
radius controls the breadth and point tilt encodes the thickness ratio.
"""
import sys, bpy, math, json
from math import sin, cos, pi
from pathlib import Path
from mathutils import Vector

argv=sys.argv[sys.argv.index('--')+1:]
project,js=map(Path,argv[:2])
bpy.context.preferences.filepaths.save_version=0
styles=['dawnF','duskF','dawnM','duskM']
labels=['Morning tide','Solar flare','Relay','Night train']
origins=[(-.58,0,0),(-.19,0,0),(.2,0,0),(.59,0,0)]
def local(point):
    x,y,z=point[:3]
    return Vector([x/1000,-z/1000,y/1000])

def shade(label,color):
    m=bpy.data.materials.new(label)
    m.diffuse_color=(*color,1)
    return m

def lock(normal,gain,pts,thin=False):
    global count
    count+=1
    data=bpy.data.curves.new('Wave','CURVE')
    data.dimensions='3D';data.resolution_u=4
    data.bevel_depth=.001;data.bevel_resolution=2;data.use_fill_caps=True
    spl=data.splines.new('BEZIER')
    spl.bezier_points.add(len(pts)-1)
    for p,row in zip(spl.bezier_points,pts):
        p.co=local(row);p.radius=row[3];p.tilt=row[4]/row[3]
        p.handle_right_type=p.handle_left_type='AUTO'
    obj=bpy.data.objects.new(f'{style} {count:02}',data)
    obj['lay']=normal;obj['value']=gain;obj['thin']=thin
    obj.location=origin
    obj.data.materials.append(fibre if thin else main)
    coll.objects.link(obj)

def shape(style):
    dusk=style.startswith('dusk')
    male=style.endswith('M')
    if male:
        if dusk:
            # Twin swept ridges. Turn the first tip forward over the temple.
            lock([0,.6,1],.96,[
             [-67,82,40,5,2],[-54,112,65,25,20],[-26,134,74,35,30],
             [14,146,71,37,31],[52,134,50,32,25],[74,103,24,15,13],[84,82,-4,.8,.6]])
            lock([0,.1,1],1.12,[
             [-62,74,53,2,1],[-51,91,82,17,13],[-21,102,100,21,16],
             [14,107,105,24,18],[42,105,93,22,15],[65,100,73,11,7],[80,91,35,.5,.3]])
            lock([0,0,1],1.18,[
             [-47,75,61,1,1],[-18,85,89,14,11],[15,87,105,14,13],
             [43,83,103,11,8],[58,72,93,6,4],[57,56,95,3.6,2.6],[47,53,92,.4,.3]])
            lock([0,0,1],1.28,[
             [-15,81,95,.3,.3],[19,81,112,2,1.8],[47,76,108,1.8,1.4],[57,63,99,.3,.3]],True)
            lock([0,.2,1],1.06,[
             [-58,68,59,1,1],[-70,81,73,11,8],[-83,78,54,16,12],
             [-93,67,20,12,8],[-96,52,-28,3,4],[-88,37,-56,.4,.4]])
        else:
            # Low, broken forelock and soft side part.
            lock([0,.35,1],1.03,[
              [-55,74,38,5,4],[-39,102,71,23,19],[-4,114,81,31,23],
              [35,110,75,30,21],[67,90,63,22,18],[85,72,43,14,10],[94,50,23,.7,.6]])
            lock([0,0,1],1.06,[
             [-48,76,56,2,2],[-25,88,88,16,15],[14,86,106,17,9],
             [42,78,100,13,9],[63,67,87,8,5],[73,53,74,.6,.3]])
            lock([0,0,1],1.03,[
             [-31,79,77,.8,.3],[-12,78,97,8,5],[10,68,103,7,5],
             [23,63,102,5,3],[24,54,97,.5,.4]])
            lock([0,0,1],1.31,[
             [-15,83,96,.5,.2],[-.5,85,112,2.5,2],[19,83,114,2.7,2],
             [48,75,104,1.9,1],[63,62,90,.5,.3]],True)
            lock([-.5,.1,1],.96,[
              [-23,84,53,3,2],[-51,89,75,20,15],[-77,78,61,16,11],
              [-91,57,37,14,9],[-90,28,23,2,2],[-87,17,17,.5,.4]])
        if not dusk:
            lock([.53,.35,1],.90,[
              [48,94,71,4,3],[74,93,64,18,12],[89,82,39,17,14],[96,60,14,12,9],[91,35,-30,.6,.6]])
            lock([-.41,.35,1],1.06,[
              [-37,80,65,3,3],[-58,94,67,12,11],[-79,85,52,13,9],[-94,71,20,7,6],[-96,58,-11,.4,.3]])
            lock([0,1,.35],1.065,[
              [-40,77,60,2,3],[-25,97,84,10,8],[11,106,96,15,11],[46,108,70,16,8],[71,97,51,9,6],[86,78,42,.4,.3]])
        else:
            lock([.6,.35,1],1.02,[
             [25,104,71,1,1],[51,112,82,16,13],[78,90,62,20,16],[90,66,37,13,11],[98,42,3,.4,.3]])
            lock([0,1,.3],1.06,[
             [-47,103,69,3,2],[-29,133,98,12,11],[10,141,86,19,13],[43,136,73,15,12],[67,111,52,8,7],[78,96,32,.4,.3]])
            lock([0,.75,1],1.23,[
             [-49,94,73,.6,.4],[-19,117,104,3,2],[24,121,103,4,3],[59,108,87,1.8,1.3],[72,94,69,.5,.3]],True)
        # Fit the comb-back rows to the vault in both directions. The
        # outside two return behind the ear, inside the short taper.
        for j in range(7):
            u=(j-3)/3
            x=56*u
            lock([u*.49,1,.12],.97+.06*cos(j*1.2),[
              [x-7,93-19*u*u,53,3,3],[x,125-20*u*u,46,17,13],
              [x+8,134-18*u*u+(9 if dusk else 0),9,21,13],
              [x+10,115-24*u*u,-46,20,12],[x+8,79-19*u*u,-82+15*u*u,9,6],
              [x+4,40,-99+29*u*u,.8,.7]])
        return
    if not dusk:
        # Asymmetric 1940s wave, tucked into a jaw-length turned hem.
        lock([0,.5,1],.96,[
          [-55,78,39,4,3],[-47,109,65,24,20],[-10,126,60,34,27],
          [35,130,56,34,24],[68,107,49,28,22],[85,82,45,15,10],[89,48,28,.7,.3]])
        lock([0,.16,1],1.03,[
          [-53,72,54,3,2],[-44,96,79,19,17],[-14,104,94,25,19],
          [24,100,103,24,19],[54,91,86,23,16],[78,84,66,17,12],[94,63,34,.7,.6]])
        lock([0,0,1],1.16,[
          [-46,76,70,2,2],[-18,81,99,13,10],[18,76,108,14,9],
          [48,72,97,11,8],[65,76,81,7,6],[84,79,60,.6,.3]])
        lock([0,0,1],1.22,[
          [-26,88,102,.4,.3],[0,90,120,2.5,1.6],[24,86,121,2,1.5],
          [53,83,108,1.8,1.5],[69,85,91,.3,.2]],True)
        lock([-.46,.06,1],1.07,[
          [-38,77,46,4,3],[-62,94,74,22,16],[-86,85,60,21,19],
          [-98,54,49,15,12],[-98,15,52,9,8],[-84,-17,59,.7,.5]])
        lock([0,.2,1],1.02,[
          [-43,83,77,1,2],[-12,93,101,10,7],[15,95,108,14,15],[55,91,94,17,13],
          [78,79,76,14,11],[95,72,49,8,7],[99,54,25,.5,.4]])
        lock([0,.1,1],1.19,[
          [-39,86,80,.6,.3],[-6,77,114,3.8,2.6],[27,70,112,3.5,2.3],
          [56,72,101,1.9,1.2],[74,74,87,.45,.35]],True)
        lock([-.35,0,1],1.09,[
          [-54,84,51,2,3],[-68,83,72,13,10],[-85,66,73,12,9],
          [-93,41,70,6,5],[-89,16,72,4,3],[-80,-2,74,.5,.5]])
        for s in (-1,1):
            lock([s*.45,0,1],.94,[
              [s*78,91,54,2,2],[s*91,69,64,19,13],[s*97,37,62,17,14],
              [s*92,4,63,15,10],[s*100,-30,65,17,13],[s*101,-61,52,18,14],
              [s*91,-82,44,14,10],[s*76,-88,50,7,5],[s*68,-80,53,.5,.4]])
            lock([s*.26,0,1],1.25,[
              [s*92,64,75,1,.5],[s*89,33,76,3,2],[s*85,6,75,2,1.6],
              [s*90,-22,75,2.1,1.8],[s*101,-55,64,1.8,1.2],[s*99,-70,60,.4,.3]],True)
        lock([0,.1,1],1.07,[
          [86,37,50,2,2],[96,5,63,10,8],[113,-32,61,13,11],
          [114,-59,58,12,9],[99,-82,54,9,6],[82,-86,51,.5,.5]])
    else:
        # High swept fan cut from a deep side part.
        lock([0,.4,1],1.03,[
          [64,78,38,2,2],[51,109,68,23,16],[14,123,86,33,26],
          [-29,123,82,32,25],[-69,106,71,24,21],[-96,72,57,15,10],[-103,36,39,.5,.5]])
        lock([0,0,1],1.15,[
          [55,71,50,3,4],[25,85,87,12,12],[-8,85,104,18,13],
          [-41,75,100,20,15],[-69,49,88,14,11],[-73,23,90,9,8],
          [-66,-7,93,5,4],[-72,-23,96,.5,.4]])
        lock([0,0,1],1.3,[
          [31,88,83,.3,.3],[9,83,111,2,2],[-21,77,120,3,2.5],
          [-46,63,114,2,1.5],[-60,43,102,1.5,1],[-65,27,95,.4,.3]],True)
        lock([.44,.05,1],1.04,[
          [42,74,56,2,2],[63,97,71,16,12],[80,85,62,21,14],
          [93,64,37,16,13],[104,50,-9,15,11],[102,18,-54,3,3],[95,3,-54,.4,.4]])
        lock([-.42,0,1],.97,[
          [-78,86,60,2,1],[-91,54,74,24,18],[-98,19,71,20,16],
          [-94,-22,65,19,15],[-106,-61,64,20,16],[-111,-101,80,16,16],
          [-102,-131,105,15,13],[-101,-163,121,11,10],[-113,-196,148,.8,.7]])
        lock([0,0,1],1.18,[
          [-97,35,80,.7,.5],[-88,-6,84,4,3],[-99,-50,82,5,4],
          [-106,-87,91,4,3],[-96,-127,121,3,2],[-93,-160,133,.3,.2]],True)
        lock([.3,0,1],.93,[
          [73,76,48,1,1],[86,52,59,9,6],[89,28,56,9,6],[80,4,61,7,3],
          [71,-13,65,4,3],[75,-33,63,.45,.3]])
        lock([0,.25,1],1.13,[
         [50,77,62,2,2],[23,88,88,11,8],[-7,95,110,9,7],[-45,87,102,15,10],
         [-76,65,92,13,10],[-88,39,77,9,8],[-94,7,75,.4,.3]])
        lock([.52,.13,1],1.14,[
         [51,83,64,.4,.4],[65,94,81,5,4],[90,73,63,6,5],[101,55,21,3,2],[98,54,-18,.5,.3]],True)
    for j in range(6):
        u=(j-2.5)/2.5
        x=55*u
        lock([.5*u,1,0],.94+.08*sin(j),[
          [x,96-17*u*u,51,6,4],[x-6,125-21*u*u,48,17,12],
          [x-8,138-23*u*u,9,23,15],[x+3,118-21*u*u,-42,22,14],
          [x+7,79-17*u*u,-81+12*u*u,16,12],[x+4,28,-97+22*u*u,2,1]])
def build():
    global origin,main,fibre,coll,count,style
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scaffold=shade('Crown • guide',(.18,.18,.2))
    for i,style in enumerate(styles):
        hue=(.19,.06,.037) if i%2==0 else (.051,.055,.104)
        main=shade(labels[i],hue)
        fibre=shade(labels[i]+' sheen',[c*1.7 for c in hue])
        origin=Vector(origins[i])
        coll=bpy.data.collections.new(labels[i]);bpy.context.scene.collection.children.link(coll)
        count=0
        shape(style)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,location=origin+Vector((0,.004,.032)))
        guide=bpy.context.object;guide.name='Skull guide '+style
        guide.scale=(.094,.100,.101)
        guide.data.materials.append(scaffold)
        guide.hide_select=True
        for old in list(guide.users_collection):old.objects.unlink(guide)
        coll.objects.link(guide)
    bpy.ops.object.select_all(action='DESELECT')
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            v=area.spaces.active;v.shading.color_type='MATERIAL'
            v.region_3d.view_rotation=(.707107,.707107,0,0)
            v.region_3d.view_perspective='ORTHO';v.region_3d.view_distance=1.12
    bpy.ops.wm.save_as_mainfile(filepath=str(project),compress=True)
if '--edited' in argv:bpy.ops.wm.open_mainfile(filepath=str(project))
else:build()
lines=['// Front guides from tools/peoples/deck-hair.py. Each station is x,y,z,width,depth.','export default {']
for i,key in enumerate(styles):
    lines.append('  '+key+':[')
    for o in sorted([m for m in bpy.data.objects if m.type=='CURVE' and m.name.startswith(key+' ')],key=lambda m:m.name):
        arr=[]
        for p in o.data.splines[0].bezier_points:
            v=1000*(o.matrix_world@p.co-Vector(origins[i]))
            arr.append([round(f,2) for f in (v.x,v.z,-v.y,p.radius,p.radius*p.tilt)])
        lines.append('    '+json.dumps([list(o['lay']),o['value'],int(o['thin']),arr],separators=(',',':'))+',')
    lines.append('  ],')
js.write_text('\n'.join(lines+['}','']))
