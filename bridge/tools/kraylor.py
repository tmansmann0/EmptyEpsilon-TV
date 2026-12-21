"""Build an editable Kraylor bust and export the Blender mesh and relative keys.

Run in a fresh Blender 4.5 background session with --python tools/kraylor.py,
or use Python with the matching bpy package. Pass --export-only after --
to export an edited .blend without rebuilding its meshes.
"""
import sys
from pathlib import Path
import bpy
from math import cos, sin, pi, sqrt

sys.path.insert(0,str(Path(__file__).resolve().parent))
from cast_mesh import ROOT, Sculpt, bell, clamp, mix, set_colors, save, export
from cast_mouth import inside

FILE = ROOT/'docs/peoples/kraylor.blend'
MODULE = ROOT/'client/space/cast/aliens/kraylor-model.js'
set_colors(['9c4c32','9c4c32','482a23','ffc242','be9359'])

# Each section defines its own planes across the nose bridge, infraorbital
# recess, masseter, projecting cheek scute and the return to the nape.
# height, span, muzzle centre, muzzle side, cheek valley, outer plate, edge
sections = [
 (19, 13, 23,20,17,13,5), (34, 33, 47,39,28,21,9),
 (56, 47, 75,59,42,31,12), (76, 92, 89,72,56,37,11),
 (94,112,105,92,79,48,15), (112,120,115,105,84,58,11),
 (128,119,116,108,88,64,18), (142,113,119,91,79,59,23),
 (151,124,124,86,80,69,27), (161,145,129,92,78,72,26),
 (174,143,141,112,86,61,20), (185,152,161,124,91,78,35),
 (194,157,166,135,89,87,33), (204,149,167,143,93,77,22),
 (215,136,162,143,99,68,18), (224,130,156,139,110,59,13),
 (235,121,158,145,121,57,9), (242,116,159,148,125,57,9),
 (247,113,163,154,129,58,10), (251,112,157,149,128,57,10),
 (255,111,160,152,128,56,9), (261,109,156,148,125,52,9),
 (271, 98,149,142,116,44,5), (287, 79,135,126,103,37,-1),
 (300, 55,108,102,83,34,-4), (307, 39, 59, 55,39,19,-6),
 (308, 18,  4,  3, 2,-4,-8)]
# Animate the underside with a lateral hinge. The pivot falls behind the
# angle of the mandible. The commissures stay attached to the upper lip.
def muscles(p, u, t, lower):
    x,y,z = p
    d = min(1,abs(t)/.65)
    side = -1 if x<0 else 1
    gate = min(1,(1-abs(t))/.35)
    lip = bell(u-251,22)*gate
    hinge = clamp((u-251)/37)
    a = (1-d**3.6)
    chin = hinge*(1-t*t)
    weight = mix(a,1-t*t,hinge) if lower else 0
    angle = .286*weight
    drop = (z-30)*sin(angle)+(y-213)*(cos(angle)-1)
    back = (z-30)*(cos(angle)-1)-(y-213)*sin(angle)
    corner = d*d*bell(u-251,31)*gate
    return {
        'Open':(0,drop-3.4*lip*a,back),
        'Round':(-x*.29*lip,2.2*(1 if lower else -1)*a*lip,12*lip+4*chin),
        'Spread':(x*.094*lip,-2.1*corner-2.6*a*lip*(not lower),-4*lip),
        'Frown':(0,8.7*corner,-.9*corner),
        'Smile':(side*5*corner,-11*corner,3*corner),
        'Snout':(0,0,14*bell(u-202,43)*bell(t,.48)),
        'Jaw width':(.116*x*bell(u-282,49),8*chin,4*chin),
        'Scutes':(side*16*bell(u-186,34)*abs(t)**3,0,6*bell(u-181,46)*t*t),
        'Crown':(0,-12*clamp((98-u)/73),0),
        'Flare':(side*3*bell(u-213,17)*bell(abs(x)-24,16),-3*bell(u-203,18)*bell(t,.47),0),
    }

def muzzle(m):
    ts = [0,.09,.18,.26,.34,.42,.50,.565,.615,.65,.72,.79,.87,.93,.978,1]
    arc = [-t for t in ts[:0:-1]]+ts
    mid = len(ts)-1
    edge = ts.index(.65)
    rows = []
    for u,width,nose,snout,cheek,flank,side in sections:
        knots = [(0,nose),(.21,nose-2),(.38,snout),(.54,mix(snout,cheek,.53)),(.65,cheek),(.86,flank),(1,side)]
        row = []
        for j,s in enumerate(arc):
            t = abs(s)
            x = width*s
            a,b = next((a,b) for a,b in zip(knots,knots[1:]) if a[0]<=t<=b[0])
            z = mix(a[1],b[1],(t-a[0])/(b[0]-a[0]))
            y = u + 7*clamp((t-.3)/.35)**1.35*bell(u-251,29)
            y += (8*bell(t-.57,.19)-3*t)*bell(u-170,23)
            if u==174 or u==194:
                z += 9*t*t
            # Give the alar rim room for a recessed, dark centre through a flare.
            z -= 10*bell(u-205,12)*bell(abs(x)-24,13)
            p = (x,y,z)
            lip = u==251 and t<.65
            uv = (x*(.76+.192*clamp((u-85)/41)),y-(1.7 if lip else 0))
            row.append(m.point(p,0,1-.32*t**7,uv,muscles(p,u,s,u>251)))
        for j in range(1,14):
            h = j*pi/14
            p = (width*cos(h),u,side-.76*width*sin(h))
            row.append(m.point(p,0,.54,(width*.74*cos(h),u)))
        rows.append(row)
        if u==251:
            # Only the opening is split. All other vertices are shared,
            # including the lip commissures, cheeks and back of skull.
            top = row.copy()
            under = row.copy()
            for j in range(mid-edge+1,mid+edge):
                p = m.verts[row[j]]
                under[j] = m.point(p,0,.95,(p[0]*.952,p[1]+1.7),muscles(p,u,arc[j],True))
            rows.append(under)
    split = next(i for i,s in enumerate(sections) if s[0]==251)
    m.strip(rows[:split+1],True)
    m.strip(rows[split+1:],True)
    m.faces.extend([tuple(rows[0]),tuple(reversed(rows[-1]))])
    inside(m,top[mid-edge:mid+edge+1],under[mid-edge:mid+edge+1],True)

def orbit(m, side):
    # Curved inset lens, vertical slit, upper and lower eyelid. The blink
    # key closes the lens and the slit onto the same sloping seam.
    def eye(t, v, depth, slot, gain, pupil=False, fixed=0):
        h = sqrt(max(0,1-t*t))
        x = 50+21*t
        y = 151-6.1*t
        e = h*8.5*v
        z = 122-16*t-4*t*t+depth+4*h
        moves = {
            'Blink':(0,-e*fixed if fixed else -e,0),
            'Lids':(0,.22*e,0),
            'Concern':(0,5*(t-.18),0),
            'Anger':(0,3*(.5-t),0),
            'Brow tilt':(0,-2.5*side*h,0),
        }
        if pupil:
            moves.update({'Gaze X':(7,0,-side*5),'Gaze Y':(0,3,0)})
        return m.point((side*x,y+e,z),slot,gain*(1-.25*t*t),moves=moves)

    def row(v, depth, slot, gain, fixed=0):
        return [eye(j/9,v,depth,slot,gain,fixed=fixed) for j in range(-9,10)]
    m.strip([row(v,z,k,g) for v,z,k,g in [
        (-1.11,0,10,.52),(-.89,.8,3,.19),(-.44,1.8,3,.61),(.25,2.1,3,1.13),
        (.77,.92,3,1.29),(.98,.1,3,.5),(1.17,0,12,.41)]])
    for s in (-1,1):
        m.strip([row(s*v,z,slot,g,f) for v,z,slot,g,f in [
            (1,.76,12,.79,1),(1.2,1.22,12,.86,.84),(1.42,1,1,.51,.68),
            (1.85,-6,1,.36,.32),(2.32,-31,1,.38,.001)]])
    m.strip([[eye(t*.135*sqrt(max(0,1-v*v)),v,3.2,12,.48,True)
              for t in [-1,0,1]] for v in [-1,-.63,-.12,.18,.61,.99]])
    m.strip([[eye(t*side,v,4,11,1.38,True) for t in [-.125,-.026]]
             for v in [-.34,-.16]])

    # A substantial overhanging supraorbital shield tapers into the temple.
    brow = [(9,143,126),(20,144,133),(36,140,136),(59,131,128),
            (81,122,107),(99,115,87),(109,115,64),(112,121,22)]
    rows = []
    for dy,dz,k in [(9,-30,.20),(5,-14,.21),(1,0,.46),(-2,2,.97),
                    (-10,0,1.16),(-21,-10,.85),(-28,-37,.56)]:
        row = []
        for x,y,z in brow:
            h = clamp((115-x)/56)
            ht = .65+.35*bell(x-60,46)
            moves = {
                'Brow up':(0,-12*h,1.4*h),
                'Anger':(-side*2*h,(8*h-2.7)*(1 if dy<1 else .72),2*h),
                'Concern':(0,7-18*h,0),'Brow tilt':(0,-7*side*h,0),
            }
            row.append(m.point((side*x,y+dy*ht,z+dz),0,k,
                (side*(x*.93+1),y+min(-3,dy*.84)),moves))
        rows.append(row)
    m.strip(rows)

def nose(m, s):
    # Rolled nostril with an actual recessed pocket, bevel and alar wing.
    ring = [(15,201),(21,198),(30,195),(36,203),(33,209),(23,215),(15,217)]
    layers = []
    for scale,z,slot,gain in [(1.72,-16,1,.72),(1.22,1,1,.87),(1.03,3,1,1.07),
                              (.83,3,13,.78),(.71,1.9,12,.76),(0,-.3,12,.62)]:
        row = []
        for a,b in ring:
            x = 24+(a-24)*scale
            y = 206+(b-206)*scale
            row.append(m.point((s*x,y,171+z-.34*(x-15)),slot,gain, moves={
                'Flare':(3*s+(a-24)*s*.12,-3,1),'Snout':(0,0,13),
            }))
        layers.append(row)
    m.strip(layers,True)

def crest(m):
    # Painted median stripe over the keel.
    rows = []
    for y,x,z in [(20,.4,24),(36,3.5,51),(56,5,79),(76,4.3,92),
                  (93,3.3,108),(112,1.7,117),(124,.1,120)]:
        rows.append([m.point((s*x,y,z-abs(s)),4,1.24-.36*s,
                     moves={'Crown':(0,-12*clamp((98-y)/73),0)}) for s in [-1,0,1]])
    m.strip(rows)

def horns(m,side):
    # Grooves terminate at the horn's root instead of following the camera.
    nodes = [(78,104,54,21),(86,91,64,25),(92,86,68,26),(94,83,69,24),
             (100,77,70,23),(105,73,70,21),(109,70,69,22),(111,69,67,20),
             (123,63,61,16),(132,61,53,12),(144,62,44,7),(159,69,28,.35)]
    rings = []
    for j,(x,y,z,r) in enumerate(nodes):
        prev,nxt = nodes[max(0,j-1)],nodes[min(len(nodes)-1,j+1)]
        dx,dy = nxt[0]-prev[0],nxt[1]-prev[1]
        length = sqrt(dx*dx+dy*dy)
        ring = []
        for k in range(12):
            a = k*pi/6
            radius = r*(1+.067*cos(4*a))
            p = (side*(x-radius*sin(a)*dy/length), y+radius*sin(a)*dx/length, z+radius*cos(a))
            w = j/(len(nodes)-1)
            gain = (.82+.21*cos(a)-.34*sin(a))*(.58 if j in [0,3,7] else 1+.33*w)
            moves = {'Hook':(-side*21*w*w,25*w**3,11*w*w),
                     'Long':(side*24*w,-19*w**2,-27*w*w),
                     'Broken':(-side*36*w**3,-5*w,16*w**2)}
            ring.append(m.point(p,2,gain,moves=moves))
        rings.append(ring)
    m.strip(rings,True)
    m.faces.append(tuple(rings[-1]))

def build():
    head = Sculpt()
    muzzle(head)
    children = {}
    for s in [-1,1]:
        orbit(head,s)
        nose(head,s)
        horn = Sculpt()
        horns(horn,s)
        children['Horn.L' if s==1 else 'Horn.R'] = horn
    crest(head)
    save(FILE,'Kraylor',head,children)

if __name__=='__main__':
    if '--export-only' in sys.argv:
        bpy.ops.wm.open_mainfile(filepath=str(FILE))
    else:
        build()
    export(FILE,MODULE,['Kraylor','Horn.L','Horn.R'])
