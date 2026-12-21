"""Blender helpers for a mouth built behind shared upper and lower lip loops."""
from math import sin, cos, pi, exp

# Recesses, gums, ivory, tongue, rim and the wet edge inside the lower jaw.
hook_colors = ['a3e8d6','c9eac0']
oral_colors = ['251423','52232d','d5b890','84404c','3a1a29','ac715b','772c31']


def inside(m, top, under, reptile):
    jaw = 1 if reptile else .72
    span = abs(m.verts[top[0]][0])
    dark, gum, enamel, tongue, lip, edge, red = range(14,14+len(oral_colors))
    names = list(m.keys)

    def interpolate(a,b,t):
        return tuple(p*(1-t)+q*t for p,q in zip(a,b))

    def follow(a,b,f):
        return {k:interpolate(m.keys[k].get(a,(0,0,0)),m.keys[k].get(b,(0,0,0)),f)
                for k in names}

    def at(xs,x):
        a,b = next((a,b) for a,b in zip(xs,xs[1:]) if m.verts[a][0]<=x<=m.verts[b][0])
        t = (x-m.verts[a][0])/(m.verts[b][0]-m.verts[a][0])
        return interpolate(m.verts[a],m.verts[b],t), follow(a,b,t)

    # The lip rolls over a narrow gum bed. The buccal walls are broad
    # and unbroken across the back, with just a little reflected light at
    # the sides. They sit behind the dental arch even at full extension.
    lining = [top]
    for f,d,h,slot,gain in [
            (0,1.6,1,lip,.64),(0,6,1.25,gum,.71),(0,10.5,-1,gum,.48),
            (0,15,-3.3,red,.31),(.04,23,-5,gum,.40),(.22,39,-5,dark,.39),
            (.59,65,-1,dark,.27),(.78,49,3,dark,.44),(.94,29,5,gum,.15),
            (1,17,3,red,.38),(1,9,.4,gum,.55),(1,5,-1.4,lip,.81),
            (1,1.75,-1.35,edge,.27)]:
        row = []
        for a,b in zip(top,under):
            if a==b:
                row.append(a)
                continue
            x,y,z = m.verts[a]
            u = abs(x/span)
            scale = 1-u**3
            depth = d*scale*jaw
            # Lips travel over the teeth. Neither the cheek lining nor the
            # back of the jaw should pucker on a rounded vowel.
            moves = follow(a,b,f)
            for key in ['Round','Spread','Smile','Frown','Press','Sneer']:
                if key in moves:
                    moves[key] = tuple(v*exp(-depth/22) for v in moves[key])
            # Just behind the corners the inner cheek turns towards the
            # molars. Leave the palate in shadow across the centre.
            side = u**2 * exp(-((d-23)/15)**2)
            inset = 1-.17*side
            glow = gain*(1-.72*u*u)+.43*side
            row.append(m.point((x*inset,y+h*scale*jaw,z-depth),
                               slot,glow,moves=moves))
        lining.append(row)
    lining.append(under)
    m.strip(lining)

    if reptile:
        kraylor_teeth(m, at, top, under, span, enamel)
    else:
        exuari_teeth(m, at, top, under)

    # The root stays behind the jaw. Only the curved tip lifts to form
    # consonants. Leave enough separation to see the near teeth slide
    # across the tongue when the actor turns.
    rows = []
    for dz,h,w,g,lift in [(53,1,.57,.12,0),(43,4,.62,.24,.05),
                          (36,6,.61,.44,.24),(30,7,.55,.73,.56),
                          (25,5.6,.49,.98,.89),(22,3.5,.42,.71,1),
                          (22,-1.3,.32,.21,.66)]:
        row = []
        for j in range(-7,8):
            t = j/7
            x = span*w*t
            (_,y,z),moves = at(under,x)
            pad = (1-.79*t*t)*(1-.06*exp(-52*t*t))
            moves['Tongue'] = (0,-7*jaw*pad*lift,4.2*pad*lift)
            for key in ['Round','Spread','Smile','Frown','Press','Sneer']:
                if key in moves:
                    moves[key] = tuple(v*.25 for v in moves[key])
            # Roll the outer edges down into the floor of the mouth,
            # including when a raised tip is seen from the side.
            ridge = (1-.25*exp(-52*t*t))*pad*(1-t**4)**2
            row.append(m.point((x,y-jaw*(h*pad-7*t**4),z-jaw*dz-10*t*t),
                               tongue,g*ridge,moves=moves))
        rows.append(row)
    m.strip(rows)


def kraylor_teeth(m, at, top, under, span, enamel):
    # Two interlocking dental arches. Each tooth has its own root.
    for s in [-1,1]:
        for lower in [False,True]:
            if lower:
                teeth = [(.12,4.2,5.5),(.245,3.5,4.7),(.393,4,5.3),(.599,4.8,7.15),(.73,3.2,4.5)]
            else:
                teeth = [(.071,4.65,7.25),(.206,4.3,5.8),(.321,3.75,7.3),(.49,5.62,13.6),(.65,4.1,8.2),(.765,3.1,5.7)]
            for idx,(t,w,h) in enumerate(teeth):
                sign = -1 if lower else 1
                x0 = s*span*t
                height = h*(1+.083*sin(idx*2.8+s))
                rings = []
                for f,k,light in [(0,.87,.23),(.21,1,.33),(.61,.66,.81),(.93,.24,1), (1,.025,.81)]:
                    ring = []
                    for j in range(7):
                        a = j*pi*2/7
                        x = x0+cos(a)*w*k-s*f*f*w*(.08+.32*t)
                        (_,y,z),moves = at(under if lower else top,x)
                        shade = light*(1-.86*t*t)*(.78+.26*sin(a))*(.59 if lower else .68)
                        # The lip can slide over a rigid tooth. Retain the
                        # identity keys and only let the mandible follow Open.
                        for key in ('Open','Round','Spread','Smile','Frown','Press','Sneer','Flare'):
                            if key!='Open' or not lower:
                                moves.pop(key,None)
                        root = 3 if lower else 4.85
                        p = (x,y+sign*(height*f-root-3*(1-f)**3),
                             z-(17 if lower else 12.5)-9*t*t+sin(a)*w*k*.73-2.4*f*f)
                        ring.append(m.point(p,enamel,shade,moves=moves))
                    rings.append(ring)
                m.strip(rings,True)
                m.faces.append(tuple(rings[-1]))


def exuari_teeth(m, at, top, under):
    # The short lower hooks point up between the longer upper pairs.
    # Leave a gap in the centre and set the rear teeth deeper in shadow.
    sea = 14 + len(oral_colors)
    ivory = sea + 1

    def hook(side, x, height, radius, depth, curve, lower, gain):
        arcs = []
        steps = 6 if lower else 7
        slot = sea if lower else ivory
        sign = -1 if lower else 1
        for t,width,light in [(-.34,.68,.11),(0,1,.38),(.33,.86,.7),
                              (.64,.58,.96),(.88,.31,1.12),(1,.035,.84)]:
            ring = []
            bend = max(0,t)**2
            for i in range(steps):
                angle = i*2*pi/steps
                dx = x + radius*width*cos(angle) + curve*bend
                (u,y,z),moves = at(under if lower else top,side*dx)
                # Allow slight flex at the root, keeping the hooks planted
                # while the lips move. The lower row rides the mandible.
                for key in ('Open','Round','Spread','Smile','Frown','Press','Sneer','Flare'):
                    if key in moves and not (lower and key=='Open'):
                        moves[key] = tuple(v*.15 for v in moves[key])
                moves.pop('Bare L',None)
                moves.pop('Bare R',None)
                y += sign*(height*t-1.4)
                z += radius*width*.62*sin(angle) - depth - 3.6*bend
                shade = gain*light*(.65+.31*sin(angle)-.14*side*cos(angle))
                ring.append(m.point((u,y,z),slot,shade,moves=moves))
            arcs.append(ring)
        m.strip(arcs,True)
        m.faces.append(tuple(arcs[-1]))

    for side in (-1,1):
        for x,h,w,d,bend,gain in [(10,6.8,2.2,13,1,.54),(18,9,2.6,15,.6,.81),
                                 (30,14.1,5.3,13,-5.3,1),(39,12.5,3.4,16,-5,.81),
                                 (47,8.4,2.65,19,-4,.53)]:
            hook(side,x,h,w,d,bend,False,gain*.72)
        for x,h,w in [(13,5,2),(21,6.6,2.25),(34,8,2.8),(44,6.4,2.3)]:
            hook(side,x,h,w,19,-1,True,.39)
