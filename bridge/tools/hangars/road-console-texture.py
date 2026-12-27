"""Paint the two shoulder stations and their shared hardware, in texels.
Run with Pillow + NumPy. The display map is in metres, using the dimensions
and sign convention from landing() in the incident's local road frame.
"""
from pathlib import Path
from math import sin, cos, radians
from functools import lru_cache
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import sys
import numpy as np

OUT=Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
size=(1536,1024)
rng=np.random.default_rng(6044)
base=Image.new('RGB',size,'#142331')
lamp=Image.new('RGB',size)
height=Image.new('L',size,122)
rough=Image.new('RGB',size,(0,164,82))
# Dimensions are for the entire face, including the lip which is hidden
# by the physical gasket. Inset UVs on every chart avoid mip bleeding.
swatches=[
    ('#32648a',151,90),('#142d41',169,94),('#e0d5bc',152,69),
    ('#121c24',197,32),('#506375',142,148),('#a7b6b9',115,183),
    ('#cd5b24',139,66),('#f5b343',121,30),('#78e6dc',88,38),
    ('#843623',140,83),('#795940',138,161),('#273945',184,66),
]
for i,(c,g,b) in enumerate(swatches):
    box=(128*i,896,128*i+127,1023)
    base.paste(c,(box[0],896,box[2]+1,1024))
    ImageDraw.Draw(rough).rectangle(box,(0,g,b))
    if i in (7,8):ImageDraw.Draw(lamp).rectangle(box,'#ab591a' if i==7 else '#459d99')

@lru_cache(None)
def face(size,style='mono'):
    files={'sans':'Supplemental/Arial Bold.ttf','narrow':'Supplemental/Arial Narrow Bold.ttf','mono':'Menlo.ttc'}
    try:return ImageFont.truetype('/System/Library/Fonts/'+files[style],size,index=int(style=='mono'))
    except OSError:
        return ImageFont.truetype('DejaVuSansMono-Bold.ttf' if style=='mono' else 'DejaVuSans-Bold.ttf',size)

class Chart:
    def __init__(self,frame,paint='#16222f',gloss=(0,154,58)):
        self.box=frame
        x,y,r,b=frame
        self.w,self.h=r-x,b-y
        self.layers=[Image.new(mode,(self.w,self.h),value) for mode,value in
                     [('RGB',paint),('RGB','black'),('L',115),('RGB',gloss)]]
        self.d,self.e,self.n,self.m=[ImageDraw.Draw(i) for i in self.layers]
    def save(self):
        for src,dest in zip(self.layers,(base,lamp,height,rough)):dest.paste(src,self.box)
    def label(self,pos,label,s,c,style='mono',anchor='lm',light=None):
        self.d.text(pos,label,font=face(s,style),fill=c,anchor=anchor)
        if light:self.e.text(pos,label,font=face(s,style),fill=light,anchor=anchor)
    def trim(self,box,r,c,h,hi='#81919a',lo='#071621',gloss=None):
        a,b,x,y=box
        self.d.rounded_rectangle((a-2,b-2,x+2,y+3),r+1,lo)
        self.d.rounded_rectangle((a,b,x,y),r,hi)
        self.d.rounded_rectangle((a+1,b+2,x-1,y),r,c)
        self.n.rounded_rectangle(box,r,h)
        if gloss:self.m.rounded_rectangle(box,r,gloss)
    def bolt(self,x,y,r=5):
        for a,c,h in [(r+2,'#081625',72),(r,'#aeb9bc',168),(r-1,'#73808a',173)]:
            self.d.ellipse((x-a,y-a,x+a,y+a),c);self.n.ellipse((x-a,y-a,x+a,y+a),h)
        self.d.line((x-2,y+2,x+2,y-2),'#182332',2)
    def led(self,box,orange=False,dim=False):
        c,l=('#ffca67','#f69624') if orange else ('#b3ffff','#5addd1')
        self.trim(box,3,'#674b3e' if dim else c,143,gloss=(0,67,49))
        if not dim:self.e.rounded_rectangle(box,2,l)
    def key(self,x,y,w,h,c,s=None,tint='#e0dccf',emission=None,size=13):
        self.trim((x,y,x+w,y+h),3,c,174,gloss=(0,161,31))
        self.d.line((x+1,y+h-2,x+w-1,y+h-2),'#13212b',2)
        if s:self.label((x+w//2,y+h//2+1),s,size,tint,'sans','mm',emission)

def display(arc):
    chart=Chart((arc*768,0,(arc+1)*768,288),'#04121c',(0,62,81))
    d=chart.d
    cold='#83f4e4';warm='#ffd184';paper='#dbfcf4'
    ink,grid,deep=(warm,'#453027','#201d1c') if arc else (cold,'#10424c','#092632')
    d.rectangle((0,0,767,287),deep)
    for x in range(16,755,23):d.line((x,57,x,241),grid,1)
    for y in range(57,244,23):d.line((16,y,752,y),grid,1)
    d.line((17,51,751,51),ink,2)
    d.line((17,241,751,241),ink,2)
    d.rectangle((18,14,85,43),ink)
    chart.label((51,30),'S2' if arc else 'D1',24,deep,'mono','mm')
    chart.label((102,30),'FREIGHT   /   PROFILE SCAN' if arc else 'ROADSIDE   /   SERVICE PLAN',28,paper)
    for j in range(5):d.rectangle((673+16*j,36-j*4,683+16*j,40),ink)
    d.line((472,64,472,229),ink,1)
    if not arc:
        # +Z is away from the viewer, so local positive X is screen left.
        def p(x,z):return (round(244-32*x),round(303-30*z))
        def line(a,b,col=ink,l=2):d.line((*p(*a),*p(*b)),col,l)
        for x in (-5.825,5.825):line((x,2.76),(x,7.82))
        for z in (2.76,7.82):line((-5.825,z),(5.825,z))
        for side in (-1,1):
            x=side*4.55
            d.rectangle((*p(x+.714,7.28),*p(x-.714,6.30)),ink if side>0 else warm)
            for i in range(5):
                xx=side*(3.805+i*.284)
                line((xx,3.09),(xx+side*.211,3.8),warm,3)
            line((x+.84,5.23),(x-.84,5.23))
            line((2.32*side,2.76),(2.32*side,5.64))
            line((2.32*side,5.64),(1.91*side,6.05))
        for k in range(5):
            y=125+k*16
            d.line((211,y+8,244,y,277,y+8),ink,3)
        d.ellipse((381,89,398,106),outline=warm,width=3)
        d.line((397,93,420,78,451,78),warm,2)
        chart.label((492,84),'APRON',21,cold)
        chart.label((492,120),'11.65 m',37,paper)
        chart.label((492,166),'DEPTH',19,cold)
        chart.label((492,199),'5.06 m',32,paper)
    else:
        # The hauler's rails, elevated cab, folded forks and twin wheelsets.
        truck=[(55,163),(74,160),(74,95),(269,95),(271,149),(297,149),
              (297,103),(317,86),(377,86),(406,114),(406,149),(422,149),
              (422,178),(56,178),(55,163)]
        d.polygon(truck,fill=deep);d.line(truck,ink,3)
        d.line((311,122,311,105,324,97,373,97,395,122,312,122),ink,3)
        for x in (86,147,208):
            d.rectangle((x,107,x+48,150),outline=ink,width=2)
            d.line((x,150,x+48,108),grid,3)
        for x in [115,239,363]:
            for r in (20,8):d.ellipse((x-r,176-r,x+r,176+r),fill=deep,outline=paper,width=2)
        d.line((41,199,436,199),ink,2)
        d.line((194,70,194,224),cold,3)
        for x in range(46,439,16):d.line((x,206,x,217 if (x-46)%64==0 else 211),ink,2)
        chart.label((492,81),'PROFILE',20,ink)
        chart.label((492,121),'HAULER',35,paper)
        chart.label((492,165),'SCAN AXIS',19,ink)
        for i in range(17):
            x=496+14*i
            d.rectangle((x,189,x+7,212),ink if i<11 else grid)
    chart.label((26,263),'S2 / ALIGN TO MARKS' if arc else 'D1 / INSPECTION',19,ink)
    chart.label((742,263),'REFERENCE' if arc else 'TOP VIEW',19,paper,'mono','rm')
    chart.layers[1]=chart.layers[0].point(lambda n:round(n*.67))
    chart.layers[0]=chart.layers[0].point(lambda n:round(n*.69))
    for y in range(1,283,4):
        # Low contrast scan lines. Keep the diagram readable with anisotropy off.
        strip=chart.layers[1].crop((0,y,768,y+1)).point(lambda n:round(n*.78))
        chart.layers[1].paste(strip,(0,y))
    chart.save()

display(0)
display(1)
def keypad():
    a=Chart((0,288,900,540),'#414f59')
    a.trim((8,8,891,243),10,'#1a2633',75)
    for x in (19,876):
        for y in (23,226):a.bolt(x,y)
    a.label((43,28),'ROUTE    /    COMMS',15,'#b1c5c7')
    a.label((632,28),'INTERLOCK',15,'#b1c5c7')
    for i in range(7):a.led((342+31*i,18,359+31*i,30),i>4,i in (3,6))
    for j,row in enumerate(('1234567890','QWERTYUIOP','ASDFGHJKL+','ZXCVBNM,./')):
        for i,c in enumerate(row):
            a.key(38+54*i+5*j,49+45*j,47,38,'#416580' if not j else '#334653',c,'#ecf4e9',size=17)
    for j,s in enumerate(('LOCAL','RADIO','CALL','HOLD')):
        a.key(628,49+j*45,114,38,['#d8d0b5','#395b6a','#207472','#b56026'][j],s,
              '#182835' if j==0 else '#f3f2d9',size=16)
        a.key(751,49+j*45,95,38,'#526575' if j<3 else '#29424e',('I','II','III','RESET')[j],size=16)
        a.led((599,62+45*j,611,74+45*j),j,0<j<3)
    a.save()

keypad()
def dial(c,x,y,r):
    for i,col,h in [(0,'#101a24',71),(3,'#798a90',160),(5,'#212e39',163),
                    (10,'#101a24',88),(12,'#e8d5ac',103)]:
        box=(x-r+i,y-r+i,x+r-i,y+r-i)
        c.d.ellipse(box,col);c.n.ellipse(box,h)
    c.e.ellipse(box,'#422f13')
    for i in range(25):
        t=radians(145+i*10)
        def pt(k):return (x+k*cos(t),y+k*sin(t))
        c.d.line([pt(r-15),pt(r-(24 if not i%3 else 20))],
                 '#c04024' if i>19 else '#37434c',3 if not i%3 else 2)
    c.d.line((x-9,y+6,x+round(r*.45),y-round(r*.52)),'#c8402d',4)
    c.d.ellipse((x-7,y-7,x+7,y+7),'#202d36')
    c.label((x,y+r*.39),'V',17,'#35475a','sans','mm')

def pair(start):
    a=Chart((start,288,start+212,540),'#435965')
    a.trim((5,6,206,244),10,'#192934',97)
    if start==900:
        for i in range(3):
            for j in range(3):
                a.key(18+i*61,45+j*63,53,51,
                      ['#236067','#ca7134','#bec4b4'][i],str(1+j*3+i),
                      '#213040' if i==2 else '#def4ed',size=20)
        a.label((105,26),'SELECT',16,'#b8c9bf','mono','mm')
    else:
        # One physically raised guarded isolation knob in this recess.
        for r,col in [(79,'#465565'),(73,'#e7aa46'),(63,'#182633')]:
            a.d.ellipse((106-r,131-r,106+r,131+r),col)
        for i in range(6):
            t=radians(38+60*i)
            a.bolt(round(106+70*cos(t)),round(131+70*sin(t)),4)
        a.label((106,28),'ISOLATE',18,'#ffc260','mono','mm')
        a.led((57,219,88,230),True);a.led((126,219,157,230),False,True)
    a.save()
pair(900)
pair(1112)
a=Chart((1324,288,1536,540),'#324654')
a.trim((8,8,204,244),8,'#1c2c36',84)
for y in (22,230):
    for x in (22,189):a.bolt(x,y)
dial(a,106,102,77)
for i in range(4):a.led((39+36*i,201,63+36*i,213),i==3,i==2)
a.save()
a=Chart((0,540,536,896),'#111d27')
# Recess with fuse cartridge drawers, three ceramic sockets, power keys.
a.trim((12,12,523,343),16,'#25384a',129)
a.trim((32,28,355,209),8,'#0f1b25',91)
for j in range(3):
    y=36+j*57
    a.trim((38,y,348,y+49),5,'#506779',158)
    a.bolt(52,y+24)
    a.label((72,y+24),'K'+str(j+1),19,'#d2d8ce')
    a.trim((114,y+12,279,y+36),7,'#14232e',80)
    a.trim((124,y+16,270,y+21),2,'#819395',187)
    a.led((301,y+22,327,y+28),j==1,j==2)
for k in range(5):
    x=65+64*k
    for r,col,h in [(28,'#071220',80),(23,'#8c9691',165),(20,'#13232d',91)]:
        a.d.ellipse((x-r,268-r,x+r,268+r),col)
        a.n.ellipse((x-r,268-r,x+r,268+r),h)
    for i in range(3):
        t=radians(i*120+30)
        a.bolt(x+round(10*cos(t)),268+round(10*sin(t)),3)
    a.label((x,313),'P'+str(k+1),14,'#c4ccbf','mono','mm')
a.trim((376,31,501,317),7,'#162630',82)
for j in range(14):
    y=42+12*j
    a.trim((388,y,488,y+6),2,'#0a151d',56)
a.d.polygon([(436,225),(396,294),(475,294)],'#edaf49')
a.d.polygon([(440,239),(421,266),(435,266),(428,288),(452,257),(437,257)],'#16232c')
a.save()

b=Chart((536,540,850,896),'#2e5570')
b.trim((10,9,306,345),18,'#304e65',128)
for x in (27,285):
    for y in (25,329):b.bolt(x,y)
b.trim((38,47,277,223),10,'#16232d',88)
for j in range(9):
    y=58+17*j
    b.trim((50,y,265,y+9),3,'#0b171e',50,'#76818b')
for x in range(53,153,5):
    if rng.random()>.33:b.d.line((x,257,x,278),'#bfcecf',2)
b.label((55,300),'MAINT / 24 V',15,'#bed0d1')
b.d.polygon([(170,248),(209,248),(180,293),(141,293)],'#d67a35')
b.d.polygon([(217,248),(256,248),(227,293),(188,293)],'#f1dfbc')
b.save()

b=Chart((850,540,1130,896),'#305e7a')
b.trim((13,12,267,341),16,'#2f5671',128)
b.trim((45,38,235,265),9,'#213747',91)
for x in (28,250):
    for y in (28,321):b.bolt(x,y)
b.d.ellipse((74,68,206,200),outline='#ddd7b9',width=5)
b.d.polygon([(140,79),(180,171),(140,144),(100,171)],'#ddd7b9')
b.d.polygon([(140,105),(149,135),(140,129),(131,135)],'#c9602c')
b.label((140,230),'SERVICE',25,'#ddd7b9','narrow','mm')
for x in (54,105,156):b.led((x,294,x+39,302),True)
b.save()
for i,x in enumerate((1130,1333)):
    b=Chart((x,540,x+203,896),'#263844')
    b.trim((7,7,195,348),12,'#13232e',109)
    for xx in (22,180):
        for yy in (22,332):b.bolt(xx,yy)
    for j in range(2):
        if j==0 and i:
            dial(b,101,108,78)
        else:
            for k in range(7):
                y=46+19*k+j*140
                b.trim((37,y,164,y+11),3,'#091620',63)
    b.label((101,315), 'AUX' if i else 'VENT',17,'#e9dec4','mono','mm')
    b.save()

# The height field supplies hard key edges and inset metalwork. Small
# grime and chipped enamel are reserved for the physical hardware.
def noise(w,h):
    im=Image.fromarray(rng.normal(128,30,(h,w)).clip(0,255).astype('uint8'))
    return (np.asarray(im.resize(size,Image.Resampling.BILINEAR)).astype(np.float32)-128)/30
cloud=noise(116,93);grain=noise(*size)
chips=noise(580,417)+.28*cloud+.21*grain
edge=np.asarray(height.filter(ImageFilter.MaxFilter(5)),np.float32)-np.asarray(height,np.float32)
heights=(np.asarray(height.filter(ImageFilter.GaussianBlur(1.2)),np.float32)
         +.42*grain+.4*cloud)
dy,dx=np.gradient(heights)
n=np.stack((-dx,dy,np.full_like(dx,27)),axis=2)
n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),.001)
normal=Image.fromarray((127.5*(n+1)).clip(0,255).astype('uint8'))
pigment=np.asarray(base,np.float32)
patina=3.4*grain+3.3*cloud+3*noise(1138,34)-.25*edge
patina+=np.where(chips>2.12,51,np.where(chips<-1.93,-45,0))
patina[:288]=0
pigment+=patina[:,:,None]
# Paint contacts and a warm lift around recessed lamps without bloom.
glow=np.asarray(lamp.filter(ImageFilter.GaussianBlur(5)),np.float32)
emit=np.asarray(lamp,np.float32)+.16*glow
# The recessed electrics catch a subdued spill from the under-key light.
emit[540:896,:536]+=np.clip(pigment[540:896,:536],0,228)*.32
emit[896:]+=np.clip(pigment[896:],0,127)*.14
finish=np.asarray(rough,np.float32)
finish[:,:,1]+=3*grain+5*cloud
for name,array,quality in [('pigment',pigment,83),('surface',finish,74),('normal',np.asarray(normal),83),('radiance',emit,88)]:
    im=Image.fromarray(array.clip(0,255).astype('uint8'))
    if name=='surface':im=im.resize((384,256),Image.Resampling.LANCZOS)
    im.save(OUT/(name+'.jpg'),quality=quality,subsampling=0 if name=='normal' else 2,optimize=True)
