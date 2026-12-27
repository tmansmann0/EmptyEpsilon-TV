"""Paint the original ferry UV atlas. Run with Python, Pillow and NumPy.

python3 tools/hangars/ferry_paint.py /tmp/ferry-paint
Then pass that same folder to ferry.py with Blender's bpy Python.
None of the game's ship textures are inputs to this material.
"""
import json
import random
import sys
from math import sin, cos, pi
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
size = 2048
palette = {
    'chalk': '#d9d8cc', 'bone': '#c3c3b8', 'putty': '#a3a7a4', 'zinc': '#828c92',
    'gun': '#505962', 'ink': '#212b35', 'rubber': '#11171e', 'oxide': '#a5653b',
    'foil': '#f3f3e9', 'bronze': '#947051', 'saffron': '#f1ab37', 'rust': '#ad5739',
    'white': '#dbedfa', 'blue': '#548eae', 'honey': '#fac77b', 'teal': '#62ebdf',
    'red': '#ea5136', 'green': '#62dea5', 'chair': '#486478', 'carbon': '#313943',
}
regions = {}
rng = random.Random(2719)
np_rng = np.random.default_rng(421078)
choose, rand = rng.choice, rng.randint
albedo = Image.new('RGB', (size, size), '#34404a')
height = Image.new('L', (size, size), 128)
rough = Image.new('L', (size, size), 154)
metal = Image.new('L', (size, size), 74)
illum = Image.new('RGB', (size, size))
ao = Image.new('L', (size, size), 0)
a, h, r, m, e, dirt = map(ImageDraw.Draw, [albedo, height, rough, metal, illum, ao])


def plate(name, rect, color, surface=149, alloy=64, margin=6):
    regions[name] = (rect[0]+margin, rect[1]+margin, rect[2]-margin, rect[3]-margin)
    a.rectangle(rect, color)
    r.rectangle(rect, surface)
    m.rectangle(rect, alloy)


def color_at(p, amount):
    return tuple(min(255, int(c*amount)) for c in albedo.getpixel(tuple(map(int,p))))


def shape(x, y, w, d, k):
    return [(x+k, y), (x+w-k, y), (x+w, y+k), (x+w, y+d-k),
            (x+w-k, y+d), (x+k, y+d), (x, y+d-k), (x, y+k), (x+k, y)]


def seam(p, width=2, shade=90):
    a.line([(x+1, y+1) for x,y in p], '#d4d3c6', width=width)
    a.line(p, '#343539', width=width)
    h.line(p, 73, width=width+1)
    r.line(p, 200, width=width)
    dirt.line(p, shade, width=width+8)


def hatch(x, y, w, d, k=5, tone=None, fasteners=True, heavy=False):
    outline = shape(x, y, w, d, min(k, w//3, d//3))
    a.polygon(outline, tone or color_at((x+w//2,y+d//2),rng.uniform(.86,1.06)))
    h.polygon(outline, 145)
    seam(outline, 2 if heavy else 1, 114 if heavy else 54)
    if fasteners and w>30 and d>26:
        for u in [x+8, x+w-8]:
            for v in [y+7, y+d-7]:
                a.ellipse((u-1,v,u+2,v+2), '#deded5')
                a.ellipse((u-1,v-1,u+1,v+1), '#3d4145')
                h.ellipse((u-1,v-1,u+1,v+1), 79)


def grille(x, y, w, d, n=5, vertical=False):
    hatch(x, y, w, d, max(3,d//11), '#0e151c', False)
    for i in range(n):
        u=x+4+(w-8)*i/n if vertical else x+4
        v=y+4 if vertical else y+4+(d-8)*i/n
        p=u+((w-8)/n*.57 if vertical else w-8)
        q=v+(d-8 if vertical else (d-8)/n*.56)
        a.rectangle((u,v,p,q),'#525e67')
        a.line([(p,v),(p,q)] if vertical else [(u,v),(p,v)],'#a3a3a0')
        h.rectangle((u,v,p,q),165)
        m.rectangle((u,v,p,q),155)
    dirt.rectangle((x+1,y+1,x+w-1,y+d-1),76)


def detail(x, y, count=3, light=False):
    for i in range(count):
        t=x+i*8
        a.rectangle((t,y,t+4,y+9),'#323941')
        h.rectangle((t,y,t+4,y+9),86)
        if light:
            a.rectangle((t+1,y+2,t+3,y+7),'#f9ecd7')
            e.rectangle((t+1,y+2,t+3,y+7),'#f6bc7d')


def mark(x, y, w, tone, n=3):
    for i in range(n):
        x0=x+i*w
        a.polygon([(x0,y),(x0+.6*w,y),(x0+.12*w,y+w*1.7),(x0-.48*w,y+w*1.7)],tone)


def stencil(x, y):
    a.rectangle((x,y,x+12,y+3),'#d28b35')
    for j in range(3):
        for k in range(8):
            w=rand(1,4)
            a.rectangle((x+k*5,y+6+j*3,x+k*5+w,y+7+j*3),'#55585a')


def field(y, bottom, color, lo, hi, left=0, right=size):
    # Interlocking skin panels, with their rebates continuous across the UV seam.
    a.rectangle((left,y,right-1,bottom-1),color)
    x=left
    while x+18<right:
        width=min(rand(lo,hi),right-x-1)
        if width<24: break
        if right-x-width<33: width=right-x-2
        c=rand(5,12)
        hatch(x+2,y+2,width-4,bottom-y-5,c,heavy=False)
        if width>112 and bottom-y>58:
            if rng.random()<.34:
                hatch(x+11,y+11,44,bottom-y-24,6)
                detail(x+20,y+22)
            elif rng.random()<.56:
                stencil(x+17,y+16)
            if rng.random()<.59:
                detail(x+width-43,bottom-24,3,rng.random()<.17)
        x+=width


# Bow to stern runs left to right in the hull islands.
plate('roof',(0,0,2047,383),'#c4c6be')
field(0,69,'#8a918f',92,193)
field(69,201,'#ced0c8',126,281)
field(201,327,'#deded6',145,317)
field(327,383,'#b0b2af',120,312)
for x in (304,751,1023,1308,1630):
    seam([(x,8),(x,108),(x+38,146),(x+38,267),(x+85,314),(x+85,381)],3,137)
for x in (739,1012,1299,1609):
    hatch(x+84,89,131,90,19,'#9ba2a3',heavy=True)
    grille(x+104,101,94,61,10,True)
    mark(x+117,174,9,'#515960')
for x in (501,987,1460):
    hatch(x,262,119,40,10,'#a4a6a3')
    detail(x+17,277,4)
    stencil(x+68,272)
a.polygon([(179,336),(534,336),(607,301),(1712,301),(1838,354),(1815,362),
           (1705,320),(613,320),(537,356),(179,356)],'#49535d')
a.line([(519,361),(614,330),(1702,330),(1754,351)],'#ca8545',4)
plate('side',(0,384,2047,703),'#c9cbc7')
field(384,480,'#25313c',93,164)
field(480,601,'#cdd1ca',84,192)
field(601,651,'#a3a9aa',121,329)
field(651,703,'#343f49',70,229)
for x in (244,459,987,1164,1341,1518,1749):
    hatch(x,514,129,78,19,'#b5b9b5',heavy=True)
    hatch(x+10,529,78,47,8,'#8e9799')
    detail(x+24,543,5)
    grille(x+96,527,22,46)
    mark(x+33,565,7,'#35404c',4)
    stencil(x+9,607)
for x in (169,410,965,1743):
    seam([(x,394),(x,473),(x-52,516),(x-52,606),(x-91,651),(x-91,694)],3,136)
plate('belly',(0,704,2047,895),'#55616d')
field(704,764,'#4c5967',102,253)
field(764,896,'#636c75',76,197)
for x in (296,593,947,1241,1518,1734):
    hatch(x,745,159,121,16,'#253242',heavy=True)
    grille(x+12,756,88,98,13)
    for k in range(5): hatch(x+110,753+21*k,42,14,3,'#697781',False)

plate('pod',(0,896,1023,1279),'#c8c9c3')
field(896,963,'#abb0b1',133,237,0,1024)
field(963,1116,'#d7d8d0',110,253,0,1024)
field(1116,1239,'#455361',89,211,0,1024)
field(1239,1280,'#7c868c',89,211,0,1024)
for x in (103,281,586,771,937):
    seam([(x,905),(x,993),(x-46,1040),(x-46,1171),(x,1217),(x,1267)],3,140)
for x in (193,349,615,820):
    hatch(x,1019,105,71,14,'#a6abab')
    grille(x+11,1032,64,44,7,True)
    mark(x+80,1033,8,'#393e45',2)
    detail(x+24,1143,6,True)
for x in (102,626,839):
    grille(x-5,1173,99,45,12,True)
plate('shoulder',(1024,896,2047,1279),'#c7c6bc')
field(896,967,'#909898',121,251,1024,2048)
field(967,1197,'#d3d3cc',122,194,1024,2048)
field(1197,1280,'#848f97',88,171,1024,2048)
a.polygon([(1034,900),(2020,1014),(2020,1031),(1034,921)],'#2f3942')
for x in [1174,1399,1736]:
    seam([(x,923),(x+100,1012),(x+101,1162),(x+176,1237),(x+176,1264)],2,133)
    hatch(x+15,1018,72,128,10,'#a0a3a2')
    grille(x+21,1031,60,94,9)
    mark(x+24,1148,9,'#424955')

plate('visor',(0,1280,639,1567),'#0f1b2d',46,111)
for j in range(288):
    for s in range(640):
        u=s/640
        v=j/287
        f=14+33*v+29*sin(v*pi)**2+45*np.exp(-260*(v-.37-.138*u)**2)+18*np.exp(-480*(v-.786-.094*u)**2)
        a.point((s,1280+j),(int(f*.43),int(f*.912),int(f*1.14)))
        if v<.07 or v>.93: r.point((s,1280+j),68)
for i in range(1,6):
    x=88*i+13
    a.line([(x,1299),(x+77,1538)],'#213949',3)
    a.line([(x+5,1299),(x+82,1538)],'#3e6176',1)
a.line([(20,1491),(608,1519)],'#55859c',3)
plate('fin',(640,1280,1231,1567),'#c9cccb')
field(1280,1368,'#d2d3cb',122,194,640,1232)
field(1368,1517,'#bbc0bd',137,268,640,1232)
field(1517,1568,'#787f86',122,171,640,1232)
seam([(742,1284),(738,1356),(827,1456),(827,1557)],3)
seam([(1106,1286),(1092,1459),(1044,1507),(1044,1557)],3)
grille(940,1462,112,41,11,True)
hatch(910,1311,193,88,12,'#a3a9a8')
mark(986,1346,16,'#48545d')
plate('wall',(1232,1280,1391,1567),'#c9c6b9')
field(1280,1345,'#8b9497',65,91,1232,1392)
field(1345,1482,'#d2d2c4',85,121,1232,1392)
field(1482,1568,'#6f7f88',91,131,1232,1392)
a.rectangle((1232,1410,1391,1423),'#ad6f45')
for x in [1247,1300]:
    stencil(x,1446)
    e.rectangle((x+9,1374,x+73,1379),'#efe1c3')
plate('carpet',(1392,1280,1679,1567),'#273641',212,5)
for i in range(9):
    for j in range(6):
        x,y=1394+32*i,1280+48*j
        a.rectangle((x,y,x+29,y+45),'#53616c' if j not in [0,5] else '#2d3b4a')
        h.rectangle((x,y,x+29,y+45),148)
        for v in range(4):
            a.line([(x+2,y+v*11+2),(x+27,y+v*11+2)],'#495960')
for y in [1382,1460]:
    a.line([(1397,y),(1674,y)],'#cb9c57',3)
for x in range(1434,1670,61):
    for p in [a,e]:
        p.line([(x+9,1405),(x-2,1421),(x+9,1437)],'#7bbeaf',3)
plate('bridge',(1680,1280,2047,1567),'#677581')
for i in range(22):
    x=1682+i*16
    a.rectangle((x,1284,x+13,1564),choose(['#9ba5a9','#8c949c','#868f9a']))
    h.rectangle((x,1284,x+13,1564),145)
    for k in range(11): a.line([(x+3,1304+k*21),(x+10,1313+k*21)],'#626974',2)
for y in (1294,1542):
    a.rectangle((1687,y,2039,y+7),'#ecaa39')
    for x in range(1696,2032,22):
        a.line([(x,y),(x+8,y+7)],'#283642',5)

# Material swatches stay off adjacent islands even on the smallest mips.
for i,(name,color) in enumerate(palette.items()):
    x=(i%5)*115
    y=1568+(i//5)*120
    surface=206 if name in ['rubber','chair'] else 104 if name in ['zinc','bronze','gun','foil'] else 137
    alloy=168 if name in ['zinc','bronze','gun','foil'] else 36
    rect=(x,y,x+114,y+119)
    plate(name,rect,color,surface,alloy,12)
    if name in ('white','blue','teal','honey','red','green'):
        e.rectangle(rect,color)
    if name in ('chalk','zinc','putty','bone','bronze','gun'):
        hatch(x+9,y+9,96,101,6,color,False)
        detail(x+20,y+21)
        a.line([(x+18,y+79),(x+96,y+79)],color_at((x+30,y+39),.79),2)

for i in range(4):
    x, y = 576+(i%2)*160,1568+(i//2)*238
    plate('glass'+str(i),(x,y,x+159,y+237),'#182933',55,113)
    for j in range(182):
        f=([.09,.375,.646,.042][i]+[.35,.55,.35,.23][i]*(1-j/183)**1.6+.036*sin(j*.047))
        tone=[(90,180,238),(164,218,255),(255,197,118),(83,125,147)][i]
        c=tuple(int(k*f) for k in tone)
        a.line([(x+9,y+17+j),(x+149,y+17+j)],c)
        e.line([(x+11,y+17+j),(x+147,y+17+j)],c)
    for p in [a,e]:
        p.rectangle((x+14,y+33,x+145,y+42), ['#567887','#bfeaff','#ffdfab','#294456'][i])
        p.rectangle((x+16,y+51,x+145,y+54),'#113040')
        p.rectangle((x+14,y+168,x+145,y+177),'#112432')
        p.rectangle((x+112,y+99,x+140,y+172),'#151b24')
        p.rectangle((x+59,y+110,x+66,y+169),'#21384a')
        p.rectangle((x+12,y+123,x+57,y+168),'#142530')
    for j in range(4):
        a.line([(x+24+j,y+52),(x+86+j,y+188)],'#416880')
    h.rectangle((x+7,y+7,x+152,y+230),113)
plate('lock',(896,1568,1167,2047),'#969f9e')
hatch(904,1576,255,462,22,'#bdbeb6',heavy=True)
hatch(917,1594,230,113,24,'#7b8288')
hatch(925,1717,215,248,25,'#959c9d')
grille(941,1774,182,110,14)
grille(960,1924,147,30,11,True)
mark(1014,1605,17,'#454e59',3)
for j in range(7): stencil(964+80*(j%2),1653+j//2*17)
for y in range(1982,2026,11): a.rectangle((921,y,1142,y+6),'#dca74b')

plate('drive',(1168,1568,1599,1999),'#12181c')
cx,cy=1384,1784
for radius in range(210,-1,-1):
    t=radius/210
    value=min(1,.32+.58*np.exp(-360*(t-.824)**2)+.64*np.exp(-150*(t-.37)**2)+.35*np.exp(-12*t*t))
    color=(int(value*value*191),int(value*221),int(value*255))
    for p in [a,e]: p.ellipse((cx-radius,cy-radius,cx+radius,cy+radius),color)
    h.ellipse((cx-radius,cy-radius,cx+radius,cy+radius),145 if .761<t<.865 else 114)
for j in range(48):
    theta=j*pi/24
    pts=[(cx+v*cos(theta),cy+v*sin(theta)) for v in [98,160]]
    for p in [a,e]: p.line(pts,'#123140',width=6)
plate('radiator',(1600,1568,2047,1783),'#33424c')
hatch(1609,1577,427,192,12,'#727978')
grille(1622,1592,400,164,23,True)
plate('airlock',(1600,1784,2047,2047),'#979e9c')
hatch(1608,1792,432,244,22,'#667079',heavy=True)
hatch(1623,1805,400,119,18,'#a8afb1')
grille(1653,1822,328,82,24,True)
mark(1778,1947,28,'#f8c65e',4)
for x in (1626,1962):
    detail(x,1976,6,True)
    stencil(x,1941)

# Cavity shadows, uneven polishing, old enamel, scattered shallow chips
# and long scoring in the direction of travel. All maps share the same UVs.
def noise(n):
    block=np_rng.integers(0,256,(n,n),dtype=np.uint8)
    return np.asarray(Image.fromarray(block).resize((size,size),Image.Resampling.BICUBIC),np.float32)/255-.5
broad=noise(20)
wear=noise(91)*.29+noise(347)*.27+noise(813)*.34+noise(size)*.1
grain=noise(size)
crevice=np.asarray(ao.filter(ImageFilter.GaussianBlur(5)),np.float32)/255
edge=np.asarray(height,dtype=np.float32)-np.asarray(height.filter(ImageFilter.GaussianBlur(2)),np.float32)
chips=(wear>.215)&((np.abs(edge)>2)|(broad>.243))
for _ in range(470):
    px,py=rand(0,2047),rand(0,2047)
    length=rand(5,57)
    if 1280<=py<1568 and px<640: continue
    t=color_at((px,py),rng.uniform(.67,1.25))
    a.line([(px,py),(px+length,py+rand(-12,12))],t)
rgb=np.asarray(albedo,dtype=np.float32)
rgb*=np.clip(1+grain*.082+broad*.092+wear*.19-crevice*.91+edge*.002,.22,1.3)[:,:,None]
rgb[chips]=rgb[chips]*.22+np.array([138,130,119])*.78
rgb[:,:,2]-=np.maximum(0,wear*24+crevice*27)
rgb[:,:,0]+=np.maximum(0,broad*11)
diffuse=Image.fromarray(np.clip(rgb,0,255).astype(np.uint8))
diffuse.save(out/'Lagoon_Color.jpg',quality=87,subsampling=2,optimize=True)
elev=np.asarray(height.filter(ImageFilter.GaussianBlur(.72)),dtype=np.float32)+wear*7.3
elev[chips]-=7.2
dy,dx=np.gradient(elev)
normal=np.dstack((-dx,dy,np.full_like(dx,41)))
normal/=np.maximum(np.linalg.norm(normal,axis=2)[:,:,None],1e-6)
Image.fromarray(np.uint8(127.5+normal*127.5)).resize((1536,1536),Image.Resampling.LANCZOS).save(out/'Lagoon_Normal.jpg',quality=88,subsampling=0,optimize=True)
g=np.clip(np.asarray(rough)+wear*41+grain*9+crevice*45,33,234)
pbr=Image.merge('RGB',(Image.new('L',(size,size),255),Image.fromarray(np.uint8(g)),metal))
pbr.resize((1024,1024),Image.Resampling.LANCZOS).save(out/'Lagoon_ORM.jpg',quality=87,subsampling=2,optimize=True)
illum.resize((1024,1024),Image.Resampling.LANCZOS).save(out/'Lagoon_Lights.png',optimize=True)
(out/'regions.json').write_text(json.dumps(regions,indent=2))
diffuse.resize((768,768),Image.Resampling.LANCZOS).save(out/'reference.png')

# Away from the gate, directional edge highlights substitute for the
# per-pixel normal map. Preserve the original UV layout on the coarse hull.
lit=rgb*np.clip(1+dx*.0043+dy*.006-.09*crevice,.67,1.25)[:,:,None]
Image.fromarray(np.uint8(lit.clip(0,255))).resize((896,896),Image.Resampling.LANCZOS).save(
    out/'Lagoon_Distance.jpg',quality=91,optimize=True)
illum.resize((448,448),Image.Resampling.LANCZOS).save(out/'Lagoon_Markers.png',optimize=True)
