"""Paint the Eight's original Yard colours and bands on a shared UV atlas.
Run with Python, NumPy and Pillow after the Node buffer capture.
"""
from pathlib import Path
from math import cos,sin,tau,ceil
import json,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from diplomats_mesh import FLEET,Ship,STOCK

SIZE=2560
BORDER=5
# Reserve texels where the authored curves carry small windows or thin bands.
# The first coordinate follows station order and the second wraps the airfoil.
WEIGHTS={
 'epsilon':{0:(720,223),163:(716,285),255:(506,206),385:(265,132),408:(244,104),
            411:(328,144),439:(351,167),460:(177,116),463:(198,163),472:(422,166),
            477:(474,196),536:(356,145),562:(151,93)},
 'bastion':{0:(488,212),1:(146,178),8:(170,222),15:(184,233),22:(184,244)},
 'frontier':{0:(619,247),1:(268,221),2:(368,165),17:(297,148)},
 'sounder':{6:(246,197),9:(465,209),10:(286,157)},
 'hearthline':{0:(262,137),1:(348,232),27:(354,163),46:(243,146),50:(83,154),54:(455,221),
               110:(125,95),113:(170,119),114:(83,168)},
 'crown':{0:(729,243),35:(669,248),70:(709,244),105:(434,203),114:(374,177),
          118:(303,155),211:(259,115),230:(206,89),278:(146,138)},
 'lantern':{0:(566,236),9:(457,184),14:(304,133),26:(220,92),38:(667,193),
            54:(315,113),58:(147,81)},
 'patrol':{0:(489,234),14:(501,193),32:(371,182)}
}
def weight(name,k):
    if name=='epsilon' and k>=565:k-=105
    if name=='frontier' and k in (9,10):k-=8
    if name=='sounder' and k in (99,100):k-=90
    if name=='hearthline':
        if k>=128:k-=74
        if 114<=k<=120:k=114
        if 50<=k<=52:k=50
    if name=='crown':
        if k>=285:k-=74
        if 230<=k<278:k=230
    if name=='lantern':
        if k>=73:k-=35
        if 26<=k<=34:k=26
        if 58<=k<=70:k=58
    if name=='patrol' and k>0:k=32 if k in (32,55) else 14
    return WEIGHTS[name].get(k)

def lin2srgb(c):
    c=np.clip(c,0,1)
    return np.where(c<.0031308,12.92*c,1.055*c**(1/2.4)-.055)
def srgb2lin(c):
    c=np.array(c)/255
    return np.where(c<.04045,c/12.92,((c+.055)/1.055)**2.4)
def colour(rgb):return tuple(np.rint(lin2srgb(rgb)*255).astype(int))
def stock(hexcode):return srgb2lin(list(bytes.fromhex(hexcode)))

def base(finish,rgb):
    light=finish=='light'
    roughness,metallic={'metal':(132,164),'glass':(72,17),'enamel':(164,18),'light':(89,12)}[finish]
    return (colour(rgb*(.054 if light else .96)),127,roughness,metallic,
            colour(rgb/3) if light else (0,0,0))

def gather(ships):
    parts={}
    links={}
    def register(key,dims,finish,rgb,style='swatch',patch=None):
        parts[key]=(dims,finish,rgb,style,patch)
    for key,(finish,hexcode) in STOCK.items():
        rgb=stock(hexcode)
        register(key,(36,32),finish,rgb*1.87 if finish=='light' else rgb)
    for key,dims,shade in [('tread',(206,183),'576675'),('rail',(166,42),'e4902a'),
                           ('walkway',(253,253),'596a77'),('keypad',(98,128),'222838'),
                           ('aperture',(111,161),'2d2330'),('plasma',(111,213),'bf9ae7'),
                           ('torque',(154,121),'574175'),
                           ('seal',(342,243),'475265'),('dock',(158,142),'261b31'),
                           ('chase',(95,273),'a76b41'),
                           ('cargo-end',(239,94),'e35c20'),('cargo-cover',(209,169),'e35c20'),
                           ('rampart',(172,116),'222633'),('scanner',(163,163),'718299'),
                           ('inspection',(101,101),'ffd57a'),('port',(136,136),'5b6270'),
                           ('duct',(212,76),'37495a'),('pipes',(214,96),'39454d'),
                           ('hold',(172,178),'54555b'),
                           ('steps',(304,124),'4e5e69'),('berths',(258,67),'34404c'),
                           ('visor',(277,93),'1b455c'),('bridge',(264,103),'533621'),
                           ('sockets',(201,85),'c8d3d4'),('louvre',(198,92),'323f4b'),
                           ('hullwhite',(190,92),'e6e4d9'),('armour',(194,112),'566273'),
                           ('bastion',(212,124),'707b88'),('violet-skin',(216,101),'61578b'),
                           ('amber-lens',(98,98),'db994c'),('optic',(112,112),'47bbd2'),
                           ('freight',(217,136),'c65c26'),('alloy-ring',(104,104),'a1a0b0'),
                           ('terrace',(231,87),'251e2b'),('royal',(182,102),'3b2d41'),
                           ('jade-skin',(224,114),'1c8578'),('doors',(348,305),'70838d'),
                           ('wall',(222,205),'576372'),('lens-bank',(178,138),'336772'),
                           ('gallery',(385,68),'201a27'),('tank',(327,174),'ded1b1'),
                           ('collar',(235,203),'29283a'),('gun',(124,124),'1d232c'),
                           ('hub',(115,115),'cfbbdd'),('iris',(184,174),'aa764e'),
                           ('hatchway',(132,132),'373e43'),('keel',(213,102),'445567'),
                           ('arc-blue',(116,116),'56caf8'),('arc-amber',(116,116),'ffb453'),
                           ('arc-lilac',(116,116),'d5adff'),('arc-jade',(116,116),'4efcd3'),
                           ('arc-red',(116,116),'ff5b27'),('pilot',(125,125),'ff733b'),
                           ('nozzle',(153,173),'454352'),('receiver',(177,192),'657583'),
                           ('entry',(204,211),'627381'),('belly',(242,162),'8997a2'),
                           ('braid',(172,73),'f3aa34'),('lens-glass',(143,168),'132740')]:
        register(key,dims,'metal',stock(shade),key)
    for s in ships:
        signatures={}
        for p in s.patches:
            if p.paint:continue
            register(p.ink,(25,25),p.finish,p.rgb)
            dims=weight(s.name,p.index) if p.method else None
            if dims or p.bands:
                # Re-use genuinely matching paint runs across mirrored engines
                # and pairs of foils, including illumination and all metrology.
                sig=(p.ink,dims,tuple((str(q.paint['from']),str(q.paint['to']),
                     round(min(q.paint['a'],q.paint['b']),4),round(max(q.paint['a'],q.paint['b']),4),
                     q.ink) for q in p.bands))
                if sig in signatures:
                    links[p.key]=signatures[sig]
                else:
                    register(p.key,dims or (139,83),p.finish,p.rgb,s.name,p)
                    signatures[sig]=p.key
            elif s.name=='bastion' and not p.closed and max(p.size)>8 and p.finish=='metal':
                links[p.key]='rampart'
    links.update({'sounder.8.stern':'scanner','patrol.11.stern':'inspection','hearthline.26.stern':'port',
                  'bastion.35.stern':'gun','bastion.100.stern':'gun','frontier.0.stern':'violet-skin',
                  'sounder.9.bow':'lens-bank','sounder.99.bow':'lens-bank',
                  'hearthline.127':'tank','hearthline.201':'tank',
                  'hearthline.126.stern':'hatchway','hearthline.200.stern':'hatchway',
                  'patrol.7':'iris','patrol.8':'collar','patrol.12':'iris'})
    for k in (5,13,18):
        links[f'frontier.{k}']='collar'
        links[f'frontier.{k+3}.stern']='hub'
    for name,keys in [('bastion',(90,155)),('sounder',(95,185,189)),('hearthline',(122,196))]:
        for k in keys:links[f'{name}.{k}']='collar'
    links.update({'epsilon.268':'keel','epsilon.269':'belly','epsilon.270':'armour',
                  'epsilon.452':'armour','epsilon.453':'hullwhite',
                  'bastion.35':'nozzle','bastion.100':'nozzle'})
    links.update({'hearthline.0.stern':'seal','hearthline.1.stern':'tank',
                  'bastion.0.stern':'rampart','bastion.22.stern':'armour',
                  'crown.105.stern':'dock','crown.114.stern':'dock',
                  'sounder.2':'belly','sounder.3':'hullwhite',
                  'sounder.4':'duct','sounder.5':'duct','sounder.6.stern':'scanner'})
    for index in (114,116,118,120,188,190,192,194):
        for end in ('bow','stern'):
            links[f'hearthline.{index}.{end}']='freight'
    return parts,links

def atlas_layout(parts):
    # Guillotine-free skyline. Pitch four leaves the paint details aligned
    # to the mip levels and the five-pixel guard protects all four edges.
    scale=1.
    while True:
        size=lambda x:int(ceil((x*scale+2*BORDER)/4))*4
        skyline=np.zeros(SIZE//4,dtype=int)
        rects={}
        for key,value in sorted(parts.items(),key=lambda x:max(x[1][0])*2+min(x[1][0]),reverse=True):
            w,h=map(size,value[0])
            choices=[]
            for turn,(a,b) in enumerate(((w,h),(h,w))):
                top=np.lib.stride_tricks.sliding_window_view(skyline,a//4).max(axis=1)
                x=int(top.argmin())
                y=int(top[x])
                choices.append((y+b,y,x*4,a,b,turn))
            top,y,x,w,h,turn=min(choices)
            if top>SIZE:break
            skyline[x//4:(x+w)//4]=top
            rects[key]=(x,y,w,h,turn)
        if len(rects)==len(parts):
            print(len(rects),'tiles at',round(scale,3),'scale')
            return rects
        scale*=.974

class Cell:
    def __init__(self,w,h,finish,rgb):
        self.w,self.h=w,h
        self.finish=finish
        self.tint=rgb
        self.layers=[]
        self.draw=[]
        for fmt,value in zip(('RGB','L','L','L','RGB'),base(finish,rgb)):
            image=Image.new(fmt,(w,h),value)
            self.layers.append(image)
            self.draw.append(ImageDraw.Draw(image))

    def drawshape(self,kind,points,inks,width=1):
        if kind=='line':
            for draw,c in zip(self.draw,inks):
                if c is not None:draw.line(points,fill=c,width=width)
        else:
            for draw,c in zip(self.draw,inks):
                if c is not None:getattr(draw,kind)(points,fill=c)

    def seam(self,points,w=1):
        self.drawshape('line',[(x+1,y+1) for x,y in points],
                       (colour(self.tint*1.28+.045),159,85,155,None),w)
        self.drawshape('line',points,(colour(self.tint*.39+.006),69,162,75,None),w)

    def light(self,x,y,w,h,rgb):
        self.drawshape('rectangle',(x-1,y-1,x+w+1,y+h+1),((20,25,28),80,120,90,None))
        self.drawshape('rectangle',(x,y,x+w,y+h),base('light',stock(rgb)*1.56))

    def hatch(self,x,y,w,h,slant=0):
        f=min(4,int(w*.18),int(h*.18))
        points=[(x+f,y),(x+w-f,y),(x+w,y+f),(x+w-slant,y+h-f),
                (x+w-slant-f,y+h),(x+f-slant,y+h),(x-slant,y+h-f),(x,y+f)]
        self.drawshape('polygon',points,(colour(self.tint*.9),136,113,None,None))
        self.seam(points+points[:1])
        if min(w,h)>11:
            for i in (x+4,x+w-5):
                self.draw[0].rectangle((i,y+3,i+1,y+4),fill=(80,82,86))
                self.draw[1].rectangle((i,y+3,i+1,y+4),fill=68)

    def vent(self,x,y,w,h):
        self.drawshape('rectangle',(x-1,y-1,x+w+1,y+h+1),((42,47,57),86,108,171,None))
        for i in range(y,y+h,3):
            self.drawshape('line',[(x,i),(x+w,i)],(colour(self.tint*.66+.092),171,74,171,None))

    def angular(self,ship,k):
        w,h=self.w,self.h
        tide=ship in ('patrol','crown','lantern')
        steel=ship=='bastion'
        flight=ship=='frontier'
        repeat=3 if flight else 5 if steel else 4
        if self.finish=='glass' and (ship in ('epsilon','frontier','hearthline') or (ship=='lantern' and k==14)):
            self.glaze(ship)
            return
        # The Tide Guard originally used a glass shader for entire black
        # collectors and jade wings. Use coated vanes with metallic fillets.
        # Actual portholes, launch lenses and luminous strips keep their polish.
        coat={
            'epsilon':(151,23), 'bastion':(157,84), 'frontier':(149,39),
            'hearthline':(171,21), 'sounder':(155,32), 'crown':(130,99),
            'lantern':(114,64), 'patrol':(129,112),
        }[ship]
        if self.finish=='metal' and ship in ('epsilon','hearthline','frontier','sounder'):
            coat=(150,123)
        if self.finish=='light':return
        # Preserve the dark bronze ground of the Tide Guard and the broad
        # uninterrupted bands across the human ships' pressure shells.
        cols=max(2,round(w/(58 if tide or flight else 49)))
        rows=max(3,round(h/34))
        if ship=='hearthline' and k in range(50,54):cols,rows=3,5
        for j in range(rows):
            y0=round(j*h/rows)
            y1=round((j+1)*h/rows)
            stagger=.5*(j%2) if tide else 0.
            for i in range(-1 if tide or flight else 0,cols):
                x0=round((i+stagger)*w/cols)
                x1=round((i+1+stagger)*w/cols)
                ix=(i*31397+j*2371+k*1367)%113
                shade=.786+ix/113*.311 if tide else .833+ix/113*.245
                if tide:
                    shift=round((x1-x0)*.238)
                    pts=[(x0+shift,y0),(x1+shift,y0),(x1,y1),(x0,y1)]
                else:
                    shift=round((x1-x0)*.16) if flight else 0
                    pts=[(x0+shift,y0),(x1+shift,y0),(x1,y1),(x0,y1)]
                self.drawshape('polygon',pts,(colour(self.tint*shade),123+ix%11,coat[0]+ix%18-9,coat[1],None))
                self.seam([pts[3],pts[0],pts[1]])
                ex=x1-x0;ey=y1-y0
                if min(ex,ey)<17:continue
                if tide:
                    # Bonded outer leaves. The rivet line follows the
                    # leading edge of each plate. Only a few open to
                    # expose the recessed heat sinks and keyways below.
                    bronze=colour(self.tint*.54+np.array([.172,.081,.028]))
                    if ix%8 in (0,1,2):
                        f=x0+shift+3
                        leaf=[(f,y0+4),(x1+shift-6,y0+4),
                              (x1-5,y1-8),(x1-13,y1-4),(f-4,y1-4)]
                        self.drawshape('polygon',leaf,
                            (colour(self.tint*.592),91,coat[0]+8,coat[1]+23,None))
                        self.seam(leaf+leaf[:1])
                        for n in range(3):
                            a=f+9+n*6
                            self.drawshape('line',[(a,y0+8),(a-4,y1-8)],
                                (colour(self.tint*.24),63,146,88,None),3)
                            self.drawshape('line',[(a+2,y0+7),(a-2,y1-9)],
                                (bronze,151,87,148,None))
                    elif (i+j+k)%3==1:
                        a,b=x0+ex//3,y0+ey//3
                        for z in range(3):
                            retreat=z*4
                            self.drawshape('line',[(a+retreat,b),(a+retreat-4,b+6)],
                                           (colour(self.tint*.5),81,118,106,None),2)
                    elif (i+j+k)%4==0:
                        self.drawshape('line',[(x0+shift+4,y0+4),(x1-3,y0+4),
                                                (x1-8,y0+11)],(bronze,144,83,147,None),2)
                    for dx,dy in ((shift+4,4),(5,ey-5)):
                        self.drawshape('rectangle',(x0+dx,y0+dy,x0+dx+1,y0+dy+1),
                                       (bronze,167,78,156,None))
                elif steel or (i+j*3+k)%repeat==0:
                    self.hatch(x0+shift+4,y0+4,ex-shift-8,ey-9,shift)
                    if ex>=31 and ey>22 and (not flight or i>=cols//2):
                        self.vent(x0+ex//3,y0+ey//3,ex//3,ey//3)
                elif (i+3*j+k)%7==0 and i>=cols//3:
                    self.vent(x0+4,y0+6,ex//3,ey//3)
                elif ex>26 and not flight:
                    for dx in (5,ex-7):
                        self.drawshape('rectangle',(x0+dx,y0+6,x0+dx+1,y0+7),
                                       ((90,96,101),82,133,147,None))
        if ship=='sounder' and k in (9,99):
            for v in (.33,):
                y=int(v*h)
                for i in range(3):
                    self.light(int(w*.31+i*9),y,4,1,'72d4ff')
        if ship=='frontier' and k==0:
            y=round(.304*h)
            line=[(w*.18,y),(w*.482,y+3),(w*.514,y+9),(w*.831,y+9)]
            self.drawshape('line',line,((187,168,214),142,94,82,None),2)
        if ship=='bastion':
            for v in (.386,):
                y=round(v*h)
                for n in range(3):self.light(int(w*.648+n*8),y,3,1,'ffa662')
        if ship=='hearthline' and k in (50,51,52):
            self.hatch(5,4,w-11,min(28,h//4))
    def glaze(self,ship):
        w,h=self.w,self.h
        for y in range(h):
            k=.73+max(0,cos(tau*(y/h-.37)))**7*1.84
            self.drawshape('line',[(0,y),(w-1,y)],(colour(self.tint*k),127,68,67,None))
        for i in range(6):
            x=w*(i+1)/7
            self.drawshape('line',[(x-7,0),(x,h*.24),(x+5,h*.58),(x-7,h)],
                           ((34,40,54),154,104,162,None),2)
        if ship=='frontier':
            # A single command deck with slanted mullions, a dark coaming
            # below the windows and a narrow task light over the consoles.
            y=int(h*.414)
            self.drawshape('rectangle',(w*.09,y-3,w*.873,y+21),((15,24,41),93,91,71,None))
            for i in range(8):
                x0=int(w*(.106+i*.094))
                room=np.array([.164,.236,.391])*(.41+.16*(i%4))
                self.pane(x0,x0+round(w*.078),y,y+15,room)

    def pane(self,x0,x1,y0,y1,rgb):
        # Dark laminated glass at the top, warmer light at the work surface.
        if x1<=x0 or y1<=y0:return
        height=y1-y0
        self.drawshape('rectangle',(x0,y0,x1,y1),((16,27,41),79,68,49,(0,0,0)))
        for y in range(y0+1,y1):
            t=(y-y0)/height
            glow=rgb*(.058+.19*t+.20*max(0,1-abs(t-.69)*8))
            self.drawshape('line',[(x0+1,y),(x1-1,y)],(colour(rgb*.123+.011),89,57,73,colour(glow)))
        if x1-x0>10:
            self.drawshape('line',[(x0+2,y1-2),(x1-2,y1-2)],
                           ((78,85,89),134,95,121,colour(rgb*.46)))
    def stripes(self,p,ship):
        # Repaint the *original* strip bounds in the parameter coordinates of
        # their own hull. Rings that cross the dorsal seam wrap cleanly.
        def station(d):
            return round((self.w-1)*np.interp(d,p.stations,p.run))
        def azimuth(d):
            return round(self.h*np.interp(d,np.linspace(0,360,p.cols+1),p.wrap))
        limit=180 if p.mirror else 360
        for band in p.bands:
            spec=band.paint
            x0=station(spec['from'])
            x1=station(spec['to'])
            lo,hi=sorted((spec['a'],spec['b']))
            ink=list(base(band.finish,band.rgb))
            ink[1]=min(177,129+int(spec['lift']*140))
            for wrap in (-360,0,360):
                l=max(0,lo+wrap);r=min(limit,hi+wrap)
                if r<=l:continue
                y,z=azimuth(l),azimuth(r)
                if band.finish=='light' and (ship=='patrol' or
                        (p.method=='blade' and ship in ('lantern','crown'))) and x1-x0>36:
                    # A collector or field rail is a segmented conduit.
                    # Keep its bright core continuous around the bends.
                    w=x1-x0;h=max(1,z-y)
                    self.drawshape('rectangle',(x0,y,x1,z),
                        (colour(band.rgb*.077),94,89,129,colour(band.rgb*.052)))
                    middle=y+h*.43
                    for v in [y,z]:
                        self.drawshape('line',[(x0,v),(x1,v)],
                            ((104,76,56),154,83,190,(0,0,0)))
                    self.drawshape('line',[(x0,middle),(x1,middle)],
                        (colour(band.rgb*.31),95,76,51,colour(band.rgb*.344)),
                        max(1,round(h*.21)))
                    if h>=6:
                        step=16 if ship=='crown' else 23
                        for u in range(x0+step,x1-2,step):
                            self.drawshape('line',[(u,y),(u-3,z)],
                                ((27,23,33),158,114,158,(2,1,1)),2)
                            self.drawshape('line',[(u+2,y),(u-1,z)],
                                ((125,85,65),163,84,164,(3,2,1)))
                    continue
                if band.finish=='light' and self.finish=='glass' and z-y>5 and x1-x0>16:
                    count=max(2,round((x1-x0)/15))
                    for i in range(count):
                        u=x0+round((x1-x0)*i/count)
                        v=x0+round((x1-x0)*(i+1)/count)
                        self.pane(u,v,y,z,band.rgb*(.39+.098*((i*11+5)%4)))
                    continue
                if band.finish=='light' and self.finish!='glass' and z-y>=4 and x1-x0<23:
                    self.pane(x0,x1,y,z,band.rgb*(.46+.065*((x1+y)%5)))
                    continue
                self.drawshape('rectangle',(x0,y,max(x0,x1-1),max(y,z-1)),ink)
                if band.finish!='light' and x1-x0>62 and z-y>14:
                    # Broad bands cover several independent panels. Rivet
                    # rows and hatch marks remain visible through overpaint.
                    for u in range(x0+20,x1-6,37):
                        line=[(u,y+1),(u+2,z-2)]
                        self.drawshape('line',line,(colour(band.rgb*.61),91,139,73,None))
                        for v in (y+5,z-6):
                            self.drawshape('rectangle',(u+4,v,u+5,v+1),
                                           (colour(band.rgb*.51),72,None,None,None))


    def hardware(self,name):
        from diplomats_trim import detail
        if detail(self,name,stock,colour,base):return
        w,h=self.w,self.h
        if name in ('scanner','inspection','port'):
            x,y=w//2,h//2
            radius=min(x,y)-1
            if name=='inspection':
                self.drawshape('rectangle',(0,0,w,h),base('light',stock('ffe698')*2.5))
            else:
                for i,r in enumerate((.983,.943,.72,.67,.416,.38,.168,.122)):
                    t=round(r*radius)
                    self.drawshape('ellipse',(x-t,y-t,x+t,y+t),
                      (colour(self.tint*(.55 if not i%2 else 1.04)),84 if i%2==0 else 145,91,158,None))
                for i in range(16):
                    a=i*tau/16
                    pts=[(x+r*radius*sin(a),y+r*radius*cos(a)) for r in (.14,.98)]
                    self.drawshape('line',pts,(colour(self.tint*.39),76,88,133,None))
                if name=='scanner':
                    self.light(x-6,y-3,11,6,'56dfff')
                    self.drawshape('polygon',[(x,y-radius+1),(x-6,y-radius+13),(x+6,y-radius+13)],
                                   ((231,190,108),141,115,91,None))
                else:
                    self.drawshape('line',[(x-radius//2,y),(x+radius//2,y)],((40,46,53),57,161,97,None),3)
        elif name=='tread':
            for j in range(4):
                x=round(j*w/4)
                self.hatch(x+2,6,w//4-3,h-12)
                for y in range(14,h-12,5):self.seam([(x+7,y),(x+w//4-6,y)])
        elif name=='rail':
            for x in range(-h,w+h,15):
                self.drawshape('line',[(x,0),(x+h*.65,h)],((26,28,35),111,142,83,None),8)
        elif name in ('cargo-end','cargo-cover'):
            self.hatch(2,2,w-5,h-5)
            for x in range(11,w-8,13):self.seam([(x,9),(x,h-9)],2)
            if name=='cargo-end':
                for x in (8,w-23):
                    self.vent(x,9,14,h-18)
                    self.light(x+3,h//2,8,3,'ffb448')
        elif name=='rampart':
            self.hatch(2,2,w-5,h-5)
            self.hatch(12,12,w-25,h-25,5)
            self.vent(24,26,w//4,h-52)
            for n in range(3):self.light(w-34-n*14,29,7,2,'ff9f49')

def make(ships,folder):
    parts,links=gather(ships)
    layout=atlas_layout(parts)
    maps=[Image.new(mode,(SIZE,SIZE),value) for mode,value in
          [('RGB',(53,61,70)),('L',127),('L',112),('L',81),('RGB',(0,0,0))]]
    coords={"_size":SIZE}
    for key,(x,y,w,h,turn) in layout.items():
        _,finish,rgb,style,p=parts[key]
        a,b=(h,w) if turn else (w,h)
        c=Cell(a-BORDER*2,b-BORDER*2,finish,rgb)
        if p:
            c.angular(style,p.index)
            c.stripes(p,style)
        elif style!='swatch':
            c.hardware(style)
        for image,src in zip(maps,c.layers):
            if turn:src=src.transpose(Image.Transpose.ROTATE_90)
            array=np.asarray(src)
            pad=[(BORDER,BORDER)]*2+([(0,0)] if array.ndim==3 else [])
            image.paste(Image.fromarray(np.pad(array,pad,mode='edge')),(x,y))
        coords[key]=(x+BORDER+.5,y+BORDER+.5,x+w-BORDER-.5,y+h-BORDER-.5,turn)
    coords.update({k:coords[v] for k,v in links.items()})
    (folder/'regions.json').write_text(json.dumps(coords))
    bake(folder,*maps)

def bake(folder,albedo,height,roughness,metal,emission):
    rng=np.random.default_rng(8215)
    def values(image):return np.asarray(image,dtype=np.float32)
    def noise(w,h):
        src=rng.normal(128,36,size=(h,w)).clip(0,255).astype('uint8')
        return (values(Image.fromarray(src).resize((SIZE,SIZE),Image.Resampling.BILINEAR))-128)/36.
    def rgb(a):return Image.fromarray(a.clip(0,255).astype('uint8'))
    grain=noise(SIZE,SIZE)
    streak=noise(54,721)
    swab=noise(106,117)
    relief=values(height.filter(ImageFilter.GaussianBlur(.73)))
    dy,dx=np.gradient(.011*(relief+grain*1.53+streak))
    vector=np.dstack((-dx,dy,np.ones_like(dx)))
    vector*=127/np.linalg.norm(vector,axis=2)[:,:,None]
    rgb(vector+128).save(folder/'Relief.jpg',quality=85,subsampling=0)
    del vector,dx,dy
    occlusion=values(height)-values(height.filter(ImageFilter.GaussianBlur(4)))
    worn=np.clip((grain+.3*swab+.047*np.maximum(0,occlusion)-2.59)*.732,0,1)
    grime=np.clip(-streak*.49-swab*.42+.164*grain-.84,0,1)
    shade=.984+.021*swab+.014*streak+.0031*np.minimum(occlusion,0)+.0011*np.maximum(occlusion,0)-grime*.164
    canvas=values(albedo)*shade[:,:,None]+grain[:,:,None]*2.86
    canvas+=(worn[:,:,None]*(167-canvas))*.63
    rgb(canvas).save(folder/'Livery.jpg',quality=89,subsampling=0)
    del canvas
    # Bare edges show through the enamel. The same streaks that break up
    # the normal response also polish the exposed metal along the draw.
    relief=np.minimum(0,occlusion)
    rim=np.clip((occlusion-12)*.037,0,1)
    rough=values(roughness)+swab*8.3+grime*34+grain*1.9+streak*3.1
    rough+=np.where((rough>84)&(rough<130),19,0)
    packed=np.dstack((255+relief,np.clip(rough-9*rim-15*worn-.32*relief,61,224),
                      values(metal)+worn*87-grime*13+rim*22))
    rgb(packed).save(folder/'Alloy.jpg',quality=79,subsampling=2)
    emission.save(folder/'Fields.png',optimize=True)
    print('Maps',sum((folder/name).stat().st_size for name in ('Relief.jpg','Livery.jpg','Alloy.jpg','Fields.png')))

if __name__=='__main__':
    out=Path(sys.argv[1])
    Image.frombytes('L',(512,512),(out/'plating.raw').read_bytes()).transpose(Image.Transpose.FLIP_TOP_BOTTOM).save(out/'plating.png')
    make([Ship(out,name) for name in FLEET],out)
