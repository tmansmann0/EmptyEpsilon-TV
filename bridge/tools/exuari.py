"""Sculpt the Exuari head, folded eyelids and flexible lips for Blender 4.5."""
import sys
from pathlib import Path
import bpy
from math import cos, sin, pi, sqrt

sys.path.insert(0,str(Path(__file__).resolve().parent))
from cast_mesh import ROOT, Sculpt, bell, clamp, mix, set_colors, save, export
from cast_mouth import hook_colors, inside


FILE = ROOT/'docs/peoples/exuari.blend'
MODULE = ROOT/'client/space/cast/aliens/exuari-model.js'
set_colors(['914f97','914f97','e83d9a','d0e83c','ff739b'], hook_colors)

# Crown, twin orbital hoods and cheek shelves. The long nasal bridge turns
# under its tip before it reaches the lips. The extra rings here give the
# upper lip room to roll without dragging the nose down with it.
# Y, width, keel, front, cheek, temple, half-width of the proboscis.
profile = [
 (42,22,39,31,23,11,13), (49,35,55,47,35,16,25),
 (59,57,76,64,55,27,35), (66,74,89,76,67,41,36),
 (69,101,95,91,75,44,35), (80,115,104,103,81,51,35),
 (92,123,116,102,84,58,33), (105,126,127,98,76,52,32),
 (119,127,136,96,68,41,32), (132,134,142,103,77,47,30),
 (144,149,149,109,81,55,28), (154,157,153,113,91,60,27),
 (165,153,158,115,96,61,24), (178,144,161,116,89,48,22),
 (187,138,164,118,83,37,20), (197,127,168,118,82,34,18),
 (207,117,170,117,84,31,16), (214,111,166,115,84,29,14),
 (218,108,158,115,86,29,13), (221,106,139,115,89,28,12),
 (224,104,119,115,91,27,12), (228,103,118,116,94,26,12),
 (232,102,119,118,96,23,12), (235,101,122,120,97,22,12),
 (237,101,117,116,96,22,12), (239,100,120,118,95,22,12),
 (242,98,123,120,94,22,12), (246,95,119,117,92,20,12),
 (251,92,114,112,87,17,12), (260,84,112,110,82,14,12),
 (274,69,108,103,74,11,12), (287,53,97,91,65,8,12),
 (300,29,79,75,54,7,12), (303,20,38,34,28,3,12),
 (302,12,5,4,2,0,9)]

def features(p,t,u,below):
    x,y,z = p
    d = abs(t)
    a = min(1,d/.68)
    side = -1 if x<0 else 1
    corner = min(1,(1-d)/.32)
    lip = bell(u-237,14)*corner
    mouth = bell(u-237,23)*corner
    turn = bell(u-237,29)*a*a*corner
    nose = bell(u-183,44)*bell(x,24)
    jaw = clamp((u-237)/39)
    # A hinged chin carries the lower lip. The commissure and the
    # surrounding cheek follow together, including on a rounded vowel.
    cut = (1-a**2.9)
    angle = .257*mix(cut,1-d*d,jaw) if below else 0
    drop = (z-10)*sin(angle)+(y-188)*(cos(angle)-1)
    rear = (z-10)*(cos(angle)-1)-(y-188)*sin(angle)
    flare = bell(u-159,32)*clamp((d-.34)*2.3)
    snarl = bell(u-237,9)*bell(abs(x)-33,15)*cut
    # Lift each side of the upper lip. The hooks stay planted.
    lift = snarl*(1 if not below else -.08)
    return {
        'Bare L':(0,-12*lift*(x<0),3*lift*(x<0)),
        'Bare R':(0,-12*lift*(x>0),3*lift*(x>0)),
        'Fan':(side*23*flare,-9*flare,8*flare),
        'Brace':(side*6*jaw,-3*jaw,13*jaw),
        'Open':(0,drop-2.9*lip*cut+7*turn,rear+2*lip*cut),
        'Round':(-x*.38*mouth,lip*(2.5*cut*(1 if below else -1))+4*turn,
                 (11-3*a)*mouth),
        'Spread':(.085*x*mouth,-2.8*turn-(not below)*1.7*lip*cut,-2.1*lip),
        'Smile':(side*5*turn,-7.5*turn-4*flare,1.8*turn),
        'Frown':(-side*2.5*turn,17*turn+1.7*flare,-2*turn),
        'Press':(0,3.5*turn-5*flare,-3*lip),
        'Sneer':(0,4*side*turn-1.4*side*flare,0),
        'Snout':(0,3*nose,18*nose),
        'Flare':(side*1.6*nose*clamp(abs(x)/10),-5*nose+1.7*flare,1.5*nose),
        'Jaw width':(.15*x*bell(u-278,32),8*jaw,4*jaw),
        'Scutes':(.10*x*flare,-4*flare,6*flare),
        'Cheeks':(0,-5*flare,4*flare)
    }

def head_shell(m):
    ts = [0,.055,.11,.16,.215,.27,.33,.398,.46,.515,.57,.62,.655,.68,.75,.81,.88,.94,.98,1]
    arc = [-t for t in ts[:0:-1]]+ts
    mid,edge = len(ts)-1,ts.index(.68)
    split = next(i for i,s in enumerate(profile) if s[0]==237)
    rows = []
    for u,w,keel,front,flank,temple,nasal in profile:
        row = []
        for j,t in enumerate(arc):
            a = abs(t)
            x = t*w
            d = min(1,a/.68)
            # The structural brow and the cheek peak above the eye and
            # beside the signalling pits, not on a horizontal latitude.
            y = u + (7-11*bell(a-.62,.23))*bell(u-82,19)
            y += (10*bell(a-.51,.28)-4*a)*bell(u-149,21)
            y -= 9.3*d**2.75*bell(u-237,18)
            y += 1.15*bell(x,17)*bell(u-237,12)
            xnr = min(1,abs(x)/nasal)
            bridge = (1-xnr**3)**1.32
            z = mix(front,flank,min(1,a/.72)**2.23)
            if a>.72:
                z = mix(flank,temple,((a-.72)/.28)**1.65)
            z += (keel-front)*bridge
            if u>=224:
                z += 6*(1-d*d)*bell(u-237,11)
            p = (x,y,z)
            lip = u==237 and a<.68
            uv = (x, y-(1.45 if lip else 0))
            row.append(m.point(p,0,1-.28*a**6,uv,features(p,t,u,u>237)))
        for j in range(1,15):
            a = pi*j/15
            row.append(m.point((w*cos(a),u,temple-.97*w*sin(a)),0,.41,(.68*w*cos(a),u)))
        rows.append(row)
        if u==237:
            top = row.copy()
            below = row.copy()
            for j in range(mid-edge+1,mid+edge):
                p = m.verts[row[j]]
                below[j]=m.point(p,0,.96,(p[0],p[1]+1.45),features(p,arc[j],u,True))
            rows.append(below)
    m.strip(rows[:split+1],True)
    m.strip(rows[split+1:],True)
    m.faces.extend([tuple(rows[0]),tuple(reversed(rows[-1]))])
    inside(m,top[mid-edge:mid+edge+1],below[mid-edge:mid+edge+1],False)

def eye(m,s):
    # Almond-shaped bony socket, curved limbus, mobile upper lid and a
    # lower scleral fold. Hold the pupil shape independent of lid travel.
    def point(t,v,depth,slot,k,roll=0,stick=1,iris=False):
        arch = sqrt(max(0,1-t*t))
        cx = 80 + 37*t
        curve = 123-15*t
        y = curve + arch*(17*v+roll)
        z = 113-28*t-12*t*t+arch*depth
        f = stick*arch
        follow = (0 if iris else v)*f
        # Lower the upper hood without tilting the pupil and socket.
        hood = 0 if iris else .5*(1-v)*f
        moves = {
            'Glare':(0,9*hood*(1-.5*t),2*hood),
            'Blink':(0,-v*17*f,0),
            'Widen':(0,follow*7.3,0),
            'Lids':(0,-follow*10.5,0),
            'Brow tilt':(0,-5*s*f,0),
            'Anger':(0,(8-7*t)*arch-4*t,2.3*arch),
            'Concern':(0,13*t+1.2*arch,0),
            'Grief':(0,21*t+6*arch,0),
            'Lift':(0,-7.2*arch,1.5*arch),
            'Hood':(0,4.4*t+1.8*arch,1*arch)
        }
        if iris:
            moves.update({'Gaze X':(11,-1.3*s,-8*s),'Gaze Y':(0,6,0),
                          'Dilate':(s*t*9,18*v,0)})
        return m.point((s*cx,y,z),slot,k,moves=moves)

    def row(v,z,slot,k,roll=0,stick=1):
        return [point(j/12,v,z,slot,k*(1-.38*(j/12)**2),roll,stick) for j in range(-12,13)]
    # The corneal highlight passes above the pupil, leaving the horizontal
    # pupil as the darkest structure even on pale custom eyes.
    m.strip([row(v,d,slot,k) for v,d,slot,k in [
        (-1.08,1,5,.45),(-.94,2,3,.10),(-.59,6,3,.31),(-.32,8,3,.74),
        (-.13,9,3,1.32),(.08,9,3,.83),(.44,8,3,.72),(.84,5,3,.21),(1,2,5,.62)]])
    for side in [-1,1]:
        layers = [(0,5,.33,5,1),(1.7,7,.23,1,1),(4,7,.72,1,.93)]
        if side<0:
            layers += [(8,6,1.03,1,.73),(15,3,1.22,1,.54),(18,0,.73,1,.41),(20,-4,.43,1,.37),
                       (25,-14,.48,1,.14),(27,-38,.38,1,0)]
        else:
            layers += [(6,4,.46,1,.66),(10,-3,.32,1,.3),(15,-27,.28,1,0)]
        m.strip([row(side,z,slot,k,side*rim,f) for rim,z,k,slot,f in layers])
    # Recessed iris and a small curved reflection, both seated on the lens.
    for x0,y0,rx,ry,z,slot in [(0,0,.392,.212,11.4,7),(-s*.133,-.18,.052,.088,12.85,11)]:
        m.strip([[point(x0+rx*r*cos(j*pi/9),y0+ry*r*sin(j*pi/9),
                        z+.6*(1-r),slot,1 if slot==11 else .57,iris=True)
                  for j in range(18)] for r in [1,.76,0]],True)

def build():
    head = Sculpt()
    head_shell(head)
    for side in [-1,1]:
        eye(head,side)
    save(FILE,'Exuari',head,{})

if __name__=='__main__':
    if '--export-only' in sys.argv:
        bpy.ops.wm.open_mainfile(filepath=str(FILE))
    else:
        build()
    export(FILE,MODULE,['Exuari'])
