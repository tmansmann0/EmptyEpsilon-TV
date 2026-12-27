"""Enamel, oil and interference colours shared by the three inspectors.
python3 tools/hangars/inspector_texture.py /tmp/inspector
"""
from pathlib import Path
from math import sin,cos,pi
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

JET=(19,24,27)
IRON=(50,56,59)
SLATE=(96,105,107)
NICKEL=(167,166,145)
BRASS=(180,125,70)
PARCHMENT=(231,217,179)
KHAKI=(178,157,120)
CLAY=(162,58,32)
GOLD=(222,147,44)
MARINE=(42,82,81)
CYAN=(104,228,213)
AMBER=(255,152,45)
PAPER=(247,231,204)
OXBLOOD=(103,38,31)
PAINT=[JET,IRON,SLATE,NICKEL,BRASS,PARCHMENT,KHAKI,CLAY,GOLD,MARINE,CYAN,AMBER,PAPER,OXBLOOD]


def paint(directory):
    rng=np.random.default_rng(93)
    rgb=Image.new('RGB',(1024,1024),IRON)
    emit=Image.new('RGB',rgb.size)
    height=Image.new('L',rgb.size,128)
    rough=Image.new('RGB',rgb.size,(255,157,47))
    c,h,g,m=layers=[ImageDraw.Draw(im) for im in (rgb,height,emit,rough)]
    metal,glass,enamel=(255,115,174),(255,59,80),(255,151,53)
    def shader(col,z,lit,coat):return zip(layers,(col,z,lit or (0,0,0),coat))
    def disk(x,y,r,col,z=132,lit=None,coat=enamel):
        for d,t in shader(col,z,lit,coat):d.ellipse((x-r,y-r,x+r,y+r),t)
    def box(x,y,a,b,col,z=135,r=0,lit=None,coat=enamel):
        for d,t in shader(col,z,lit,coat):d.rounded_rectangle((x,y,a,b),r,t)
    def arc(x,y,r,a,b,col,width=2,z=139,lit=None):
        for d,t in shader(col,z,lit,metal):d.arc((x-r,y-r,x+r,y+r),a,b,t,width)
    def line(points,col,w=1,z=128):
        c.line(points,col,w);h.line(points,z,w)
    def stud(x,y,r=4):
        disk(x,y,r+3,JET,86)
        disk(x,y,r+1,SLATE,130,coat=metal)
        disk(x,y,r,NICKEL,163,coat=metal)
        line((x-r+1,y+r-2,x+r-1,y-r+2),IRON,2,111)
    def rim(x,y,r,pigment):
        for f,col,z in [(1,JET,84),(.971,SLATE,132),(.944,IRON,125),
                        (.91,pigment,172),(.86,IRON,142),(.84,JET,74)]:
            disk(x,y,r*f,col,z,coat=metal)
        for i in range(6):
            angle=(i+.5)*pi/3
            stud(round(x+r*.882*cos(angle)),round(y+r*.882*sin(angle)),max(2,int(.027*r)))
    # A recessed meniscus with a single broad, imperfect reflection.
    # Irregular striations are inside the glass, not painted on the body.
    def eye(x,y,r,colour,tint):
        rim(x,y,r,tint)
        b=round(r*.817)
        a=np.arange(-b,b+1,dtype='f')/b
        u,v=np.meshgrid(a,a)
        d=np.hypot(u,v)
        angle=np.arctan2(u,v)
        mask=d<1
        iris=np.exp(-((d-.55)/.223)**2)
        iris*=.72+.085*np.sin(91*angle)+.145*np.cos(3*angle)
        lamp=np.exp(-((d-.376)/.042)**2)*.89+np.exp(-((d-.537)/.16)**2)*.42
        pupil=np.maximum(.0,1-(d/.274)**2)
        light=np.exp(-((u+.473)**2+(v+.471)**2)/.035)
        stripe=np.exp(-((v+.643-.5*u*u)/.101)**2)*np.exp(-((u+.218)/.65)**2)
        pool=np.exp(-((d-.85)/.14)**2)*np.maximum(0,v)
        coat=np.array([5,11,14])+iris[:,:,None]*np.array(colour)
        coat+=stripe[:,:,None]*np.array([121,139,159])+light[:,:,None]*148
        coat+=pool[:,:,None]*np.array([58,76,102])
        coat+=pupil[:,:,None]*np.array([7,16,24])
        bloom=lamp[:,:,None]*np.array(colour)+light[:,:,None]*87
        opacity=Image.fromarray((mask*255).astype('uint8'))
        for target,src in ((rgb,coat),(emit,bloom)):
            target.paste(Image.fromarray(np.uint8(np.clip(src,0,255))),(x-b,y-b),opacity)
        m.ellipse((x-b,y-b,x+b,y+b),glass)
        h.ellipse((x-b,y-b,x+b,y+b),139)
        disk(x-.243*b,y-.357*b,.094*b,PAPER,139,(182,191,172),glass)
        disk(x+.15*b,y+.179*b,.052*b,PAPER,139,(118,137,143),glass)
        disk(x,y,b*.074,colour,139,colour,glass)
    eye(167,166,162,(38,195,175),BRASS)
    eye(464,134,128,(239,118,24),NICKEL)
    # Pressed hub cover, cast emitter bell and knurled two-stage bearing.
    for x,r,tint in [(696,98,MARINE),(908,108,BRASS)]:
        rim(x,115,r,tint)
        for i in range(18):
            arc(x,115,.75*r,i*20+1,i*20+15,SLATE,max(3,int(r*.135)),157)
        disk(x,115,.49*r,NICKEL,159,coat=metal)
        disk(x,115,.465*r,IRON,126,coat=metal)
        disk(x,115,.383*r,BRASS if x<800 else JET,164,coat=metal)
        if x<800:stud(x,115,16)
        else:
            disk(x,115,.282*r,(69,143,166),96,(62,132,164))
            disk(x,115,.149*r,(192,235,252),114,(132,228,255))
    # Narrow optical bench. The central lens mounts in front of it.
    box(337,270,1020,328,JET,87,14,coat=glass)
    for xx in (358,634,925):
        for i in range(3):
            tone=AMBER if not i else (55,101,97)
            box(xx+18*i,282,xx+18*i+10,315,tone,134,3,(211,102,37) if not i else None)
    box(602,227,1019,263,IRON,110)
    for i in range(31):box(607+i*13,231,613+i*13,258,NICKEL,163,1,coat=metal)
    # Rolled nose, wing root, cargo hatch and painted rocker, with capillary seams.
    def plate(x,y,w,d,col):
        box(x,y,x+w,y+d,col)
        box(x+9,y+10,x+w-9,y+d-10,IRON,74,13)
        box(x+11,y+12,x+w-11,y+d-12,NICKEL,151,10)
        box(x+14,y+14,x+w-14,y+d-16,col,134,9)
        for a in (x+25,x+w-25):
            for b in (y+25,y+d-25):stud(a,b)
    def grille(x,y,w,d):
        box(x,y,x+w,y+d,JET,73,6)
        for i in range(y+5,y+d-6,12):
            box(x+4,i,x+w-4,i+6,IRON,134,1,coat=metal)
            line((x+6,i,x+w-5,i),NICKEL,2,166)
    def dash(x,y,w=31):
        box(x-5,y-5,x+w+5,y+17,JET,73,4)
        box(x,y,x+w,y+11,AMBER,153,2,(173,91,31),glass)
    plate(4,336,393,237,PARCHMENT)
    for x,w in [(61,47),(119,9)]:
        box(x,336,x+w,573,CLAY,127)
    grille(278,439,73,98)
    line((15,397,301,397,342,356,389,356),IRON,3,81)
    box(187,385,243,407,IRON,91,5)
    box(195,388,234,404,NICKEL,162,3,coat=metal)
    dash(190,510,53)
    plate(405,336,344,237,GOLD)
    for i in (0,1):
        x=454+i*67
        c.polygon([(x,338),(x+47,338),(x+101,462),(x+53,462)],IRON)
    grille(447,491,132,51)
    box(614,342,627,562,IRON,79)
    box(625,342,634,565,NICKEL,153)
    for y in (391,415,439):dash(665,y,39)
    plate(758,336,261,237,IRON)
    grille(784,370,205,140)
    dash(818,532,94)
    # Wrap the cooler band around the pod with real circumferential UVs.
    box(4,582,511,826,PARCHMENT)
    for y,w,col,z in [(599,9,BRASS,148),(629,18,CLAY,139),(649,4,CLAY,139),
                       (663,6,SLATE,81),(671,3,NICKEL,153),(771,33,IRON,85),(795,7,BRASS,157)]:
        box(4,y,511,y+w,col,z)
    for x in (29,141,359,474):
        box(x,586,x+4,807,SLATE,92)
        stud(x+2,611)
        stud(x+2,755)
    grille(177,682,136,60)
    dash(76,713)
    plate(518,582,501,244,PARCHMENT)
    box(521,683,1018,703,CLAY,143)
    box(521,712,1018,718,CLAY,143)
    grille(565,642,98,135)
    box(868,631,984,718,IRON,81,4)
    for x in (887,915,943):
        box(x,647,x+17,699,NICKEL,153,2,coat=metal)
        line((x+8,656,x+8,687),JET,6,86)
    dash(888,764,62)
    for i,col in enumerate(PAINT):
        x=i*73
        hot=(48,124,123) if col==CYAN else (182,76,23) if col==AMBER else None
        box(x,835,x+72,1023,col,133,0,hot,metal if 1<=i<=4 else enamel)

    # Exposed primer at worn edges, oily streaks dragged along a panel
    # and wider paint loss around the latches. Speck scale is in texels.
    for i in range(1870):
        x,y=map(int,rng.integers([3,336],[1020,1017]))
        if y>=834 and x//73 in (10,11):continue
        w=rng.exponential(3.7)
        if x%73<8 or y%241<23:w*=2.6
        if i%3:
            line((x,y,x+w,y-rng.uniform(0,2)),SLATE if i%2 else KHAKI,1,86)
        else:
            shade=(103,92,75) if i%2 else IRON
            for j in range(4):
                a=x+rng.uniform(-1,w)
                b=y+rng.uniform(-1.7,1.6)
                disk(a,b,rng.uniform(.4,1.66),shade,89,coat=metal)
    z=(np.asarray(height.filter(ImageFilter.GaussianBlur(.81))).astype('f')-128)/94
    grain=rng.normal(0,.029,z.shape).astype('f')
    grit=Image.fromarray(rng.normal(0,.064,(108,118)).astype('f')).resize(rgb.size,Image.Resampling.BICUBIC)
    streak=Image.fromarray(rng.normal(0,.052,(13,187)).astype('f')).resize(rgb.size,Image.Resampling.BICUBIC)
    wear=grain+np.asarray(grit)+np.asarray(streak)
    wear[:330]*=.27
    dy,dx=np.gradient(z+.35*wear)
    field=np.stack((-dx*2.96,dy*2.96,np.ones_like(dx)),axis=-1)
    normal=(field/np.linalg.norm(field,axis=-1,keepdims=True)+1)*127.5
    dye=np.asarray(rgb).astype('f')
    dye*=(.979+wear+np.minimum(z,0)*.19)[:,:,None]
    spec=np.asarray(rough).astype('f')
    spec[:,:,1]+=wear*218-z*41
    directory.mkdir(parents=True,exist_ok=True)
    for name,image,size in [('pigment',dye,1024),('radiance',emit,512),
                            ('normal',normal,768),('surface',spec,384)]:
        pixels=Image.fromarray(np.clip(image,0,255).astype('uint8'))
        pixels.resize((size,size),Image.Resampling.LANCZOS).save(directory/(name+'.jpg'),quality=87 if name=='pigment' else 85,subsampling=0)


if __name__=='__main__':paint(Path(sys.argv[1]))
