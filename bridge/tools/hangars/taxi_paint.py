"""Draw the original two-seat tender's metalwork, glass, controls and enamel.

Run with Python 3, NumPy and Pillow. The files in the output directory
are intermediate images only. taxi.py packs them in the Blender source.
"""
import json
import random
import sys
from math import pi, cos, sin, exp
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
tile={}
N=1024
rng=random.Random(3470)
np_rng=np.random.default_rng(12317)
base=Image.new('RGB',(N,N),'#d5d4cc')
depth=Image.new('L',(N,N),120)
light=Image.new('RGB',(N,N))
metal=Image.new('L',(N,N),51)
rough=Image.new('L',(N,N),113)
ao=Image.new('L',(N,N))
a,b,e,m,r,d=[ImageDraw.Draw(i) for i in (base,depth,light,metal,rough,ao)]

def swatch(name,bounds,color,margin=4,gloss=113,bare=51):
    x,y,u,v=bounds
    tile[name]=(x+margin,y+margin,u-margin,v-margin)
    a.rectangle(bounds,color)
    r.rectangle(bounds,gloss)
    m.rectangle(bounds,bare)


def line(points,n=2):
    d.line(points,138,n+5)
    a.line([(x+1,y+2) for x,y in points],'#fffef3',n)
    a.line(points,'#45464c',n)
    b.line(points,68,n)


def hatch(x,y,w,h,k,color,fasten=True):
    p=[(x+k,y),(x+w-k,y),(x+w,y+k),(x+w,y+h-k),(x+w-k,y+h),
       (x+k,y+h),(x,y+h-k),(x,y+k),(x+k,y)]
    a.polygon(p,color)
    b.polygon(p,132)
    line(p,1)
    if fasten:
        for i in (x+7,x+w-7):
            for j in (y+6,y+h-6):
                a.ellipse((i-1,j-1,i+1,j+2),'#eef0de')
                a.ellipse((i-1,j-1,i+1,j+1),'#373d40')
                b.ellipse((i-1,j-1,i+1,j+1),76)


def vent(x,y,w,h,n=5):
    hatch(x,y,w,h,4,'#141e25',False)
    for j in range(n):
        v=y+4+j*(h-6)/n
        a.rectangle((x+4,v,x+w-4,v+2),'#849199')
        a.line([(x+4,v),(x+w-4,v)],'#bbc2be')
        b.rectangle((x+4,v,x+w-4,v+2),167)


def tab(x,y,n=3):
    for i in range(n):
        u=x+7*i
        a.rounded_rectangle((u,y,u+4,y+9),2,'#45535d')
        b.rectangle((u,y,u+4,y+9),65)


def latch(x,y):
    a.rounded_rectangle((x,y,x+24,y+7),3,'#1c2932')
    a.rectangle((x+3,y+3,x+19,y+5),'#d39e5e')
    b.rectangle((x,y,x+24,y+7),84)

# The chine runs bow to stern. Stepped seams follow the cabin sill,
# actuator access, battery pack, wing spar and aft heat shield.
swatch('hull',(0,0,1023,211),'#eeebe2')
line([(0,23),(174,23),(213,51),(679,51),(759,17),(1023,17)],2)
for x,y,w,h in [(19,48,132,128),(164,72,158,92),(332,72,142,92),
                (486,72,152,92),(651,65,111,99),(778,45,153,119),(942,34,73,156)]:
    hatch(x,y,w,h,12,rng.choice(['#deddd4','#ebeae3','#d7d8d6']))
    latch(x+19,y+22)
    if w>130: tab(x+w-37,y+h-28)
for x in (217,679,773,927):
    line([(x-15,0),(x,29),(x,57),(x+23,80),(x+23,136),(x,162),(x,210)],2)
vent(811,81,87,51,7)
a.line([(0,184),(478,184),(790,186),(1023,183)],'#6d7779',3)
line([(0,190),(657,190),(677,204),(1023,204)],1)
swatch('keel',(0,212,1023,335),'#39424d')
for i in range(10):
    x=8+i*101
    hatch(x,219,93,105,14,rng.choice(['#464e59','#5f6971','#48535b']))
    if i in (0,2,7,9): vent(x+13,245,68,54,6)
    else:
        tab(x+44,295,5)
        line([(x+18,233),(x+60,233),(x+77,258),(x+77,281)],1)
for name,start in [('bonnet',0),('boot',512)]:
    swatch(name,(start,336,start+511,555),'#e7e4db')
    def path(*ps): line([(start+x,336+y) for x,y in ps],1)
    # Each bonnet plate tapers toward the prow, while the rear hatch is
    # cut around the battery cooling vents. Shallow stamped channels flank
    # the centre service cover.
    for side in (-1,1):
        def from_mid(*ps): return [(256+side*x,y) for x,y in ps]
        path(*from_mid((24,0),(48,54),(48,75),(71,96),(118,96),(149,126),(149,220)))
        path(*from_mid((142,0),(139,19),(109,35),(109,70),(149,98),(149,132),(178,147),(179,220)))
        path(*from_mid((256,58),(222,65),(207,91),(207,157),(227,179),(251,178)))
        path(*from_mid((241,0),(231,28),(214,37),(153,37)))
        x=start+256+side*99
        if name=='boot':
            vent(x-32,464,64,69,8)
        else:
            hatch(x-29,462,58,51,8,'#dcdcd3')
            tab(x-12,482,4)
        for off in (0,16):
            x=start+256+side*(78+off)
            a.line([(x,385),(x,404)],'#b3b8b6',3)
            b.line([(x,385),(x,404)],97,3)
    if name=='boot':
        hatch(start+212,383,88,65,12,'#dadbd4')
        latch(start+243,425)
    else:
        hatch(start+220,476,72,48,11,'#d7d7cd')
        latch(start+244,492)
swatch('duct',(0,556,319,875),'#d0d1ce')
for radius,color in [(151,'#7f8a8a'),(147,'#e3e6e2'),(137,'#acb6b4'),(128,'#edeae0'),
                     (119,'#535c66'),(106,'#222936'),(99,'#4c565d'),(96,'#18212b'),
                     (83,'#c4d9e7'),(73,'#182331'),(32,'#e6dacc')]:
    a.ellipse((160-radius,716-radius,160+radius,716+radius),color)
    b.ellipse((160-radius,716-radius,160+radius,716+radius),122 if radius%2 else 106)
for j in range(16):
    angle=j*pi/8
    def radial(r,t=0): return (160+r*cos(angle+t),716+r*sin(angle+t))
    line([radial(110),radial(135,.06),radial(153,.06)],1)
    u,v=radial(126,.157)
    a.ellipse((u-2,v-2,u+2,v+2),'#444c52')
    b.ellipse((u-2,v-2,u+2,v+2),81)
swatch('runner',(320,556,639,763),'#9ba2a2')
hatch(328,566,301,186,21,'#bbbbb3')
hatch(342,580,224,154,18,'#393f48')
vent(376,596,155,117,13)
tab(589,602,4)
tab(589,702,4)
swatch('canopy',(640,556,1023,763),'#32586b',6,48,73)
for x in range(384):
    for y in range(208):
        f=y/208
        highlight=.31*exp(-450*(f-.28-.25*x/384)**2)+.18*exp(-170*(f-.71+.053*x/384)**2)
        k=.27+.443*f+highlight
        a.point((640+x,556+y),(int(96*k),int(176*k),int(208*k)))
a.line([(648,587),(1018,638)],'#91b6c7',2)
swatch('console',(320,764,511,887),'#091722',6,49,42)
for pen in (a,e):
    for x in (374,458):
        for t in range(12):
            pen.arc((x-32,798,x+32,862),120+t*21,138+t*21,fill='#71cacc' if t<9 else '#efc36e',width=5)
        pen.line([(x,830),(x+12,815)],'#f8ddd1',4)
    for i in range(11):
        x=341+14*i
        pen.rectangle((x,774,x+11,782),'#3d748a')
swatch('tread',(512,764,703,887),'#303640')
for j in range(10):
    y=768+j*12
    a.line([(521,y),(696,y)],'#778389',4)
    b.line([(521,y),(696,y)],164,4)
swatch('door',(704,764,1023,887),'#d8d5c8')
hatch(714,772,299,108,13,'#c4c6c0')
hatch(727,780,271,87,9,'#e2e0d9')
for x in (738,965):
    for j in range(7):
        y=797+j*8
        a.rounded_rectangle((x,y,x+19,y+3),1,'#414b55')
        b.rectangle((x,y,x+19,y+3),69)
line([(759,772),(770,791),(950,791),(960,772)],1)
line([(759,874),(770,855),(950,855),(960,874)],1)
colors={
    'white':'#eeece3','cream':'#d8d3c3','putty':'#a3a9a8','gun':'#515966',
    'carbon':'#2b3540','ink':'#151e29','void':'#0a1016','alloy':'#bec9d2',
    'gold':'#e5ac40','leather':'#834831','sand':'#db9c5b','cushion':'#344963',
    'linen':'#c5c7c6','wire':'#c78a51','buckle':'#5a6370','chrome':'#c0cfda',
    'lamp':'#fcf5db','aqua':'#52c9ef','mint':'#55f2bc','red':'#f53b21',
    'amber':'#ffac39','ultra':'#60a2ff','warm':'#c26936','steel':'#7e8995',
    'cool':'#c6e7ff','trim':'#e9e8df','dash':'#162029','soft':'#5c6172',
    'belt':'#1e2b38','sun':'#ffde7a','hinge':'#878f9b','grip':'#25262a'}
for i,(name,color) in enumerate(colors.items()):
    x,y=64*(i%16),888+68*(i//16)
    gloss=66 if name in ('alloy','chrome','gun','steel','buckle') else 189 if name in ('leather','sand','belt') else 135
    bare=199 if gloss<70 else 36
    box=(x,y,x+63,y+67)
    swatch(name,box,color,9,gloss,bare)
    if name in ['lamp','mint','ultra','amber','aqua','red','cool']:
        e.rectangle(box,color)
    if name in ('leather','sand','cushion'):
        for t in range(3):
            a.line([(x+10,y+14+t*17),(x+53,y+14+t*17)],'#393a39')
            b.line([(x+10,y+14+t*17),(x+53,y+14+t*17)],79,2)


def noise(n):
    return np.asarray(Image.fromarray(np_rng.integers(0,256,(n,n),np.uint8)).resize((N,N),Image.Resampling.BICUBIC),np.float32)/255-.5
dirt=np.asarray(ao.filter(ImageFilter.GaussianBlur(3)),np.float32)/255
age=noise(36)*.12+noise(282)*.261+noise(1024)*.162
chips=(age>.18)&(dirt>.043)
rgb=np.asarray(base,dtype=np.float32)*(1+age[:,:,None]*.377-dirt[:,:,None]*.88)
rgb[chips]=[127,119,111]
Image.fromarray(np.uint8(rgb.clip(0,255))).save(out/'Kite_hull.jpg',quality=91,optimize=True)
surface=np.asarray(depth.filter(ImageFilter.GaussianBlur(.67)),np.float32)+age*8
surface[chips]-=11
dy,dx=np.gradient(surface)
v=np.dstack((-dx,dy,np.full_like(dy,46)))
v/=np.linalg.norm(v,axis=2)[:,:,None]
Image.fromarray(np.uint8((v+1)*127.5)).save(out/'Kite_normal.jpg',quality=91,subsampling=0,optimize=True)
light.resize((512,512),Image.Resampling.LANCZOS).save(out/'Kite_light.png',optimize=True)
orm=Image.merge('RGB',[Image.new('L',(N,N),255),rough,metal])
orm.resize((512,512),Image.Resampling.LANCZOS).save(out/'Kite_ORM.png',optimize=True)
(out/'regions.json').write_text(json.dumps(tile))

# Opaque distance version of the canopy. Bake the two seat silhouettes
# and the structural hoops into the smoked reflection instead of drawing
# the complete interior through two layers of glass at apron distance.
import math
distant=Image.open(out/'Kite_hull.jpg').convert('RGB')
canvas=ImageDraw.Draw(distant)
for j in range(208):
    for i in range(384):
        u=i/384
        v=j/208
        mirror=math.exp(-(((u-.28-.14*v)/.073)**2))
        gain=.29+.47*math.sin(pi*v)+.38*mirror
        canvas.point((640+i,556+j),(int(62*gain),int(110*gain),int(137*gain)))
for y in (66,142):
    canvas.rounded_rectangle((802,556+y-17,890,556+y+17),11,fill='#354d5e')
    canvas.rounded_rectangle((847,556+y-13,875,556+y+13),6,fill='#5b6265')
for x in (654,948,994):
    canvas.rectangle((x,556,x+7,763),'#192a38')
    canvas.line([(x+7,556),(x+7,763)],'#7497ab',2)
for y in (558,660,757):
    canvas.line([(640,y),(1023,y)],'#1c2d3c',4)
canvas.line([(729,561),(786,758)],'#b4c8cf',3)
for j in range(9):
    def blade(w,b):
        theta=(j+b)*2*pi/9
        return 160+w*cos(theta),716+w*sin(theta)
    canvas.polygon([blade(15,.24),blade(18,.77),blade(97,.51),blade(97,.024)],fill='#364454')
    canvas.line([blade(18,.24),blade(96,.024)],'#a2b4bd',3)
canvas.ellipse((139,695,181,737),'#9daeb4')
canvas.ellipse((151,707,169,725),'#bafcdf')
distant.resize((512,512),Image.Resampling.LANCZOS).save(out/'Kite_far.jpg',quality=93,optimize=True)
light.resize((256,256),Image.Resampling.LANCZOS).save(out/'Kite_lamps.png',optimize=True)
