"""Shared paint shop for the road trains and the curbside recovery vehicle.

One angular pressure-window profile, removable service plates, wear masks,
rubber and wheels across both kits. All coordinates are local UV chart units.
Draw at 2x so the colour and relief maps resolve the same fine seams.
"""
from math import cos, sin, pi
import json

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from road_fleet_atlas import Patch, setup

ivory, cream, pearl, alloy = '#c9c5b9', '#e2dccb', '#aea99e', '#908e87'
silver, zinc, steel, coal, tar = '#a6a8a4', '#757779', '#41464b', '#202329', '#0b0d11'
rust, amber, gold, iron, teal = '#9b4e1f', '#cb7518', '#ffd341', '#343236', '#31636b'
red, ice, white, sun = '#fa362a', '#8edffc', '#dcf6ff', '#ffc472'


class Pen:
    """Scale drawing operations and strokes together."""
    def __init__(self, image):
        self.pen = ImageDraw.Draw(image)

    def rectangle(self, box, fill):
        x,y,u,v = box
        self.pen.rectangle((round(2*x),round(2*y),round(2*u)+1,round(2*v)+1), fill)

    def ellipse(self, box, fill=None, outline=None, width=1):
        self.pen.ellipse(tuple(round(v*2) for v in box), fill, outline, round(2*width))

    def arc(self, box, start, end, fill, width=1):
        self.pen.arc(tuple(round(v*2) for v in box), start, end, fill, round(2*width))

    def polygon(self, pts, fill):
        self.pen.polygon([(round(x*2),round(y*2)) for x,y in pts], fill)

    def line(self, pts, fill, width=1):
        self.pen.line([(round(x*2),round(y*2)) for x,y in pts], fill, max(1,round(2*width)), joint='curve')


def plate(x,y,w,h,k):
    k = min(k,w*.48,h*.48)
    return [(x+k,y),(x+w-k,y),(x+w,y+k),(x+w,y+h-k),
            (x+w-k,y+h),(x+k,y+h),(x,y+h-k),(x,y+k)]


class Sheet(Patch):
    def __init__(self, name,x,y,w,h,c,rough=146,metal=42):
        super().__init__(name,x*2+8,y*2+8,2*w-16,2*h-16,c,rough,metal)
        self.x,self.y,self.gutter = 2*x,2*y,16
        self.w,self.h = w-16,h-16
        self.a,self.e,self.b,self.r,self.m,self.d = map(Pen,self.layers)

    def shape(self, points, c, height=140, rough=None, metal=None, lamp='black'):
        for pen,value in ((self.a,c),(self.b,height),(self.r,rough),(self.m,metal),(self.e,lamp)):
            if value is not None:
                pen.polygon(points, value)

    def seam(self, points, k=1.25):
        self.d.line(points,121,k+2)
        self.a.line([(x+.5,y+1) for x,y in points], '#e5deca', k)
        self.a.line(points,'#242323',k)
        self.b.line(points,102,k)

    def armor(self, path, c, h=134, rim=1.4):
        self.shape(path,c,h)
        line=path+[path[0]]
        self.seam(line,rim)
        for (x,y),(u,v) in zip(line,line[1:]):
            # The upper chamfer catches the hangar's strip lights.
            if u-x>5:
                self.a.line([(x+1,y+1),(u-1,v+1)],'#dfdcd3',.65)

    def panel(self,x,y,w,h,c,k=5,relief=134):
        self.armor(plate(x,y,w,h,k),c,relief)

    def hatch(self,x,y,w,h,c=ivory,detail=True):
        self.panel(x,y,w,h,c,min(8,h/5),131)
        if detail:
            for a in (x+6,x+w-6):
                for b in (y+6,y+h-6):
                    self.bolt(a,b,1.9)
            if w>30:
                self.rect(x+w*.5-8,y+5,16,3,iron,relief=108)

    def bolt(self,x,y,r=2):
        self.ring(x+.5,y+.65,r+.6,'#c4bfb2',145)
        self.ring(x,y,r,'#292827',101)
        if r>1.7:
            self.ring(x,y,r*.58,'#7c7972',121)
            self.a.line([(x-r*.52,y+.5),(x+r*.52,y-.5)],'#262728',.75)

    def slots(self,x,y,w,h,n,slope=0):
        # A louvred intake with a dark recessed crown and rolled lower lips.
        step=w/n
        for i in range(n):
            q=x+i*step
            bank=step*.62
            self.shape([(q,y+h),(q+bank,y+h),(q+bank+slope,y),(q+slope,y)],tar,74,171,59)
            self.a.line([(q,y+h),(q+bank,y+h),(q+bank+slope,y)],'#9a9990',.75)
            self.a.line([(q+slope,y+1),(q+slope+bank,y+1)],'#0b0d0e',1.75)

    def vent(self,x,y,w,h,n):
        self.panel(x-3,y-3,w+6,h+6,'#4d4d49',5,109)
        self.rect(x,y,w,h,tar,relief=65,rough=171,metal=61)
        for j in range(n):
            a=y+(j+.57)*h/n
            self.rect(x+2,a,w-4,max(1,h/n*.42),'#3c4143',relief=104,rough=121,metal=115)
            self.a.line([(x+3,a),(x+w-3,a)],'#9f9d95',.65)

    def stripe(self,x,y,w,h):
        self.rect(x,y,w,h,'#242428',relief=124)
        d=h*.66
        for i in range(int(w/(1.8*d))):
            q=x+i*d*1.8
            self.a.polygon([(q,y+h),(q+d*.84,y+h),(q+d*1.8,y),(q+d*.96,y)],'#d69521')

    def flag(self,x,y,r=5,c=gold,down=True):
        a=r if down else -r
        self.a.polygon([(x-r,y-a*.54),(x+r,y-a*.54),(x,y+a*.83)],c)

    def lamp(self,x,y,w,h,c,segments=1):
        self.shape(plate(x-3,y-3,w+6,h+6,3),'#0f1117',85,115,86)
        stride=(w+1.7)/segments
        for i in range(segments):
            u=x+i*stride
            self.shape(plate(u,y,stride-1.7,h,1),c,116,63,59,c)
            self.a.line([(u+.5,y+.7),(u+stride-2.2,y+.7)],'#fff4db',.75)
            self.a.line([(u+.5,y+h-.7),(u+stride-2.2,y+h-.7)],'#342f32',.75)

    def lampbank(self,x,y,w=32,h=5,c=red,n=3):
        self.lamp(x,y,w,h,c,n)
        self.flag(x+w*.5,y-7,3.8,'#d62519')

    def inset(self,path,c=coal,depth=84):
        self.shape(path,c,depth,113,89)
        ring=path+[path[0]]
        for pen,col,r in ((self.d,140,11),(self.a,'#251f1d',8),(self.b,148,6),
                          (self.a,'#bcb8ac',5.5),(self.a,'#504e49',3.5),(self.a,tar,2)):
            pen.line(ring,col,r)

    def window(self,x,y,w,h,cut=8,rake=0,warm=False,seats=0,bridge=False):
        """Armored cutout with a shaded recess, cabin beyond and overhead glass reflection."""
        w,h = int(w),int(h)
        k=min(cut,h*.33,w*.22)
        face=[(k,0),(w-k-rake,0),(w-rake*.8,k),(w,h-k),
              (w-k,h),(k,h),(0,h-k),(0,k)]
        self.inset([(x+u,y+v) for u,v in face])
        mask=Image.new('L',(2*w,2*h))
        Pen(mask).polygon(face,255)
        for idx in (0,1):
            # Glass stays near-black at grazing angles. A few warm cabins
            # are occupied, alternating with almost unlit service bays.
            img=Image.new('RGB',mask.size)
            pen=Pen(img)
            if warm:
                sky=(122,85,53) if idx else (107,81,62)
                horizon=(42,29,25) if idx else (43,38,38)
            elif bridge:
                sky=(9,19,27) if idx else (46,68,82)
                horizon=(2,4,7) if idx else (12,17,25)
            else:
                sky=(19,31,40) if idx else (54,73,84)
                horizon=(3,5,11) if idx else (14,19,27)
            for j in range(2*h):
                v=j/(2*h)
                m=max(0,1-v*1.28)**1.7*min(1,v*13)
                col=tuple(round(b+(a-b)*m) for a,b in zip(sky,horizon))
                pen.line([(0,j*.5),(w,j*.5)],col,.5)
            dark='#020307' if idx else '#0e141b'
            trim='#0a0f14' if idx else '#25313a'
            lamp=('#ffc57b' if warm else '#78a3b5') if idx else ('#e8bf89' if warm else '#8ea4aa')
            if seats:
                for j,u in enumerate((.08,.54)):
                    xx=w*u
                    if seats&(1<<j):
                        # Distinct profiles, neck, collar and shoulder straps.
                        # The silhouette runs behind the glass and handrail.
                        r=min(h*.104,w*.089)
                        cx=xx+w*(.208 if j==0 else .172)
                        cy=h*(.452+.062*j-.058*(seats==3))
                        pen.ellipse((cx-r*.79,cy-r*1.16,cx+r*.86,cy+r*.9),dark)
                        pen.polygon([(cx+r*.58,cy-r*.6),(cx+r*1.09,cy+r*.19),
                                     (cx+r*.65,cy+r*.89),(cx-r*.13,cy+r),
                                     (cx-r*.29,cy-r*.27)],dark)
                        pen.rectangle((cx-r*.39,cy+r*.5,cx+r*.45,cy+r*1.8),dark)
                        pen.polygon([(cx-r*1.72,cy+r*3.84),(cx-r*1.56,cy+r*1.99),
                                     (cx-r*.53,cy+r*1.36),(cx+r*.51,cy+r*1.33),
                                     (cx+r*1.24,cy+r*1.71),(cx+r*1.61,cy+r*3.1),
                                     (cx+r*2.23,cy+r*3.61),(cx+r*1.9,h),(cx-r*1.69,h)],dark)
                        pen.line([(cx-r*.65,cy+r*1.37),(cx+r*.53,cy+r*1.61)],trim,2)
                        if (seats==3 and j) or seats==1:
                            pen.polygon([(cx-r*.72,cy-r*.14),(cx-r*1.4,cy-r*.71),
                                         (cx-r*.96,cy-r*1.89),(cx-r*.61,cy-r*.91),
                                         (cx+r*.19,cy-r*.6)],dark)
                        if not idx:
                            pen.line([(cx+r*.76,cy-r*.28),(cx+r*.46,cy-r*.28)],'#966d4a',1)
                    pen.polygon(plate(xx,h*.61,w*.185,h*.45,5),dark)
                    pen.line([(xx+3,h*.63),(xx+w*.185-3,h*.63)],trim,1.4)
                for a in (w*.055,w*.93):
                    pen.line([(a,2),(a,h)],trim,3)
                pen.line([(w*.49,0),(w*.49,h)],dark,2.5)
                pen.line([(0,h*.79),(w,h*.79)],trim,3)
                pen.line([(w*.13,h*.106),(w*.77,h*.106)],lamp,2.4)
            if bridge:
                # Workstations below the sill with occluded status read-outs.
                for u in (.21,.69):
                    a=int(w*u)
                    pen.polygon([(a-26,h),(a-19,h*.75),(a+17,h*.75),(a+24,h)],dark)
                    pen.line([(a-16,h*.77),(a+16,h*.77)],trim,2)
                    for j in range(4):
                        pen.line([(a-12+j*6,h*.825),(a-10+j*6,h*.825)],
                                 lamp if j!=2 else '#995d34',1.7)
                pen.line([(w*.12,h*.12),(w*.35,h*.12)],'#59757d' if not idx else '#20313b',1.4)
            if not idx:
                # Reflected transverse hangar roof beams in the smoked glazing.
                glass=img.copy()
                g=Pen(glass)
                for j in (.04,.21,.32,.79,.84):
                    u=j*w
                    g.line([(u-h*.33,h),(u,0)],'#8198a3',1.5 if j<.3 else 3)
                g.polygon([(0,h*.4),(w,h*.08),(w,h*.24),(0,h*.65)],'#4a5c69')
                img=Image.blend(img,glass,.23)
            Pen(img).line(face+[face[0]],dark,4)
            self.layers[idx].paste(img,(round(2*x),round(2*y)),mask)
        self.r.polygon([(x+u,y+v) for u,v in face],54)
        self.m.polygon([(x+u,y+v) for u,v in face],83)


def wheel(p):
    r=min(p.w,p.h)/2
    x,y=p.w/2,p.h/2
    for q,c,h in [(1,'#111317',77),(.958,'#1d1e24',124),(.905,'#29292b',157),(.861,'#19191c',117),
                  (.832,'#28282a',139),(.715,'#15161a',92),(.685,'#4b4944',142),(.657,'#bfbbab',169),
                  (.616,'#666561',158),(.575,'#29292c',104),(.51,'#13161a',78),(.34,'#8e8e83',146),
                  (.294,'#514f4b',133),(.24,'#0f151a',97),(.21,'#75736d',153),(.174,'#acaa9e',167)]:
        p.ring(x,y,r*q,c,h)
    for pen,v in ((p.m,133),(p.r,96)):
        pen.ellipse((x-r*.68,y-r*.68,x+r*.68,y+r*.68),v)
    # Self-contained pressure hub, radial locking dogs and wear indicators.
    p.ring(x,y,r*.554,'#343538',115)
    p.ring(x,y,r*.483,'#25262a',106)
    p.ring(x,y,r*.396,'#716e66',145)
    p.ring(x,y,r*.35,'#26282b',118)
    for j in range(48):
        a=j*pi/24
        def at(d,t=0):
            return x+r*d*cos(a+t),y+r*d*sin(a+t)
        p.a.line([at(.88),at(.98,.042)],'#070a0d',1.6)
        if j%8==0:
            p.shape([at(.337,-.36),at(.521,-.297),at(.54,.225),at(.342,.336)],alloy,151,92,144)
            p.a.line([at(.362,-.32),at(.514,-.271)],cream,1.5)
            p.shape([at(.382,-.21),at(.475,-.194),at(.475,.113),at(.376,.139)],tar,88,135,76)
            p.bolt(*at(.33),2.8)
            p.bolt(*at(.593),2)
            p.bolt(*at(.593,.51),2)
            p.a.line([at(.27,-.31),at(.27,.31)],zinc,1.2)
        if j%2==0:
            p.a.line([at(.731),at(.795)],'#3b3b3c',1.1)
    p.a.arc((x-r*.641,y-r*.641,x+r*.641,y+r*.641),27,113,fill=amber,width=4)
    p.a.arc((x-r*.641,y-r*.641,x+r*.641,y+r*.641),115,127,fill='#eab045',width=4)
    p.ring(x,y,r*.224,steel,144)
    p.ring(x,y,r*.189,alloy,157)
    p.ring(x,y,r*.156,silver,164)
    p.a.line([(x-r*.097,y),(x+r*.097,y)],iron,r*.039)


def tread(p):
    for y in range(-10,p.h+2,round(p.h/8)):
        for sign in (-1,1):
            a=p.w*.5
            pts=[(a+sign*2,y+9),(a+sign*.28*p.w,y),(a+sign*a,y+6)]
            p.a.line([(u,v+3) for u,v in pts],'#4a4946',2.5)
            p.a.line(pts,tar,5.1)
            p.b.line(pts,91,5.1)
    for x in (.213,.487,.786):
        p.rect(x*p.w,0,2.5,p.h,'#090a0c',relief=94)


def save(out,atlas,regions,size):
    """Bake soft contact shading into colour. Use data maps for small bevels,
    glass, metal and rubber. Keep the four decoded maps within the former
    combined texel budget. Resize each from the same supersampled masks."""
    base,glow,depth,rough,metal,dirt=atlas
    full=round(size*1.25)
    color=Image.new('RGB',(full,full))
    normal=Image.new('RGB',(full,full))
    rough=rough.resize(color.size,Image.Resampling.LANCZOS)
    metal=metal.resize(color.size,Image.Resampling.LANCZOS)
    rng=np.random.default_rng(75265)

    def noise(w,h):
        img=Image.fromarray(rng.integers(0,256,(h,w),np.uint8))
        return img.resize(color.size,Image.Resampling.BICUBIC)

    def scale(img):
        return img.resize(color.size,Image.Resampling.LANCZOS)

    def grey(img,k=0):
        return img.filter(ImageFilter.GaussianBlur(k)) if k else img

    # Work in strips so rebuilding the paint on an authoring laptop
    # doesn't need a framebuffer-sized stack of floating-point arrays.
    base=scale(base)
    relief=scale(depth)
    fine,mid,broad=[grey(relief,r) for r in (.76,3.8,14)]
    dust=grey(scale(dirt),3.85)
    mottling=[noise(max(7,full//31),max(9,full//23)),noise(full//3,full//2),
              noise(full//2,full//58),noise(full//12,full//76)]
    for y in range(0,full,128):
        area=(0,max(0,y-1),full,min(full,y+129))
        cut=(0,y-area[1],full,min(128,full-y)+y-area[1])
        def read(layer):
            return np.asarray(layer.crop(area),dtype=np.float32)
        def write(img,data):
            tile=Image.fromarray(data.clip(0,255).astype(np.uint8))
            img.paste(tile.crop(cut),(0,y))
        h=read(fine)
        rim=(h-read(mid))*.019
        wide=(h-read(broad))*.011
        soil=read(dust)/255
        patina,scuff,drip,wash=[read(t)/255-.5 for t in mottling]
        grain=rng.random(h.shape,dtype=np.float32)-.5
        paint=(read(rough)>80)
        chips=((scuff+patina*.43+grain*.73)>.38)&(rim>.1)&paint
        wear=paint*(patina*.164+scuff*.065+drip*.067+wash*.08+grain*.057)
        # Raised edges catch light, cavities darken over two separate scales.
        ao=(1+wear-soil*.48+np.clip(rim*.34,-.22,.105)+np.clip(wide*.38,-.23,.091))
        pigment=read(base)*ao[...,None]
        pigment[...,2]-=np.maximum(0,drip+wash)*soil*43
        pigment[chips]=[124,118,108]
        write(color,pigment)
        h+=wear*21
        h[chips]-=9
        dy,dx=np.gradient(h)
        n=np.dstack((-dx,dy,np.full_like(h,36)))
        n/=np.linalg.norm(n,axis=2)[...,None]
        write(normal,(n+1)*127.5)
        write(rough,read(rough)+wear*125+soil*35)
    color.save(out/'Apron_enamel.jpg',quality=80,optimize=True,subsampling=2)
    normal.resize((size*3//4,)*2,Image.Resampling.LANCZOS).save(out/'Apron_normal.jpg',quality=80,optimize=True,subsampling=0)
    glow.resize((size*7//16,)*2,Image.Resampling.LANCZOS).save(out/'Apron_lamps.png',optimize=True)
    packed=Image.merge('RGB',(Image.new('L',color.size,255),rough,metal))
    packed=packed.resize((size*13//32,)*2,Image.Resampling.LANCZOS)
    packed.point(lambda n: min(255,round(n/12)*12)).save(out/'Apron_orm.png',optimize=True)
    charts={name:[v*1024/size for v in box] for name,box in regions.items()}
    (out/'islands.json').write_text(json.dumps(charts))


def cockpit(p,coach=False):
    """Split visor framed with a heavy sill. Common hardware across cab sizes."""
    w,h=p.w,p.h
    x=w*.5
    p.rect(0,0,w,h*.09,alloy)
    p.rect(0,h*.04,w,h*.535,coal,relief=104)
    p.rect(0,h*.5,w,h*.5,ivory)
    p.rect(0,h*.844,w,h*.16,steel,relief=101,metal=91)
    p.rect(0,h*.044,w,h*.035,rust)
    p.rect(0,h*.05,w,h*.018,amber)
    p.rect(0,h*.493,w,h*.038,amber)
    p.rect(0,h*.536,w,2,rust)
    p.panel(w*.039,h*.081,w*.922,h*.382,alloy,28,127)
    a,b,c=round(w*.071),round(h*.128),int(h*(.299 if coach else .273))
    for i in (-1,1):
        # A second narrow eyebrow carries position and hazard lamps.
        u=x+i*w*.288
        p.panel(u-w*.11,h*.016,w*.22,h*.069,steel,7,128)
        p.lamp(u-w*.081,h*.036,w*.162,h*.028,sun if coach else ice,4)
        p.lampbank(u-16,h*.449,32,h*.012,red)
        q=a if i<0 else x+7
        p.window(q,b,x-a-7,c,min(21,h*.056),0,bridge=True)
        p.flag(x+i*w*.054,h*.466,5)
        p.hatch(u-w*.104,h*.832,w*.208,h*.115,alloy)
        p.slots(u-w*.06,h*.872,w*.104,h*.043,5,7)
    p.armor([(x-8,h*.076),(x+8,h*.076),(x+8,h*.36),(x+17,h*.422),
             (x+14,h*.451),(x-14,h*.451),(x-17,h*.422),(x-8,h*.36)],pearl)
    p.bolt(x,h*.4,3)
    for i in (-1,1):
        p.seam([(x+i*w*.438,h*.53),(x+i*w*.394,h*.607),(x+i*w*.231,h*.607),
                (x+i*w*.184,h*.55),(x+i*w*.184,h*.495)])
        p.seam([(x+i*w*.159,h*.531),(x+i*w*.159,h*.55),(x+i*w*.114,h*.61),
                (x+i*w*.086,h*.61)])
        p.flag(x+i*w*.465,h*.624,6,'#c5211c')
        p.slots(x+i*w*.316-w*.04,h*.555,w*.082,h*.029,5,5)
    p.panel(w*.031,h*.649,w*.938,h*.174,steel,15,106)
    p.vent(w*.335,h*.669,w*.33,h*.133,7)
    for i in (-1,1):
        u=x+i*w*.315
        p.inset(plate(u-w*.102,h*.677,w*.204,h*.115,10))
        p.lamp(u-w*.077,h*.693,w*.154,h*.049,white,4)
        p.lamp(u-w*.067,h*.756,w*.134,h*.017,sun)
        p.flag(u,h*.969,4,gold,False)
    p.panel(x-w*.092,h*.858,w*.184,h*.114,coal,8)
    p.stripe(x-w*.079,h*.88,w*.158,h*.062)
    p.panel(x-w*.066,h*.491,w*.132,h*.107,pearl,6)
    p.slots(x-w*.044,h*.509,w*.083,h*.063,6)
    for i in (-1,1):
        p.bolt(x+i*w*.07,h*.621,2.2)
