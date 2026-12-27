"""Original faction finish atlas for the captured Yard mesh colours.
Run after envoys-source.mjs using Python 3, Pillow and NumPy.
"""
import json
import sys
from pathlib import Path
from math import sin, cos, pi
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import numpy as np
from envoys_trim import trim

# G is perceptual roughness, B is the exposed metal fraction. Most of a
# painted hull is dielectric. Keep the fasteners and cut edges distinct.
AIR=(255,157,26)
ALLOY=(255,118,195)
GLASS=(255,73,13)
ROUGH=(255,193,65)
# Votive heat lacquer, Meridian gold leaf, Needle hardcoat, two generations
# of hive shell and Relay's dark ceramic shielding.
SHELL=[(255,145,46),(255,136,155),(255,136,54),
       (255,162,23),(255,150,31),(255,155,86)]
GREY=(101,119,134)
IRON=(55,67,83)
CHAR=(19,25,34)
BLACK=(12,16,23)
IVORY=(232,222,209)
MOSS=(107,137,59)
RUST=(183,94,51)
ACID=(197,236,82)


def rgb(v):
    return tuple(min(255,max(0,round(x))) for x in v)


def scale(c,s):
    return rgb(q*s for q in c)


def mix(a,b,u):
    return rgb(x+(y-x)*u for x,y in zip(a,b))


def swatch(ship,shape,index,emission=1):
    patch=next(p for p in ship['patches'] if p['type']==shape and p['ordinal']==index)
    start=patch['offset']*3
    layer=ship['layers'][patch['layer']]
    pigment=layer['colors'][start:start+3]
    def srgb(c):return 12.92*c if c<.0031308 else 1.055*c**(1/2.4)-.055
    return rgb(255*srgb(x/emission) for x in pigment)


class Paint:
    def __init__(self):
        self.rng=np.random.default_rng(3306)
        # Rasterise the vector cuts at the delivered resolution. Construction
        # coordinates remain in the same atlas grid as the Blender charts.
        self.size=2560,3840
        self.scale=self.size[0]/2048
        self.base=Image.new('RGB',self.size,BLACK)
        self.height=Image.new('L',self.size,117)
        self.coat=Image.new('RGB',self.size,AIR)
        self.emit=Image.new('RGB',self.size)
        self.layers=[ImageDraw.Draw(i) for i in (self.base,self.height,self.coat,self.emit)]

    def grid(self,seq):return tuple(round(x*self.scale) for x in seq)

    def values(self,c,h,m,e):return zip(self.layers,(c,int(h),m,e or (0,0,0)))

    def rect(self,rect,c,h=130,m=AIR,e=None,r=0):
        bounds=self.grid(rect)
        for d,v in self.values(c,h,m,e):d.rounded_rectangle(bounds,round(self.scale*r),v)

    def poly(self,pts,c,h=130,m=AIR,e=None):
        points=list(map(self.grid,pts))
        for d,v in self.values(c,h,m,e):d.polygon(points,v)

    def line(self,pts,c,w=2,h=130,m=AIR,e=None):
        points=list(map(self.grid,pts))
        for d,v in self.values(c,h,m,e):d.line(points,v,round(w*self.scale))

    def circle(self,x,y,r,c,h=130,m=ALLOY,e=None):
        bounds=self.grid((x-r,y-r,x+r,y+r))
        for d,v in self.values(c,h,m,e):d.ellipse(bounds,v)

    def joint(self,pts,c,width=3):
        self.line(pts,scale(c,.54),width+3,108,ROUGH)
        self.line([(x,y+2) for x,y in pts],mix(c,IVORY,.21),width+1,143,ALLOY)
        self.line(pts,BLACK,width,73,ROUGH)

    def pin(self,x,y):
        self.circle(x,y,3,CHAR,88)
        self.circle(x,y,2,GREY,144)
        self.circle(x,y,1,BLACK,102)

    def lens(self,x,y,w,c):
        self.rect((x-3,y-2,x+w+3,y+6),BLACK,77,ROUGH,r=2)
        self.rect((x,y,x+w,y+4),scale(c,.57),135,GLASS,scale(c,.78))
        self.line([(x+2,y+1),(x+w-2,y+1)],IVORY,1,151,GLASS,c)

    def grille(self,x,y,width,h,slats):
        self.rect((x-3,y-3,x+width+3,y+h+3),GREY,134,ALLOY,r=5)
        self.rect((x,y,x+width,y+h),BLACK,71,ROUGH,r=3)
        for i in range(1,slats):
            a=y+int(h*i/slats)
            self.line([(x+4,a),(x+width-4,a)],IRON,4,111,ROUGH)
            self.line([(x+4,a),(x+width-4,a)],GREY,1,136,ALLOY)

    def skin(self,k,y,a,b,edge,hot):
        # Plates run from station to station. Leave the first and last
        # few texels in the base colour to protect oblique, distant views.
        mat=SHELL[k]
        self.rect((0,y,703,y+255),a,m=mat)
        self.rect((704,y,1471,y+255),b,m=mat)
        self.rect((1472,y,1855,y+255),edge,m=ALLOY)
        self.rect((1856,y,2047,y+79),scale(hot,.27),126,GLASS,scale(hot,.92))
        self.rect((1856,y+80,2047,y+143),scale(hot,.43),120,GLASS,scale(hot,.81))
        self.rect((1856,y+144,2047,y+255),a,m=mat)
        for x in (1874,1884,2017,2027):
            self.line([(x,y+3),(x,y+74)],scale(hot,.37),3,109,ALLOY,scale(hot,.56))
        self.line([(1862,y+41),(2043,y+41)],scale(hot,.43),9,151,GLASS,hot)
        for x in (1873,1962,2013):
            self.line([(x,y+83),(x,y+139)],scale(hot,.34),4,98,GLASS,scale(hot,.72))
        # A different panel rhythm and tool language for each ship.
        cuts=[[97,224,386,525,611],[68,171,266,427,546,631],
              [153,276,514,633],[123,301,432,586],
              [82,168,239,349,448,536,625],[112,234,359,475,586]][k]
        for i,(x,z) in enumerate(zip([4]+cuts,cuts+[699])):
            d=(i%3-1)*11
            finish=(255,mat[1]+(7,-5,2,-8)[(i+k)%4],mat[2])
            self.rect((x,y+5,z,y+250),scale(a,(.966,1.05,1.015,.939)[i%4]),129+i%4*2,finish)
            if i:
                self.joint([(x,y+5),(x,y+44),(x+d,y+66),(x+d,y+187),(x,y+209),(x,y+251)],a)
            for py in (21,232):self.pin(x+11,y+py)
            if i%3==1:
                self.line([(x+16,y+32),(z-12,y+32)],mix(a,IVORY,.18),2,149)
                self.line([(x+16,y+39),(z-12,y+39)],scale(a,.59),3,107)
        self.joint([(6,y+83),(125,y+83),(156,y+61),(433,y+61),
                    (473,y+92),(580,y+92),(605,y+69),(697,y+69)],a,2)
        self.joint([(7,y+187),(282,y+187),(327,y+167),(493,y+167),
                    (548,y+207),(697,y+207)],a,2)
        if k==0:
            # Kraylor armour with gilt rub strips and angular purge slots.
            for dx in (0,21,126):
                self.poly([(407+dx,y+4),(421+dx,y+4),(481+dx,y+128),
                           (419+dx,y+251),(405+dx,y+251),(467+dx,y+128)],edge,147,ALLOY)
            self.grille(237,y+91,105,63,8)
            for j in range(3):self.lens(553+j*32,y+113,20,hot)
            for j in range(4):
                x=729+186*j
                self.poly([(x,y+196),(x+91,y+183),(x+177,y+249),(x+134,y+249)],
                          scale(edge,.931),142,ALLOY)
                self.joint([(x,y+13),(x+81,y+76),(x+81,y+184),(x+142,y+246)],b)
                self.grille(x+98,y+117,54,39,5)
        elif k==1:
            # Arlenian leaf filigree runs parallel to the vacuums between
            # the six outer spines. Meridian inlays carry alignment teeth.
            for x,w,c in [(0,704,a),(704,768,b)]:
                for j in (51,208):
                    self.line([(x+8,y+j),(x+w-9,y+j)],scale(a,.698),6,102,ALLOY)
                    self.line([(x+8,y+j+2),(x+w-9,y+j+2)],a,3,157,ALLOY)
                for q in range(5):
                    u=x+26+q*int((w-41)/5)
                    v=u+int((w-41)/5)
                    self.joint([(u,y+131),((u+v)//2,y+65),(v,y+131),
                                ((u+v)//2,y+193),(u,y+131)],c)
                    if q%2==1:
                        self.line([(u+17,y+131),(v-17,y+131)],scale(a,.68),11,91,ROUGH)
                        self.line([(u+25,y+131),(v-25,y+131)],a,5,163,GLASS,scale(hot,.71))
        elif k==2:
            # Recessed plum facets and pink optical paths across the very
            # long, narrow wing surfaces of the Exuari interceptor.
            self.grille(313,y+86,116,53,7)
            for q in range(9):
                x=726+q*82
                self.joint([(x,y+8),(x+28,y+37),(x+28,y+137),(x+62,y+244)],b,2)
                if q in (2,6):self.grille(x+37,y+67,43,52,6)
            for yy in (21,206):
                self.line([(714,y+yy),(1324,y+yy),(1394,y+yy+24),(1466,y+yy+24)],scale(hot,.5),9,147,ALLOY)
                self.line([(738,y+yy),(1291,y+yy)],hot,3,149,GLASS,scale(hot,.64))
            for j in range(4):self.lens(246+j*76,y+193,46,hot)
        elif k in (3,4):
            # Nested chitin plates, chemosensory spots and feathered seams.
            for i in range(7):
                x=708+104*i
                self.poly([(x,y+8),(x+89,y+8),(x+135,y+87),(x+87,y+242),
                           (x,y+242),(x+44,y+91)],scale(b,.995 if i%2 else .91),139,mat)
                self.joint([(x+9,y+10),(x+47,y+95),(x+2,y+243)],b)
                self.line([(x+39,y+12),(x+69,y+94),(x+59,y+143)],mix(b,hot,.45),4,150)
                for dx in (67,81,94):
                    self.circle(x+dx,y+111-abs(dx-82),4,scale(hot,.68),161,GLASS,scale(hot,.52))
            for x in (148,333,513):
                for j in range(5):
                    q=x+j*16
                    self.joint([(q,y+154),(q+22,y+116),(q+11,y+93)],a,3)
                self.lens(x+18,y+194,39,hot)
        else:
            # Each Relay bank has a recessed service face and paired
            # vertical latches at its perimeter, as on the original cubes.
            for x,w,c in [(0,704,a),(704,768,b)]:
                xx=x+w-15
                self.rect((x+12,y+15,xx,y+241),scale(c,.61),98,ROUGH,r=12)
                self.rect((x+22,y+21,xx-10,y+235),scale(c,.969),145,ALLOY,r=9)
                self.grille(x+89,y+63,153,124,11)
                self.grille(xx-225,y+63,151,124,11)
                self.rect((x+w//2-73,y+55,x+w//2+73,y+201),scale(c,.68),112,ROUGH,r=7)
                for j in range(3):self.lens(x+w//2-52,y+93+j*24,104,hot)
                for q in (x+53,xx-41):
                    for h in (42,193):
                        self.rect((q-8,y+h,q+8,y+h+25),GREY,169,ALLOY,r=3)
                        self.pin(q,y+h+13)
        # Longitudinal finishing on coils, spars and queen horns.
        for q in range(6):
            x=1485+q*61
            self.joint([(x,y+6),(x,y+67),(x+18,y+94),(x+18,y+171),(x,y+193),(x,y+249)],edge,2)
            self.pin(x+34,y+49)
            self.pin(x+34,y+205)
        for v in (92,164):
            self.line([(1479,y+v),(1848,y+v)],scale(edge,.73),5,116,ALLOY)
        self.line([(1482,y+128),(1846,y+128)],mix(edge,IVORY,.39),15,151,ALLOY)
        for x in (1526,1624,1776):
            self.line([(x,y+122),(x,y+133)],scale(edge,.55),3,87,ALLOY)


    def hardware(self,core,steel,glass):
        for x,w,c in [(0,704,core),(704,512,steel)]:
            self.rect((x,1536,x+w-1,1791),c,m=ALLOY)
            for i in range(4):
                a=x+int(w*i/4)
                b=x+int(w*(i+1)/4)
                self.rect((a+9,1546,b-7,1780),scale(c,.65),87,ROUGH,r=7)
                self.rect((a+13,1550,b-11,1776),mix(c,GREY,.13),143,ALLOY,r=7)
                self.grille(a+29,1573,b-a-56,64,7)
                for j in range(3):
                    q=1665+26*j
                    self.joint([(a+27,q),(b-23,q)],c,2)
                self.lens(a+41,1743,32,(229,114,49))
        self.rect((1216,1536,1727,1791),IRON,115,ROUGH)
        for x in range(1233,1691,47):
            self.rect((x,1549,x+29,1776),GREY,158,ALLOY,r=4)
            self.rect((x+8,1553,x+27,1762),CHAR,192,ALLOY,r=3)
            self.line([(x+4,1562),(x+4,1760)],IVORY,2,178)
            self.pin(x+11,1768)
        self.rect((1728,1536,2047,1791),IRON,92,ALLOY)
        for j in range(28):
            a=j*2*pi/28
            self.line([(1887+64*sin(a),1664+53*cos(a)),(1887+141*sin(a),1664+115*cos(a))],
                      GREY,11,158,ALLOY)
        self.circle(1887,1664,66,BLACK,61,ROUGH)
        self.circle(1887,1664,49,IRON,174,ALLOY)
        self.rect((0,1792,447,2047),BLACK,113,ROUGH)
        for x,w in [(8,128),(143,149),(298,139)]:
            self.rect((x,1803,x+w,2036),GREY,166,ALLOY,r=9)
            self.rect((x+6,1810,x+w-6,2029),scale(glass,.72),103,GLASS,r=5)
            for j in range(1815,2017):
                v=1-min(1,abs(j-1880)/130)
                self.line([(x+9,j),(x+w-8,j)],mix(glass,(88,146,176),v*v*.55),1,114,GLASS)
            self.line([(x+11,1884),(x+w//2,1872),(x+w-9,1878)],(158,206,227),2,122,GLASS)
            for j in range(3):self.lens(x+21+j*32,1985,15,(162,209,226))
        self.rect((448,1792,703,2047),CHAR,m=ROUGH)
        self.grille(466,1811,220,178,18)
        for x in (479,531,584,635):self.lens(x,2009,37,(249,157,75))
        self.rect((704,1792,959,2047),core,m=ROUGH)
        for x in range(717,939,26):
            self.rect((x,1801,x+15,2038),scale(core,1.47),150,ALLOY)
            self.line([(x+2,1804),(x+2,2036)],GREY,2,158,ALLOY)
        self.rect((960,1792,1215,2047),GREY,m=ALLOY)
        self.rect((972,1804,1203,2034),IRON,116,ROUGH,r=7)
        self.grille(998,1841,163,109,13)
        for x in range(992,1149,28):
            self.line([(x,1979),(x+18,2013)],(227,175,77),14,154)
        self.rect((1216,1792,1471,2047),IVORY,m=AIR)
        for j in (1833,1997):
            self.joint([(1224,j),(1277,j),(1298,j+13),(1460,j+13)],IVORY,2)
        self.rect((1472,1792,1727,2047),CHAR,m=ROUGH)
        for j in range(9):
            x=1482+j*27
            self.line([(x,1804),(x+12,1920),(x,2036)],IRON,13,146,ROUGH)
        self.rect((1728,1792,2047,2047),MOSS,m=AIR)
        for y in range(1824,2033,48):
            for x in range(1764+int((y-1824)/48)%2*21,2027,46):
                self.circle(x,y,21,CHAR,103)
                self.circle(x,y,17,scale(ACID,.48),132,AIR)
                self.circle(x,y,12,scale(ACID,.87),153,GLASS,scale(ACID,.58))

    def marks(self,families):
        """Cut small transfer marks into the actual inspection surfaces.
        They are keyed to the native livery, independent of their size in UV."""
        for k,(shell,wings,edge,light) in enumerate(families):
            y=256*k
            # Raised keys for the four grip positions of a maintenance frame.
            for j,x in enumerate((47,212,478,562)):
                v=y+41+(j%2)*164
                self.rect((x-2,v-3,x+32,v+4),mix(shell,BLACK,.49),99,ROUGH,r=3)
                for t in range(7):
                    h=v-1+(t%2)
                    self.line([(x+4*t,h),(x+4*t+1,h+2)],mix(edge,IVORY,.27),1,164,ALLOY)
            if k==0:
                # Pointed bronze valve indices, thermal warning inlay.
                for j in range(4):
                    x=88+22*j
                    self.poly([(x,y+105),(x+17,y+105),(x+26,y+134),(x+8,y+153),
                               (x+18,y+134)],edge,154,ALLOY)
                    self.pin(x+11,y+111)
                for x in [711,795,984,1170,1355]:
                    for j in range(6):
                        self.line([(x+j*6,y+153),(x+5+j*6,y+162)],edge,2,145,ALLOY)
                # Receiver flange with inward-facing quadrants.
                for i in range(64):
                    a=2*pi*i/64
                    r=92 if i%4 else 83
                    self.line([(1888+cos(a)*r,1664+sin(a)*r),
                               (1888+cos(a)*99,1664+sin(a)*99)],mix(edge,IVORY,.2),2,167,ALLOY)
            if k==1:
                # Gold alignment vernier and the split navigation rose.
                for i in range(46):
                    x=1481+8*i
                    length=27 if i%5==0 else 16
                    self.line([(x,y+17),(x,y+17+length)],mix(edge,BLACK,.68),2,79,ROUGH)
                    self.line([(x+2,y+17),(x+2,y+17+length)],mix(edge,IVORY,.48),1,144,ALLOY)
                for x in (97,358,621):
                    for sign in (-1,1):
                        self.line([(x,y+77),(x+sign*22,y+127),(x,y+186)],
                                  mix(shell,edge,.76),4,154,ALLOY)
                    self.lens(x-7,y+127,14,light)
            if k==2:
                # Deep sight rails and exposed lens paths.
                for y0 in (y+113,y+127,y+141):
                    self.line([(34,y0),(91,y0),(119,y0-15),(214,y0-15)],BLACK,6,84,ROUGH)
                    self.line([(39,y0),(91,y0),(119,y0-15),(213,y0-15)],mix(shell,light,.62),2,147,ALLOY)
                    self.lens(164,y0-17,33,light)
                for j in range(12):
                    self.line([(346+j*7,y+163),(351+j*7,y+174)],IVORY if j%3==0 else edge,2,155,ALLOY)
            if k in (3,4):
                # A scout's elongated spiracles differ from the scales
                # around an incubation well. Each pair has a recessed spine.
                for j in range(7):
                    x=733+j*104
                    for n in range(5):
                        a=x+27-n*2.7
                        b=y+126+n*7
                        sign=1 if k==3 else -1
                        self.line([(a,b),(a+21,b+sign*13),(a+42,b+sign*11)],scale(wings,.47),3,98,ROUGH)
                        self.line([(a,b-2),(a+21,b+sign*13-2),(a+42,b+sign*11-2)],mix(wings,edge,.49),1,167,ALLOY)
                if k==4:
                    for j in range(6):
                        x=1499+59*j
                        self.poly([(x-21,y+127),(x,y+68),(x+21,y+127),(x,y+182)],mix(edge,IVORY,.56),167,ALLOY)
                        self.poly([(x-14,y+127),(x,y+85),(x+14,y+127),(x,y+159)],shell,112,AIR)
                        self.circle(x,y+127,6,edge,151,ALLOY,scale(light,.51))
            if k==5:
                # Differential buses terminate at a bank of sequencer pins.
                for x in (24,738):
                    for j in range(6):
                        a=x+462+j*12
                        self.line([(a-102,y+199),(a-92,y+213),(a,y+213),(a+17,y+193)],
                                  mix(shell,light,.55),1,153,ALLOY)
                        self.circle(a+17,y+193,3,edge,159,ALLOY)
                for i in range(24):
                    a=2*pi*i/24
                    x,v=1152+cos(a)*89,2688+sin(a)*89
                    self.circle(x,v,5,BLACK,93,ROUGH)
                    self.circle(x,v,2,light,133,GLASS,scale(light,.44))

    def bake(self,directory,ships):
        names=['votive','meridian','needle','carapace','queen','relay']
        ids=[('hull',1,'blade',0,'hull',2),('hull',0,'hull',2,'hull',1),
             ('hull',0,'wing',0,'hull',2),('hull',1,'blade',0,'hull',3),
             ('hull',1,'blade',0,'hull',13),('box',0,'box',2,'orbit',0)]
        families=[]
        for k,name in enumerate(names):
            ship=ships[name]
            a,b,c=[swatch(ship,*ids[k][j:j+2]) for j in (0,2,4)]
            glow=next(p for p in ship['patches'] if p['layer']=='light')
            hot=swatch(ship,glow['type'],glow['ordinal'],2.1 if k==1 else 1.8)
            families.append((a,b,c,hot))
            self.skin(k,k*256,a,b,c,hot)
        self.hardware(swatch(ships['votive'],'hull',0),swatch(ships['relay'],'orbit',0),
                      swatch(ships['needle'],'hull',1))
        trim(self,families,(AIR,ALLOY,GLASS,ROUGH,CHAR,BLACK,IRON,GREY,IVORY,scale,mix))
        # A dome may contain three decks. The repeating outer ribs and
        # separate window lights put these at the same scale as a single
        # watch station. The active span is chosen in the Blender UV pass.
        for layer in (self.base,self.coat,self.height,self.emit):
            row=layer.crop(self.grid((0,2048,2048,2304))).resize(self.grid((2048,84)),Image.Resampling.LANCZOS)
            for deck in range(3):layer.paste(row,self.grid((0,2051+deck*84)))
        for k,(shell,wings,edge,light) in enumerate(families):
            y=k*256
            if k in (0,2,3,4):
                # Recess the conduits along the upper face. A raised rail
                # catches glancing light over each dark service channel.
                for v in ((54,164) if k==0 else (49,184)):
                    route=[(714,y+v),(825,y+v),(862,y+v+12),(1046,y+v+12),
                           (1102,y+v-6),(1455,y+v-6)]
                    self.line(route,scale(wings,.34),9,76,ROUGH)
                    self.line([(u,b-4) for u,b in route],mix(wings,edge,.32),3,153,ALLOY)
                    for j in range(4):
                        x=1138+j*65
                        self.rect((x,y+v-16,x+26,y+v+3),GREY,149,ALLOY,r=3)
                        self.rect((x+3,y+v-14,x+23,y+v+1),scale(wings,.61),94,ROUGH)
                        self.lens(x+6,y+v-9,14,light)
                for j in range(5):
                    x=754+142*j
                    self.grille(x,y+91,67,47,6)
                    self.pin(x+81,y+103)
                    self.pin(x+81,y+125)
            if k in (0,2,4):
                for x in (64,174,334,538):
                    for v in (20,209):
                        self.rect((x,y+v,x+55,y+v+14),scale(shell,.52),89,ROUGH,r=4)
                        self.line([(x+4,y+v+3),(x+51,y+v+3)],edge,3,142,ALLOY)
                        for j in range(4):self.pin(x+8+12*j,y+v+9)
        self.marks(families)
        # Bake light spill, pigment wear and tangent-space highlights. Do
        # not rely on run-time noise, a shader injection or canvas uploads.
        self.emit=ImageChops.add(self.emit,self.emit.filter(ImageFilter.GaussianBlur(7)).point(lambda v:v*.22))
        for _ in range(7421):
            x,y=self.rng.integers(4,[2042,3067]).tolist()
            if y<1536 and x>1856:continue
            d=int(self.rng.exponential(5))+1
            stroke=[self.grid((x,y)),self.grid((x+d,y+(x%4)-2))]
            self.layers[0].line(stroke,IRON if x%2 else GREY)
            self.layers[1].line(stroke,109)
        relief=self.height.filter(ImageFilter.GaussianBlur(1.21))
        norm=Image.new('RGB',self.base.size)
        patches=Image.fromarray(self.rng.normal(.993,.031,(188,202)).astype('f'))
        patches=patches.resize(self.base.size,Image.Resampling.BICUBIC)
        width,height=self.size
        for j in range(0,height,128):
            y0,y1=max(j-5,0),min(height,j+133)
            region=(0,y0,width,y1)
            pad=(0,j-y0,width,j+128-y0)
            h=(np.asarray(relief.crop(region)).astype('f')-130)/88
            dye=np.asarray(self.base.crop(region)).astype('f')
            metal=np.asarray(self.coat.crop(region)).astype('f')
            dust=self.rng.normal(0,.0185,h.shape).astype('f')
            wash=np.asarray(patches.crop(region))-.993
            dye*=(.993+dust+wash+.21*np.minimum(h,0))[:,:,None]
            # A broad dry wash and fine grit break up the big specular bands.
            # Expose stronger reflections only on the proud edges of a seam.
            rim=np.clip((h-.11)*4,0,1)
            rough=np.maximum(0,-h)
            metal[:,:,1]=np.clip(metal[:,:,1]+dust*196-238*wash+rough*39-rim*11,62,227)
            metal[:,:,2]=metal[:,:,2]*(1-.42*rough)+rim*27
            dy,dx=np.gradient(h+dust*.17)
            n=np.stack((-dx*3.2,dy*3.2,np.ones_like(h)),axis=2)
            n=127.5*(n/np.linalg.norm(n,axis=2,keepdims=True)+1)
            for target,arr in [(self.base,dye),(self.coat,metal),(norm,n)]:
                target.paste(Image.fromarray(np.clip(arr,0,255).astype('uint8')).crop(pad),(0,j))
        for name,image,w,q in [('pigment',self.base,width,87),('normal',norm,2048,85),
                                ('surface',self.coat,1024,86),('radiance',self.emit,1280,86)]:
            image.resize((w,3*w//2),Image.Resampling.LANCZOS).save(directory/(name+'.jpg'),quality=q,subsampling=0)


if __name__=='__main__':
    directory=Path(sys.argv[1])
    Paint().bake(directory,json.loads((directory/'fleet.json').read_text()))
