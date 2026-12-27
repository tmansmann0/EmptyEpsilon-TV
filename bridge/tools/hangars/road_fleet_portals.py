"""Paint the shared berth tunnel sheet, including its fixed relief lighting.
Run python3 tools/hangars/road_fleet_portals.py with Pillow and NumPy.
The atlas layout is mirrored in busway-portals.js.
"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from road_fleet_atlas import setup, Patch, fan, ivory, silver, amber, black, gasket, steel, blue

target = Path(__file__).resolve().parents[2]/'client/assets/hangar/busway-portals.webp'
size = 1024
atlas, regions = setup(size)
plate, mid, dark = '#78889a', '#56677a', '#2a394b'
beam, warm = '#bfebff', '#ffc353'


def ribs(p, x, y, w, h, count, accent=-1):
    p.panel(x-6,y-6,w+12,h+12,black,6,72)
    for j in range(count):
        v = y+round(h*j/count)
        d = round(h/count)
        p.rect(x, v, w, d-3, '#b36a34' if j==accent else steel, relief=127)
        p.rect(x, v, w, 2, '#fac578' if j==accent else '#aabac7', relief=152)
        p.rect(x, v+d-6, w, 3, '#542d20' if j==accent else gasket, relief=94)
        for u in (x+7,x+w-7):
            p.bolt(u,v+d*.37,2)


def service(p):
    p.panel(10, 9, 220, 217, '#5c6c7e', 7, 143)
    p.panel(22, 13, 195, 196, plate, 10, 133)
    p.rect(26,22,188,26,steel,relief=106)
    p.rect(29,27,182,4,'#98a9b5')
    for x in (9,217):
        p.hatch(x-3, 19, 17, 213, '#3b4b60', False)
        p.rect(x+1, 27, 9, 168, '#788693', relief=156)
        p.bolt(x+5,21)
        p.bolt(x+5,224)
        p.lamp(x-1,190,13,5,beam)
    for x in (32,203):
        p.bolt(x,49)
        p.rect(x-1,51,6,18,'#916b59')
        p.rect(x,53,3,28,'#9f7764')
        p.rect(x+1,55,2,12,'#b88767')
        p.rect(x-2,51,8,3,silver)
        p.d.line([(x,55),(x,76)],130,7)
    p.rect(22,213,196,6,gasket)


with Patch('vent',0,0,256,256,steel) as p:
    service(p)
    ribs(p, 38, 87, 164, 100, 6, 5)
    p.hatch(84, 54, 72, 18, steel, False)
    for i in range(6):
        p.rect(96+9*i,59,4,7,gasket,relief=97)

with Patch('entry',256,0,256,256,steel) as p:
    service(p)
    p.panel(63,73,114,149,dark,9)
    p.panel(75,81,90,141,silver,6,140)
    p.panel(86,91,68,47,gasket,5,81)
    p.rect(92,98,56,33,beam,'#a8d9ff',106)
    p.a.polygon([(92,98),(144,98),(92,124)], ivory)
    p.rect(95,155,19,5,gasket,relief=77)
    p.hatch(86,177,68,32,plate,False)
    p.vent(92,182,56,21,3)
    p.panel(29,113,26,40,gasket,5)
    p.lamp(34,119,15,9,warm)
    p.bolt(39,141)
    p.stripe(76,211,88,9)
    p.lamp(84,64,72,6,beam)

with Patch('fan',512,0,256,256,mid) as p:
    p.hatch(4,4,231,231,plate)
    fan(p,120,120,108)
    p.ring(120,120,19,silver,159)
    p.ring(120,120,13,steel,104)
    p.bolt(120,120,6)
    for u in (26,206):
        p.rect(u,9,11,6,amber)
        p.rect(u,224,11,6,amber)

with Patch('louvre',768,0,256,256,dark) as p:
    p.panel(6,4,228,232,mid,12)
    ribs(p,20,19,200,202,8,1)
    for j in (51,120,188):
        p.rect(j,16,6,207,gasket,relief=138)
        p.rect(j,19,2,200,plate,relief=157)
        for v in (32,204):
            p.bolt(j+2,v,2)

with Patch('switchgear',0,256,256,256,steel) as p:
    for x in (15,86,157):
        p.hatch(x,121,63,94,mid)
        p.hatch(x+8,137,47,26,black,False)
        p.rect(x+11,143,40,11,silver,relief=153)
        p.vent(x+14,177,36,21,3)
    for h,c in ((0,silver),(19,'#ce8555')):
        p.d.line([(14,40+h),(232,40+h)],217,23)
        p.a.line([(14,40+h),(232,40+h)],dark,14)
        p.a.line([(14,40+h),(232,40+h)],c,12)
        p.b.line([(14,40+h),(232,40+h)],164,10)
        for j in (17,78,156,219):
            p.rect(j,33+h,6,16,gasket,relief=174)

with Patch('rear',256,256,512,192,dark) as p:
    p.hatch(89,22,318,149,mid)
    ribs(p,104,38,288,122,8,1)
    for x in (9,415):
        p.hatch(x,42,72,127,steel)
        p.lamp(x+8,106,56,8,warm)
        p.vent(x+12,56,48,29,4)
        p.rect(x+12,135,48,11,gasket)

with Patch('rail',256,448,512,64,'#e7e7e3') as p:
    p.rect(0,1,p.w,6,'#b8c2cd',relief=108)
    p.rect(0,37,p.w,11,'#9a9fa3',relief=109)
    p.rect(0,15,496,3,'#fafafa',relief=135)

with Patch('tunnel',768,256,256,256,'#060b13') as p:
    for x in (6,65,124,183):
        p.panel(x,0,17,p.h,'#1c2635',3)
        p.rect(x+2,0,4,p.h,'#33475b',relief=165)
        p.rect(x+6,0,7,p.h,'#0f1621',relief=90)
        p.rect(x+4,45,9,50,black)
        p.rect(x+6,52,5,36,warm if x in (6,124) else beam,'white')
        p.rect(x+1,221,14,5,silver)

with Patch('roof',0,512,256,192,mid) as p:
    p.hatch(6,12,226,152,plate)
    p.hatch(20,28,202,116,mid)
    p.panel(31,36,179,99,dark)
    p.hatch(42,47,157,77,plate)
    p.vent(62,62,116,41,5)
    for j in (8,216):
        p.rect(j,34,15,87,silver,relief=158)

with Patch('seam',256,512,256,192,mid) as p:
    for v in (5,91):
        for u in (5,123):
            p.hatch(u,v,111,80,plate if v==5 else '#6c7c8c')
            p.rect(u+29,v+56,56,5,steel,relief=100)

with Patch('skirt',0,704,512,128,dark) as p:
    for u in (4,126,249,372):
        p.hatch(u,7,114,91,'#354356')
        p.rect(u,26,111,12,plate,relief=157)
        for j in range(9):
            p.rect(u+9+11*j,48,6,22,gasket,relief=81)

with Patch('front',512,512,512,320,plate) as p:
    p.panel(26,23,444,85,steel)
    p.hatch(84,5,336,44,mid)
    p.rect(0,4,p.w,5,silver)
    for x in (9,456):
        p.hatch(x,73,31,219,steel,False)
        for y in (88,217):
            p.bolt(x+8,y)
            p.bolt(x+23,y)
    p.seam([(15,90),(65,30),(432,30),(480,90)])

with Patch('board',0,832,512,96,black) as p:
    for x,direction,c in ((116,-1,'#ff5027'),(380,1,'#59ffcb')):
        p.panel(x-108,3,216,72,'#0c1722',8,78)
        for h in range(11,74,5):
            p.rect(x-99,h,198,1,'#243442')
        for s in (-1,1):
            pts = [(x,40+direction*25),(x+s*47,40-direction*23),
                   (x+s*29,40-direction*23),(x,40+direction*8)]
            p.a.polygon(pts,c)
            p.e.polygon(pts,c)
            for j in (0,1,2):
                p.rect(x+s*(64+11*j)-3,21,7,38,c,c)
    for y in (11,27,43,59):
        p.rect(237,y,22,9,warm,'#f3ae40')

with Patch('ceiling',0,928,512,96,'#070c13') as p:
    for x in (11,131,251,371):
        p.rect(x,0,31,p.h,'#203047',relief=148)
        p.rect(x+10,0,4,p.h,'#334862')
        for y in (12,53):
            p.rect(x+7,y,17,15,beam if x%80==11 else '#657882')

for i in range(2):
    with Patch('pylon'+str(i),512+128*i,832,128,192,steel) as p:
        p.hatch(5,5,102,163,gasket,False)
        p.panel(24,9,64,132,black,6,72)
        p.rect(47,28,18,103,beam if i else warm,'white',151)
        for y in (142,155,168):
            p.rect(6,y,100,7,amber,'#b2792a')
        p.rect(34,8,44,14,dark)
        p.rect(39,10,34,10,warm,'white')

with Patch('white',768,832,128,192,'white'):
    pass
with Patch('steel',896,832,128,192,steel) as p:
    p.hatch(4,8,103,160,mid)

base, lamps, height, _, _, dirt = atlas
rng = np.random.default_rng(1929)
light = np.asarray(lamps).max(axis=-1)/255
relief = np.asarray(height.filter(ImageFilter.GaussianBlur(1.21)),np.float32)
dy,dx = np.gradient(relief)
# Fixed directional edge light and dirt are part of the one unlit texture.
# This is sampled by one opaque instanced draw even on the small WebGPU view.
ao = np.asarray(dirt.filter(ImageFilter.GaussianBlur(3.4)),np.float32)/255
wear = rng.random((size,size),dtype=np.float32)-.5
base = np.asarray(base,np.float32)
# Avoid a bright outline at distance where several bolted panels share
# a pixel. Keep the enamel's broken highlights and let the LEDs bloom.
specular = np.clip((base.min(axis=-1)-130)/81,0,1)
grain = Image.fromarray(rng.integers(0,256,(56,97),np.uint8))
mottle = np.asarray(grain.resize((size,size),Image.Resampling.BICUBIC),np.float32)/255-.5
shade = .868-ao*.72+(dx*.013+dy*.017).clip(-.38,.39)+wear*.127+mottle*.123-specular*.218
rgb = base*(1+(shade-1)*(1-light))[...,None]
rgb[448:512,256:768] = base[448:512,256:768]*.959
rgb[832:,768:896] = 255
sheet = Image.fromarray(np.uint8(rgb.clip(0,255)))
# Pack the plinth and wall as one unit. The door step uses the plinth
# directly, while each side bay can now be drawn with one quad.
step = sheet.crop((8,712,504,824)).resize((240,33), Image.Resampling.LANCZOS)
for x in (8,264):
    wall = sheet.crop((x,8,x+240,248)).resize((240,207),Image.Resampling.LANCZOS)
    sheet.paste(wall,(x,8))
    sheet.paste(step,(x,215))
    sheet.paste(step.crop((0,32,240,33)).resize((240,8)),(x,248))
sheet.save(target,quality=88,method=6)
