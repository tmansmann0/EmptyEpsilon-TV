"""Blender helpers for a mouth built behind shared upper and lower lip loops."""
from math import sin, cos, pi, exp, sqrt

# Recesses, gums, ivory, tongue, rim and the wet edge inside the lower jaw.
oral_colors = ['190a12','542127','d5b890','9f5054','401923','b87858','863b38']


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

    # Turn the lip inward on itself. The gum bed returns behind the rim,
    # then arches into a deep vault. There is room for an actual tooth row.
    lining = [top]
    for f,d,h,slot,gain in [
            (0,1,1,lip,.86),(0,5,.4,gum,.67),(0,10,-3,gum,.83),
            (0,16,-3.8,red,.58),(.05,24,-6,gum,.51),(.17,32,-6,dark,.73),
            (.52,44,-1,dark,.27),(.74,39,3,dark,.41),(.95,27,5,gum,.4),
            (1,15,4,red,.66),(1,8,1.6,gum,.81),(1,4,-.5,lip,.64),
            (1,1,-1,edge,.31)]:
        row = []
        for a,b in zip(top,under):
            if a==b:
                row.append(a)
                continue
            x,y,z = m.verts[a]
            u = abs(x/span)
            scale = 1-u**3
            row.append(m.point((x,y+h*scale*jaw,z-d*scale*jaw),slot,
                               gain*(1-.76*u*u),moves=follow(a,b,f)))
        lining.append(row)
    lining.append(under)
    m.strip(lining)

    # Each fang has its own root and angled point. A Kraylor has two
    # interlocking arcades. An Exuari has only a few tiny side teeth.
    for s in [-1,1]:
        for lower in [False,True]:
            if not reptile and lower:
                continue
            if not reptile:
                teeth = [(.36,3.2,4.3),(.48,3.6,5.6),(.61,2.9,4.2)]
            elif lower:
                teeth = [(.12,4.2,5.5),(.245,3.5,4.7),(.393,4,5.3),(.599,4.8,7.15),(.73,3.2,4.5)]
            else:
                teeth = [(.071,4.65,7.25),(.206,4.3,5.8),(.321,3.75,7.3),(.49,5.62,13.6),(.65,4.1,8.2),(.765,3.1,5.7)]
            for idx,(t,w,h) in enumerate(teeth):
                sign = -1 if lower else 1
                x0 = s*span*t
                height = h*(1+.083*sin(idx*2.8+s))
                rings = []
                for f,k,light in [(0,.87,.23),(.21,1,.44),(.61,.66,.87),(.93,.24,1), (1,.025,.81)]:
                    ring = []
                    for j in range(7):
                        a = j*pi*2/7
                        x = x0+cos(a)*w*k-s*f*f*w*(.08+.32*t)
                        (_,y,z),moves = at(under if lower else top,x)
                        shade = light*(1-.59*t*t)*(.78+.26*sin(a))*(.55 if lower else .71 if reptile else .39)
                        # The lips pucker over the dental arch on a rounded
                        # vowel. Teeth stay planted in the jaw and maxilla.
                        for name in ['Round','Spread','Smile','Frown','Press','Sneer']:
                            if name in moves:
                                moves[name] = tuple(.32*v for v in moves[name])
                        p = (x,y+sign*(height*f-2.9*jaw),
                             z-(13 if lower else 10)*jaw+sin(a)*w*k*.65-1.7*f*f)
                        ring.append(m.point(p,enamel,shade,moves=moves))
                    rings.append(ring)
                m.strip(rings,True)
                m.faces.append(tuple(rings[-1]))

    # The tongue has a raised pair of pads and a central groove, follows
    # the floor of the mouth and lifts separately on bright consonants.
    rows = []
    for dz,h,w,g in [(36,1,.72,.2),(29,5,.70,.35),(24,7,.63,.62),
                     (19,5.3,.52,.86),(16,2.7,.43,.67),(16,-2,.34,.29)]:
        row = []
        for j in range(-7,8):
            t = j/7
            x = span*w*t
            (_,y,z),moves = at(under,x)
            pad = (1-.88*t*t)*(1-.21*exp(-56*t*t))
            moves['Tongue'] = (0,-8*jaw*pad,2*pad)
            row.append(m.point((x,y-jaw*h*pad,z-jaw*dz-6*t*t),
                               tongue,g*pad,moves=moves))
        rows.append(row)
    m.strip(rows)
