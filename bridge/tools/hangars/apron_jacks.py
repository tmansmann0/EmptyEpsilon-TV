"""Low pressure skates and cable tackle. Blender 4.5 (bpy).
First generate the charts with apron_jacks_paint.py OUT. Run this script
with OUT to build, or --export to re-export the linked parts after editing.
The linked lineup shows how to seat each moving assembly in game metres.
"""
import bpy
import sys
from pathlib import Path
from math import pi, cos, sin
import road_fleet as r
from apron_medic import dispatch_kit, dispatch_lineup
from apron_service import service_kit
from apron_litter import litter_kit, litter_lineup
from apron_hive import hive_kit, hive_lineup
from road_fleet import Model, side, roof, end, point

base = Path(__file__).resolve().parents[2]
target = base / 'client/assets/hangar/apron-jacks.glb'
source = base / 'docs/hangars/ships/apron-jacks.blend'
collection = '01 • Recovery machinery'
sides = (-1, 1)
export_code = """import bpy
bpy.ops.object.select_all(action='DESELECT')
slots = bpy.data.collections['01 • Recovery machinery'].objects
for ob in slots:
    ob.hide_set(False)
    ob.hide_render = False
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=bpy.path.abspath('//apron-jacks.glb'),
    export_format='GLB', export_yup=True, use_selection=True,
    export_materials='EXPORT', export_image_format='AUTO',
    export_lights=False, export_cameras=False, export_animations=False)
for ob in slots:
    ob.hide_set(True)
    ob.hide_render = True
"""

def export():
    exec(export_code.replace("bpy.path.abspath('//apron-jacks.glb')","str(target)"))

def lathe(m,axis,center,stations,paint,cap,n=12):
    def pt(u,theta,radius):
        a=list(center)
        a[axis]+=u
        a[(axis+1)%3]+=radius*cos(theta)
        a[(axis+2)%3]+=radius*sin(theta)
        return tuple(a)
    rows=[[pt(y,i*2*pi/n,radius) for i in range(n)] for y,radius in stations]
    for k,(lo,hi) in enumerate(zip(rows,rows[1:])):
        for i in range(n):
            j=(i+1)%n
            out=tuple(a-b for a,b in zip(pt(0,(i+.5)*2*pi/n,1),center))
            surface=paint[k] if isinstance(paint,list) else paint
            if surface in ('piston','drum'):
                def map_uv(p):
                    row=0 if abs(p[axis]-center[axis]-stations[k][0])<1e-4 else 1
                    first=rows[k+row][i]
                    start=all(abs(a-b)<1e-5 for a,b in zip(p,first))
                    uv=((i if start else i+1)/n,1-row)
                    return (1-uv[1],uv[0]) if axis==0 else uv
                surface=(surface,map_uv)
            m.quad(lo[i],lo[j],hi[j],hi[i],surface,out)
    for s,ring in [(-1,rows[0]),(1,rows[-1])]:
        m.face(ring,cap,tuple(s if u==axis else 0 for u in range(3)))

def bore(m,x,width,inner,outer,wall,paint,n=12):
    """A steel eye with an actual through bore along its pin axis."""
    def loop(side,r):
        return [(x+side*width/2,r*cos(2*pi*i/n),r*sin(2*pi*i/n)) for i in range(n)]
    a,b=loop(-1,outer),loop(1,outer)
    c,d=loop(-1,inner),loop(1,inner)
    for i in range(n):
        j=(i+1)%n
        y,z=cos((i+.5)*2*pi/n),sin((i+.5)*2*pi/n)
        m.quad(a[i],a[j],b[j],b[i],wall,(0,y,z))
        m.quad(c[i],c[j],d[j],d[i],'steel',(0,-y,-z))
        m.quad(a[i],a[j],c[j],c[i],paint,(-1,0,0))
        m.quad(b[i],b[j],d[j],d[i],paint,(1,0,0))

def build():
    # Shared steerable bogies. Diameter .48 m. The off-centre witness
    # mark and bolt pattern make changes of wheel direction easy to read.
    m=Model('Wheel')
    lathe(m,0,(0,0,0),[(-.14,.205),(-.105,.24),(.105,.24),(.14,.205)],
          ['rubber','track','rubber'],'hub',12)
    for s in sides:
        m.box(.141*s,.139,0,.008,.036,.051,'amber')
    m.finish(134)

    # 3.52 m x 2.12 m powered scissor transporter. Four wheel pods have
    # clearance to turn crosswise once the carrier is beneath its load.
    m=Model('Skate')
    m.hull([(-1.76,.886,.481,.628),(-1.619,1.06,.481,.702),
             (1.619,1.06,.481,.702),(1.76,.886,.481,.628)],
           side('guard',-1.76,1.76,.48,.70),roof('saddle',-1.76,1.76,1.06),
           'bar','bar',(.038,.048))
    m.box(0,.327,0,1.81,.37,1.79,'black',facing='drive',front='case')
    for s in sides:
        m.box(0,.714,.647*s,3.026,.076,.303,'steel',facing='bar',top='track')
        for t in sides:
            m.box(1.539*t,.569,1.064*s,.191,.076,.035,'amber',facing='emitter')
    m.finish(165)
    m=Model('Scissor')
    # Fixed-size beam. Both end journals are exactly 2.63 metres apart.
    m.box(0,0,0,2.746,.147,.118,'steel',facing='bar',top='amber')
    for x in (-1.315,0,1.315):
        lathe(m,2,(x,0,0),[(-.074,.093),(.074,.093)],'black','hub',8)
    m.finish(100)
    m=Model('Crown')
    m.hull([(-1.519,.674,-.056,.021),(-1.38,.863,-.071,.068),
            (1.38,.863,-.071,.068),(1.519,.674,-.056,.021)],
           side('bar',-1.52,1.52,-.07,.07),roof('saddle',-1.52,1.52,.86),
           'amber','amber',(.022,.022))
    lathe(m,1,(0,0,0),[(.056,.32),(.139,.211)],'steel','silver')
    m.finish(112)
    m=Model('Palm')
    m.hull([(-.5,.316,-.089,-.012),(-.41,.412,-.105,0),
            (.41,.412,-.105,0),(.5,.316,-.089,-.012)],'bar','rubber',
           'steel','steel',(.026,.026))
    m.finish(64)

    m=Model('Eye')
    # Integral hitch on the two leading shoes. The rear-facing boss
    # sits between the two cheeks of the drawbar, clear of the pin.
    m.box(0,-.026,-.31,.159,.272,.367,'amber',facing='strap')
    m.box(0,-.111,-.475,.392,.192,.262,'silver',facing='drive',top='bar')
    m.box(0,-.178,-.544,.468,.101,.643,'amber',facing='strap')
    bore(m,0,.16,.109,.218,'steel','amber',16)
    m.finish(164)
    m=Model('Clevis')
    for s in sides:
        bore(m,s*.153,.105,.109,.201,'amber','silver')
        m.box(s*.153,0,.235,.104,.214,.234,'amber',facing='bar')
    m.box(0,0,.363,.413,.232,.118,'shadow',facing='guard',top='drive')
    lathe(m,2,(0,0,0),[(.414,.096),(.517,.096),(.607,.066)],['amber','steel'],'steel',8)
    # Captive crossbolt actuator sits outboard, not over the fairlead.
    lathe(m,0,(0,0,0),[(.209,.147),(.485,.147),(.592,.119)],['black','amber'],'shadow',10)
    m.finish(341)
    m=Model('Bolt')
    lathe(m,0,(0,0,0),[(-.263,.058),(-.235,.085),(.245,.085),(.246,.098),(.308,.098)],
          ['steel','silver','black','amber'],'brass',12)
    m.finish(120)
    m=Model('Capstan')
    m.hull([(-1.018,1.281,.492,.641),(-.833,1.50,.482,.69),
            (.833,1.50,.482,.69),(1.018,1.281,.492,.641)],
           side('guard',-1.02,1.02,.49,.69),roof('saddle',-1.02,1.02,1.50),
           'bar','bar',(.052,.058))
    m.box(0,.33,0,.971,.465,2.405,'black',front='drive',facing='case')
    m.box(0,.985,.871,1.737,.62,1.055,'steel',facing='guard',front='drive',top='saddle')
    for s in sides:
        m.box(.674*s,.91,-.242,.22,.656,1.039,'steel',front='drive',facing='case',top='amber')
        m.box(.797*s,1.321,1.161,.164,.092,.278,'amber',facing='emitter')
        m.box(.323*s,.82,-1.326,.22,.368,.211,'amber',front='hub')
        m.box(s*.331,.482,-1.836,.126,.132,.821,'black',front='strap',top='steel')
    m.box(0,.488,-2.204,.76,.118,.12,'silver')
    # Two rollers guide the standing line to the drum. Its neutral
    # centre passes through the gap at .754 m above the deck.
    for h in (.656,.852):
        lathe(m,0,(0,h,-1.433),[(-.287,.052),(.287,.052)],'silver','black',8)
    m.finish(306)
    m=Model('Clamp')
    # Four independent magnetic anchor feet on each winding tractor.
    m.box(0,.269,0,.249,.439,.288,'steel',facing='bar',front='amber')
    m.box(0,.069,0,.505,.138,.62,'black',top='saddle',front='bar',facing='guard')
    m.finish(24)
    m=Model('Drum')
    lathe(m,0,(0,0,0),[(-.579,.131),(-.477,.131),(-.475,.357),(-.409,.357),
          (-.407,.282),(.407,.282),(.409,.357),(.475,.357),(.477,.131),(.579,.131)],
          ['steel','hub','amber','steel','drum','steel','amber','hub','steel'],'silver',16)
    m.finish(338)
    # Twin pressure station. The outboard operating bars share the same
    # hydraulic circuit. Each has a clear metre for its handle and ram.
    m=Model('Control')
    m.hull([(-1.87,.46,.48,.942),(-1.72,.621,.48,1.009),
            (1.72,.621,.48,1.009),(1.87,.46,.48,.942)],
           side('guard',-1.87,1.87,.48,1.01),roof('saddle',-1.87,1.87,.62),
           'case','case',(.057,.085))
    m.box(0,.336,0,1.981,.36,1.05,'black',facing='bar')
    for s in sides:
        m.box(1.01*s,1.139,-.009,.74,.375,.208,'shadow',facing='control',front='case')
        m.box(1.01*s,1.331,-.009,.786,.037,.245,'amber',facing='emitter')
        m.box(1.63*s,.81,.613,.135,.094,.041,'red',facing='beacon')
        m.box(1.01*s,.833,.617,.673,.302,.052,'steel',facing='access')
    m.finish(168)

def lineup():
    scene=bpy.context.scene
    preview=bpy.data.collections.new('00 • Equipment on deck')
    scene.collection.children.link(preview)
    def show(key,x,y,z,turn=0):
        clone=r.parts[key].copy()
        clone.name='Ready • '+key
        preview.objects.link(clone)
        clone.location=point((x,y,z))
        clone.rotation_euler.y=-turn
        return clone
    for j,x in enumerate([-2.44,2.44]):
        import math
        z=-3
        h=1.46 if j==0 else 4.85
        show('Skate',x,0,z)
        for s in sides:
            for t in sides:
                show('Wheel',x+s*1.326,.24,z+t*.733)
        lift=(h-.22-.753)*.5
        for row in (0,1):
            for s in sides:
                for t in sides:
                    show('Scissor',x,.753+(.5+row)*lift,z+s*(.648+.079*t),t*math.asin(lift/2.63))
        show('Crown',x,h-.22,z)
        show('Palm',x,h,z)
        show('Eye',x,.754,z+1.48)
        show('Clevis',x,.754,z+1.48)
        show('Bolt',x,.754,z+1.48)
        show('Capstan',x,0,z+3.752)
        show('Drum',x,.98,z+3.51)
        for s in sides:
            for t in sides:
                show('Wheel',x+s*.762,.24,z+3.752+t*1.029)
                show('Clamp',x+s*.878,0,z+3.752+t*.41)
    show('Control',0,0,3.52)
    for s in sides:
        show('Wheel',s*1.486,.24,3.52)
    show('Scaffold',7.1,0,-3)
    show('Basket',7.1,.68,-3)
    show('LiftLever',8.528,1.63,-2.788)
    show('CargoGate',7.1,1.62,-4.131)
    for s in sides:
        for t in sides:
            show('Wheel',7.1+s*1.453,.156,-3+t*1.032).scale=(.65,.65,.65)
            for i in [0,1]:
                show('Strut',7.1,.333+.119*(i+.5),-3+s*(.828+.063*t),t*math.asin(.119/2.98))
    show('Bay',7.1,.68,-1.556)
    show('Pump',7.1,1.8,-1.75)
    show('Exchange',0,0,-8)
    show('Porter',0,1.4,-5.2)
    show('SurveyCamera',-1.1,1.23,3.52)
    show('Ratchet',-.5,1.23,3.52)
    show('Spanner',.17,1.23,3.52)
    litter_lineup(show)
    hive_lineup(show)
    dispatch_lineup(show)
    for part in r.parts.values():
        part.hide_set(True)
        part.hide_render=True

if __name__=='__main__':
    bpy.context.preferences.filepaths.save_version=0
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source))
    else:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        bpy.context.scene.unit_settings.system='METRIC'
        r.enamel=r.material(Path(sys.argv[1]))
        r.enamel.name='Crosswind • handling plant'
        r.kit=bpy.data.collections.new(collection)
        bpy.context.scene.collection.children.link(r.kit)
        build()
        service_kit(lathe)
        litter_kit(lathe)
        hive_kit(lathe)
        dispatch_kit(lathe)
        lineup()
        bpy.data.texts.new('Export parts.py').write(export_code)
        bpy.ops.wm.save_as_mainfile(filepath=str(source), compress=True)
    export()
