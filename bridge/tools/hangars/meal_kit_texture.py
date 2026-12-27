"""Tideline crockery, street food and compact janitor PBR atlas.
python3 tools/hangars/meal_kit_texture.py /tmp/tideline
"""
from math import cos,sin,pi
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter

BLUE=(22,87,92)
DARK=(37,55,66)
WHITE=(231,217,182)
BLACK=(13,29,36)
CREAM=(254,238,204)
HONEY=(213,143,54)
METAL=(149,167,164)
RED=(177,51,37)
WALNUT=(110,53,33)
AQUA=(91,227,216)
AMBER=(255,184,62)
KELP=(65,143,74)
VIOLET=(139,61,120)
SOFT=(207,181,129)
SWATCH=(BLUE,DARK,WHITE,BLACK,CREAM,HONEY,METAL,RED,WALNUT,AQUA,AMBER,KELP,VIOLET,SOFT)


def sheet(directory):
    random=np.random.default_rng(181)
    rgb=Image.new('RGB',(1024,1024),DARK)
    height=Image.new('L',rgb.size,128)
    glow=Image.new('RGB',rgb.size)
    surface=Image.new('RGB',rgb.size,(255,138,32))
    c,h,light,mat=draw=[ImageDraw.Draw(im) for im in (rgb,height,glow,surface)]
    ceramic=(255,116,34)
    food=(255,187,8)
    metal=(255,110,169)
    def mix(col,z,hot,finish):
        return zip(draw,(col,z,hot or (0,0,0),finish))
    def box(x,y,a,b,col,z=128,r=0,hot=None,finish=ceramic):
        for d,t in mix(col,z,hot,finish):d.rounded_rectangle((x,y,a,b),r,t)
    def disk(x,y,r,col,z=128,hot=None,finish=ceramic):
        for d,t in mix(col,z,hot,finish):d.ellipse((x-r,y-r,x+r,y+r),t)
    def line(points,col,width=2,z=138):
        c.line(points,col,width)
        h.line(points,z,width)
    def orbit(x,y,r,tone):
        for d,t in ((c,tone),(h,149)):
            d.arc((x-r,y-r,x+r,y+r),47,333,t,max(1,r//5))
            d.line((x-r-4,y+r//2,x+r+4,y-r//2),t,max(2,r//7))
            d.ellipse((x+r-4,y+r//2-4,x+r+4,y+r//2+4),t)
    def screw(x,y):
        disk(x,y,6,BLACK,78)
        disk(x,y,4,METAL,155,finish=metal)
        line((x-2,y+1,x+2,y-1),DARK,2,89)
    # Three menus with separate top charts, crusts and fillings.
    for j in range(3):
        x=4+256*j
        tone=[(223,135,54),(232,199,126),(54,127,71)][j]
        box(x,4,x+248,251,tone,128,finish=food)
        for i in range(280):
            xx,yy=random.integers([x+5,10],[x+244,245])
            if j==2:
                r=int(random.integers(3,8))
                shade=[KELP,(33,80,69),(91,164,61),(176,191,68)][i%4]
                disk(xx,yy,r,shade,int(random.integers(110,170)),finish=food)
            else:
                disk(xx,yy,2,[(204,104,43),(216,177,106)][j],103,finish=food)
        if j==0:
            for _ in range(91):
                xx,yy=random.integers([x+12,12],[x+238,237])
                dx,dy=map(int,random.integers(-7,8,2))
                line((xx,yy+2,xx+dx,yy+dy+2),WALNUT,5,92)
                line((xx,yy,xx+dx,yy+dy),CREAM,4,179)
        elif j==1:
            for i in range(3):
                for k in range(2):
                    xx=x+47+i*54+k*13
                    line((xx,10,xx+41,244),(158,76,33),7,98)
                    line((xx+4,10,xx+45,244),(194,114,50),3,117)
            line((x+195,9,x+179,242),SOFT,4,102)
        else:
            for i in range(12):
                xx=x+124+87*sin(i*pi/6)
                yy=126+87*cos(i*pi/6)
                disk(xx,yy,17,VIOLET if i%2 else HONEY,159,finish=food)
                disk(xx-3,yy-2,11,(212,85,77) if i%2 else (241,183,67),174,finish=food)
                disk(xx,yy+3,4,WHITE,149,finish=food)
            orbit(x+124,128,38,(219,230,156))
        box(x,260,x+248,386,tone,119,finish=food)
        if j==0:
            layers=[(293,306,KELP),(306,316,RED),(316,325,(255,176,24)),
                    (325,358,(87,41,23)),(358,364,(247,199,110))]
        elif j==1:
            layers=[(286,291,(158,76,33)),(305,328,(86,48,32)),(310,319,KELP),
                    (320,326,(245,103,55)),(353,359,SOFT)]
        else:
            layers=[(281,297,(178,187,64)),(297,348,(40,58,50)),(348,378,(235,214,168))]
        for a,b,col in layers:
            box(x,a,x+247,b,col,142,finish=food)
            for i in range(100):
                xx,yy=random.integers([x+3,a],[x+243,b])
                shade=tuple(min(255,int(t*random.uniform(.8,1.16))) for t in col)
                disk(xx,yy,3,shade,int(random.integers(115,159)),finish=food)
        for i in range(8):
            xx=x+12+i*29
            c.polygon([(xx,315),(xx+17,315),(xx+6,329)],[(255,184,40),KELP,VIOLET][j])
    # Empty porcelain and a folded greaseproof food wrapper.
    box(772,4,1020,252,WHITE)
    for r,col,z in [(123,BLUE,159),(116,CREAM,135),(111,HONEY,151),(107,CREAM,125),
                    (94,SOFT,100),(89,WHITE,122),(81,CREAM,132)]:disk(896,128,r,col,z)
    orbit(895,128,27,SOFT)
    box(772,260,1020,386,WHITE,125)
    for i in range(8):
        x=776+i*29
        line((x,263,x+39,381),RED,7)
    box(855,269,958,376,RED,142,12)
    orbit(906,322,36,CREAM)

    # Counter liner, directional pinstripes and the cup with a wide cuff.
    box(4,396,489,721,BLUE,132,26)
    box(10,402,483,715,HONEY,155,22)
    box(13,405,480,712,(29,105,105),124,19)
    for j in range(21):
        y=416+14*j
        for i in range(11):
            x=27+40*i
            c.arc((x,y,x+38,y+12),0,180,(24,92,96),2)
    for x in (30,449):
        line((x,420,x,697),CREAM,3)
        for y in (441,463,485):disk(x,y,3,HONEY,141)
    orbit(328,521,49,HONEY)
    box(500,396,1018,584,CREAM)
    box(500,417,1018,564,RED,133,finish=food)
    for y in (424,555):box(500,y,1018,y+4,HONEY,166)
    for i in range(3):
        x=585+172*i
        orbit(x,490,42,CREAM)
        for j in range(3):line((x+58,482+j*9,x+97-j*7,482+j*9),WHITE,3)
    # A high contrast waste pictogram. No text required in a cockpit shot.
    box(499,592,805,947,BLUE,121,13)
    box(506,598,798,941,METAL,156,12)
    box(511,603,793,934,(23,87,89),129,9)
    for x in (524,780):
        for y in (616,921):screw(x,y)
    for j in range(2):
        y=642+21*j
        line((574,y,652,y+15,730,y),HONEY,11)
    for yy,col in [(690,WHITE),(715,CREAM)]:
        box(590,yy,714,yy+13,col,157,4)
    box(630,679,674,695,CREAM,156,4)
    for d,t in ((c,CREAM),(h,155)):
        d.polygon([(595,720),(709,720),(698,834),(606,834)],t)
    for xx in (627,652,677):box(xx-5,737,xx+5,814,BLUE,123,3)
    for x in range(563,749,37):
        box(x,867,x+28,883,DARK,86)
        box(x+3,870,x+25,880,AQUA,147,2,(47,142,133))
    # Sweeper hood and rangefinder eyes.
    box(813,592,1021,807,HONEY,131,18)
    box(824,604,1010,794,WHITE,141,17)
    for y in (639,664,689,714):
        box(846,y,990,y+14,BLACK,83,4)
        box(849,y,986,y+6,METAL,154,3,finish=metal)
    orbit(914,760,20,BLUE)
    box(812,815,1021,947,BLACK,83,19)
    for x in (857,976):
        disk(x,877,32,DARK,154)
        disk(x,877,22,AQUA,151,(67,179,175))
        disk(x+5,881,10,BLACK,124)
        disk(x-6,868,5,CREAM,155,(160,170,171))
    # A rigid tread with recessed service panel on the bin sides.
    box(4,729,490,947,DARK,125,7)
    box(11,736,482,940,BLUE,135,6)
    for i in range(19):
        x=21+24*i
        box(x,757,x+15,921,DARK,94,2)
        box(x,757,x+6,921,(75,131,130),146)
    box(16,769,477,792,BLACK,109)
    box(22,772,470,783,HONEY,164)
    for j,col in enumerate(SWATCH):
        x=j*73
        lit=(44,118,111) if col==AQUA else (162,85,19) if col==AMBER else None
        box(x,955,x+72,1023,col,128,0,lit,metal if col==METAL else ceramic)
    z=(np.asarray(height.filter(ImageFilter.GaussianBlur(.81)),dtype='f')-128)/85
    noise=random.normal(0,.045,z.shape).astype('f')
    noise[:389]*=1.55
    dy,dx=np.gradient(z+noise*.52)
    field=np.stack((-dx*2.36,dy*2.36,np.ones_like(dx)),axis=2)
    normal=(field/np.linalg.norm(field,axis=2,keepdims=True)+1)*127.5
    grain=Image.fromarray(random.normal(1,.043,(48,57)).astype('f')).resize(rgb.size,Image.Resampling.BICUBIC)
    pigment=np.asarray(rgb,dtype='f')*(np.asarray(grain)+noise+np.minimum(z,0)*.15)[:,:,None]
    directory.mkdir(parents=True,exist_ok=True)
    for name,arr,size in [('pigment',pigment,1024),('radiance',glow,256),
                           ('normal',normal,512),('surface',surface,256)]:
        px=Image.fromarray(np.clip(arr,0,255).astype('uint8'))
        px.resize((size,size),Image.Resampling.LANCZOS).save(directory/(name+'.jpg'),quality=89,subsampling=0)


if __name__=='__main__':sheet(Path(sys.argv[1]))
