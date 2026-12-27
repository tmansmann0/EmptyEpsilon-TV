"""Build the shared, aligned port and carrier trim sheet.

Run python3 bridge/tools/hangars/hull-paint.py with Pillow and NumPy.
Tile rectangles are in source pixels before the four-pixel edge inset.
RGB is enamel, recessed windows and baked occlusion. Graded height becomes
a tangent normal map. The separate light image contains only hot surfaces.
All markings, including the two dock wordmarks, are drawn here.
"""
from pathlib import Path
import json
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

client = Path(__file__).resolve().parents[2] / 'client'
out = client / 'assets' / 'hangar'
layout = client / 'space' / 'hangar' / 'hull-sheet.js'
rng = random.Random(7001)
tiles = {}
pigment = Image.new('RGB', (2048, 1024), '#192533')
height = Image.new('L', pigment.size, 128)
radiance = Image.new('RGB', pigment.size, 0)

ivory = '#d8d7cd'
snow = '#eff0e7'
mist = '#b7bdbe'
silver = '#939fa7'
iron = '#536271'
navy = '#243a4e'
coal = '#121f2d'
black = '#07121e'
gold = '#ec9e44'
orange = '#d4662d'
bronze = '#a36c40'
jade = '#2d6672'
ice = '#79c6d7'
white = '#c6dede'
amber = '#f69745'
teal = '#41acbe'
heat = '#e55226'

class Tile:
    def __init__(self, name, x, y, w, h, color=iron):
        self.x, self.y = x, y
        self.w, self.h = w, h
        tiles[name] = [x+4,y+4,w-8,h-8]
        self.maps = [Image.new('RGB',(w,h),color),Image.new('L',(w,h),128),Image.new('RGB',(w,h),0)]
        self.brushes = [ImageDraw.Draw(layer) for layer in self.maps]

    def finish(self):
        for layer, dest in zip(self.maps,(pigment,height,radiance)):
            dest.paste(layer,(self.x,self.y))

    def rect(self, x,y,w,h, paint,z=None,light=None):
        p=(round(x),round(y),round(x+w)-1,round(y+h)-1)
        if p[2]<p[0] or p[3]<p[1]:
            return
        for b,v in zip(self.brushes,(paint,z,light)):
            if v is not None:
                b.rectangle(p,fill=v)

    def poly(self,p,paint,z=None,light=None):
        for b,v in zip(self.brushes,(paint,z,light)):
            if v is not None:
                b.polygon(p,fill=v)

    def line(self,p,w,paint,z=None,light=None):
        for b,v in zip(self.brushes,(paint,z,light)):
            if v is not None:
                b.line(p,fill=v,width=w,joint='curve')

    def disk(self,x,y,r,paint,z=None,light=None):
        for b,v in zip(self.brushes,(paint,z,light)):
            if v is not None:
                b.ellipse((x-r,y-r,x+r,y+r),fill=v)

    def bevel(self,x,y,w,h,r,paint,z,light=None):
        self.poly([(x+r,y),(x+w-r,y),(x+w,y+r),(x+w,y+h-r),(x+w-r,y+h),
                   (x+r,y+h),(x,y+h-r),(x,y+r)],paint,z,light)

    def seam(self,*points):
        self.line([(x,y+1) for x,y in points],3,snow,136)
        self.line(points,2,navy,68)

    def fasten(self,x,y,w,h):
        for a in (x,x+w):
            for b in (y,y+h):
                self.rect(a,b+1,2,2,ivory,141)
                self.rect(a,b,2,2,navy,78)

    def lamp(self,x,y,w,h,color=ice):
        self.rect(x-1,y-1,w+2,h+2,black,62)
        self.rect(x,y,w,h,iron,114,color)

    def inlet(self,x,y,w,h,n=5):
        self.bevel(x-2,y-1,w+4,h+4,3,silver,135)
        self.bevel(x,y,w,h,2,black,36)
        for i in range(n):
            v=y+2+round((h-3)*i/n)
            self.rect(x+3,v,w-6,max(1,int((h-3)/n*.48)),iron,76)
            self.rect(x+3,v,w-6,1,silver,100)

    def label(self,x,y,color=ivory):
        self.rect(x,y,18,2,color,139)
        self.rect(x,y+4,12,1,color,139)
        self.rect(x+14,y+4,4,1,color,139)

    def windows(self,x,y,w,h,n,rows=1,day=False):
        # Discontinuous occupancy and vertical reveals keep kilometres of
        # observation glass readable as decks rather than one bright tube.
        self.rect(x,y,w,h,black,53)
        dx=w/n
        dy=h/rows
        for i in range(n):
            if i%8==0:
                self.rect(x+dx*i,y,1,h,iron,108)
            for j in range(rows):
                color=rng.choice([white,ice,ice,teal,'#517887',amber] if day else
                                [white,white,white,ice,'#73939f',amber,'#edb874'])
                if rng.random()<.29:
                    color='#152331'
                color=tuple(round(c*.66) for c in bytes.fromhex(color[1:]))
                self.rect(x+dx*(i+.24),y+dy*(j+.23),dx*.57,dy*.5,navy,84,color)
        self.rect(x,y,w,1,'#354f60',91)

    def stripe(self,x,y,w,h,n,color=gold):
        for i in range(n):
            a=x+w*i/n
            b=a+w*.51/n
            self.poly([(a,y+h),(b,y+h),(b+h*.45,y),(a+h*.45,y)],color,139)

    def panel(self,x,y,w,h,color=ivory,k=5):
        self.bevel(x,y,w,h,k,navy,62)
        self.bevel(x+2,y+2,w-4,h-4,max(0,k-1),snow,161)
        self.bevel(x+3,y+3,w-5,h-6,max(0,k-2),color,147)
        self.fasten(x+7,y+6,w-16,h-14)

# A sector is a single unbroken arc. Flanged chamfers, galleries and inner
# rail share the same angles, including the window reveals across the stern.
for variant,name in enumerate(['city','district']):
    t=Tile(name,512*variant,0,512,192,coal)
    for i in range(4):
        x=4+i*126
        t.panel(x,0,126,190,ivory if (i+variant)%3 else mist,7)
        t.rect(x+4,7,118,7,bronze if i==variant else iron,116)
        t.rect(x+8,17,110,2,gold,125)
        t.bevel(x+5,42,116,89,9,navy,88)
        t.bevel(x+9,46,108,79,7,black,62)
        t.windows(x+12,51,102,32,14,3,variant)
        t.windows(x+12,92,102,24,18,2,not variant)
        t.rect(x+11,84,104,4,iron,117)
        for a in [x+13,x+99]:
            t.lamp(a,85,11,2,teal)
        t.line([(x+6,33),(x+26,33),(x+33,26),(x+85,26),(x+92,33),(x+119,33)],2,navy,74)
        t.inlet(x+13,135,28,16,3)
        t.inlet(x+86,135,28,16,3)
        t.panel(x+47,132,31,24,silver,3)
        t.label(x+53,141,navy)
        t.rect(x+3,158,119,26,coal,76)
        t.lamp(x+12,166,101,6,amber if i==variant else ice)
        for d in [x+47,x+77]:
            t.rect(d,159,3,20,iron,118,0)
    t.finish()

for i,name in enumerate(['belt','track']):
    t=Tile(name,i*512,192,512,192,iron)
    for j in range(4):
        x=5+125*j
        tone=[ivory,mist,snow,ivory][j] if not i else [iron,navy,iron,navy][j]
        t.panel(x,-6,125,204,tone,7)
        t.rect(x+3,17,120,17,orange if not i else silver,141)
        t.rect(x+3,38,120,3,bronze,141)
        t.seam((x+2,54),(x+76,54),(x+93,71),(x+123,71))
        t.seam((x+3,146),(x+39,146),(x+47,138),(x+122,138))
        t.bevel(x+9,73,107,55,7,navy,82)
        if (j+i)%2:
            t.inlet(x+13,77,99,47,8)
        else:
            t.windows(x+12,78,101,42,17,4,i)
        t.lamp(x+10,165,104,5,teal if i else amber)
        t.label(x+91,151,ivory if i else iron)
    t.finish()

for i,name in enumerate(['rim','slats']):
    t=Tile(name,512*i,384,512,96,navy)
    for j in range(6):
        x=4+j*84
        t.panel(x,-4,84,104,ivory if not i else silver,5)
        if i:
            t.inlet(x+7,16,70,48,8)
            t.windows(x+8,69,68,13,9)
        else:
            t.seam((x+2,64),(x+18,64),(x+25,71),(x+61,71),(x+68,64),(x+81,64))
            t.inlet(x+8,18,15,35,6)
            t.rect(x+57,19,15,35,iron,97)
            t.rect(x+59,20,11,33,navy,80)
            t.rect(x+28,23,22,5,orange,143)
            t.label(x+30,36,iron)
            t.lamp(x+31,76,19,4,amber if j==4 else white)
    t.finish()

for i,name in enumerate(['approach','seal']):
    t=Tile(name,i*512,480,512,64,coal)
    t.rect(0,7,512,49,iron,111)
    t.rect(0,10,512,43,black,49)
    for j in range(8):
        x=4+j*63
        if i:
            t.inlet(x+4,15,55,23,4)
            t.lamp(x+4,44,56,5,ice)
        else:
            t.bevel(x+1,12,61,38,5,navy,97)
            t.bevel(x+4,15,55,31,3,black,52)
            t.lamp(x+9,25,45,10,amber if j in [0,7] else ice)
            t.rect(x+12,18,39,2,silver,114)
            t.rect(x+12,40,39,1,iron,110)
            t.fasten(x+3,15,54,29)
    t.finish()

for i,name in enumerate(['deck','exchanger']):
    t=Tile(name,i*512,544,512,128,iron)
    for j in range(3):
        x=4+168*j
        t.panel(x,-6,168,139,[mist,'#d89752',ivory][j] if not i else iron)
        t.rect(x+3,15,163,9,gold if not i else orange,128)
        t.rect(x+3,30,163,2,bronze,127)
        t.bevel(x+5,35,157,55,7,navy,80)
        if i:
            for n in range(3):
                t.inlet(x+12+n*49,41,45,42,7)
        else:
            t.windows(x+11,41,145,36,22,3)
            t.lamp(x+12,82,49,3,ice if j else amber)
        t.seam((x+4,95),(x+33,95),(x+45,108),(x+94,108),(x+107,95),(x+164,95))
        t.label(x+115,103,snow if i else iron)
    t.finish()

# The brow is a recessed observation deck. Its windows use the same
# storey height and sun visors as the two outboard control rooms.
for i,name in enumerate(['watch','operations']):
    t=Tile(name,i*512,672,512,96,navy)
    for j in range(6):
        x=4+84*j
        t.panel(x,0,84,96,([ivory,mist,silver][min(j,5-j)] if not i else iron))
        t.rect(x+2,9,80,6,orange if i else gold,127)
        t.seam((x+11,72),(x+28,72),(x+34,79),(x+51,79),(x+57,72),(x+73,72))
        t.fasten(x+6,18,70,49)
    for x in [12,435]:
        t.inlet(x,24,65,38,6)
        t.lamp(x+10,67,12,3,amber)
        t.lamp(x+43,67,12,3,amber)
    t.bevel(85,19,342,48,9,iron,70)
    t.bevel(88,21,336,43,7,black,39)
    for j in range(4):
        x=95+82*j
        t.windows(x,26,76,30,12,3)
        t.rect(x+2,58,72,2,iron,84)
        for v in (0,64):
            t.lamp(x+v+1,61,9,2,ice if not i else amber)
        if j<3:
            t.rect(x+77,22,5,41,navy,108)
            t.rect(x+78,24,3,36,silver,124)
    t.finish()

for i,name in enumerate(['roof','rib']):
    t=Tile(name,i*512,768,512,192,iron)
    for j,span in enumerate([0,190,357]):
        w=[190,167,155][j]
        t.panel(span,-4,w,201,[mist,ivory,silver][j] if not i else [iron,mist,navy][j],6)
        t.rect(span+3,14,w-6,7,navy,119)
        t.rect(span+3,25,w-6,25,orange if i else silver,124)
        t.rect(span+3,54,w-6,2,bronze,131)
        t.seam((span+1,99),(span+28,99),(span+43,84),(span+w-35,84),(span+w-22,97),(span+w-3,97))
        t.seam((span+43,84),(span+43,58))
        t.inlet(span+14,117,w-63,38,6)
        t.lamp(span+w-35,124,13,27,amber if not j else ice)
        t.rect(span+3,171,w-6,6,iron,121)
        t.label(span+61,67,navy)
    t.finish()

for i,name in enumerate(['visor','edge']):
    t=Tile(name,i*512,960,512,64,coal)
    for j in range(6):
        x=4+j*84
        if not i:
            t.bevel(x+2,8,80,47,5,iron,135)
            t.windows(x+4,12,76,30,9,2,True)
            t.lamp(x+6,47,66,2,teal if j%3 else amber)
        else:
            t.panel(x,-4,84,72,ivory if j!=3 else mist)
            t.rect(x+3,16,78,5,silver,132)
            t.seam((x+9,28),(x+20,39),(x+61,39),(x+72,28))
            t.fasten(x+7,9,66,43)
    t.finish()

for i,name in enumerate(['atrium','stern']):
    t=Tile(name,1024+i*512,0,512,256,iron)
    t.panel(0,-5,512,266,ivory if not i else iron)
    for j in range(4):
        x=4+j*126
        t.seam((x,0),(x,74),(x+23,97),(x+23,156),(x,179),(x,255))
        t.rect(x+13,28,102,7,gold,140)
        t.fasten(x+16,16,97,29)
        t.inlet(x+26,53,75,30,5)
        t.rect(x+8,211,112,18,navy,93)
        t.lamp(x+16,217,94,4,teal if j%2 else amber)
        t.fasten(x+16,237,98,0)
    t.bevel(14,92,483,111,20,navy,79)
    t.bevel(19,95,473,102,18,black,46)
    for j in range(3):
        x=31+151*j
        if i:
            t.inlet(x,109,145,56,8)
        else:
            t.windows(x,109,145,56,21,4,True)
        t.windows(x,172,145,14,27)
    t.finish()

for i,name in enumerate(['plate','shield']):
    t=Tile(name,1024+i*512,256,512,256,silver)
    t.panel(0,0,512,256,ivory if not i else '#345573',6)
    for x in (48,266,472):
        t.seam((x,0),(x,43),(x-20,63),(x-20,135),(x+7,162),(x+7,255))
        t.fasten(x-12,16,21,14)
        t.fasten(x-3,222,20,17)
    for j,x in enumerate([55,273]):
        t.seam((x,162),(x+217,162))
        t.seam((x-12,48),(x+207,48))
        t.fasten(x+9,55,150,94)
        t.panel(x+16,74,117,62,mist if not i else navy)
        t.rect(x+23,89,54,9,iron,133)
        t.label(x+24,104,navy if not i else ivory)
        t.inlet(x+99,83,25,42,8)
        t.inlet(x+144,78,31,54,10)
        t.rect(x+11,180,186,9,silver,119)
        for u in [16,152]:
            t.label(x+u,201,iron if not i else mist)
    if i:
        t.poly([(115,0),(191,0),(322,256),(246,256)],orange,139)
        t.poly([(199,0),(210,0),(341,256),(330,256)],ivory,139)
        t.lamp(303,174,151,6,ice)
    t.finish()

for i,name in enumerate(['port','drive','sink','cassette']):
    t=Tile(name,1024+i*256,512,256,256,iron)
    if i<2:
        for r,c,z in [(128,black,41),(121,silver,131),(116,navy,109),(106,coal,57),
                      (98,iron,113),(94,black,43),(77,iron,101),(70,navy,97)]:
            t.disk(128,128,r,c,z)
        for j in range(48):
            a=j*math.pi/24
            point=lambda r:(128+math.cos(a)*r,128+math.sin(a)*r)
            t.line([point(83),point(112)],5,mist if j%4==0 else iron,148)
            t.line([point(73),point(92)],2,silver,153,teal if i else None)
        t.disk(128,128,67,iron,98,ice if i else '#263744')
        t.disk(128,128,54,black,43,navy if i else black)
        t.disk(128,128,49,navy,105,teal if i else coal)
        t.disk(128,128,36,silver,95,white if i else '#263744')
    elif i==2:
        t.panel(0,0,256,256,iron)
        for j in range(4):
            t.inlet(16,15+j*54,224,47,7)
        t.rect(8,232,231,11,orange,128)
        t.lamp(86,234,84,6,amber)
    else:
        t.panel(0,0,256,256,ivory)
        t.panel(24,20,208,214,mist,21)
        t.seam((0,191),(24,191),(58,225),(196,225),(231,191),(256,191))
        t.inlet(52,43,152,68,11)
        t.bevel(50,129,156,58,7,iron,112)
        t.rect(72,140,110,8,orange,124)
        t.label(74,158)
        t.fasten(61,139,131,36)
    t.finish()

for i,name in enumerate(['gallery','chute']):
    t=Tile(name,1024+i*128,768,128,256,coal)
    t.bevel(8,6,112,244,8,iron,124)
    t.bevel(13,10,102,236,8,black,42)
    for j in range(5):
        y=17+j*44
        if i:
            t.inlet(18,y,92,32,6)
        else:
            t.windows(19,y,90,29,12,3,j%3!=0)
        t.rect(17,y+34,96,5,bronze if i else iron,118)
        t.lamp(39,y+35,46,2,amber if j%3==0 else ice)
    t.finish()

t=Tile('hub',1280,768,256,256,iron)
t.panel(1,1,254,254,ivory)
for x,y in [(13,18),(13,207),(194,18),(194,207)]:
    t.inlet(x,y,48,31,5)
for r,c,z in [(106,navy,85),(101,iron,96),(91,silver,134),(74,coal,49),(63,iron,87),(58,ivory,137)]:
    t.disk(128,128,r,c,z)
for j in range(18):
    a=j*math.pi/9
    t.disk(128+82*math.cos(a),128+82*math.sin(a),4,navy,66)
    t.disk(128+82*math.cos(a),128+82*math.sin(a),2,iron,120)
t.stripe(91,109,64,36,6,orange)
t.finish()

t=Tile('beam',1536,768,512,192,navy)
for j in range(4):
    x=4+126*j
    t.panel(x,-6,126,204,iron)
    t.bevel(x+10,16,106,160,9,navy,81)
    t.seam((x+21,166),(x+104,83),(x+104,28))
    t.inlet(x+19,28,72,36,6)
    t.lamp(x+61,148,44,6,amber if j%3==1 else teal)
t.finish()
for i,(name,color) in enumerate([('blue',ice),('red',heat),('green','#49d895'),('slate',0),('snow',0)]):
    t=Tile(name,1536+48*i,960,48,64,coal if color else (snow if name=='snow' else navy))
    t.rect(0,0,48,64,None,None,color)
    t.finish()

# A three-lamp lane key on one continuous dark sill. Both colours share
# the same rail spacing, so an approach from either side is unambiguous.
for i,name in enumerate(['guide','axis']):
    t=Tile(name,1776,960+i*32,272,32,navy)
    t.rect(0,7,272,18,black,53)
    for x in (8,151):
        t.lamp(x,14,113,4,teal)
    for x in (125,133,141):
        t.lamp(x,8,6,16,amber if not i else '#49d895')
    t.finish()

# Height-driven contact shadows, erosion of enamel edges, a few paint
# chips, then shallow tangent normals. Lamps stay crisp through mipmapping.
noise=np.random.default_rng(8407)
a=np.asarray(pigment,dtype=np.float32)
h=np.asarray(height,dtype=np.float32)
local=np.asarray(height.filter(ImageFilter.GaussianBlur(2)),dtype=np.float32)
broad=np.asarray(height.filter(ImageFilter.GaussianBlur(8)),dtype=np.float32)
chips=noise.random(h.shape,dtype=np.float32)
g=noise.standard_normal(h.shape,dtype=np.float32)
ao=1-np.clip((local-h)*.0095+(broad-h)*.0023,-.22,.65)
fine=noise.standard_normal((128,256),dtype=np.float32)
grain=np.array(Image.fromarray(fine).resize(height.size,Image.Resampling.BILINEAR))
a*=((.982+grain*.019+g*.021)*ao)[:,:,None]
scuffs=(chips<.08)&(h-local>13)
a[scuffs]=(121,129,131)
h[scuffs]-=18
worn=Image.fromarray(np.clip(a,0,255).astype('uint8'))
worn.save(out/'hull-coat.jpg',quality=87,subsampling=0,optimize=True)
height=Image.fromarray(np.clip(h+g*.85,0,255).astype('uint8'))
dy,dx=np.gradient(np.array(height.filter(ImageFilter.GaussianBlur(.78)),dtype=np.float32))
normal=np.stack([-dx,-dy,np.full_like(dx,48)],axis=2)
normal*=127/np.linalg.norm(normal,axis=2)[:,:,None]
# Full resolution for the enamel profile, half width and height for light
# and shallow relief. Average light in linear space to keep the thin glow
# strips and individual windows from getting lost in the mip chain.
size=(pigment.width//2,pigment.height//2)
relief=Image.fromarray((normal+128).astype('uint8')).resize(size,Image.Resampling.LANCZOS)
relief.save(out/'hull-normal.jpg',quality=86,subsampling=0,optimize=True)
light=np.asarray(radiance,dtype=np.float32)**2.2
light=light.reshape(size[1],2,size[0],2,3).mean(axis=(1,3))**(1/2.2)
emission=Image.fromarray(np.rint(light).astype('uint8')).quantize(colors=192,dither=Image.Dither.NONE)
emission.save(out/'hull-light.png',optimize=True)
lines=['// Generated by tools/hangars/hull-paint.py. Pixel coordinates with four-pixel gutters.',
       'export const hullSize=['+str(pigment.width)+','+str(pigment.height)+']',
       'export const hullTiles={']
for name,rect in tiles.items():
    lines.append('  '+name+':'+json.dumps(rect,separators=(',',':'))+',')
layout.write_text('\n'.join(lines+['}','']))
