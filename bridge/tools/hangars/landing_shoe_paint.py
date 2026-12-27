"""Paint the 512 px jack sheet. Run with Python, Pillow and NumPy."""
import json
import sys
from math import cos, sin, pi
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
from road_fleet_atlas import setup, Patch, silver, amber, gasket, black, steel

folder = Path(sys.argv[1])
folder.mkdir(parents=True, exist_ok=True)
atlas, regions = setup(512)

# The base has a single overhead projection over the flat and sloping faces.
with Patch('shoe', 0, 0, 256, 352, '#ca6824') as p:
    p.panel(6, 6, 227, 323, amber, 29, 143)
    p.panel(24, 28, 191, 278, '#e88123', 26, 119)
    p.panel(32, 64, 175, 207, '#f4a533', 21, 142)
    for x in (19, 219):
        p.panel(x-8, 104, 17, 128, gasket, 5, 94)
        p.rect(x-4, 115, 9, 105, '#ffe594', '#ffc55b', 134, 74)
        for y in (46, 78, 257, 290):
            p.bolt(x, y, 4)
    for y in (38, 270):
        p.panel(43, y, 154, 26, steel, 6, 81)
        p.stripe(56, y+5, 128, 16)
        for x in (50, 190):
            p.bolt(x, y+13, 3)
    for y in (17, 309):
        p.rect(55, y, 130, 8, '#b35427')
        for x in (67, 100, 134, 165):
            p.rect(x, y+1, 13, 6, silver, relief=160, metal=182)
    # Deep black gasket, machined race, and captive fasteners.
    for r, color, height in [(83,gasket,84), (80,silver,139), (77,steel,153),
                             (72,'#293947',116), (67,black,62)]:
        p.ring(120, 168, r, color, height)
    for j in range(12):
        angle = j*pi/6
        p.bolt(120+74*cos(angle), 168+74*sin(angle), 3)
    for x in (46, 193):
        for y in (79, 254):
            p.ring(x,y,9,gasket,85)
            p.bolt(x,y,6)
    p.d.ellipse((48,96,192,240),128)

with Patch('tread', 0, 352, 256, 64, '#182330', 196, 13) as p:
    p.rect(0, 0, 240, 9, '#323f51', relief=157)
    p.rect(0, 7, 240, 3, black, relief=74)
    p.rect(0, 13, 240, 19, '#354052', relief=129)
    for x in range(-3,244,23):
        p.a.line([(x,10),(x+9,33)], black, 5)
        p.b.line([(x,10),(x+9,33)], 76, 5)
    p.rect(0,36,240,12,'#0e121a')
    p.hatch(67,9,106,24,'#596a7d',False)
    p.rect(86,15,68,11,gasket,relief=64)
    p.rect(91,17,55,3,silver,relief=121,metal=175)
    for u in (76,163):
        p.bolt(u,21,4)
    for u in (93,122):
        p.rect(u,23,17,3,'#55a89c',relief=103)

with Patch('saddle', 0, 416, 256, 96, '#35465a', 128, 93) as p:
    p.rect(0,0,240,16,'#181f2b',relief=141)
    p.rect(0,17,240,6,silver,relief=153)
    p.rect(0,22,240,6,black,relief=88)
    p.panel(11,27,218,36,steel,8)
    p.rect(0,66,240,8,'#182333',relief=70)
    p.rect(0,75,240,5,silver,relief=152)
    p.stripe(54,35,129,19)
    for x in (28,211):
        p.bolt(x,46,6)

with Patch('ram', 256, 0, 256, 320, steel, 112, 142) as p:
    # Longitudinal burnishing reads as metal at all extension ratios. Avoid
    # small printed graphics on the only part stretched by the berth code.
    for x in range(240):
        t = x/240*2*pi
        light = 157+42*cos(3*t-.41)+45*cos(4*t-.37)**8-31*sin(6*t)**16
        p.rect(x,0,1,188,(int(light*.893),int(light*.953),min(255,int(light+9))),
               relief=131, rough=88, metal=121)
        p.rect(x,188,1,116,(int(light*.253),int(light*.327),int(light*.402)),
               relief=117,rough=147,metal=106)
    for y,h,c,k in ((0,10,black,83),(10,4,silver,151),(14,6,gasket,97),
                    (172,4,'#647585',119),(178,4,gasket,107),(183,12,black,81),
                    (196,9,silver,152),(205,6,gasket,106),(213,23,amber,155),
                    (236,6,'#9a4224',115),(286,6,silver,140),(293,14,black,76)):
        p.rect(0,y,p.w,h,c,relief=k,rough=116,metal=69)
    for x in range(0,p.w,40):
        p.rect(x+4,244,32,39,'#384454',relief=137)
        p.rect(x+8,245,5,38,'#617483',relief=156)
        p.rect(x+27,245,4,38,'#1d2838',relief=96)
        p.rect(x+17,249,4,27,'#8193a0',relief=117)
        p.rect(x+14,248,10,4,'#a4a797',relief=148)
        p.rect(x+30,214,3,22,'#d26b26',relief=123)

with Patch('pad', 256, 320, 256, 192, '#34404f', 201, 14) as p:
    p.panel(8,6,223,163,silver,12)
    p.panel(14,12,212,151,'#1a232d',13,112)
    for i in range(7):
        v = 21+19*i
        p.rect(31,v,178,11,'#343f4d',relief=163)
        p.rect(30,v+13,178,3,black,relief=74)
    for x in (25, 214):
        for y in (35,140):
            p.bolt(x,y,4)

color, glow, relief, rough, metal, dirt = atlas
rng = np.random.default_rng(411)
grit = rng.random((512,512),dtype=np.float32)-.5
stains = Image.fromarray(rng.integers(0,256,(34,39),np.uint8))
grain = np.asarray(stains.resize(color.size,Image.Resampling.BICUBIC),np.float32)/255-.5
dust = np.asarray(dirt.filter(ImageFilter.GaussianBlur(3)),np.float32)/255
wear = grain*.104+grit*.165
chips = (dust>.084) & (wear>.089)
rgb = np.asarray(color,np.float32)*(1+wear[...,None]*.451-dust[...,None]*.66)
rgb[chips] = [139,133,121]
Image.fromarray(np.uint8(rgb.clip(0,255))).save(folder/'Shoe_enamel.jpg',quality=89,subsampling=0,optimize=True)
h = np.asarray(relief.filter(ImageFilter.GaussianBlur(.88)),np.float32)+wear*10
h[chips] -= 12
dy,dx = np.gradient(h)
normal = np.dstack((-dx,dy,np.full_like(dx,42)))
normal /= np.linalg.norm(normal,axis=2)[...,None]
Image.fromarray(np.uint8((1+normal)*127.5)).save(folder/'Shoe_normal.jpg',quality=90,subsampling=0,optimize=True)
orm = Image.merge('RGB',(Image.new('L',color.size,255),rough,metal))
orm.resize((256,256),Image.Resampling.LANCZOS).save(folder/'Shoe_orm.png',optimize=True)
glow.resize((256,256),Image.Resampling.LANCZOS).save(folder/'Shoe_lamps.png',optimize=True)
(folder/'shoe.json').write_text(json.dumps(regions))
