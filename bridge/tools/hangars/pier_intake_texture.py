"""Packed finishes for the bonded lane and the pier's spare parts machine.

python3 tools/hangars/pier_intake_texture.py /tmp/intake
"""
from pathlib import Path
from math import sin, cos, tau
import json
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

# Six pixels of edge protection around every tile. Repeated belts and metal
# strips use continuous coordinates and have matching colours at their ends.
tiles = {
    'issue':(0,0,330,156), 'bin':(0,156,330,100),
    'drawer':(330,0,258,128), 'brow':(330,128,258,68), 'gasket':(330,196,258,60),
    'column':(588,0,98,256), 'side':(686,0,138,256), 'rear':(824,0,200,256),
    'feed':(0,256,288,169), 'throat':(0,425,288,87), 'rollers':(288,256,240,256),
    'vault':(528,256,235,256), 'track':(763,256,88,256), 'deep':(851,256,173,256),
    'scanner':(0,512,320,76), 'manifest':(0,588,320,123), 'safety':(0,711,320,57),
    'base':(320,512,287,180), 'trunk':(320,692,287,76), 'entry':(607,512,134,256),
    'roof':(741,512,283,256), 'box':(0,768,332,120), 'rail':(0,888,332,72),
    'switch':(0,960,64,64), 'slats':(64,960,268,64),
    **{name:(332+256*(i//4),768+64*(i%4),256,64)
       for i,name in enumerate(['metal','coat','orange','rubber','navy','iron','ivory','lamp'])},
    'optic':(844,768,84,256), 'bay':(928,768,96,256)
}

# Short stamped labels. The glyphs are cut directly from the enamel mask,
# keeping the same lettering in the browser, desktop and offline exports.
typeface = {
    '0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717',
    '6':'74757','7':'71122','8':'75757','9':'75717','A':'25755','B':'65656',
    'C':'74447','D':'65556','E':'74647','F':'74644','G':'34557','H':'55755',
    'I':'72227','J':'11152','K':'55655','L':'44447','M':'57755','N':'55555',
    'O':'75557','P':'75744','R':'75765','S':'74717','T':'72222','U':'55557',
    'V':'55552','W':'55775','X':'55255','Y':'55222','Z':'71247',' ':'00000',
    '-':'00700','/':'11244'
}
navy='#344e65'
blue='#45657a'
dark='#192631'
black='#0b111b'
metal='#8b9da3'
ivory='#ecdcb8'
rust='#b95127'
yellow='#e2a83b'
cyan='#69dfd4'
amber='#ffaf48'
glass='#0e282e'

class Brush:
    def __init__(self,w,h,tone,kind=0):
        self.w,self.h=w,h
        self.maps=[Image.new(m,(w,h),c) for m,c in
                   [('RGB',tone),('L',126),('RGB',(255,132,49)),('RGB',0)]]
        self.ink,self.bump,self.surface,self.light=(ImageDraw.Draw(m) for m in self.maps)
        self.rect(0,0,w,h,tone,126,kind=kind)

    def paint(self,op,pts,tone,z,kind=0,glow=None,**opts):
        alloy=((255,122,37),(255,87,186),(255,188,14),(255,56,51))[kind]
        for pen,value in ((self.ink,tone),(self.bump,z),(self.surface,alloy),(self.light,glow or 0)):
            getattr(pen,op)(pts,fill=value,**opts)

    def rect(self,x,y,r,b,tone,z=126,corner=0,kind=0,glow=None):
        self.paint('rounded_rectangle',(x,y,r,b),tone,z,kind,glow,radius=corner)

    def disc(self,x,y,r,tone,z=146,kind=1,glow=None):
        self.paint('ellipse',(x-r,y-r,x+r,y+r),tone,z,kind,glow)

    def line(self,pts,tone,z=106,width=2,glow=None):
        self.paint('line',pts,tone,z,0,glow,width=width)

    def text(self,x,y,label,tone,n=2,hot=False):
        for k,char in enumerate(label):
            if char=='N':
                a=x+4*k*n
                self.line([(a+n-1,y+n//2),(a+2*n,y+4*n)],tone,115,n-1)
            for v,row in enumerate(typeface[char]):
                for u in range(3):
                    if not int(row)&(4>>u):continue
                    a=x+(4*k+u)*n
                    b=y+v*n
                    self.rect(a,b,a+n-1,b+n-1,glass if hot else tone,115,
                              kind=3 if hot else 0,glow=tone if hot else None)

    def screws(self,x,y,r,b,n=3):
        for u in (x,r):
            for v in (y,b):
                self.disc(u,v,n+1,dark,89)
                self.disc(u,v,n,metal,138)
                self.line([(u-n+1,v+1),(u+n-1,v-1)],dark,79,1)

    def lip(self,x,y,r,b,tone,rad=4):
        self.rect(x-1,y+1,r+1,b+1,metal,156,rad+1)
        self.rect(x,y,r,b,black,67,rad)
        self.rect(x+3,y+3,r-3,b-3,tone,106,max(0,rad-2))

    def vent(self,x,y,w,n):
        self.lip(x,y,x+w,y+n*6+5,dark,3)
        for i in range(n):
            yy=y+4+i*6
            self.rect(x+4,yy,x+w-4,yy+3,black,72)
            self.rect(x+4,yy+4,x+w-4,yy+5,metal,148,kind=1)

    def bars(self,x,y,w,h):
        self.rect(x,y,x+w,y+h,ivory,134)
        for n in range(4,w-5,3):
            if (n*31)%11>7:continue
            self.rect(x+n,y+2,x+n+n%2,y+h-3,black,132)

    def led(self,x,y,w,h,tone=cyan):
        self.rect(x-1,y-1,x+w+1,y+h+1,black,71)
        self.rect(x,y,x+w,y+h,glass,107,kind=3,glow=tone)

    def hazard(self,x,y,w,h):
        self.rect(x,y,x+w,y+h,black,119)
        n=max(3,h//2)
        for i in range(0,w-2*n,2*n):
            a=x+i
            self.paint('polygon',[(a,y+h),(a+n-1,y+h),(a+2*n-1,y),(a+n,y)],yellow,129)

def drawer(c):
    w,h=c.w,c.h
    c.rect(0,0,w,h,navy)
    c.lip(9,8,w-9,h-8,blue,7)
    c.rect(13,14,35,h-14,rust,143)
    c.vent(46,24,78,10)
    c.lip(134,22,w-24,52,black)
    c.rect(144,31,w-34,46,metal,174,3,1)
    c.rect(145,34,w-35,36,ivory,175)
    c.text(134,64,'R-07',ivory,3)
    c.bars(187,63,33,16)
    c.screws(17,17,w-17,h-17,2)
    c.line([(0,h-6),(w,h-6)],black,86,3)

def parts(c):
    w,h=c.w,c.h
    c.rect(0,0,w,h,ivory)
    c.rect(0,10,11,h-10,rust,131)
    c.lip(19,11,190,h-13,dark,12)
    c.rect(30,21,178,h-24,glass,71,8,3)
    # A green monochrome CRT traces an impeller, with its four fastener
    # positions and the ordered part number beside it.
    for y in range(25,h-26,6):c.line([(34,y),(174,y)],'#223635',77,1)
    for x in range(40,174,9):c.line([(x,25),(x,h-27)],'#223635',77,1)
    for r in [34,28,12]:
        pts=[(76+r*cos(i*tau/32),70+r*sin(i*tau/32)) for i in range(33)]
        c.line(pts,dark,82,1,cyan)
    for i in range(8):
        a=tau*i/8
        c.line([(76+11*cos(a),70+11*sin(a)),(76+27*cos(a+.44),70+27*sin(a+.44))],dark,91,2,cyan)
        if i%2:c.disc(76+30*cos(a),70+30*sin(a),2,dark,91,3,amber)
    c.text(121,36,'P-08',cyan,3,True)
    for i in range(5):c.led(120,59+i*6,41-i*4,1,cyan if i!=1 else amber)
    for i in range(6):c.led(120+i*7,99,4,7,amber if i==5 else cyan)
    c.rect(198,8,w-8,h-9,navy,144,5)
    c.text(207,16,'PARTS',ivory,5)
    c.lip(207,49,286,117,dark)
    for i in range(4):
        for j in range(3):
            c.rect(212+18*i,55+19*j,225+18*i,69+19*j,
                   (rust if j==2 else yellow) if i==3 else metal,164,2)
    for y in (58,81,104):c.disc(297,y,6,dark,98)
    c.disc(297,58,4,glass,146,3,amber)
    c.screws(10,9,w-7,h-9,2)

def bin_interior(c):
    w,h=c.w,c.h
    # Shelved bearings behind the release lip. Compensate for the
    # short, deep pocket's ratio in the atlas so bearings stay round.
    c.rect(0,0,w,h,black,85)
    for y in (5,h-15):c.rect(8,y,w-8,y+7,navy,116,2)
    for i in range(4):
        x=36+i*75
        c.rect(x-32,18,x+30,69,navy,124,3)
        for r,t in [(27,metal),(23,dark),(17,metal),(13,black)]:
            dy=r*.54
            c.paint('ellipse',(x-r,42-dy,x+r,42+dy),t,162-r,1)
        c.rect(x-7,17,x+7,31,rust,167)
        c.rect(x-21,59,x+21,64,metal,172,1)
    c.led(14,8,w-28,2,'#ecb469')
    c.hazard(3,h-9,w-6,7)

def label(c,name):
    w,h=c.w,c.h
    if name=='brow':
        c.rect(0,0,w,h,navy)
        c.lip(10,8,w-10,h-8,black)
        for x in range(15,w-15,9):c.rect(x,15,x+4,h-16,blue,127)
    elif name=='feed':
        c.rect(0,0,w,h,ivory)
        c.rect(0,0,w,14,rust,145)
        c.lip(10,25,w-11,h-13,navy)
        c.text(24,36,'LOAD',ivory,5)
        for y in (68,87):
            c.line([(39,y+11),(59,y),(81,y+11)],yellow,139,7)
        c.lip(113,35,252,110,black)
        c.rect(119,41,246,72,glass,117,4,3)
        c.text(129,48,'KG',cyan,2,True)
        for n in range(4):c.led(168+18*n,51,11,2,amber)
        for n in range(8):c.rect(125+n*15,85,136+n*15,99,rust if n==7 else metal,157,2)
        c.hazard(21,115,w-42,12)
        c.screws(6,19,w-6,h-8)
    elif name=='scanner':
        c.rect(0,0,w,h,ivory)
        c.lip(23,8,w-22,h-9,dark)
        for i in range(17):c.rect(30+15*i,15,42+15*i,h-17,navy,109,3)
        c.screws(10,13,w-10,h-13,2)
    elif name=='manifest':
        c.rect(0,0,w,h,blue)
        c.rect(0,0,w,16,rust,152)
        c.lip(15,24,w-14,h-22,black,8)
        c.text(78,37,'BONDED',ivory,7)
        for x in (32,254):
            c.hazard(x,41,24,9)
            c.hazard(x,54,24,9)
        c.screws(9,9,w-10,h-9,2)
        c.led(34,h-15,w-68,3,amber)


def cabinet(c,name):
    w,h=c.w,c.h
    c.rect(0,0,w,h,navy)
    if name in ('base','trunk','box'):
        # Fixed belt drive, its leg and the long return underneath.
        c.lip(4,4,w-5,h-5,blue)
        c.rect(6,7,w-7,13,rust,149)
        c.vent(12,20,w//3,max(3,(h-34)//6))
        c.bars(w-62,h-25,41,12)
        c.line([(w*.45,h-9),(w*.45,32),(w*.51,15),(w*.74,15)],dark,93)
        c.screws(10,11,w-10,h-11,2)
        if name=='base':
            c.text(w//2,25,'M 12',ivory,4)
            for x in (163,218):
                c.disc(x,89,25,metal,162)
                c.disc(x,89,21,dark,83)
                c.disc(x,89,15,rust if x==163 else blue,126)
                c.rect(x-4,77,x+4,101,metal,172,2,1)
    elif name in ('side','rear','vault'):
        c.rect(0,0,w,20,ivory,142)
        c.rect(0,21,w,37,rust,138)
        c.rect(0,37,w,41,dark,81)
        c.lip(9,50,w-9,h-23,blue)
        c.screws(15,55,w-15,h-29,2)
        c.vent(20,h-92,w-40,8)
        c.rect(0,h-15,w,h,dark,125,kind=2)
        if name=='side':
            c.text(27,70,'P 08',ivory,5)
            c.bars(32,111,w-64,18)
        elif name=='rear':
            for x in range(26,w-18,26):
                c.lip(x,67,x+13,136,navy)
            c.hazard(27,117,w-54,15)
        else:
            c.lip(22,64,w-22,137,navy)
            c.text(36,75,'B / 12',ivory,3)
            c.bars(36,111,64,12)
            # Two independent pressure gauges and a mechanical override.
            for j in range(2):
                x=140+38*j
                c.paint('ellipse',(x-16,77,x+16,96),metal,154,1)
                c.paint('ellipse',(x-13,79,x+13,94),black,84)
                c.paint('ellipse',(x-10,81,x+10,92),ivory,124,3)
                c.line([(x,90),(x+(-5 if j else 5),83)],rust,116)
            c.rect(119,107,194,123,black,95,3)
            c.rect(125,110,151,120,rust,156,1)
            c.screws(28,68,w-28,131,2)
            c.hazard(9,18,w-18,11)
    elif name=='roof':
        c.lip(8,8,w-9,h-8,blue)
        c.screws(16,16,w-16,h-16)
        c.vent(29,29,w-58,12)
        for x in (31,149):
            c.lip(x,129,x+89,h-26,navy,6)
            c.bars(x+8,144,46,12)
            c.hazard(x+8,h-50,74,11)
        c.rect(w//2-4,13,w//2+4,h-14,metal,159,kind=1)
    elif name=='deep':
        c.rect(0,0,w,h,dark)
        c.vent(11,18,w-22,15)
        c.led(8,9,w-16,2,amber)
        for x in (19,w-30):c.rect(x,133,x+13,h-9,navy,147)
        c.hazard(23,h-41,w-46,15)
    elif name in ('track','bay','column','entry'):
        outer=rust if name=='track' else ivory if name=='column' else blue
        c.rect(0,0,w,h,outer,149)
        c.lip(6,18,w-7,h-19,dark)
        if name in ('track','bay'):
            for i in range(8):
                y=27+i*24
                c.line([(12,y+8),(w-13,y-2)],yellow if i%2==0 else metal,122,9)
        elif name=='column':
            c.led(w//2-7,32,14,146,'#53ccce')
            for v in (186,199,212):c.led(w//2-13,v,26,4,amber if v==212 else cyan)
        elif name=='entry':
            c.lip(11,26,w-12,143,black)
            c.text(21,34,'ID',cyan,3,True)
            for j in range(6):
                y=58+12*j
                c.led(21,y,11,4,amber if j==2 else cyan)
                c.led(42,y,51-j*4,2,cyan)
            c.bars(15,153,w-30,21)
            c.vent(17,186,w-34,4)
        c.screws(8,9,w-9,h-10,2)
    elif name=='optic':
        c.rect(0,0,w,h,dark)
        for j in range(5):
            y=j*47+28
            c.disc(w//2,y,20,metal,168)
            c.disc(w//2,y,17,black,73)
            c.disc(w//2,y,12,glass,86,3,'#184751')
            c.disc(w//2,y,6,glass,107,3,cyan if j!=1 else amber)
            c.disc(w//2-3,y-3,2,ivory)
    else:raise ValueError(name)

def trim(c,name):
    w,h=c.w,c.h
    if name=='switch':
        x=w//2
        c.disc(x,x,x-3,dark,74)
        c.disc(x,x,x-6,yellow)
        c.disc(x,x,x-12,black,91)
        c.disc(x,x,x-15,'#b52115',173)
        c.line([(18,25),(23,19),(29,19)],'#f0774d',155,3)
    elif name=='rollers':
        for j in range(8):
            start=round(j*h/8)
            stop=round((j+1)*h/8)
            for y in range(start,stop):
                u=(y-start)/(stop-start)
                a=round(98+54*sin(tau*u/2)+32*sin((u-.09)*tau))
                if u<.102:a=20
                c.rect(0,y,w,y,(a-5,a+2,a+6),int(66+94*sin(tau*u/2)),kind=1)
            for x in (8,w-17):c.rect(x,start+5,x+5,stop-1,rust if j%3==1 else navy,115)
    elif name=='throat':
        c.rect(0,0,w,h,black)
        for i in range(8):
            x=i*w//8+6
            c.rect(x,5,x+11,h-4,metal,157,kind=1)
        for x in [0,w-22]:c.led(x,h//2,21,4,cyan)
    elif name=='safety':
        c.rect(0,0,w,h,rust)
        c.hazard(2,6,w-4,h-12)
    elif name in ('slats','gasket'):
        c.rect(0,0,w,h,dark)
        if name=='slats':c.vent(6,6,w-12,6)
        else:
            for x in range(0,w,9):c.rect(x,2,x+4,h-3,black,85,kind=2)
    elif name=='rail':
        c.rect(0,0,w,h,navy)
        c.rect(0,5,w,17,rust,141)
        c.rect(0,18,w,19,ivory)
        for i in range(16):
            x=int(w*(i+.47)/16)
            c.paint('ellipse',(x-4,33,x+4,45),dark,91)
            c.paint('ellipse',(x-2,35,x+2,43),metal,137,1)
            c.line([(x-2,39),(x+2,39)],dark,91,1)
    else:
        tone,kind={'metal':(metal,1),'coat':(blue,0),'orange':(rust,0),'rubber':(black,2),
                   'navy':(navy,0),'iron':(dark,1),'ivory':(ivory,0),'lamp':(glass,3)}[name]
        c.rect(0,0,w,h,tone,128,kind=kind)
        if name=='lamp':
            c.led(11,9,w-22,h-18,'#ead399')
            return
        for y in (3,h-6):c.rect(0,y,w,y+2,dark,111,kind=kind)
        if name in ('coat','navy','orange','iron'):
            c.screws(11,12,w-12,h-13,2)

def bake(out):
    size=1024
    dest=[Image.new(mode,(size,size),fill)
          for mode,fill in [('RGB',navy),('L',127),('RGB',(255,114,41)),('RGB',0)]]
    boxes={}
    gutter=6
    for name,(x,y,w,h) in tiles.items():
        c=Brush(w-2*gutter,h-2*gutter,navy)
        if name=='issue':parts(c)
        elif name=='bin':bin_interior(c)
        elif name=='drawer':drawer(c)
        elif name in ('brow','manifest','feed','scanner'):label(c,name)
        elif name in ('base','trunk','box','side','rear','vault','roof','deep','column','entry','optic','bay','track'):
            cabinet(c,name)
        else:trim(c,name)
        for dst,src in zip(dest,c.maps):
            a=np.asarray(src)
            border=[(gutter,gutter)]*2+([(0,0)] if a.ndim==3 else [])
            dst.paste(Image.fromarray(np.pad(a,border,mode='edge')),(x,y))
        boxes[name]=[x+gutter+.5,y+gutter+.5,x+w-gutter-.5,y+h-gutter-.5]
    (out/'pier.json').write_text(json.dumps(boxes))
    pigment,height,surface,hot=dest
    rng=np.random.default_rng(74139)
    def value(im):return np.float32(np.asarray(im))
    def rgb(data):return Image.fromarray(np.uint8(data.clip(0,255)))
    def marks(w,h):
        data=rng.normal(128,36,(h,w)).clip(0,255)
        return (value(Image.fromarray(np.uint8(data)).resize((size,size),Image.Resampling.BILINEAR))-128)/36.
    grain=marks(size,size)
    streak=marks(417,43)
    scuff=marks(101,128)
    relief=value(height.filter(ImageFilter.GaussianBlur(.77)))
    surround=value(height.filter(ImageFilter.GaussianBlur(3.62)))
    ridge=np.clip((relief-surround)*.046,0,1)
    pit=np.clip((surround-relief)*.035,0,1)
    coat=value(surface)
    steel=np.clip((coat[:,:,2]-36)/115,0,1)
    chip=np.clip((.69*grain+scuff*.72+streak*.38+ridge*2-2.38)*1.32,0,1)
    grime=np.clip(.53*scuff-.45*streak+pit-.79,0,1)
    coat[:,:,1]+=grain*2+grime*46-chip*29
    coat[:,:,2]+=chip*87-grime*13
    coat[:,:,0]-=pit*81
    raw=value(pigment)
    shade=.987+.041*scuff+.031*streak+.071*ridge-.271*pit-grime*.227
    raw=raw*shade[:,:,None]+grain[:,:,None]*4.32
    raw+=(chip[:,:,None]*(153-raw))*.824
    raw[:,:,0]+=grime*14
    dy,dx=np.gradient(.012*(relief+grain*.826+chip*6+steel*streak*.65))
    vec=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    vec*=127/np.linalg.norm(vec,axis=2)[:,:,None]
    rgb(raw).save(out/'Pier.jpg',quality=88,subsampling=0)
    rgb(coat).save(out/'Steel.jpg',quality=83,subsampling=2)
    rgb(vec+128).save(out/'Stamp.jpg',quality=86,subsampling=0)
    hot.save(out/'Service.png',optimize=True)

if __name__=='__main__':
    folder=Path(sys.argv[1])
    folder.mkdir(parents=True,exist_ok=True)
    bake(folder)
