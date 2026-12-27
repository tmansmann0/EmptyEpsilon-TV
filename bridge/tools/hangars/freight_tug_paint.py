"""Paint the tug's shared metre-scale atlas. Requires Pillow and NumPy.
Output is transient. Both the Blender scene and game file embed all four maps.
"""
from math import sin,cos,pi
from pathlib import Path
import json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

folder=Path(sys.argv[1])
folder.mkdir(parents=True,exist_ok=True)
size=1024
regions={}
base=Image.new('RGB',(size,size),'#65707b')
glow=Image.new('RGB',(size,size))
relief=Image.new('L',(size,size),127)
rough=Image.new('L',(size,size),135)
metal=Image.new('L',(size,size),48)
grime=Image.new('L',(size,size))
a,e,b,r,m,d=map(ImageDraw.Draw,(base,glow,relief,rough,metal,grime))


def patch(name,x,y,w,h,c,gloss=136,bare=42,edge=5):
    box=x,y,x+w-1,y+h-1
    regions[name]=[x+edge,y+edge,x+w-edge,y+h-edge]
    a.rectangle(box,c)
    r.rectangle(box,gloss)
    m.rectangle(box,bare)


def seam(points,width=2):
    d.line(points,162,width+5)
    a.line([(x+1,y+2) for x,y in points],'#dce3d5',width)
    a.line(points,'#262e37',width)
    b.line(points,72,width)


def chamfer(x,y,w,h,k,color,height=133):
    p=[(x+k,y),(x+w-k,y),(x+w,y+k),(x+w,y+h-k),
       (x+w-k,y+h),(x+k,y+h),(x,y+h-k),(x,y+k)]
    a.polygon(p,color)
    b.polygon(p,height)
    seam(p+[p[0]])


def stud(x,y,k=3):
    a.ellipse((x-k-1,y-k,x+k,y+k+1),'#d8d7ca')
    a.ellipse((x-k,y-k,x+k,y+k),'#1c2229')
    b.ellipse((x-k,y-k,x+k,y+k),79)
    a.line([(x-k+1,y+1),(x+k-1,y-1)],'#878b8d')


def vents(x,y,n,w,delta):
    for i in range(n):
        v=y+i*delta
        a.rounded_rectangle((x,v,x+w,v+5),2,'#1d2830')
        a.line([(x+2,v),(x+w-2,v)],'#83a2a6')
        b.rectangle((x,v,x+w,v+5),69)
        d.line([(x,v+5),(x+w,v+5)],77,5)


def beacon(x,y,w,h,c):
    rect=x,y,x+w,y+h
    a.rounded_rectangle(rect,2,c)
    e.rounded_rectangle(rect,2,c)
    b.rounded_rectangle(rect,2,153)

# The only marking on the case is an embossed power symbol. No lettering.
patch('bolt',0,0,280,240,'#38414d')
chamfer(9,8,262,224,28,'#68717b')
chamfer(16,15,248,210,23,'#111c27',96)
for x in (37,243):
    for y in (39,201):stud(x,y,5)
for x in (36,230):
    for j in range(4):
        a.rectangle((x,82+j*20,x+11,92+j*20),'#576168')
arrow=[(135,32),(194,32),(150,102),(192,102),(97,211),(123,131),(85,131)]
a.polygon(arrow,'#ffba31')
e.polygon(arrow,'#673909')
b.polygon(arrow,159)
a.line(arrow+[arrow[0]],'#ffea97',3)
patch('lid',280,0,408,240,'#e2a21d')
chamfer(294,16,380,208,21,'#eeb826')
chamfer(314,38,341,167,14,'#3e4753')
chamfer(333,53,301,139,9,'#172531')
for i in range(12):
    x=346+24*i
    a.rounded_rectangle((x,62,x+12,151),4,'#647786')
    b.rounded_rectangle((x,62,x+12,151),4,155)
    a.line([(x+2,63),(x+2,148)],'#8198a6',2)
    beacon(x,164,12,10,'#67f7be' if i<10 else '#627284')
for x in (308,660):
    for y in (32,208):stud(x,y)
patch('panel',688,0,336,240,'#f1b332')
chamfer(709,21,291,196,16,'#ecaa1e')
chamfer(721,38,266,165,22,'#ffbc32')
for x in (740,968):
    for y in (59,177):stud(x,y)
for x in (752,923):vents(x,87,6,31,11)
seam([(847,45),(847,77),(820,105),(820,150),(836,166),(836,204)],1)
patch('body',0,240,416,224,'#14a79c',101)
chamfer(24,258,368,193,31,'#15978e')
chamfer(48,277,321,148,23,'#19aca0')
for x in (57,302):
    for y in (300,403):stud(x+27,y)
    vents(x+8,317,5,39,12)
seam([(143,245),(143,276),(172,305),(239,305),(272,274),(272,242)],2)
seam([(141,462),(141,393),(165,367),(249,367),(275,393),(275,462)],2)
patch('ceramic',416,240,336,224,'#ede4cd',107)
chamfer(431,256,304,191,27,'#e6decd')
for x in (457,711):
    for y in (280,420):stud(x,y)
seam([(431,307),(472,307),(504,279),(664,279),(695,307),(735,307)],1)
for i in range(5):vents(552,323+i*11,1,63,11)
patch('cell',752,240,272,224,'#364253',103,139)
chamfer(769,255,238,194,22,'#818e9a')
chamfer(779,265,218,174,17,'#263342')
for j in range(8):
    x=791+j*25
    beacon(x,293,14,78,'#69f1c4' if j<6 else '#e69832')
    a.rectangle((x,386,x+15,413),'#687887')
patch('tread',0,464,1024,120,'#2c323b',206,5)
for i in range(32):
    x=5+i*31.66
    for side in (-1,1):
        y=524
        p=[(x,y+side*48),(x+18,y+side*48),(x+27,y+side*18),
           (x+26,y+side*4),(x+11,y+side*4)]
        a.polygon(p,'#454951')
        b.polygon(p,172)
        d.line(p,109,4)
        a.line([(x+8,y+side*44),(x+17,y+side*15)],'#6b6e72')
for y in (473,574):
    a.line([(0,y),(1024,y)],'#181c22',3)
    b.line([(0,y),(1024,y)],78,3)
patch('drum',0,584,240,312,'#adbbc5',88,196)
for k in range(9):
    u=9+25*k
    a.rectangle((u,589,u+2,888),'#607385')
    b.rectangle((u,589,u+2,888),105)
for k in [609,629,652,796,839,861]:
    a.rectangle((0,k,239,k+8),'#3c4754')
    b.rectangle((0,k,239,k+8),145)
    a.line([(0,k),(239,k)],'#d1d4d3',2)
for k in [667,779]:
    a.rectangle((0,k,239,k+6),'#d29239')
patch('track',240,584,448,156,'#32414e',114,134)
chamfer(247,595,430,136,12,'#414e5c')
for i in range(13):
    x=262+i*31
    a.rounded_rectangle((x,610,x+22,720),4,'#17212c')
    b.rounded_rectangle((x,610,x+22,720),4,78)
    for off in (612,716):stud(x+11,off,2)
patch('edge',240,740,448,156,'#ef9a24')
for j in range(6):
    u=297+70*j
    a.polygon([(u,757),(u+33,757),(u-14,881),(u-47,881)],'#253345')
patch('shield',688,584,336,156,'#28615d')
chamfer(694,594,321,136,25,'#119992')
for x in (720,976):
    for y in (622,703):stud(x,y)
for i in range(4):vents(767+i*45,635,5,34,11)
patch('rub',688,740,336,156,'#192734',139,9)
for j in range(4):
    x=711+j*78
    a.rounded_rectangle((x,767,x+56,869),7,'#384652')
    b.rounded_rectangle((x,767,x+56,869),7,162)
    a.line([(x+6,773),(x+6,858)],'#626872',3)

swatches={'ink':'#16202c','seal':'#232b32','blue':'#34455a','steel':'#687688',
          'alloy':'#bcc9ca','chrome':'#d3d8dd','black':'#0b111a','tire':'#262932',
          'teal':'#20a99f','lagoon':'#0e796e','cream':'#e8dfc9','white':'#f9efd9',
          'amber':'#ffb92e','brass':'#b97437','orange':'#d8631b','warm':'#ffe887',
          'mint':'#77ffca','lamp':'#dcf3ff','red':'#ff5143','warning':'#ffa331',
          'gold':'#e8a53b','blueLED':'#6de2f8','glass':'#21384a','graphite':'#435064',
          'belt':'#313a47','chrome2':'#96acb4','shale':'#576571','deep':'#1a5863',
          'silver':'#929799','cool':'#c7d8dc','copper':'#cc8952','laser':'#9cfff1'}
for i,(key,c) in enumerate(swatches.items()):
    x,y=64*(i%16),896+64*(i//16)
    metallic=key in ('chrome','alloy','steel','silver','brass','copper','chrome2')
    patch(key,x,y,64,64,c,78 if metallic else 45 if key=='glass' else 141,196 if metallic else 48,10)
    if key in ('laser','blueLED','warm','mint','lamp','red','warning'):e.rectangle((x,y,x+63,y+63),c)

regions['track']=(425,588,672,733)
patch('rim',251,585,151,151,'#262e39')
for radius,color in [(68,'#293647'),(62,'#9cabb5'),(53,'#253349'),(34,'#0d776e'),(22,'#e99720')]:
    a.ellipse((326-radius,660-radius,326+radius,660+radius),color)
    b.ellipse((326-radius,660-radius,326+radius,660+radius),162 if radius in (62,34) else 127)
for j in range(6):
    t=j*pi/3
    x,y=326+46*cos(t),660+46*sin(t)
    a.ellipse((x-4,y-4,x+4,y+4),'#c3cbd2')
    b.ellipse((x-4,y-4,x+4,y+4),164)
rng=np.random.default_rng(5930)
def noise(side):
    low=Image.fromarray(rng.integers(0,256,(side,side),np.uint8))
    return np.asarray(low.resize((size,size),Image.Resampling.BICUBIC),np.float32)/255-.5
dirt=np.asarray(grime.filter(ImageFilter.GaussianBlur(3)),np.float32)/255
aging=noise(48)*.13+noise(236)*.13+noise(1024)*.233
worn=(aging>.119)&(dirt>.047)
color=np.asarray(base,np.float32)*(1+aging[:,:,None]*.43-dirt[:,:,None]*.783)
color[worn]=[133,130,116]
Image.fromarray(np.uint8(color.clip(0,255))).save(folder/'Shunter_paint.jpg',quality=91,optimize=True)
h=np.asarray(relief.filter(ImageFilter.GaussianBlur(.795)),np.float32)+aging*14
h[worn]-=12
dy,dx=np.gradient(h)
normal=np.dstack((-dx,dy,np.full_like(dy,40)))
normal/=np.linalg.norm(normal,axis=2)[:,:,None]
Image.fromarray(np.uint8((normal+1)*127.5)).save(folder/'Shunter_normal.jpg',quality=91,optimize=True,subsampling=0)
glow.resize((512,512),Image.Resampling.LANCZOS).save(folder/'Shunter_glow.png',optimize=True)
Image.merge('RGB',(Image.new('L',base.size,255),rough,metal)).resize((512,512),Image.Resampling.LANCZOS).save(folder/'Shunter_orm.png',optimize=True)
(folder/'regions.json').write_text(json.dumps(regions))

# Distance model. Reuse the same UV chart, painting fixed wheel rims,
# armature and visor onto unused islands. Compress to two half-size maps
# so the many vehicles on a distant straight require no normal or ORM read.
patch('rim',0,584,240,240,'#191e28')
for radius,color in [(108,'#303947'),(93,'#9cabb5'),(82,'#263348'),(51,'#0d776e'),
                     (41,'#e99720'),(34,'#ffbb35')]:
    a.ellipse((120-radius,704-radius,120+radius,704+radius),color)
for j in range(6):
    t=j*pi/3
    stud(120+67*cos(t),704+67*sin(t),8)
patch('screen',688,740,336,156,'#0d1725')
for x in (786,925):
    y=818
    for rad,col in [(66,'#3b505f'),(58,'#162c39'),(52,'#74dbd8'),(43,'#c1fff1'),(23,'#0f2134')]:
        a.ellipse((x-rad,y-rad,x+rad,y+rad),col)
    a.ellipse((x-12,y-24,x+3,y-9),'#fffafa')
    e.ellipse((x-51,y-51,x+51,y+51),'#57c7b1')
    e.ellipse((x-22,y-22,x+22,y+22),'#000000')
patch('transport',240,584,448,312,'#152333')
for j in range(9):
    x=258+j*47
    for i in range(40):
        k=sin((i+1)*pi/41)**.58
        steel=int(42+116*k+55*cos((i-8)*.089)**14)
        a.line([(x+i,620),(x+i,858)],(steel,steel+15,steel+29))
    for y in (628,644,832,849):
        a.rectangle((x,y,x+39,y+6),'#344057')
    for y in (673,806):
        a.rectangle((x,y,x+39,y+4),'#d29531')
for y in (598,865):
    chamfer(254,y,415,16,5,'#738694')
    for x in (262,652):beacon(x,y+2,9,11,'#ffcc55')
baked=np.asarray(base,np.float32)*(1+aging[:,:,None]*.34-dirt[:,:,None]*.54)
Image.fromarray(np.uint8(baked.clip(0,255))).resize((512,512),Image.Resampling.LANCZOS).save(folder/'Shunter_far.jpg',quality=92,optimize=True)
glow.resize((256,256),Image.Resampling.LANCZOS).save(folder/'Shunter_lamps.png',optimize=True)
(folder/'far.json').write_text(json.dumps(regions))
