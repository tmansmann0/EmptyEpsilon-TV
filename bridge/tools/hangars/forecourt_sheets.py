"""Forecourt road train maps. Run with Pillow and NumPy before forecourt.py.

python3 forecourt_sheets.py /tmp/ship-paint
"""
from pathlib import Path
import math
import sys
import numpy as np
from PIL import Image
from overhaul_sheets import Sheet,swatches,steel,jet,panel_black,white,amber,cyan

milk='#d6d1be'
iron='#364451'
rubber='#131d29'
mint='#77ddc5'


def bottles(t):
    # Half-cylinder, centreline to keel. Straight straps reproduce on the
    # other side without mirroring the service arrow along the truck.
    t.rect(0,0,2048,504,milk)
    t.rect(0,408,2048,96,'#958f80')
    t.rect(0,47,2048,6,'#838883')
    for u in [68,121,336,503,1553,1708,1925,1974]:
        t.seam([(u,1),(u,498)],3)
    t.rect(557,0,934,504,'#f0eadf',141)
    for x in (623,1412):t.rect(x,0,12,504,white,142,'#837f74')
    for i in range(3):
        x=796+i*174
        t.poly([(x,131),(x+77,131),(x+178,251),(x+77,371),
                (x,371),(x+100,251)],white,143,'#a1a297')
    for x in (224,1752):
        t.rect(x-9,0,93,504,jet,78)
        t.rect(x-4,0,81,504,iron,164)
        t.rect(x+6,0,61,504,steel,184)
        t.rect(x+14,0,35,504,'#b5c1c7',165)
        t.rect(x+21,0,23,504,panel_black,142)
        t.hatch(x-11,182,96,83,iron,8)
        t.rect(x+15,198,44,6,white,162)
        t.bolt(x+36,231,13)
    t.service(1529,76,161,79,steel)
    t.hatch(366,187,107,142,panel_black,12)
    t.poly([(391,239),(422,205),(453,239),(422,273)],amber,142)
    for i,w in enumerate([63,42,53]):t.rect(387,280+i*8,w,3,milk)
    for i in range(8):
        t.rect(1558+14*i,331,7 if i%2 else 3,33-i%4*4,iron)
    for x in [123,512,1497,1910]:
        t.rect(x,388,37,11,'#8b4c32',131)
        t.bolt(x+17,393,4)


def chassis(t):
    t.rect(0,510,2048,211,panel_black)
    t.rect(0,519,2048,23,steel,158)
    t.rect(0,539,2048,6,jet,76)
    t.rect(0,701,2048,11,steel,161)
    t.caution(427,583,1195,77)
    for x in [8,1847]:
        t.hatch(x,550,188,129,iron,18)
        t.rect(x+17,574,154,71,jet,73,cut=7)
        t.rect(x+27,581,134,21,'#f58d41',123,'#d57233')
        t.rect(x+27,611,134,28,white,123,'#ffeece')
        t.rect(x+39,604,73,6,steel)
    for x in [222,1661]:
        t.vents(x,566,162,111,5,False)
        for y in [554,691]:
            for u in [x,x+156]:t.bolt(u,y,5)
    for x in [391,897,1121,1624]:
        t.rect(x,514,53,21,mint,144,mint)
    for x in [425,664,903,1142,1381,1620]:t.bolt(x,685,6)


def cabin(t):
    def glass(x,y,w,h):
        t.rect(x,y,w,h,iron,137,cut=24)
        t.rect(x+8,y+9,w-16,h-18,jet,78,cut=21)
        t.rect(x+19,y+21,w-38,h-42,'#132331',94,cut=13)
        t.poly([(x+19,y+145),(x+21,y+25),(x+w-27,y+25),(x+w-20,y+191),
                (x+w*.678,y+179),(x+w*.373,y+212)],'#294353',95)
        t.poly([(x+33,y+24),(x+w-31,y+24),(x+w-19,y+71),(x+w*.427,y+113),(x+22,y+85)],'#456071',94)
        t.line([(x+43,y+31),(x+w-53,y+30)],'#9faeac',5,98)
        t.line([(x+32,y+68),(x+w*.431,y+101),(x+w-43,y+65)],'#789498',4,96)
        for y0 in [y+112,y+h*.761]:
            t.bolt(x+12,y0,5)
            t.bolt(x+w-12,y0,5)
    t.rect(0,734,2048,398,iron)
    glass(4,738,832,382)
    glass(846,738,475,382)
    t.rect(408,738,22,385,jet,137)
    t.rect(1117,738,17,385,jet,137)
    for x in [78,479]:
        t.line([(x,1071),(x+235,986)],jet,11,151)
        t.line([(x+157,991),(x+324,991)],jet,17,158)
    t.hatch(1336,744,698,361,iron,38)
    t.rect(1371,808,629,247,jet,89,cut=17)
    t.vents(1537,835,312,188,7,False)
    for x in (1396,1873):
        t.rect(x,856,103,94,steel,122,cut=8)
        t.rect(x+9,866,85,68,white,146,'#fff1d7',6)
        t.rect(x+3,962,95,22,amber,122,amber)
    t.rect(1437,769,476,14,steel,161)


def metering(t):
    t.rect(0,1139,2048,367,panel_black)
    for x in [192,581]:
        for r,c,h in [(180,jet,96),(151,iron,112),(138,steel,165),(107,jet,102),(84,iron,142)]:
            t.oval(x,1322,r,c,h)
        for j in range(12):
            a=j*math.pi/6
            t.bolt(x+123*math.sin(a),1322+123*math.cos(a),8)
            t.line([(x+151*math.cos(a),1322+151*math.sin(a)),
                    (x+178*math.cos(a+.123),1322+178*math.sin(a+.123))],iron,8,132)
    t.oval(192,1322,63,amber,173)
    t.oval(192,1322,33,jet,169)
    t.oval(581,1322,131,milk,102)
    t.oval(581,1322,26,iron,136)
    for j in range(-6,7):
        v=j*.307
        pts=[(581+r*math.sin(v),1322-r*math.cos(v)) for r in [87,119]]
        t.line(pts,'#c33729' if j>4 else jet,7 if not j%2 else 4,113)
    t.hatch(773,1145,527,346,steel,18)
    t.hatch(790,1163,242,296,iron,18)
    t.caution(811,1175,193,33)
    t.vents(809,1234,207,198,6,False)
    t.hatch(1046,1178,237,254,panel_black,13)
    t.rect(1063,1201,196,23,mint,132,mint)
    t.rect(1066,1258,189,121,steel,127,cut=12)
    t.oval(1131,1331,56,jet,86)
    t.oval(1131,1331,38,mint,117,mint)
    t.hatch(1321,1147,251,342,'#e69631',9)
    t.rect(1339,1193,212,223,jet,108,cut=14)
    for i in range(5):
        t.rect(1352,1206+i*41,183,23,steel,132)
        t.rect(1371,1208+i*41,35,17,cyan,129,cyan)
    t.hatch(1587,1148,448,348,milk,13)
    t.rect(1613,1176,394,259,jet,109,cut=25)
    for x in [1715,1901]:
        t.oval(x,1308,58,iron,119)
        t.oval(x,1308,43,jet,96)
    t.caution(1584,1449,445,31)
    swatches(t)
    t.origin(0,1784)
    t.rect(0,0,256,264,rubber,127,'#000000')
    for x in (17,61):t.rect(x,4,11,254,steel,149)
    t.origin(512,1784)
    t.rect(0,0,256,264,milk,123)
    t.hatch(12,9,230,238,white,16)
    t.rect(157,54,59,31,iron,92,cut=7)
    t.rect(159,62,49,8,steel,141)
    t.rect(26,167,203,15,iron,127)
    t.vents(128,195,98,36,7)
    t.origin(1024,1784)
    for i,c in enumerate(['#38e8c4','#ffb14b','#b7f3ff','#ca492a']):
        t.rect(i*64,0,64,264,c,144,c)
    t.origin(0,0)


def baked(folder,name,base):
    # One material for the truck and the reader. Colour remains visible at
    # the far end of the hall even when only a few texels cover a bottle.
    stripe=base[:504,557:1491]
    stripe[stripe.mean(2)<281]*=(1,.388,.151)
    base[1520:1784,:256]*=(1,.461,.191)
    data=Image.fromarray(np.clip(base,0,255).astype('uint8'))
    data.resize((384,384),Image.Resampling.LANCZOS).save(folder/f'{name}-Far.jpg',quality=84,optimize=True)


if __name__=='__main__':
    t=Sheet(191)
    for paint in [bottles,chassis,cabin,metering]:paint(t)
    t.save(Path(sys.argv[1]),'forecourt',1024,baked)
