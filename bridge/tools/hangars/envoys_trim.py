"""Faction-specific marque, observation windows and recessed rooms.
Called by envoys_texture. Coordinates share the fourth and fifth bands of
the shipyard atlas, with separate shine, emission and relief for each pane.
"""
from math import cos, sin, pi


def trim(p,families,materials):
    air,metal,glass,rough,char,black,iron,grey,ivory,scale,mix=materials
    rust=(169,76,26)
    brass=(190,132,62)
    blue=(58,118,143)
    teal=(64,189,174)
    aqua=(121,224,237)
    amber=(255,164,66)
    yellow=(221,163,46)
    lime=(174,231,95)
    colors=[(241,137,39),(88,184,219),(142,74,177),(159,207,85),(240,167,75),(68,211,178)]
    for k,(base,other,edge,hot) in enumerate(families):
        x=340*k
        sun=colors[k]
        # Individual band of glazed bridge windows. Canted panes, upright
        # lightwells, honeycomb, and service monitors have different rhythms.
        p.rect((x,2048,x+339,2303),black,85,rough)
        for v in (2059,2282):
            p.line([(x+6,v),(x+333,v)],grey,8,136,metal)
            p.line([(x+8,v+3),(x+332,v+3)],iron,3,159)
        count=[4,3,2,5,7,6][k]
        for i in range(count):
            step=316/count
            a=x+12+i*step
            b=a+step-5
            if k==0:
                pane=[(a+6,2098),(b,2098),(b-9,2241),(a,2241)]
            elif k==1:
                pane=[(a,2121),(a+step*.49,2072),(b,2121),(b,2238),
                      (a+step*.5,2268),(a,2238)]
            elif k==2:
                pane=[(a+31,2079),(b-11,2079),(b,2102),(b-16,2251),
                      (a,2251),(a+9,2112)]
            elif k in (3,4):
                pane=[(a+step*.49,2072),(b,2118),(b,2228),(a+step*.47,2261),
                      (a,2228),(a,2118)]
            else:
                pane=[(a,2091),(b,2091),(b,2254),(a,2254)]
            p.poly(pane,mix(iron,sun,.45),159,metal)
            def shrink(poly,f):
                return [(a+.5*step+(u-a-.5*step)*f,2173+(v-2173)*f) for u,v in poly]
            p.poly(shrink(pane,.89),scale(sun,.41),98,glass,scale(sun,.49))
            p.poly(shrink(pane,.79),scale(sun,.27),98,glass,scale(sun,.21))
            # Recessed light source and silhouettes of the individual decks
            # show through the coloured electrochromic glazing.
            p.line([(a+.23*step,2117),(a+.71*step,2117)],sun,6,104,glass,scale(sun,.85))
            p.line([(a+.21*step,2126),(a+.67*step,2126)],scale(sun,.64),3,104,glass,scale(sun,.52))
            p.line([(a+.18*step,2177),(a+.665*step,2159)],mix(sun,ivory,.29),3,122,glass,scale(sun,.46))
            p.line([(a+.23*step,2219),(a+.69*step,2219)],black,13,103,glass)
            for j in (0,1):
                p.line([(a+(.25+j*.21)*step,2218),(a+(.391+j*.21)*step,2218)],
                       ivory,4,108,glass,scale(aqua if j else sun,.86))
        # Affiliation-specific markings, sized to read near a high gantry.
        p.rect((x,2304,x+339,2559),base,128,air)
        p.joint([(x+6,2340),(x+124,2340),(x+161,2367),(x+331,2367)],base,2)
        p.joint([(x+8,2496),(x+96,2496),(x+156,2530),(x+331,2530)],base,2)
        def poly(points,col,h=137,m=air,e=None):
            p.poly([(x+u,2304+v) for u,v in points],col,h,m,e)
        def line(points,c,w,h=141):
            p.line([(x+u,2304+v) for u,v in points],c,w,h,air)
        if k==0:
            poly([(10,0),(74,0),(159,256),(96,256)],ivory)
            poly([(83,0),(104,0),(182,256),(164,256)],edge)
            poly([(186,95),(236,132),(266,78),(245,150),(205,172)],edge)
            line([(199,74),(239,119),(301,67)],ivory,9)
            line([(214,184),(266,156),(282,100)],edge,6)
        if k==1:
            poly([(12,0),(64,0),(131,127),(66,255),(12,255),(83,127)],ivory)
            for r,c in [(82,ivory),(73,brass),(69,base),(48,ivory),(39,base)]:
                p.circle(x+223,2432,r,c,132,metal)
            poly([(128,127),(210,113),(225,19),(238,113),(317,127),(236,143),
                  (224,236),(211,143)],ivory)
        if k==2:
            poly([(0,0),(135,0),(232,121),(91,65),(166,256),(120,256)],char)
            poly([(110,0),(139,0),(272,145),(150,96),(274,256),(216,256),
                  (89,45),(178,74)],hot)
            line([(171,6),(298,145),(201,115)],ivory,8)
        if k==3:
            poly([(30,0),(145,0),(97,256),(0,256)],char)
            for i in range(3):
                u=i*69
                poly([(49+u,33),(101+u,126),(30+u,219),(63+u,126)],lime)
            for i in range(4):
                line([(264+i*11,161),(270+i*11,103)],ivory,4)
        if k==4:
            poly([(0,0),(126,0),(199,122),(123,256),(0,256),(68,124)],ivory)
            for j in range(3):
                for i in range(2):
                    u=203+52*i+(j%2)*22
                    v=59+65*j
                    ring=[(u+q*cos(a*pi/3),v+q*sin(a*pi/3)) for q in (24,) for a in range(6)]
                    poly(ring,brass)
                    poly([(u+(r-u)*.79,v+(t-v)*.79) for r,t in ring],ivory)
            line([(28,2),(106,132),(38,251)],base,9)
        if k==5:
            poly([(12,0),(88,0),(88,255),(12,255)],ivory)
            poly([(99,0),(114,0),(114,255),(99,255)],hot)
            for i in range(4):
                t=i*pi*.5
                line([(218+a*cos(t)-b*sin(t),127+a*sin(t)+b*cos(t))
                      for a,b in [(0,73),(73,73),(73,23)]],edge,15)
            poly([(213,85),(254,126),(213,167),(172,126)],hot)
        for u in (11,322):
            for v in (2319,2540):p.pin(x+u,v)

    # Pressure door, structural frame, operator booths and instrument banks.
    p.rect((0,2560,511,2815),char,82,rough)
    for i in range(2):
        x=i*244+12
        p.rect((x,2570,x+235,2806),grey,157,metal,r=8)
        p.rect((x+7,2579,x+227,2798),iron,138,air,r=6)
        p.rect((x+19,2587,x+213,2787),scale(grey,.82),154,air,r=6)
        p.rect((x+35,2601,x+194,2681),black,84,rough,r=9)
        p.lens(x+58,2627,112,aqua)
        for a in (2658,2671):p.line([(x+54,a),(x+181,a)],blue,5,103,glass,scale(teal,.57))
        p.rect((x+19,2706,x+213,2738),yellow,148)
        for j in range(3):p.line([(x+38,2754+j*8),(x+199,2754+j*8)],iron,4,114)
        p.pin(x+21,2788)
        p.pin(x+210,2788)
    p.rect((512,2560,1023,2815),iron,91,rough)
    for i in range(4):
        x=520+i*125
        p.rect((x,2571,x+116,2803),grey,147,metal,r=9)
        p.rect((x+5,2578,x+110,2797),char,115,air,r=7)
        p.rect((x+12,2589,x+101,2679),scale(blue,.52),83,glass,scale(blue,.51))
        for j in range(6):
            p.line([(x+20,2599+j*13),(x+92-(i*19+j*17)%43,2599+j*13)],aqua,3,96,glass,scale(aqua,.81))
        for j in range(3):p.lens(x+17+j*27,2700,17,amber if j==1 else teal)
        p.grille(x+16,2734,82,44,5)
    p.rect((1024,2560,1535,2815),char,94,rough)
    for x in (1152,):
        for r,c,t in [(122,iron,130),(112,grey,156),(99,black,74),(77,iron,103),(54,char,88)]:
            p.circle(x,2688,r,c,t)
        for j in range(28):
            t=j*pi/14
            ends=[(x+a*cos(t),2688+a*sin(t)) for a in (58,91)]
            p.line(ends,grey if j%2 else iron,10,141,metal)
        p.circle(x,2688,51,blue,97,glass,scale(blue,.79))
        p.circle(x,2688,42,teal,124,glass,scale(teal,.86))
        p.circle(x,2688,34,black,90,glass)
        p.circle(x,2688,17,aqua,145,glass,aqua)
    # Meridian's six-petal iris takes an orbital gangway. The petals
    # overlap inwards toward an enamel boss and luminous alignment rim.
    for a,c,h in [(123,grey,123),(116,brass,147),(107,char,91),(102,ivory,137)]:
        p.circle(1408,2688,a,c,h)
    def radial(t,r):return 1408+r*cos(t),2688+r*sin(t)
    for j in range(6):
        t=j*pi/3
        line=[radial(t,103),radial(t-.12,62),radial(t-.45,33),radial(t-.98,0)]
        p.line(line,char,4,77,rough)
        p.line([(a+1,b+3) for a,b in line],brass,2,152,metal)
        p.line([radial(t+.16,92),radial(t+.43,83),radial(t+.83,92)],brass,5,143,metal)
        p.line([radial(t+.52,61),radial(t+.6,76)],iron,6,97,metal)
        p.line([radial(t+.52,61),radial(t+.6,76)],aqua,3,151,glass,aqua)
        a,b=radial(t,113)
        p.pin(a,b)
    p.circle(1408,2688,21,iron,164)
    p.circle(1408,2688,17,brass,183)
    p.circle(1408,2688,8,ivory,162,glass,(195,163,67))
    p.rect((1536,2560,2047,2815),black,89,rough)
    for i in range(9):
        x=1553+54*i
        p.rect((x,2571,x+37,2807),iron,143,metal,r=7)
        p.rect((x+5,2583,x+31,2792),black,92,rough,r=5)
        p.line([(x+15,2593),(x+15,2784)],grey,7,162,metal)
        p.lens(x+12,2604,14,amber)
        p.pin(x+18,2771)
    for y in (2647,2728):
        p.line([(1542,y),(2040,y)],black,21,93,rough)
        p.line([(1542,y),(2040,y)],brass,12,172,metal)

    # Exterior heat sinks, worn bone-colour thermal blankets, and the
    # small uniform swatches used on spars and panel edges.
    p.rect((0,2816,703,3071),char,m=rough)
    for i in range(3):
        x=9+228*i
        p.rect((x,2827,x+219,3058),iron,146,metal,r=9)
        p.grille(x+19,2843,177,156,14)
        p.lens(x+23,3025,103,amber)
        for j in range(4):p.pin(x+144+j*15,3025)
    p.rect((704,2816,1279,3071),ivory,m=air)
    for i in range(4):
        x=712+i*138
        p.joint([(x,2821),(x,2890),(x+44,2919),(x+44,3067)],ivory,3)
        for j in (2877,3008):p.pin(x+91,j)
    p.line([(713,2978),(1271,2978)],iron,24,118,metal)
    p.line([(721,2956),(1263,2956)],grey,7,134,metal)
    p.rect((1280,2816,1599,3071),black,98,rough)
    for i in range(7):
        x=1299+41*i
        p.line([(x,2824),(x+34,2903)],yellow,22,136)
        p.line([(x,2989),(x+34,3068)],yellow,22,136)
    p.line([(1287,2922),(1591,2922)],grey,9,142,metal)
    p.line([(1287,2977),(1591,2977)],grey,9,142,metal)
    for i,c in enumerate([char,iron,grey,ivory,rust,amber,aqua,(247,52,24)]):
        x=1600+112*(i%4)
        y=2816+(i//4)*128
        p.rect((x,y,x+111,y+127),c,140,metal if i<3 else glass if i>=5 else air,
               scale(c,.93) if i>=5 else None)
