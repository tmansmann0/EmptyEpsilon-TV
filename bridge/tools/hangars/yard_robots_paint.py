"""Supersample the common equipment atlas and scrolling crawler mat.
Usage from bridge: python3 tools/hangars/yard_robots_paint.py PAINT_DIR.
"""
import sys
from math import pi,sin,cos
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from road_fleet_finish import Sheet,plate,setup,save,cream,alloy,red,ice,sun,wheel,tread
from pathlib import Path
import random
out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
P={
'bone':'#d5ceac','oat':'#a6a08a','honey':'#d69121','scarlet':'#aa422c','petrol':'#337075','sage':'#70705c','iron':'#353631','alloy':'#717067',
'brass':'#9b6b3d','metal':'#464541','soot':'#1c1e20','rubber':'#242526','satin':'#a19c86','hose':'#251f1b','maroon':'#76352a','safety':'#f0bf48'}
rng=random.Random(475)
atlas,mapping=setup(4096)
def wear(p,n,edge=True):
    # hand-worn edge paint, chipped primer, brushed metal scratches, dirt drag
    for j in range(n):
        x=rng.uniform(0,p.w)
        y=rng.uniform(0,p.h)
        if edge and j%3:
            d=min(19,abs(rng.gauss(0,6)))
            if j%2: y=d if j%5 else p.h-d
            else:x=d if j%4 else p.w-d
        w=rng.gammavariate(1.3,2.45)
        h=rng.gammavariate(1.4,1.12)
        path=[(x-w,y),(x-.33*w,y-h),(x+w*.12,y-h*.33),(x+w,y+.85*h),(x-w*.1,y+.42*h)]
        p.d.line([(x,y),(x+rng.uniform(-3,3),y+4*h)],rng.randrange(35,136),2.25*w+.75)
        p.shape(path,rng.choice(['#4a4439','#51493b','#776757','#504938','#9d9080']),rng.randrange(101,124),139,116)
        if j%3:p.a.line([(x-w,y+.36*h),(x-.35*w,y+.56*h)],rng.choice([cream,alloy]),.82)
    for j in range(max(2,n//13)):
        x=rng.uniform(0,p.w)
        y=rng.uniform(0,p.h)
        d=rng.uniform(3,33)
        pts=[(x,y),(x+d*.33,y+1.2),(x+d*.63,y+.9),(x+d,y+rng.uniform(-3,3))]
        p.a.line(pts,rng.choice(['#967a58','#48463d','#a49981']),rng.uniform(.4,1.3))
        p.b.line(pts,111,.9)
def bolts(p,d=12,r=3):
    for x in (d,p.w-d):
        for y in (d,p.h-d):
            p.d.line([(x,y),(x+2,y+18)],123,6)
            p.bolt(x,y,r)
def sheet(name,x,y,c,w=1,h=1,r=146,m=51):
    return Sheet(name,x*256,y*256,256*w,256*h,c,r,m)
def drawring(p,c,k=1):
    for r,t,h in [(120,'#191915',70),(114,'#575448',107),(109,'#302e27',94),(100,c,137),(95,'#30312c',86),(86,c,143),(77,'#211f19',107),(55,'#0e1010',82),(50,'#837964',143),(44,'#373630',103),(38,'#a69266',151),(33,'#443b32',117),(26,c,167),(21,'#4a4336',147),(16,'#a69a7e',166)]:
        p.ring(120,120,r,t,h)
    for i in range(10):
        a=i*pi/5
        g=lambda t,r:(120+cos(a+t)*r,120+sin(a+t)*r)
        p.armor([g(-.16,44),g(-.20,77),g(.20,77),g(.16,44)],c,142)
        p.bolt(*g(0,85),5)
        if i%2:p.bolt(*g(0,27),2.8)
        if k and i in (0,2,3,4):
            p.a.arc((15,15,225,225),i*36+2,i*36+32,'#b16a2b',7)
for i,(name,c) in enumerate(P.items()):
    m=(155 if i in [7,8,9,12] else 12 if i in [11,13] else 51)
    r=(113 if m==155 else 187 if m==12 else 151)
    with sheet(name,i%8,i//8,c,r=r,m=m) as p:
        if i in (11,13):
            for y in range(5,239,10):
                p.b.line([(0,y),(240,y+2)],143,4)
                p.a.line([(0,y),(240,y+2)],'#191a19',3)
        elif i in (8,12):
            for y in range(0,239,2):
                p.a.line([(0,y),(240,y)],rng.choice([c,'#64513b' if i==8 else '#8c8879','#a77d47' if i==8 else '#b3afa1']),.84)
            wear(p,11)
        else: wear(p,93 if i not in [6,9,10] else 30)
for i,(name,key) in enumerate(zip(['locker','redcase','bluecase','bonecase','ochrecase','access','skid','order'],['oat','scarlet','petrol','bone','honey','sage','iron','alloy'])):
    c=P[key]
    if name=='locker':
        # Outer LED check strip and the folding carry handle in its clips.
        with sheet(name,i,2,P['bone']) as p:
            p.rect(0,0,240,14,P['iron'])
            p.rect(0,14,240,32,P['petrol'])
            p.rect(0,46,240,54,P['soot'],relief=105)
            p.lamp(58,71,104,6,'#77ffc6')
            p.lamp(171,68,11,11,'#f3b657')
            p.rect(0,220,240,15,P['petrol'])
            p.rect(0,235,240,5,P['iron'])
            q=[(56,188),(79,128),(155,128),(175,188)]
            p.a.line(q,'#977e59',10)
            p.a.line(q,P['petrol'],7)
            p.b.line(q,155,6)
            p.panel(157,139,47,53,P['alloy'])
            p.slots(168,149,26,18,4,2)
            p.lamp(170,176,19,5,ice,2)
            wear(p,36)
        continue
    if name=='order':
        with sheet(name,i,2,P['bone']) as p:
            p.rect(0,0,240,14,P['iron'])
            p.rect(0,14,240,32,P['petrol'])
            p.rect(0,46,240,54,P['soot'],relief=100)
            p.rect(0,220,240,17,P['petrol'])
            for x in (46,194):
                p.ring(x,72,18,P['iron'],137)
                p.ring(x,72,14,'#141c22',118)
                p.ring(x,72,9,'#38545d',126)
                p.ring(x+3,69,5,ice,130,ice)
                p.lamp(x-12,102,24,6,sun)
            p.panel(49,122,142,59,P['iron'],9,141)
            p.panel(61,132,118,39,'#202d36',6,111)
            p.a.line([(78,133),(94,169)],'#485e65',8)
            p.lamp(96,149,48,5,'#57e8bc')
            p.hatch(99,12,42,21,P['honey'],False)
            wear(p,28)
        continue
    with sheet(name,i,2,c) as p:
        p.armor(plate(7,8,226,224,13),c)
        p.panel(21,16,194,197,c,17,137)
        for y in (32,182):
            for x in (14,200):p.hatch(x,y,22,36,P['metal'],False)
        p.panel(80,183,82,36,'#272922',9,81)
        p.rect(91,192,58,6,P['alloy'],relief=171,rough=122,metal=111)
        p.flag(121,163,9,P['bone'] if i!=3 else '#ad4534')
        if i==1:
            p.rect(0,78,241,47,P['bone'],relief=136)
            p.rect(0,84,241,12,'#9b3421',relief=136)
        if i in (4,5,6):
            p.slots(49,54,108,69,11,24)
        for x in [38,197]:
            for y in [25,205,122]:
                p.bolt(x,y,3)
        wear(p,152)
for i,(name,key) in enumerate(zip(['deep','fan','power','bellows','perfo','warning','crate','service'],['iron','alloy','bone','iron','iron','honey','bone','sage'])):
    c=P[key]
    with sheet(name,i,3,c,r=136,m=112) as p:
        if i==0:
            p.vent(9,10,222,221,15)
        if i==2:
            # Compression headers at distances where the pipes collapse.
            for x in (37,94,151,208):
                p.panel(x-23,45,46,163,P['iron'],13)
                p.vent(x-17,93,34,84,10)
                tube=[(x-14,161),(x-14,94),(x-6,52),(x+8,31)]
                p.a.line(tube,'#171917',24)
                p.a.line(tube,P['satin'] if x in (37,208) else P['brass'],16)
                p.a.line(tube,'#c9b484',5)
                p.b.line(tube,166,15)
            p.rect(8,171,220,25,P['iron'],relief=141)
            p.rect(8,175,220,5,P['alloy'],relief=146)
            for x in (23,192):p.rect(x,165,14,32,P['brass'],relief=159)
        if i==1:
            for r,t,h in [(120,'#22231f',80),(112,c,130),(100,'#1c1c19',84),(93,'#706b5f',135),(86,'#181914',76)]:
                p.ring(120,120,r,t,h)
            for j in range(12):
                a=j*pi/6
                g=lambda t,r:(120+cos(a+t)*r,120+sin(a+t)*r)
                p.armor([g(-.16,27),g(-.20,82),g(.14,76),g(.2,27)],'#3b3b39',128)
                p.bolt(*g(0,101),3.6)
            p.ring(120,120,31,'#595447',135)
            p.ring(120,120,26,'#171819',91)
            p.ring(120,120,20,c,133)
            for y in range(34,210,13):
                x=(87**2-(y-120)**2)**.5
                p.a.line([(120-x,y),(120+x,y)],'#232626',3)
                p.b.line([(120-x,y),(120+x,y)],150,3)
        if i==3:
            for y in range(0,234,15):
                p.rect(0,y,240,15,'#1a1817',relief=80)
                p.rect(0,y+3,240,8,'#3b3936',relief=143)
                p.rect(0,y+3,240,2,'#605950',relief=149)
        if i==4:
            for j,y in enumerate(range(4,240,12)):
                for x in range((j%2)*6,240,12):
                    p.ring(x+.5,y+1.2,3.8,'#67645a',143)
                    p.ring(x,y,3.9,'#0c0d0d',96)
        if i==5:
            p.rect(0,0,240,240,'#24231d',relief=122)
            for j in range(-225,260,41):
                p.shape([(j+99,0),(j+120,0),(j+17,240),(j-4,240)],'#d69e35',135)
            p.rect(0,0,240,11,'#544c3e',relief=102)
            p.rect(0,229,240,11,'#544c3e',relief=102)
            bolts(p)
        if i==6:
            # A sealed case, inset lifting grip and lock confirmation.
            p.armor(plate(3,7,233,225,12),'#b5af9c',138)
            for x in (11,207):
                p.slots(x,44,19,151,3,6)
            p.panel(52,29,136,176,P['bone'],15)
            p.panel(64,45,112,143,P['oat'],9)
            p.hatch(73,61,94,113,P['bone'])
            p.panel(82,98,76,49,P['iron'],6,77)
            p.rect(89,105,62,13,P['satin'],relief=152,metal=133)
            p.rect(89,105,62,3,cream,relief=155)
            p.lamp(101,80,38,7,red,4)
            p.stripe(91,156,58,10)
            # The physical side straps obscure these chart-space straps.
            # At distance the same painted bands carry the whole silhouette.
            for x in (36,183):
                p.rect(x,0,16,240,P['iron'],relief=144)
                p.hatch(x+2,96,12,74,P['honey'],False)
            bolts(p)
        if i==7:
            p.panel(3,8,234,223,P['metal'],11)
            for x in [13,128]:
                p.hatch(x,17,102,71,P['alloy'])
                p.slots(x+18,38,58,34,6,9)
                p.panel(x,102,102,113,c,9)
                p.vent(x+12,120,80,51,6)
                p.lamp(x+15,189,35,8,red if x==13 else ice,4)
        wear(p,172 if i in [5,6] else 57)
for i,name in enumerate(['wheel','tire','hub','rib','king','spool','sprocket','pipe']):
    with sheet(name,i,4,'#22211e',r=169 if i<2 else 122,m=23 if i<2 else 111) as p:
        if i==0:wheel(p)
        if i==1:
            tread(p)
            for y in range(1,235,15):
                p.shape([(7,y+13),(38,y+5),(38,y+2),(4,y+7)],'#0b0a09',73)
                p.shape([(232,y+13),(202,y+5),(202,y+2),(235,y+7)],'#0b0a09',73)
        if i in (2,4,6): drawring(p,['#9e946c','#9f8a68','#a14a2a'][i//2-1],i==4)
        if i==3:
            for y in range(-1,239,29):
                p.rect(0,y,240,15,P['metal'],relief=125)
                p.rect(0,y+3,240,3,P['satin'],relief=150)
                p.rect(0,y+19,240,9,P['soot'],relief=71)
        if i==5:
            for j in range(-2,42):
                x=j*6
                p.a.line([(x,0),(x+12,240)],'#8c7561',5)
                p.a.line([(x+2,0),(x+14,240)],'#463a30',1.2)
                p.b.line([(x,0),(x+12,240)],158,3)
        if i==7:
            for x in [9,64,188,221]:
                p.rect(x,0,10,240,'#342e24',relief=74)
                p.rect(x+5,0,3,240,P['brass'],relief=138)
            for j in range(4):
                p.rect(93+j*16,0,9,240,P['satin'],relief=153)
        wear(p,23 if i==1 else 55)
for i,(name,c,em) in enumerate([('work','#ffe9be','#ffd591'),('bulb','#ffb72e','#ff740e'),('stop','#e74a30','#f1250d'),('go','#53dbad','#15d281'),('smoke','#25383e','#061e27'),('blues','#7fe1ec','#46c7db'),('laser','#ad2218','#b71910'),('glint','#837849','#5a3411')]):
    with sheet(name,i,5,c,r=61,m=33) as p:
        p.rect(0,0,240,240,c,em,124)
        for y in range(4,235,12):
            p.a.line([(0,y),(240,y)],'#363129' if i in [4,7] else '#a96b45',1.6)
            p.b.line([(0,y),(240,y)],101,3)
        if i==4:
            for x in [22,42,48,112,188]:
                p.a.line([(x-17,231),(x+61,0)],'#658281',13)
                p.e.line([(x-17,231),(x+61,0)],'#08262f',13)
        else:
            for x in (22,76,165,216): p.a.line([(x,1),(x+11,238)],'#fff2c3',2)
for i,(name,key) in enumerate(zip(['apron','rescue','buoy','block','clutch','bogie','nav','intake'],['honey','scarlet','petrol','metal','iron','sage','oat','bone'])):
    x=(i%4)*2
    y=6+i//4
    c=P[key]
    with sheet(name,x,y,c,2) as p:
        p.panel(4,6,487,228,c,15)
        if i<=2:
            p.armor([(9,140),(77,15),(296,15),(250,134),(171,217),(30,217),(9,204)],c)
            p.panel(235,68,241,144,c,14)
            p.panel(74,69,169,119,P['metal'],12,88)
            p.vent(86,82,143,87,8)
            p.hatch(264,83,171,97,P['oat'])
            p.slots(281,110,114,45,10,16)
            p.flag(325,200,9,'#ebd6ac')
            for u in [67,429]: p.lamp(u,189,48,8,sun,4)
            p.rect(94,15,310,25,P['bone'])
            p.rect(95,20,310,7,P['maroon'])
        elif i==3:
            p.panel(11,17,410,196,'#282820',11,81)
            for j in range(4):
                x=22+110*j
                p.hatch(x,36,84,131,'#565348')
                p.vent(x+12,54,57,93,8)
            for y in [177,199]:p.rect(40,y,410,11,P['brass'],relief=139,metal=141)
        elif i==4:
            for x in (17,283):
                p.hatch(x,35,188,151,'#787361')
                for y in (52,115):
                    p.panel(x+17,y,148,44,'#2e302c',6)
                    p.lamp(x+32,y+14,78,12,ice if x==17 else sun,5)
            p.stripe(200,46,91,105)
        elif i==5:
            # Tracks and idlers are projected onto the distant silhouette.
            p.rect(0,0,496,240,P['iron'],relief=102)
            for x,r in ((76,67),(187,48),(309,48),(420,67)):
                y=218-r*1.47
                for u,c0,h in ((1,'#a69980',135),(.91,'#161717',78),(.81,'#9e4c39',146),(.68,'#21221f',89),(.52,P['oat'],143),(.36,P['metal'],116),(.18,P['brass'],152)):
                    p.a.ellipse((x-r*u,y-r*1.47*u,x+r*u,y+r*1.47*u),c0)
                    p.b.ellipse((x-r*u,y-r*1.47*u,x+r*u,y+r*1.47*u),h)
                for a in range(0,12,2):
                    p.bolt(x+cos(a*pi/6)*r*.71,y+sin(a*pi/6)*r,3)
            for x in range(9,490,21):
                for y in (0,217):
                    p.panel(x,y,19,23,'#373831',2)
                    p.bolt(x+9,y+12,3)
        elif i==6:
            p.panel(13,16,464,209,P['iron'],19)
            p.vent(27,33,188,154,15)
            p.panel(239,29,225,174,'#a89476',13)
            for y in [51,103,151]:
                p.lamp(259,y,59,17,sun,4)
                p.lamp(331,y,32,17,red,3)
                p.rect(376,y,54,14,P['soot'],relief=91)
        else:
            for x in (18,251):
                p.panel(x,19,219,196,'#454539',14)
                p.vent(x+17,36,185,145,11)
                p.stripe(x+24,188,168,12)
        bolts(p,15)
        wear(p,191)
save(out,atlas,mapping,2048)
# Independent, longitudinal repeating tread material for the crawler.
def belt():
    im=Image.new('RGB',(256,2304),'#24241f')
    h=Image.new('L',im.size,95)
    draw=ImageDraw.Draw(im)
    relief=ImageDraw.Draw(h)
    for i in range(36):
        y=i*64
        def rect(x,dy,u,dv,c,r):
            box=(x,y+dy,u,y+dv)
            draw.rectangle(box,c)
            relief.rectangle(box,r)
        rect(4,2,251,61,'#59564a',130)
        rect(13,6,242,50,'#373933',142)
        rect(21,11,232,48,'#242723',156)
        rect(0,52,255,59,'#797766',174)
        for x in [18,206]:
            rect(x,8,x+30,48,'#605f52',178)
            for b in [18,38]:
                draw.ellipse([x+6,y+b-8,x+21,y+b+5],'#212222')
                draw.ellipse([x+7,y+b-7,x+16,y+b+2],'#80765d')
        for q in [31,114,201]:
            rect(q,53,q+14,59,'#524f43',161)
        for _ in range(60):
            x,y1=rng.randint(3,248),y+rng.randint(3,60)
            draw.line([(x,y1),(x+rng.uniform(1,8),y1+.5)],rng.choice(['#877a61','#26211c','#59452e']),1)
    im.resize((192,2048),Image.Resampling.LANCZOS).save(out/'belt.jpg',quality=90)
    a=np.array(h.filter(ImageFilter.GaussianBlur(1.3)),dtype=float)
    dy,dx=np.gradient(a)
    n=np.dstack((-dx,dy,np.full_like(a,11)))
    n/=np.linalg.norm(n,axis=2)[...,None]
    Image.fromarray(((n+1)*127.5).astype(np.uint8)).resize((192,2048),Image.Resampling.LANCZOS).save(out/'belt_n.jpg',quality=89)


belt()
