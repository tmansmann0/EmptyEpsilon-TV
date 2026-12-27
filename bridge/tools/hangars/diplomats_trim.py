"""Close-up trim and instrument paint for the working fleet."""
from math import cos,sin,tau

def detail(c,name,stock,colour,base):
    w,h=c.w,c.h
    ink=(21,29,39)
    silver=(155,169,174)
    brass=(212,139,64)
    orange=(219,89,34)
    yellow=(237,175,50)
    ivory=(226,224,208)
    def line(points,col,bump=139,thick=1,r=102,m=99):
        c.drawshape('line',points,(col,bump,r,m,None),thick)
    def panel(x0,y0,x1,y1,col,bump=127):
        c.drawshape('rectangle',(x0,y0,x1,y1),(col,bump,None,None,None))
    def band(x0,y0,x1,y1,col):
        panel(x0,y0,x1,y1,col,138)
        line([(x0,y0),(x1,y0)],ink,80)
        line([(x0,y1),(x1,y1)],ink,80)
    def ticks(x,y,n,hue=ivory):
        for i in range(n):line([(x+i*4,y),(x+i*4,y+4)],hue,135,2)
    def hazard(y0,y1):
        panel(0,y0,w,y1,yellow,143)
        for i in range(-12,w+1,11):
            line([(i,y0),(i+6,y1)],ink,135,5)
    if name.startswith('arc-') or name=='pilot':
        # The luminous area sits behind vanes in the throat. Keep the
        # central plug dark even on the largest engines. Patrol's smaller
        # optical pupil has a separate lens and a single pin of white.
        x,y=w//2,h//2
        r=min(x,y)-1
        pupil=name=='pilot'
        def ring(radius,tint,height,rough,metal,power=0.):
            u=round(r*radius)
            c.drawshape('ellipse',(x-u,y-u,x+u,y+u),
                        (tint,height,rough,metal,colour(c.tint*power)))
        ring(1.02,ink,129,152,148)
        ring(.944,silver,165,87,188)
        ring(.875,(27,24,34),86,153,82)
        ring(.823,colour(c.tint*.166),78,97,39,.267)
        ring(.763,colour(c.tint*.212),74,93,24,.602)
        ring(.59,colour(c.tint*.167),90,83,56,.207)
        ring(.559,(18,24,29),102,97,144)
        for i in range(12):
            a=i*tau/12
            def pin(t,angle):return (x+r*t*cos(angle),y+r*t*sin(angle))
            c.drawshape('line',[pin(.568,a),pin(.946,a+.127)],
                        (ink,159,108,175,(0,0,0)),max(1,int(.038*r)))
            line([pin(.63,a-.028),pin(.872,a+.061)],silver,161)
        ring(.512,(82,88,97),151,83,171)
        ring(.481,(29,37,48),124,96,127)
        ring(.426,colour(c.tint*.053+.006),104,68,95,.063 if pupil else .017)
        if pupil:
            ring(.322,colour(c.tint*.174),119,51,22,.675)
            ring(.139,(249,214,152),159,55,19,1.38)
        else:
            ring(.262,(98,103,108),129,108,193)
            ring(.222,(38,43,52),122,92,162)
            ring(.149,(21,23,30),141,85,191)
    elif name=='seal':
        # The stern lock takes a complete freight module. Door limits are
        # measured against the 47.53 m by 35.65 m end of the pressure hull.
        for i in range(6):
            for j in range(4):
                a=round(i*w/6)
                b=round(j*h/4)
                c.hatch(a+2,b+2,w//6-4,h//4-4)
                if (i+j)%3==0:c.vent(a+7,b+9,w//6-17,h//4-20)
        for s in (-1,1):
            x=int(w*(.5+s*.293))
            panel(x-8,h*.148,x+8,h*.84,ink,74)
            for i in range(7):
                y=int(h*(.168+.09*i))
                line([(x-5,y),(x+5,y)],silver,157,4)
                if i%3==0:c.light(x-4,y+5,8,3,'ffc267')
        panel(.236*w,.213*h,.764*w,.81*h,ink,68)
        for i in (0,1):
            x=int(w*(.257+.25*i))
            y=int(.239*h)
            dx=int(w*.236)
            dy=int(h*.54)
            c.hatch(x,y,dx,dy)
            for j in range(3):
                y1=y+5+round(j*dy*.32)
                c.hatch(x+6,y1,dx-12,round(.31*dy)-3)
                for u in (x+9,x+dx-12):
                    line([(u,y1+6),(u,y1+dy*.31-10)],ink,83,2)
                line([(x+16,y1+10),(x+dx-16,y1+10)],silver,159,3)
                line([(x+16,y1+12),(x+dx-16,y1+12)],ink,67,2)
            panel(x,y+dy*.384,x+dx,y+dy*.61,orange,147)
            line([(x,y+dy*.603),(x+dx,y+dy*.603)],ivory,157,4)
            for j in range(3):
                u=x+(dx-24-j*8 if not i else 23+j*8)
                v=y+dy*.5
                offset=4 if i else -4
                line([(u+offset,v-6),(u,v),(u+offset,v+6)],ivory,155,3)
            c.light(x+11,y-10,dx-23,3,'e8ce97')
        for u in (w*.478,w*.52):
            panel(u-2,h*.43,u+2,h*.59,silver,164)
        for u in (w*.289,w*.533):
            c.vent(int(u),int(h*.853),int(w*.175),int(h*.059))
    elif name=='dock':
        cx=w//2
        cy=h//2
        def roundel(r,tone,depth):
            c.drawshape('ellipse',(cx*(1-r),cy*(1-r),cx*(1+r),cy*(1+r)),
                        (tone,depth,118,144,None))
        for r,col,d in ((.94,brass,156),(.908,ink,63),(.739,brass,143),
                        (.668,(43,33,46),102),(.509,ink,65),(.43,(82,63,57),131)):
            roundel(r,col,d)
        for j in range(24):
            a=tau*j/24
            def pin(r):return (cx*(1+r*cos(a)),cy*(1+r*sin(a)))
            line([pin(.552),pin(.749)],ink,69,2)
            if j%3==0:
                x,y=pin(.829)
                c.light(x-2,y-2,4,4,'ffaf53')
        panel(cx-w*.124,cy-h*.22,cx+w*.124,cy+h*.22,ink,76)
        for i in (-1,1):
            x=cx+i*w*.045
            line([(x,cy-h*.165),(x,cy+h*.165)],brass,148,6)
            line([(x,cy-h*.121),(x,cy+h*.121)],ink,83,2)
    elif name=='chase':
        # A brushed, segmented, sacrificial outer bezel. Its service screws
        # sit on the dark trailing edge, outside the optical aperture.
        for i in range(16):
            a=round(i*h/16)
            b=round((i+1)*h/16)
            panel(0,a,w,b,colour(c.tint*(.88+.1*(i%3))),132)
            line([(0,a),(w,a)],(87,44,28),77)
            line([(0,a+1),(w,a+1)],(228,170,99),165)
            if not i%2:
                panel(w*.21,a+4,w*.736,b-2,(77,41,26),91)
                for j in range(4):
                    u=int(w*(.287+.099*j))
                    line([(u,a+5),(u-2,b-3)],brass,177,3)
            for u in (w*.09,w*.88):
                panel(u-1,a+6,u+1,a+8,ink,71)
        for u in (.025,.155,.79,.961):
            line([(u*w,0),(u*w,h)],(72,42,29),89)
            line([(u*w+1,0),(u*w+1,h)],(206,157,96),151)
    elif name=='walkway':
        # 2–2.55 m removable landing plate. Ribbed bars drain towards
        # the perimeter. The two inset squares lift independently.
        panel(0,0,w,h,ink,69)
        for i in range(2):
            for j in range(2):
                x=round(i*w/2)+2
                y=round(j*h/2)+2
                dx=w//2-5
                dy=h//2-5
                c.hatch(x,y,dx,dy)
                for u in (x+6,x+dx-6):
                    for v in (y+6,y+dy-6):
                        panel(u-2,v-2,u+2,v+2,ink,78)
                        line([(u-1,v+1),(u+1,v-1)],silver,147)
                for v in (y+5,y+dy-7):
                    panel(x+dx*.34,v,x+dx*.66,v+2,ink,69)
                    line([(x+dx*.36,v+3),(x+dx*.64,v+3)],silver,153)
                for n,v in enumerate(range(y+15,y+dy-11,6)):
                    lo=x+11+(n%3)*2
                    hi=x+dx-17+(n%3)*2
                    # Paired steel tread bars. Slight wear on the high
                    # face is shared by base colour and roughness.
                    for u in range(lo,hi-7,17):
                        line([(u,v),(u+4,v-2),(u+9,v)],(46,57,68),91,2)
                        line([(u+1,v+1),(u+4,v),(u+9,v+1)],(126,139,146),174,1,83,151)
                if i!=j:
                    for a in (0,1):
                        u=x+5+(dx-12)*a
                        panel(u,y+dy*.31,u+2,y+dy*.69,(191,145,69),149)
        for u in (14,w-32):
            panel(u-3,h//2-3,u+20,h//2+3,ink,69)
            c.light(u,h//2-1,17,2,'81b3bc')
    elif name=='keypad':
        c.hatch(3,4,w-7,h-8)
        panel(9,10,w-10,h*.414,ink,87)
        c.light(13,16,w-26,3,'83e2e7')
        for i in range(3):
            c.light(13,26+4*i,10+i*5,1,'fec967')
        for i in range(3):
            for j in range(3):
                u=int(w*(.142+i*.25))
                v=int(h*(.47+j*.108))
                panel(u,v,u+w*.181,v+8,silver,171)
                line([(u+3,v+4),(u+7,v+4)],ink,136)
        c.light(15,h-19,w-30,4,'7beeb5')
    elif name=='aperture':
        # Each leaf has a leading bronze rib and a darker sliding race,
        # with a witness line that follows the curve of the iris.
        panel(0,0,w,h,(31,25,39),109)
        for i in range(5):
            x=round((.175+i*.15)*w)
            pts=[(x,0),(x+4,h*.18),(x-1,h*.79),(x-6,h)]
            line(pts,(75-i*4,59-i*4,67-i*3),155,8,89,167)
            line(pts,ink,75,2)
        panel(7,7,w-6,h*.195,(39,35,46),152)
        for x in (15,w-14):
            c.drawshape('ellipse',(x-4,12,x+4,20),(brass,146,71,167,None))
            line([(x-2,16),(x+2,16)],ink,82)
        line([(9,h*.889),(w,h*.889)],brass,136,2)
        ticks(w//3,h-9,3,brass)
    elif name=='plasma':
        # The extractor sits inside a segmented ring of ceramic channels.
        panel(0,0,w,h,ink,83)
        for j in range(20):
            a=round(j*h/20)
            b=round((j+1)*h/20)
            line([(0,a),(w,a)],(101,86,127),166,2)
            c.light(9,a+3,w-20,max(1,b-a-6),'aa8ae8')
        for i in (w*.22,w*.81):
            line([(i,0),(i,h)],(63,54,81),138,2)
    elif name=='torque':
        band(0,3,w,10,ink)
        for i in range(3):
            x=round(w*i/3)
            c.hatch(x+3,12,w//3-6,h-22)
            for u in (x+6,x+w//3-11):
                line([(u,17),(u,h-15)],ink,78,5)
                line([(u,18),(u,h-16)],silver,163,2)
            c.vent(x+14,h//2,w//3-28,h//4)
        hazard(h-9,h-3)
    elif name=='lens-glass':
        for x in range(w):
            v=.5+.5*cos(tau*x/w)
            for y in range(h):
                a=cos(tau*(y/h-.162))**12
                rgb=(int(14+42*v*a),int(20+32*v*a),int(35+61*v*a))
                c.draw[0].point((x,y),fill=rgb)
        for i,v in [(1,127),(2,56),(3,83)]:c.layers[i].paste(v,(0,0,w,h))
        for x in (.142,.898):
            c.drawshape('line',[(w*x,0),(w*x,h)],((130,77,36),149,88,127,(41,15,3)))
    elif name in ('nozzle','receiver'):
        # The horizontal axis follows the flow. The short axis wraps all
        # the way around the wall, so baffles align at the UV seam.
        optic=name=='receiver'
        cells=16 if optic else 12
        for i in range(cells):
            y0=round(i*h/cells);y1=round((i+1)*h/cells)
            col=colour(c.tint*((.78 if optic else .43)+.06*(i%3)))
            panel(0,y0,w,y1,col,114)
            line([(0,y0),(w,y0)],ink,64,2)
            line([(0,y0+2),(w,y0+2)],silver,173)
            if optic:
                for j in range(9):
                    x=int((j+.81)*w/9)
                    line([(x,y0+3),(x+2,y1-2)],ink,86)
            else:
                panel(w*.08,y0+3,w*.72,y1-2,ink,67)
                for j in range(3):
                    line([(w*.18,y0+4+j*2),(w*.86,y0+4+j*2)],(76,66,68),124)
        for u in [.04,.915]:line([(w*u,0),(w*u,h)],silver,163,2)
    elif name=='entry':
        # Apron-level inner doors with a pair of eye-level vision ports.
        panel(0,0,w,h,ink,84)
        for x in (4,w//2+1):
            c.hatch(x,5,w//2-7,h-12)
            panel(x+4,h*.18,x+w*.5-12,h*.39,(18,32,42),76)
            c.pane(x+6,x+int(w*.5)-15,int(h*.197),int(h*.367),stock('6cb4c5'))
            panel(x+5,h*.693,x+w*.5-15,h*.828,(45,54,63),88)
            for i in range(3):line([(x+7,h*.723+i*3),(x+w*.5-17,h*.723+i*3)],silver,138)
            c.light(x+7,9,w//2-22,1,'ffad4f')
        hazard(int(h*.91),h-3)
    elif name=='braid':
        for i in range(4):
            x=int(i*w/4)
            c.hatch(x+1,2,w//4-3,h-5)
            panel(x+5,7,x+w//4-6,10,ink)
            if i%2:c.vent(x+7,h//3,w//4-16,h//3)
            for y in (15,h-12):
                line([(x+6,y),(x+11,y)],ivory,167)
        line([(0,h-4),(w,h-4)],ink,73,3)
    elif name=='belly':
        for i in range(3):
            x=int(i*w/3)
            c.hatch(x+1,4,w//3-4,h-8)
            for y in (11,h-12):
                panel(x+5,y,x+w//3-7,y+1,ink,72)
                for j in (6,w//3-10):panel(x+j,y-1,x+j+2,y+2,silver,159)
            if i==1:
                c.vent(x+8,h//3,w//3-19,h//3)
            else:
                for j in range(3):
                    u=x+9+j*6
                    line([(u,h*.29),(u+2,h*.54)],orange,136,3)
                line([(x+8,h*.64),(x+w//3-10,h*.64)],ink,78,2)
    elif name=='gallery':
        for j in (0,1,2):
            y=int((j+.5)*h/3)
            band(0,y-4,w,y+4,ink)
            for i in range(39):
                if (i*37+j*19)%11<3:continue
                x=int((i+.29)*w/39)
                c.light(x,y-1,3,2,'ffcd69' if (i*17+j*3)%6 else 'fff0c4')
        for i in range(6):
            x=int((i+.4)*w/6)
            line([(x,0),(x+3,h)],brass,164,3)
    elif name in ('tank','collar','iris','keel'):
        num=6 if name=='tank' else 3
        for i in range(num):
            x=int(w*i/num);u=int(w*(i+1)/num)
            for j in range(5):
                y=int(h*j/5);v=int(h*(j+1)/5)
                c.hatch(x+2,y+1,u-x-4,v-y-3)
                if (i+j)%3==1 and v-y>=23:
                    c.vent(x+8,y+7,u-x-16,v-y-14)
        if name=='tank':
            band(0,h*.32,w,h*.371,orange)
            line([(0,h*.39),(w,h*.39)],ink,148,3)
            for i in (9,w//2+8,w-36):
                panel(i,h*.22,i+24,h*.298,ink)
                c.light(i+2,int(h*.24),18,3,'ffb34b')
        elif name=='collar':
            for i in range(11):
                y=int((i+.5)*h/11)
                line([(w*.06,y),(w*.88,y)],silver,196,2)
                c.light(round(w*.69),y-3,round(w*.187),2,'aebfee')
            for i in (6,w-13):panel(i,0,i+6,h,brass,171)
        elif name=='iris':
            for i in range(17):
                y=int((i+.5)*h/17)
                line([(w*.07,y),(w*.53,y+4)],brass,136,3)
                c.light(round(w*.71),y,round(w*.137),2,'ff5715')
    elif name=='lens-bank':
        for i in range(3):
            x=int(w*(i+.5)/3)
            c.hatch(x-17,6,34,h-12)
            c.vent(x-10,h-28,20,16)
            c.light(x-6,16,12,4,'a2ebff')
    elif name in ('gun','hub','hatchway'):
        cx,cy=w//2,h//2
        r=min(cx,cy)-1
        for i in range(r,0,-1):
            u=i/r
            rgb=c.tint*(1.19 if i%8<4 else .53)
            if name=='gun' and u<.58:rgb=stock('0b0b0d')
            if name=='hub' and u<.36:rgb=stock('beb1c5')
            c.drawshape('ellipse',(cx-i,cy-i,cx+i,cy+i),base('metal',rgb))
        for i in range(16):
            a=i*tau/16
            line([(cx+cos(a)*r*t,cy+sin(a)*r*t) for t in (.61,.945)],ink,138,3)
        if name!='gun':
            panel(w*.22,h*.453,w*.78,h*.55,ink)
            c.light(w*.29,h*.471,w*.42,4,'d09eff' if name=='hub' else 'ffbc53')
    elif name in ('hullwhite','armour','bastion','violet-skin','freight','wall'):
        for j in range(3):
            x=round(w*j/3);x1=round(w*(j+1)/3)
            c.hatch(x+2,3,x1-x-4,h-6)
            if j==0 or (j==2 and name=='bastion'):
                c.vent(x+8,h//3,(x1-x)//2,h//3)
            elif name=='wall':
                panel(x+7,12,x1-7,h-29,ink,86)
                for i in range(3):c.light(x+12,h-20+3*i,14-i*3,1,'63f0fb')
                c.light(x+11,16,x1-x-22,6,'cef8ff')
            elif name=='freight':
                for u in range(x+7,x1-5,6):
                    line([(u,8),(u,h-9)],ink,84)
                    line([(u+1,8),(u+1,h-9)],brass,152)
            else:
                c.hatch(x+8,11,x1-x-16,h//2)
                ticks(x+11,h-15,4,ink)
        if name=='hullwhite':
            band(0,h-10,w,h-5,orange)
            line([(0,h-12),(w,h-12)],ink,148)
        elif name=='bastion':
            line([(w*.421,-2),(w*.622,h+2)],yellow,141,15)
            line([(w*.558,-2),(w*.759,h+2)],yellow,141,3)
        elif name=='armour':
            line([(0,h*.77),(w,h*.77)],ink,79,3)
            for u in (7,w-27):c.light(u,h-14,16,2,'ffb140')
        elif name=='violet-skin':
            line([(0,h-16),(w*.43,h-16),(w*.65,13),(w,13)],(178,176,205),143,8)
            line([(0,h-9),(w*.46,h-9),(w*.68,20),(w,20)],(211,170,254),154,2)
        elif name=='freight':
            band(0,h-18,w,h-9,ivory)
            for x in (4,w-14):
                panel(x,2,x+8,h-2,ink)
                c.light(x+2,h-15,4,7,'ff943f')
        else:hazard(h-7,h-2)
    elif name in ('pipes','louvre','duct'):
        if name=='pipes':
            for i,col in enumerate((silver,(74,93,109),brass,silver,(105,117,131))):
                y=int((i+.5)*h/5)
                line([(0,y),(w,y)],ink,64,14)
                line([(0,y),(w,y)],col,157,9,68,172)
                line([(0,y-2),(w,y-2)],ivory,170,1)
                for x in (21,w//2,w-18):
                    panel(x-3,y-6,x+3,y+6,ink,119)
                    panel(x-1,y-5,x+1,y+5,silver,187)
        else:
            for i in range(4):
                x0=int(i*w/4);x1=int((i+1)*w/4)
                if name=='duct' and i%2==0:
                    c.hatch(x0+2,2,x1-x0-4,h-4)
                    line([(x0+6,h*.64),(x1-5,h*.64)],brass,136,3)
                    c.light(x0+7,11,x1-x0-14,4,'92eafd')
                else:
                    c.vent(x0+4,6,x1-x0-8,h-12)
    elif name in ('berths','bridge','visor','terrace'):
        warm=name in ('terrace','bridge')
        if name in ('bridge','visor'):
            for i in range(5):
                x0=int(w*i/5)
                x1=int(w*(i+1)/5)
                for y in range(6,h-7):
                    gradient=(1.87-1.41*y/h)+(.58 if h*.265<y<h*.354 else 0)
                    line([(x0+3,y),(x1-3,y)],colour(c.tint*gradient),92,1,44,103)
                line([(x0-4,0),(x0+3,h)],ink,172,7)
                line([(x0-3,0),(x0+4,h)],silver,192,2)
                c.light(x0+8,h-13,max(4,x1-x0-18),2,'ffbc60' if warm else '65c6fc')
            band(0,1,w,6,ink)
            band(0,h-6,w,h-1,ink)
        else:
            n=4 if name=='terrace' else 2
            k=19 if name=='terrace' else 10
            for j in range(n):
                h0=round(h*(j+.5)/n)
                band(0,h0-6,w,h0+6,ink)
                for i in range(k):
                    x0=int(w*(i+.25)/k)
                    light=('ffeac4' if (i+2*j)%4==0 else 'ff893b') if warm else (
                           'adddff' if (i+j)%3==0 else 'ffd998')
                    if (i*7+j*3)%13>0:c.light(x0,h0-3,w//k//2,6 if n==2 else 4,light)
            for x in range(7,w,w//4):
                line([(x,0),(x,h)],brass if warm else silver,147,2)
    elif name in ('amber-lens','optic','alloy-ring'):
        cx,cy=w//2,h//2
        for n in range(cx,0,-1):
            u=n/cx
            if name=='alloy-ring':
                ray=base('metal',stock('465568' if n%8>4 else '92939c'))
            elif u<.36:
                ray=base('light',stock('ffba58' if name=='amber-lens' else '7eeaff')*(1.37-u))
            else:
                ray=base('glass',c.tint*(.16 if n%6<3 else .29))
            c.drawshape('ellipse',(cx-n,cy-n,cx+n,cy+n),ray)
        for i in range(12):
            a=i*tau/12
            line([(cx+cos(a)*cx*r,cy+sin(a)*cy*r) for r in (.67,.96)],silver,169,2)
    elif name in ('royal','jade-skin'):
        for j in range(3):
            start=int(j*w/3)
            pts=[(start+3,6),(start+w//3-2,6),(start+w//3-9,h//2),
                 (start+14,h-7),(start+5,h-9),(start+13,h//2)]
            c.drawshape('polygon',pts,(colour(c.tint*(1.12+.11*j)),134,93,147,None))
            c.seam(pts+pts[:1])
            for k in range(3):
                x=start+18+5*k
                line([(x,15),(x+2,h*.55),(x-4,h-16)],ink,89,2)
            line([(start+9,7),(start+17,h//2),(start+9,h-11)],brass,156,2)
        for j in range(7):
            c.light(8+j*(w-11)//7,h-7,6,2,'ffaa36' if name=='royal' else '79ffcf')
    elif name in ('hold','steps'):
        for i in range(12):
            y0=i*h//12;y1=(i+1)*h//12
            line([(7,y0),(w-8,y0)],ink,72,2)
            line([(7,y0+1),(w-8,y0+1)],silver,159)
            for j in range(4):
                panel(15+j*w//5,y0+3,20+j*w//5,min(y1-1,y0+4),ink,82)
        for x in (4,w-11):
            line([(x,0),(x,h)],yellow,156,5)
            for y in range(5,h,12):c.light(x+3 if x==4 else x-6,y,3,4,'8cc2f1')
    elif name=='doors':
        # Two pressure leaves, armoured coaming and a lock status bar.
        # The glass spans a 1.50–2.02 m eye line at the freight entrance.
        panel(0,0,w,h,(33,39,48),86)
        for x in (21,w//2+3):
            dx=w//2-24
            c.hatch(x,24,dx,h-30)
            c.hatch(x+7,33,dx-14,int(h*.57))
            panel(x+12,h*.235,x+dx-12,h*.45,ink,66)
            c.pane(x+18,x+dx-18,int(h*.25),int(h*.431),stock('83b2bf'))
            line([(x+14,h*.455),(x+dx-14,h*.455)],silver,171,2)
            c.vent(x+19,int(h*.752),dx-38,int(h*.126))
            for v in (40,int(h*.719),h-22):
                for u in (x+8,x+dx-8):
                    panel(u-2,v-2,u+2,v+2,ink,78)
                    line([(u-1,v),(u+1,v)],silver,152)
            for u in range(x+17,x+dx-15,16):
                line([(u,h*.922),(u+8,h*.922)],(163,162,147),145,2)
        for u in (w//2-16,w//2+16):
            panel(u-6,h*.497,u+6,h*.661,ink,63)
            panel(u-3,h*.515,u+3,h*.637,silver,159)
        hazard(4,16)
        for x in (7,w-14):
            for j in range(3):
                y=int(h*(.116+.259*j))
                c.light(x,y,6,int(h*.226),'ffb262')
                line([(x,y-6),(x+6,y-6)],silver,139,2)
        c.light(w//2-26,20,52,5,'57edac')
    elif name=='sockets':
        for j in range(4):
            x=round(j*w/4)
            c.hatch(x+2,4,w//4-4,h-8)
            panel(x+6,14,x+w//4-7,h-22,ink,78)
            c.vent(x+9,18,w//4-17,h-47)
            c.light(x+9,h-17,w//4-18,3,'b5eeff')
    else:return False
    return True
