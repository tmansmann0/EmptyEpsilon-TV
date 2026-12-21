"""S2's four shoulder girdles, skin weights and traveling clothes."""
from math import sin, cos, asin, pi, sqrt
from mathutils import Vector as V
from skandar_mesh import Surface, TAU, tube, blend, lerp, clamp, interp, bell

# Coordinates increase down and toward the camera. Names end in Blender's
# mirroring suffix, so a pose can be flipped inside either pair of arms.
SIDES=[(1,'.L'),(-1,'.R')]
LEVELS=[('High',268,42,31),('Low',354,33,25)]
TORSO=[(202,31,29),(211,54,36),(222,80,41),(231,84,43),(248,82,42),
       (272,79,44),(293,74,43),(310,63,39),(319,60,39),(337,65,41),
       (353,66,41),(372,60,37),(388,52,35),(414,53,36),(450,66,44),(486,78,49)]
def trunk(y):
    if y<318:return blend('Chest','Ribs',(y-288)/30)
    if y<374:return blend('Ribs','Spine',(y-340)/34)
    if y<390:return blend('Spine','Belt',(y-374)/16)
    return blend('Belt','Pelvis',(y-428)/30)

def bones():
    chain=[('Root',(0,995,0),(0,915,0),None),
           ('Pelvis',(0,485,0),(0,410,0),'Root'),
           ('Spine',(0,410,0),(0,353,0),'Pelvis'),
           ('Ribs',(0,353,0),(0,294,0),'Spine'),
           ('Chest',(0,294,0),(0,225,0),'Ribs'),
           ('Neck',(0,225,0),(0,155,0),'Chest'),
           ('Head',(0,155,0),(0,61,0),'Neck')]
    main=Surface('Wrap • four bound armholes')
    skin=Surface('Shoulder girdles and throat')
    trim=Surface('Piping and front folds')
    clothes(main,skin,trim)
    arms=Surface('Four arms')
    hands=Surface('Hands and cuffs','lower')
    pants=Surface('Trousers and boots','lower')
    extras=Surface('Riding coat and pockets','lower')
    belt=Surface('Waist and knot','lower')
    sash(extras,belt,chain)
    ends=[ribbon(chain,short) for short in (True,False)]
    for sign,s in SIDES:
        for name,y,ry,rz in LEVELS:
            high=name=='High'
            label='.'+name+s
            sh=V((sign*(65 if high else 55),y,0))
            elbow=sh+V((sign*(110 if high else 77),51 if high else 88,7 if high else 19))
            wrist=elbow+V((sign*(96 if high else 58),49 if high else 88,9 if high else 32))
            u,f,h='Arm'+label,'Forearm'+label,'Hand'+label
            cl='Clavicle'+label
            chain.extend([(cl,(sign*12,y-12,0),sh,'Chest' if high else 'Ribs'),
                          (u,sh,elbow,cl),(f,elbow,wrist,u)])
            # Separate deltoids extend inside the cloth. No shared vertex
            # groups between arm pairs, including around the two armpits.
            path=[]
            for t,r,w in [(-.16,12,{cl:1}),(0,26,blend(cl,u,.40)),(.13,27,blend(cl,u,.68)),
                       (.26,23,{u:1}),(.53,20,{u:1}),(.79,16,{u:1}),(.91,15,blend(u,f,.16)),
                       (1,15,blend(u,f,.5)),(1.10,16,blend(u,f,.84)),(1.25,17,{f:1}),
                       (1.5,15,{f:1}),(1.76,12,{f:1}),(2,10,blend(f,h,.55)),(2.06,9,{h:1})]:
                center=sh.lerp(elbow,t) if t<=1 else elbow.lerp(wrist,t-1)
                radius=r*(1 if high else .88)
                path.append((center,radius,w,radius*1.04))
            def arm_uv(p,j,t):
                # Follow the mottled shoulder pigment up to the wrist.
                return (1536*t/TAU,1024*(.012+.974*(path[j][0]-path[0][0]).length/(path[-1][0]-path[0][0]).length))
            limb=tube(arms,path,'fur',arm_uv,16)
            # Cream markings curve with the deltoid and forearm. Anchor
            # each patch to the same two rings as the skin below it.
            for j,t0,t1,alpha,size in [(3,.19,.66,.95,.26),(3,.68,.95,1.04,.21),
                     (4,.08,.34,1.14,.16),(4,.43,.64,1.13,.14),(8,.2,.72,.78,.26),
                     (9,.13,.47,.72,.33),(9,.6,.88,.67,.19),(10,.08,.28,.64,.16)]:
                def spot(q,a):
                    k=(a*16/TAU) if sign>0 else 8-(a*16/TAU)
                    k0=int(k)
                    def sample(l):
                        v=arms.points[limb[l][k0]].lerp(arms.points[limb[l][k0+1]],k-k0)
                        return path[l][0].lerp(v,1.059)
                    w0,w1=path[j][2],path[j+1][2]
                    w={n:lerp(w0.get(n,0),w1.get(n,0),q) for n in set(w0)|set(w1)}
                    return arms.v(sample(j).lerp(sample(j+1),q),w,'spot')
                mid=(t1+t0)/2
                center=spot(mid,alpha)
                rim=[spot(mid+(t1-t0)*.5*cos(i*TAU/10),alpha+.86*size*sin(i*TAU/10)) for i in range(10)]
                for i in range(10):arms.face(center,rim[i-1],rim[i])
            for a,b,rad in [(.71,.81,14.7),(.80,.90,15),(.89,.977,13.8)]:
                slot='cuff' if (sign<0)==high else 'wrist'
                tube(hands,[(elbow.lerp(wrist,q),rad*k,f) for q,k in
                     [(a-.01,.85),(a,1),(b,1),(b+.012,.90)]],slot,lambda p,j,t:(1536*t/TAU,1024*(.03+.313*j)),20)
                tube(hands,[(elbow.lerp(wrist,q),rad*k,f) for q,k in [(a-.006,.985),(a+.012,1.025),(a+.023,1)]], 'braid' if slot=='cuff' else 'border',count=16)
            make_hand(hands,chain,sign,label,elbow,wrist)
        make_leg(pants,chain,sign,s)
    return chain,[main,skin,trim,arms,hands,pants,extras,belt,*ends]

def cloth_uv(slot):
    x,y,w,d={'trim':(464,841,5,7),'coat':(400,940,36,36),'hem':(668,986,24,21),
        'sash':(1294,465,6,39),'pants':(1192,673,11,18),'leather':(1161,908,11,12),
        'boot':(1329,857,6,26),'fur':(535,695,45,44)}[slot]
    if slot=='trim':x,y,w,d=452,820,4,4
    return lambda p,j,t:(x+w*sin(t+.22*j),y+d*cos(t+.65*j))

def skin_uv(p,j,t):
    return (538+74*cos(t),656+24*sin(t)+j*3)

def clothes(shirt,skin,finish):
    # Continuous skin beneath the armholes and neckline. Throat blends into
    # the base of the skull even at the full hailing turn.
    sections=[(117,21,23),(149,28,28),(168,26,25),(187,23,23),(207,24,25),(221,29,25)]
    for y,rx,rz in TORSO:
        if y>225:sections.append((y,.86*rx,rz-9))
    rings=[]
    for y,rx,rz in sections:
        w=blend('Head','Neck',(y-142)/37) if y<179 else blend('Neck','Chest',(y-180)/43) if y<223 else trunk(y)
        row=[]
        for j in range(36):
            t=TAU*j/36
            uv=(1536*j/36,1024*clamp((360-y)/230))
            row.append(skin.v((rx*sin(t),y,rz*cos(t)-4),w,'throat',uv))
        rings.append(row)
    skin.strip(rings,True,True)
    # A raised wrap collar connects over both shoulders and covers the
    # throat seam. The high rear lip falls into the deep front V.
    cols=[]
    for i,(r,d,off,mat) in enumerate([(28,26,0,'braid'),(32,30,-1,'edge'),(33,30.5,2,'braid'),
        (35,32,7,'border'),(39,34,9,'coat'),(41,35,16,'coat'),(43,35,21,'border'),(44,34,26,'coat')]):
        row=[]
        for k in range(48):
            t=TAU*k/48
            z=cos(t)
            y=181+off+8*z+54*max(0,z)**5
            p=(r*sin(t),y,z*(d+11*max(z,0)**4))
            row.append(finish.v(p,blend('Neck','Chest',clamp((y-160)/42)),mat,cloth_uv('coat')(p,i,t)))
        cols.append(row)
    finish.strip(cols,True)
    # Cut out the arc from the forward to the rear lip of each armhole.
    # Preserve a bridge of solid fabric along each side between the openings.
    rows={1:[],-1:[]}
    holes={name:[] for name,*_ in LEVELS}
    levels=[202,211,222,226,316,392,401,416,443,464,482]
    for name,cy,ry,rz in LEVELS:
        levels.extend(cy-ry*cos(pi*k/14) for k in range(15))
    for y in sorted(set(levels)):
        rx,rz=interp(TORSO,y)
        angle=0
        for name,cy,ry,r in LEVELS:
            if abs(y-cy)<=ry:
                angle=asin(r*sqrt(max(0,1-((y-cy)/ry)**2))/rz)
                holes[name].append((rx*cos(angle),y,rz*sin(angle)))
        endpoints={}
        for side in (1,-1):
            row=[]
            for j in range(25):
                t=(pi/2-angle)*(j/12-1)
                x,z=rx*sin(t),side*rz*cos(t)
                # Keep the V below the neck with continuous shoulder bridges.
                v=y+(54*(1-abs(sin(t)))*clamp((260-y)/58) if side>0 else 0)
                if side>0 and y<260:
                    z=interp(TORSO,v)[1]*cos(t)+2*abs(sin(2*t))*clamp((260-y)/58)
                if angle==0 and j in (0,24) and side<0:
                    row.append(endpoints[j])
                    continue
                uv=(410+39*sin(t),913+76*(1-abs(((y-206)/83)%2-1)))
                vert=shirt.v((x,v,z),trunk(y),'coat',uv)
                if j in (0,24):endpoints[j]=vert
                row.append(vert)
            rows[side].append(row)
    for panels in rows.values():shirt.strip(panels)
    for name,lip in holes.items():
        for sign,s in SIDES:
            rim=[(sign*x,y,z) for x,y,z in lip]+[(sign*x,y,-z) for x,y,z in reversed(lip[1:-1])]
            tube(finish,[(p,4.9,trunk(p[1])) for p in rim],'braid',count=10,closed=True,axis=(sign,0,0))
            tube(finish,[((x+sign*4,y,z),1.5,trunk(y)) for x,y,z in rim],'edge',count=7,closed=True,axis=(sign,0,0))
    # The two front lapels sit above the weave, cross, and tuck under the sash.
    for sign,stop in ((-1,253),(1,400)):
        for dx,slot,rise in [(17,'border',3.8),(10,'coat',5.1),(0,'braid',6.5),(-4,'edge',6.8)]:
            strip=[]
            for i in range(36):
                y=lerp(190,stop,i/35)
                x=sign*(27-.52*(y-201)+dx*clamp((y-189)/40)-5*clamp((210-y)/20))
                rx,rz=interp(TORSO,y)
                line=[]
                for u in ([-1,0,1] if slot=='edge' else [-6,-4,0,4,6]):
                    xx=x+u
                    wrap=clamp((253-y)/49)
                    z=rz*sqrt(max(.015,1-(xx/rx)**2))+rise-abs(u)*.36+(1.6 if sign>0 else 0)
                    z=lerp(z,5+rise+(y-190)*.76,wrap**1.35)
                    line.append(finish.v((xx,y,z),trunk(y),slot,cloth_uv('coat')(None,i,u)))
                strip.append(line)
            finish.strip(strip)
    weave(finish)
    for dx,dy in [(0,-8),(8,0),(-8,0),(0,8)]:
        x,y=41+dx,263+dy
        z=44*sqrt(1-(x/80)**2)+5
        tube(finish,[((x,y,z+t),r,'Chest') for t,r in [(-6,4),(-1,7),(1,5),(3,1)]],
             'gold',count=4,axis=(0,1,0))

def make_hand(m,chain,side,label,elbow,wrist):
    wrist=V(wrist)
    along=(wrist-elbow).normalized()
    # Drawing coordinates have +Y down. A supinated left hand points
    # its thumb out to the character's left, including on the lower pair.
    cross=V((along.y*side,-along.x*side,0)).normalized()
    palm=cross.cross(along)*side
    def local(x,y,z=0):return wrist+(cross*x+along*y+palm*z)*1.08
    hand='Hand'+label
    chain.append((hand,wrist,local(0,38),'Forearm'+label))
    tube(m,[(local(x,t,z),r,hand,d) for x,t,z,r,d in
        [(0,-5,0,9,8),(0,0,0,10.6,9),(.6,8,.5,13,9),(1,15,1,15.8,8.8),
         (0,24,1.8,17.7,8),(-.5,30,2,17.3,7.1),(0,34,2.1,15.4,6.4),
         (1,37,2,11.2,4.2),(1,38,2,6,2)]],'palm',count=14,axis=palm)
    # The thumb pad joins the wrist before the free, opposable joints.
    tube(m,[(local(x,t,z),r,hand,d) for x,t,z,r,d in
            [(3,4,3,4,3),(7,10,4,8,5),(10,16,5,7.4,5.1),(12,22,4,5.9,4),
             (10,26,3,3,2)]],'palm',count=10,axis=palm)
    for digit,x,length in [('Index',10.9,35),('Middle',0,38),('Outer',-10.9,30),('Thumb',14,27)]:
        thumb=digit=='Thumb'
        joints=[]
        for f in [0,.40,.75,1]:
            if thumb:p=local(10+21*f-5*f*f,13+length*f,4+8*f+6*f*f)
            else:p=local(x*(1+.21*f),32+length*f-(2 if x<0 else 0),2.4+4*f*f+abs(x)*.08)
            joints.append(p)
        names=[digit+'.'+str(i+1)+label for i in range(3)]
        path=[]
        for i,(a,b) in enumerate(zip(joints,joints[1:])):
            prev=names[i-1] if i else hand
            chain.append((names[i],a,b,prev))
            r=(6.3 if thumb else 5.1)-.62*i
            path.extend([(a,r,blend(prev,names[i],.5)),(a.lerp(b,.46),r*.96,names[i])])
        path.extend([(joints[-2].lerp(joints[-1],.82),3.3,names[-1]),(joints[-1],1.85,names[-1])])
        tube(m,path,'palm',count=10,axis=palm)
        tip=joints[-1]
        tipdir=(tip-joints[-2]).normalized()
        tube(m,[(tip+tipdir*q-palm*2.76,r,names[-1],.85) for q,r in [(-5,1.6),(-3,2.9),(.35,1.9),(1.15,.55)]],
             'nail',count=8,axis=palm)

def make_leg(m,chain,sign,s):
    hip=V((sign*43,465,0))
    knee=V((sign*83,712,10))
    ankle=V((sign*96,919,0))
    toe=V((sign*110,971,65))
    a,b,c,d='Thigh'+s,'Shin'+s,'Foot'+s,'Toe'+s
    chain.extend([(a,hip,knee,'Pelvis'),(b,knee,ankle,a),(c,ankle,toe,b),(d,toe,toe+V((0,0,23)),c)])
    loose=[]
    for t,r in [(-.075,32),(.04,39),(.15,44),(.4,45),(.64,54),(.79,61),(.92,52),(.99,37),(1.08,26),(1.16,22)]:
        p=hip.lerp(knee,t) if t<1 else knee.lerp(ankle,t-1)
        loose.append((p,r,blend(a,b,(t-.84)/.29),r*1.02))
    tube(m,loose,'pants',cloth_uv('pants'),12)
    tube(m,[(knee.lerp(ankle,t),r,b) for t,r in [(.07,26),(.23,28),(.42,23),(.73,16),(.89,17),(1.075,20)]],
         'boot',cloth_uv('boot'),12)
    for t,r in [(.16,28),(.27,27),(.67,20),(.87,20)]:
        tube(m,[(knee.lerp(ankle,u),r+k,b) for u,k in [(t-.05,0),(t-.04,3),(t+.04,2),(t+.05,-1)]],
             'leather',cloth_uv('leather'),12)
    for t,r in [(.12,31),(.29,29),(.69,22)]:
        tube(m,[(knee.lerp(ankle,u),r+k,b) for u,k in [(t-.01,0),(t,1),(t+.014,0)]],
             'clasp',count=16)
    for sole in (False,True):
        profile=[(974,27,58),(979,31,62),(992,31,62),(995,29,59)] if sole else [
            (907,17,19),(933,23,26),(947,25,35),(957,27,51),(969,29,58),(982,29,58)]
        rows=[]
        for y,w,depth in profile:
            row=[]
            for i in range(16):
                t=TAU*i/16
                z=depth*(1+cos(t))-29
                p=(sign*(96+.155*z)+sin(t)*w,y,z)
                row.append(m.v(p,blend(c,d,(z-52)/23),'sole' if sole else 'leather',
                             (1155+13*sin(t),931+29*cos(t))))
            rows.append(row)
        m.strip(rows,True,True)
    tube(m,[(ankle.lerp(toe,u),r,c,r*.86) for u,r in [(.44,20),(.49,22),(.59,22),(.62,18)]],
             'boot',cloth_uv('boot'),14,axis=(1,0,0))

def panel_weight(s,f,t):
    # The front follows the knee, the outer pocket follows the hip and
    # the back stays behind the saddle. Every seam uses the same blend.
    front=clamp((cos(t)+.10)/.66)
    influence=clamp(f*4.8)
    return {n:v for n,v in [
        ('Belt',1-influence),
        ('Panel'+s,influence*front),
        ('Thigh'+s,influence*(1-front)*.57),
        ('Pelvis',influence*(1-front)*.43)] if v>0}

def sash(m,belt,chain):
    chain.append(('Belt',(0,410,0),(0,365,0),'Pelvis'))
    # Split hanging panels let the trousers and both legs move freely.
    for sign,s in SIDES:
        chain.append(('Panel'+s,(43*sign,421,34),(43*sign,553,34),'Belt'))
        rows=[]
        for j in range(14):
            line=[]
            f=j/13
            for i in range(17):
                t=-.04+i*(pi+.08)/16
                y=419+f*(153+sign*32*cos(t)-38*sin(t)**2)
                p=(sign*((60+f*52)*sin(t)+f*f*14),y,(42+34*f)*cos(t))
                line.append(m.v(p,panel_weight(s,f,t),'coat',cloth_uv('coat')(p,j,t)))
            rows.append(line)
        m.strip(rows)
        tube(m,[(m.points[k],4,m.bones[k]) for k in rows[-1]],'braid',count=8)
    # Three overlapping diagonal folds form the waistband. Knot,
    # band and upper rim of the panel share a rigid anchor at the waist.
    for j in range(3):
        rows=[]
        for v,r in [(-13,0),(-11,4),(-8,7),(7,7),(10,5),(12,0)]:
            line=[]
            for i in range(48):
                t=TAU*i/48
                y=394+j*13+v+(1 if j==1 else -1)*3*sin(t)
                p=((57+r+2.8*j)*sin(t),y,(39+r+2.8*j)*cos(t))
                line.append(belt.v(p,'Belt','sash',cloth_uv('sash')(p,j,t)))
            rows.append(line)
        belt.strip(rows,True)
    tube(belt,[((30,y,48),r,'Belt',r*.78) for y,r in
         [(386,10),(390,17),(398,23),(409,22),(422,16),(424,9)]],
         'sash',cloth_uv('sash'),18)
    # Fit each hip pocket to the curved coat panel using the same
    # parameterization and skinning so it follows the corresponding leg.
    for sign,s in SIDES:
        for flap in (False,True):
            rows=[]
            for f,k in ([(.135,.9),(.16,1),(.29,1),(.31,.93)] if flap else
                        [(.125,.86),(.17,1),(.58,1),(.62,.86)]):
                row=[]
                for layer in (1,0):
                    for i in (range(9) if layer else reversed(range(9))):
                        t=1.29+(i-4)*k*(.074 if flap else .069)
                        lift=(1 if not layer else (18 if flap else 14)*k)
                        x=sign*((60+f*52+lift)*sin(t)+f*f*14)
                        y=419+f*(153+sign*32*cos(t)-38*sin(t)**2)
                        z=(42+34*f+lift)*cos(t)
                        row.append(m.v((x,y,z),panel_weight(s,f,t),
                                      'boot' if flap else 'leather',(1150+2*i,908+32*f)))
                rows.append(row)
            m.strip(rows,True,True)

def ribbon(chain,short):
    """A shaped, double-sided tie with its own three linked controls."""
    name='Tie.Short' if short else 'Tie.Long'
    m=Surface(name,'lower')
    length=146 if short else 209
    start=V((23 if short else 39,403,57 if short else 48))
    def point(t):
        return start+V(((3 if short else 23)*t,length*t,
                         (37 if short else 31)*(1-(1-t)**3)+3*t))
    controls=[name+'.'+str(i+1) for i in range(3)]
    for i,b in enumerate(controls):
        chain.append((b,point(i/3),point((i+1)/3),controls[i-1] if i else 'Belt'))
    rows=[]
    for i in range(19):
        f=i/18
        p=point(f)
        if i<3:w=blend('Belt',controls[0],i/3)
        elif i<=9:w=blend(*controls[:2],(i-4)/4)
        else:w=blend(*controls[1:],(i-10)/4)
        line=[]
        for u,d in [(-11,0),(-10,1.45),(-5,2.4),(3,1.75),(10,1.4),
                    (11,0),(10,-1),(-2,-1.2),(-10,-1)]:
            where=p+V((u,-u*f*f*.54,d+.012*u*u))
            line.append(m.v(where,w,'sash',(1296+u*.36,438+f*86)))
        rows.append(line)
    m.strip(rows,True,True)
    return m

def weave(m):
    """Broken lozenge brocade follows the curved front panels."""
    for j in range(16):
        for i in range(-5,6):
            x=12*(i+(j%2)*.5)
            y=242+j*9-.11*x
            rx=interp(TORSO,y)[0]
            if abs(x)>rx*.725 or abs(x-(27-.52*(y-201)))<10 or (x*x+(y-247)**2)<230:continue
            if y<320 and 233<y<290 and x>27:continue
            a,b=[],[]
            for sx,sy in [(0,-1),(1,0),(0,1),(-1,0),(0,-1)]:
                for r,row in [(3.85,a),(2.9,b)]:
                    xx=x+r*sx
                    yy=y+r*sy*1.3-.11*r*sx
                    wr,hr=interp(TORSO,yy)
                    z=hr*sqrt(1-(xx/wr)**2)+1.15
                    row.append(m.v((xx,yy,z),trunk(yy),'weave'))
            m.strip([a,b])
