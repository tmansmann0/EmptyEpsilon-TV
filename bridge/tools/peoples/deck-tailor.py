"""Author the relief patterns of the deck clothing in Blender 4.5.
Run with -- /tmp/Deck-patterns.blend /tmp/garment-panels.js . Patterns lie in
the XY plane at metre scale. Z is the stand-off over the fabric in the
local normal direction. Each named piece can be edited and re-exported
with --from followed by a saved Blender file. Objects retain cloth and
hardware slots through modifiers, including the bevels on cast metal.
"""
import os
import sys
import json
import math
from pathlib import Path
import bpy
from math import sin,cos,pi,hypot
from mathutils import Vector
from mathutils.geometry import interpolate_bezier

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
output=Path(args[0]).resolve()
js=Path(args[1]).resolve()
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
scene.unit_settings.length_unit='MILLIMETERS'
scene.view_settings.view_transform='Standard'
palette={'fabric':'253754','edge':'495d79','shade':'14223c','deep':'10182a',
         'cord':'53cfc0','sash':'275675','gold':'ebac52','metal':'bec3c3',
         'iron':'5e6e80','pearl':'b5ece3','black':'1c202c','pipe':'92b2c2',
         'copper':'af744a','badge':'f4ece1','accent':'f77c39','glass':'2fa096'}
dyes={}
for k,hexval in palette.items():
    mat=dyes[k]=bpy.data.materials.new(k)
    mat.diffuse_color=(*(pow(int(hexval[p:p+2],16)/255.,2.2) for p in (0,2,4)),1.)
    mat.roughness=.37 if k in ('metal','gold','iron','glass') else .71
    mat.metallic=.53 if k in ('metal','gold','iron') else .015

def group(name,x,y):
    global root,group_name
    group_name=name
    root=bpy.data.objects.new(name,None)
    scene.collection.objects.link(root)
    root.location=(x,y,0)
    root.empty_display_size=.012
    root['pattern']=name

def shape(label,material,points,faces,bevel=0):
    name=group_name+' • '+label
    geo=bpy.data.meshes.new(name)
    geo.from_pydata([tuple(.001*u for u in p[:3]) for p in points],[],faces)
    geo.update()
    obj=bpy.data.objects.new(name,geo)
    obj.parent=root
    scene.collection.objects.link(obj)
    geo.materials.append(dyes[material])
    tint=geo.attributes.new(name='Thread',type='FLOAT',domain='POINT')
    for j,p in enumerate(points):tint.data[j].value=p[3] if len(p)>3 else 1.
    if bevel:
        edge=obj.modifiers.new('Rolled corners','BEVEL')
        edge.width=bevel*.001
        edge.segments=1
        edge.limit_method='ANGLE'
        edge.angle_limit=.6
        edge.use_clamp_overlap=True
    return obj

def stamp(label,material,path,z,h=0,radius=0):
    n=len(path)
    if sum(x*v-u*y for (x,y),(u,v) in zip(path,path[1:]+path[:1]))<0:path=list(reversed(path))
    if h==0:return shape(label,material,[(x,y,z) for x,y in path],[tuple(range(n))])
    pts=[(x,y,z,.53) for x,y in path]+[(x,y,z+h,1.) for x,y in path]
    faces=[tuple(range(n,2*n))]
    for i in range(n):
        k=(i+1)%n
        faces.append((i,k,k+n,i+n))
    return shape(label,material,pts,faces,radius)

def rectangle(x,y,w,h,c):
    w*=.5;h*=.5
    return [(x+u,y+v) for u,v in ((-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c),(-w,-h+c))]

def disc(label,dye,x,y,w,h,z,n=8):
    pts=[(x+w*cos(i*2*pi/n),y+h*sin(i*2*pi/n),z,.73) for i in range(n)]
    pts+=[(x,y,z+min(.22*w,1.35),1.22)]
    shape(label,dye,pts,[(i,(i+1)%n,n) for i in range(n)])

def curve(points,n):
    return [tuple(p) for p in interpolate_bezier(*(Vector(p) for p in points),n)]

def sewn(label,dye,path,width,height,profile=None):
    # The width parameter may taper from one end to the other.
    pts=[];faces=[]
    profile=profile or ((-1,-1.25,.52),(-.65,.46,1.11),(.65,.58,1.05),(1,-1.15,.49))
    n=len(profile)
    for i,(x,y) in enumerate(path):
        before,after=path[max(i-1,0)],path[min(i+1,len(path)-1)]
        u,v=after[0]-before[0],after[1]-before[1]
        t=i/(len(path)-1)
        d=.5*(width(t) if callable(width) else width)/max(.01,hypot(u,v))
        for k,(f,z,a) in enumerate(profile):
            pts.append((x-v*d*f,y+u*d*f,(height(t) if callable(height) else height)+z,a))
            if i and k:
                j=len(pts)-1
                faces.append((j-n-1,j-1,j,j-n))
    return shape(label,dye,pts,faces)

def pinstripe(label,dye,path,w,h):
    sewn(label,dye,path,w,h,((-1,-.65,.76),(0,.6,1.29),(1,-.3,.83)))

def blueprint():
    # Human pressure jacket. The bonded shoulder reinforcement turns
    # toward the zip, leaving room under both webbing tracks.
    group('flight',-.55,.26)
    for side in (-1,1):
        p=curve([(side*6,-44),(side*72,-28),(side*121,-38),(side*147,-2)],10)
        sewn('Raglan inset','shade',p,lambda t:16+20*sin(t*pi*.78),1.75,
            ((-1,-1.45,.58),(-.89,.1,.87),(0,.79,1.25),(.87,.11,.87),(1,-1.1,.69)))
        pinstripe('Keeper welt','pipe',[(x,y-3.5) for x,y in p],2.9,3.65)
        pinstripe('Flight piping','accent',[(x,y+2.7) for x,y in p],5.2,3.95)
        p=curve([(side*17,-268),(side*32,-258),(side*77,-245),(side*111,-211)],8)
        sewn('Princess seam','shade',p,8,2.3)
        pinstripe('Pick stitch','edge',p,2.,3.17)
    stamp('Zip slider','iron',rectangle(0,-53,16,22,3),2.,6.,1.0)
    stamp('Zip bail','metal',rectangle(0,-67,10,20,2),7,3.4)
    stamp('Zip inset','deep',rectangle(0,-68,4,9,1),10.5)
    group('reef',-.125,.25)
    # Osari tidal mantle, three overlapping colours. Follow the arc
    # of the cheek spines. The raised outer roll is the clasp carrier.
    p=curve([(-142,-7),(-82,-115),(73,-60),(148,4)],22)
    sewn('Tide collar','sash',p,lambda t:27+39*sin(t*pi),2.8,
         ((-1,-2,.44),(-.9,1.1,.79),(-.46,2.05,1.13),(-.14,1.7,.88),(.15,2.56,1.23),(.6,1.3,1.),(1,-1.6,.60)))
    def inner(r):
        return [(x,y+(r*(11+19*sin(i*pi/21)))) for i,(x,y) in enumerate(p)]
    pinstripe('Moon thread','gold',inner(.6),5.1,6.6)
    pinstripe('Deep thread','cord',inner(-.53),4.5,6.45)
    # The arc sweeps down to its natural fastening on the other side.
    p=curve([(57,-59),(29,-117),(-85,-132),(-147,-220)],22)
    def sink(t):
        return 12*max(0,(t-.79)/.21)**2
    def taper(t):
        return (1-.75*t**3)*(1-.66*max(0,1-t*7))
    sewn('Crossover facing','sash',p,lambda t:(53-29*t)*taper(t),lambda t:5.23-1.75*t-sink(t),
         ((-1,-2,.5),(-.87,1.56,1.15),(-.3,1.3,.87),(.1,1.63,1.25),(.79,.42,1.),(1,-2,.53)))
    pinstripe('Facing inlay','cord',p,lambda t:5.3*taper(t),lambda t:7.47-sink(t))
    pinstripe('Facing inlay','gold',[(x-8*taper(i/21),y-1) for i,(x,y) in enumerate(p)],lambda t:3*taper(t),lambda t:7.55-sink(t))
    group('shoal',.27,.25)
    # A smaller collar leaves both sides clear for a deck harness.
    p=curve([(-110,-6),(-38,-83),(46,-59),(109,-5)],18)
    sewn('Shallow mantle','sash',p,lambda t:14+25*sin(t*pi),2.9,
        ((-1,-1.55,.61),(-.72,.84,.89),(0,1.31,1.29),(.86,.77,1),(1,-1.8,.57)))
    pinstripe('Low water','cord',[(x,y-6) for x,y in p],4.2,4.8)
    pinstripe('High water','gold',[(x,y+6) for x,y in p],3.1,5.35)
    group('tidePearl',.58,.22)
    for s in (-1,1):
        for j in range(3):
            dx,dy=32-4*j,20-j*14
            stamp('Crest','gold' if j==0 else 'metal',[(s*5,dy-2),(s*dx,dy+9),(s*(dx-6),dy-2),(s*6,dy-12)],0,3.5)
    stamp('Oyster','deep',[(0,-34),(17,1),(0,32),(-17,1)],-.6,5)
    stamp('Setting','gold',[(0,-29),(13,2),(0,26),(-13,2)],4.7,1.7)
    disc('Cabochon','sash',0,1,10.2,17.,6.55,10)
    disc('Pearl','pearl',0,2,7.9,13.,8.4,10)
    disc('Glint','metal',-2.7,7,2,3.1,9.96,6)
    group('flightTab',-.57,-.12)
    stamp('Frame','iron',rectangle(0,0,55,62,8),0,4.5)
    stamp('Resin','deep',rectangle(0,0,49,55,6),4.6)
    for s in (-1,1):
        stamp('Wings','metal',[(s*3,18),(s*19,-9),(s*3,-1)],5,2.3)
        stamp('Tabs','accent',[(s*4,-15),(s*20,-14),(s*20,-20),(s*4,-21)],5.4)
    disc('Pilot light','pearl',0,0,2,6,7.2,6)
    group('seal',-.34,-.12)
    stamp('Bezel','iron',rectangle(0,0,103,57,12),-2,18,2.2)
    stamp('Inset','black',rectangle(0,0,91,44,9),16.25)
    stamp('Clasp','metal',[(-39,13),(-18,13),(-10,6),(8,6),(16,13),(39,13),(39,-11),(-39,-11)],16.5,3.85)
    stamp('Enamel','accent',rectangle(0,-3,59,8,1.5),21)
    for s in [-1,1]:disc('Fixing','deep',s*35,0,2.5,2.5,20.7)
    group('shell',-.14,-.12)
    stamp('Shield','sash',[(-54,17),(-27,22),(0,13),(28,22),(54,17),(0,-34)],-4,18,1.8)
    for s in (-1,1):
        stamp('Wing','gold',[(s*51,12),(s*26,19),(0,6),(0,-5)],15,4.)
        stamp('Foil','cord',[(s*39,0),(0,-27),(0,-19)],14.6,2.)
    disc('Moonstone','pearl',0,2,6.4,12,19,10)
    group('visor',.07,-.13)
    # Knee shell in patella coordinates. The widest rim turns under.
    rim=[(-58,39),(-29,55),(0,59),(29,55),(58,39),(59,-17),(36,-54),(0,-70),(-36,-54),(-59,-17)]
    for dye,r1,r2,step1,step2 in [('deep',.96,1,-37,-8),('iron',1,.94,-8,-2),('shade',.94,.72,-2,5),('fabric',.72,.03,5,12)]:
        pts=[];faces=[]
        for r,z,c in ((r1,step1,.77),(r2,step2,1.15)):
            for x,y in rim:pts.append((r*x,r*y,z-.0045*(r*x)**2,c))
        for j in range(10):
            k=(j+1)%10
            faces.append((j,j+10,k+10,k))
        if r2==.03:faces.append(tuple(reversed(range(10,20))))
        shape('Patella',dye,pts,faces)
    for y in (0,12):
        sewn('Stay','iron' if y else 'accent',[(-36,y+3),(-20,y+1),(0,y-5),(20,y+1),(36,y+3)],6,13,
             [(-1,-1,.77),(0,.5,1.12),(1,-1,.77)])
    group('latch',.28,-.13)
    stamp('Key plate','iron',rectangle(0,0,56,36,5),0,4)
    stamp('Rubber','black',rectangle(0,0,45,25,3),4.2,1.8)
    stamp('Webbing','accent',[(-17,-6),(17,-6),(17,6),(-17,6)],6.15)
    group('sealBack',.51,-.16)
    stamp('Socket','deep',rectangle(0,0,166,114,15),-9,12)
    stamp('Cap','edge',rectangle(0,0,155,104,13),3.25,5.,0)
    for side in (-1,1):
        for i in range(3):
            y=-29+i*11
            sewn('Vent','deep',[(side*10,y-6),(side*54,y+7)],7,9.,[(-1,-.8,.6),(0,.8,.52),(1,-1,1.6)])
        disc('Lock','metal',side*60,34,4,4,9,6)
    stamp('Light well','black',rectangle(0,27,96,18,5),8.6)
    stamp('Power','cord',rectangle(0,27,85,8,2),9.)
    # Sports emblems are pressed onto the outer fabric.
    group('wing',-.52,-.35)
    for side in (-1,1):
        for j in range(3):
            w=side*(21-4*j)
            y=4-4*j
            stamp('Feather','pearl' if j==0 else 'cord',[(side*2,y-1),(w,y+6),(w*.8,y+1),(side*2,y-4)],.4)
    disc('Star','accent',0,6,2,4,1)

def export():
    # Read the evaluated mesh, including edits to the Blender patterns.
    deps=bpy.context.evaluated_depsgraph_get()
    data={}
    for piece in bpy.context.scene.objects:
        if not piece.get('pattern'):continue
        name=piece['pattern']
        record=data[name]=[]
        for child in piece.children:
            if child.type!='MESH':continue
            mesh=child.evaluated_get(deps).data
            mesh.calc_loop_triangles()
            ink=mesh.materials[0].name
            tint=mesh.attributes.get('Thread')
            positions=[]
            for v in mesh.vertices:
                p=child.matrix_local@v.co
                positions.extend(round(u*10000) for u in p)
                positions.append(round(100*(tint.data[v.index].value if tint else 1)))
            indices=[v for t in mesh.loop_triangles for v in t.vertices]
            record.append([ink,positions,indices])
        print('Pattern',name,sum(len(c[2]) for c in record)//3,'triangles')
    js.write_text('// Generated from the editable patterns in tools/peoples/deck-tailor.py\nexport default {\n'+
                  ',\n'.join('  '+name+':'+json.dumps(value,separators=(',',':')) for name,value in data.items())+'\n}\n')

if '--from' in args:
    bpy.ops.wm.open_mainfile(filepath=str(Path(args[args.index('--from')+1]).resolve()))
else:
    blueprint()
    for area in bpy.context.screen.areas if bpy.context.screen else []:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.region_3d.view_distance=1.32
            view.region_3d.view_location=(0,0,0)
            view.region_3d.view_rotation=(1,0,0,0)
            view.region_3d.view_perspective='ORTHO'
            view.shading.color_type='MATERIAL'
            view.shading.show_cavity=True
    scene['units']='Millimetres above the fabric of the uniform'
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(output),compress=True)
export()
