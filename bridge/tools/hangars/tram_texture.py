"""Texturing the interchange cars, stations and raised guideway.
python3 tools/hangars/tram_texture.py /tmp/metro
All colour, emission, relief and material channels are original artwork.
"""
from pathlib import Path
import sys
from math import sin,cos,pi
import numpy as np
from PIL import Image,ImageDraw

DARK=(28,39,51)
SLATE=(78,90,101)
BLACK=(13,23,32)
BONE=(203,201,184)
EDGE=(135,151,151)
TEAL=(43,81,86)
AMBER=(214,144,49)
OXIDE=(184,65,39)
ICE=(136,195,217)
GOLD=(227,186,116)
GRAY=(126,140,145)
STEEL=(94,115,133)
SOLIDS=[DARK,SLATE,BLACK,BONE,EDGE,TEAL,AMBER,OXIDE,ICE,GOLD,GRAY,STEEL]
LINES=[(195,71,32),(29,117,125),(57,108,156)]


def paint(directory):
    size=(2048,)*2
    pigment=Image.new('RGB',size,DARK)
    emission=Image.new('RGB',size)
    roughness=Image.new('RGB',size,(255,148,82))
    height=Image.new('L',size,127)
    c,e,m,h=map(ImageDraw.Draw,(pigment,emission,roughness,height))
    rng=np.random.default_rng(1783)
    def rect(x,y,u,v,color,z=127,r=0,lit=None,spec=None):
        for brush,shade in [(c,color),(h,z),(e,lit or (0,0,0)),(m,spec or (255,151,78))]:
            brush.rounded_rectangle((x,y,u,v),r,fill=shade)
    def bolt(x,y,r=2):
        c.ellipse((x-r,y-r,x+r,y+r),fill=(43,55,70))
        c.line((x-r,y,x,y+r),fill=(113,125,128))
        h.ellipse((x-r,y-r,x+r,y+r),fill=71)
    def shade(color,k):return tuple(min(255,int(t*k)) for t in color)
    def plate(x,y,u,v,color):
        rect(x,y,u,v,(36,48,59),70,6)
        rect(x+2,y+2,u-2,v-2,shade(color,1.26),159,6)
        rect(x+4,y+5,u-4,v-4,color,126,4)
        for a in (x+10,u-10):
            for b in (y+9,v-9):bolt(a,b)
    def lamp(x,y,u,v,color=ICE):
        rect(x,y,u,v,BLACK,85,4)
        rect(x+3,y+3,u-3,v-3,color,155,3,shade(color,.78),(255,78,27))
    def vent(x,y,u,v,n=9):
        rect(x,y,u,v,(16,24,31),78,5)
        for a in range(y+4,v-4,n):
            rect(x+3,a,u-3,a+4,SLATE,149)
            c.line((x+4,a,u-4,a),(132,144,149))
    def glass(x,y,u,v,warm=False,occupied=False):
        rect(x,y,u,v,IRON,171,10)
        rect(x+2,y+2,u-2,v-2,BLACK,78,8)
        for b in range(y+6,v-5):
            t=(b-y)/(v-y)
            tint=(240,195,134) if warm else (109,175,208)
            k=.31+.64*(1-t)**1.67+.16*max(0,1-abs(t-.29)*15)
            shade0=shade(tint,k)
            rect(x+6,b,u-6,b,shade0,113,0,shade(shade0,.49),(255,54,123))
        if occupied:
            # Seats and grab rails behind the glass give some parallax
            # cues at speed. The live pedestrians stay on the platform.
            for a in range(x+11,u-13,44):
                d=int(rng.integers(8,17))
                rect(a,v-10-d,min(u-8,a+19),v-6,(29,48,61),113,4,(5,11,16))
            rect(x+7,v-16,u-7,v-13,(50,75,83),113)
            rect(x+25,y+6,x+27,v-8,shade(tint,.59),115,0,shade(tint,.17))
            rect(x+34,y+11,min(u-10,x+81),y+14,shade(tint,1.11),115,0,shade(tint,.7))
    IRON=(119,135,139)
    for i,line in enumerate(LINES):
        y=i*256
        for x,u,bays in [(0,798,5),(804,988,1)]:
            rect(x,y,u,y+253,BONE)
            rect(x,y+26,u,y+147,BLACK,93)
            rect(x,y+151,u,y+220,line,131)
            rect(x,y+212,u,y+216,shade(line,.41),96)
            rect(x,y+224,u,y+229,EDGE,154)
            rect(x,y+239,u,y+253,SLATE)
            pitch=(u-x-16)//bays
            for j in range(bays):
                a=x+10+pitch*j
                glass(a,y+33,a+pitch-5,y+142,(i+2*j)%4==1,True)
                plate(a,y+157,a+pitch-5,y+209,shade(line,1-.04*(j%3)))
                if j==bays-1:vent(a+16,y+174,a+pitch-22,y+196,6)
                if j%2==0:lamp(a+17,y+8,a+pitch-29,y+21)
                if j==1:
                    for k in range(3):
                        d=a+44+21*k
                        c.polygon([(d,y+201),(d+17,y+165),(d+29,y+165),(d+12,y+201)],fill=BONE)
        # Pocket door at the boarding height. A black edge gasket at
        # either end masks the junction as the pair reaches its stop.
        rect(993,y,1083,y+253,BLACK,73)
        plate(997,y+4,1079,y+248,line)
        glass(1005,y+24,1072,y+132,i==1,True)
        rect(1002,y+185,1074,y+202,BONE,152)
        rect(1002,y+226,1074,y+242,SLATE,162)
        lamp(1033,y+8,1063,y+18,GOLD)
        # Cowling and pilot side.
        plate(1089,y+1,1383,y+253,line)
        rect(1091,y+171,1381,y+197,shade(line,.54),85)
        rect(1091,y+175,1381,y+189,BONE,156)
        vent(1117,y+61,1198,y+139,10)
        rect(1221,y+76,1336,y+115,shade(line,.74),104,5)
        for j in range(3):
            c.line((1236,y+85+j*10,1322-j*14,y+85+j*10),BONE,3)
        for x in [1125,1321]:lamp(x,y+204,x+25,y+216)
        # Platform canopy fascia and guiding arrows.
        rect(1389,y+1,2047,y+103,line)
        rect(1390,y+4,2047,y+16,BONE,139)
        rect(1391,y+85,2047,y+103,SLATE,86)
        for j in range(4):
            a=1394+162*j
            plate(a,y+18,a+159,y+82,line)
            if j%2:lamp(a+21,y+47,a+138,y+63)
            else:vent(a+28,y+35,a+130,y+67,9)
        rect(1390,y+110,2047,y+253,BLACK)
        plate(1392,y+114,2044,y+248,shade(line,.64))
        rect(1403,y+126,2034,y+235,DARK,93,6)
        for k in range(3):
            a=1430+54*k
            for brush,tint in [(c,BONE),(e,shade(ICE,.46))]:
                brush.line([(a,y+148),(a+32,y+180),(a,y+212)],tint,11)
        lamp(1624,y+157,1988,y+174)
        for j in range(4):rect(1628+86*j,y+191,1678+86*j,y+199,GRAY,114,0,shade(ICE,.3))

    # Raised roof vent cassette, faceted windscreen and drive bogie.
    rect(0,768,1235,1090,BONE)
    for i in range(6):
        x=4+205*i
        plate(x,772,x+204,1084,shade(BONE,.89+.03*(i%3)))
        if i in (0,5):plate(x+35,876,x+164,977,STEEL)
        else:vent(x+25,866,x+177,991,12)
    for y in [811,1031]:
        rect(0,y,1234,y+12,TEAL,91)
        rect(0,y+13,1234,y+19,EDGE,174)
        for x in [64,1093]:lamp(x,y+2,x+68,y+15)
    glass(1241,770,1593,1090,False)
    for x in (1271,1543):rect(x,776,x+17,1083,BLACK,174)
    for j in range(3):
        y=782+99*j
        plate(1599,y,1888,y+97,SLATE)
        vent(1617,y+12,1870,y+82,9)
    for radius,color,value in [(75,BLACK,69),(71,GRAY,158),(62,SLATE,133),
                              (54,BLACK,88),(43,STEEL,164),(28,DARK,122),
                              (17,IRON,167),(9,SLATE,113)]:
        b=(1970-radius,850-radius,1970+radius,850+radius)
        c.ellipse(b,color)
        h.ellipse(b,value)
    for j in range(6):
        a=2*pi*j/6
        bolt(round(1970+35*cos(a)),round(850+35*sin(a)),4)
    for j in range(10):
        x=1899+14*j
        rect(x,933,x+12,1088,SLATE,157)
        rect(x+1,935,x+4,1085,EDGE,178)

    # Raised awnings and platform paving have their own repeat lengths.
    for j in range(4):
        x=3+254*j
        plate(x,1095,x+252,1347,shade(BONE,.887-.039*(j%2)))
        for y in [1135,1286]:plate(x+11,y,x+238,y+29,SLATE)
        if j in (1,2):vent(x+32,1185,x+221,1261)
        else:plate(x+45,1176,x+206,1265,IRON)
    for j in range(6):
        x=1028+169*j
        for i in range(2):plate(x,1097+94*i,x+166,1188+94*i,shade(IRON,.839+.051*(j%3)))
        rect(x,1285,x+168,1339,AMBER,139)
        for k in range(10):
            for q in [1296,1310]:
                u=x+5+k*17
                rect(u,q,u+6,q+6,(166,112,40),171,2)
        rect(x,1324,x+168,1331,(223,207,143),174)
    # Steel road on top, lamp trough and service plating underneath.
    rect(0,1355,2047,1585,DARK)
    for j in range(16):
        x=2+j*128
        plate(x,1360,x+124,1580,SLATE)
        rect(x+17,1452,x+109,1487,BLACK,83,4)
    # Bearing strips under the wheel centres, 1.27 m off each guide axis.
    for y in [1370,1533]:
        rect(0,y-5,2047,y+44,BLACK,95)
        rect(0,y,2047,y+36,EDGE,153)
        rect(0,y+4,2047,y+29,(159,165,161),157)
    for i in range(3):
        x=3+i*198
        plate(x,1595,x+192,1840,TEAL)
        vent(x+27,1616,x+165,1722,10)
        lamp(x+32,1743,x+154,1763,GOLD if i==1 else ICE)
    plate(608,1594,850,2042,SLATE)
    for x in [625,793]:
        rect(x,1601,x+40,2027,DARK,88,3)
        rect(x+9,1609,x+23,2022,GRAY,154)
    for i in range(4):plate(672,1603+i*105,780,1706+i*105,STEEL)
    rect(612,1967,847,2003,AMBER,147)
    for x in range(612,820,30):
        c.polygon([(x,2002),(x+16,1968),(x+29,1968),(x+13,2002)],fill=BLACK)
    plate(858,1596,1155,2043,BONE)
    rect(869,1605,1144,2032,TEAL,113,6)
    rect(899,1672,1109,2028,BLACK,72)
    for x in [905,1006]:
        plate(x,1678,x+98,2025,IRON)
        glass(x+16,1729,x+81,1847)
        rect(x+5,1885,x+92,1902,SLATE,95)
    lamp(902,1637,1109,1654,GOLD)
    lamp(1117,1835,1134,1868)
    plate(1165,1596,1527,1957,DARK)
    for j in range(3):
        x=1174+j*115
        glass(x,1624,x+108,1801,j==0,True)
        plate(x,1809,x+108,1939,SLATE)
    for k in range(3):
        y=1593+k*87
        plate(1534,y,2045,y+84,GRAY)
        vent(1554,y+16,2025,y+68,10)
    for k in range(6):
        plate(4+k*100,1850,100+k*100,2044,SLATE)
        lamp(28+k*100,1871,76+k*100,2021,GOLD if k%3 else ICE)
    for k in range(6):
        x=1165+k*146
        plate(x,1969,x+144,2047,SLATE)
        if k%2:lamp(x+12,1997,x+130,2016,GOLD)
        else:vent(x+16,1981,x+128,2035,8)
    for idx,color in enumerate(SOLIDS):
        x,y=1534+idx%6*85,1856+idx//6*54
        rect(x,y,x+83,y+52,color,128,0,shade(color,.92) if idx in [8,9] else None)

    # Relieve the seams, chip the enamel and weather all islands together.
    for i in range(3407):
        x,y=rng.integers(8,2034,2)
        x,y=int(x),int(y)
        z=x+int(rng.integers(1,19))
        h.line((x,y,z,y+1),95)
        if i%4==0:c.line((x,y,z,y+1),GRAY)
    a=np.asarray(height,dtype='f')/128-1
    grit=rng.normal(0,.035,a.shape).astype('f')
    dy,dx=np.gradient(a+grit*.34)
    normal=np.stack((-dx*3.1,dy*3.1,np.ones_like(dx)),axis=-1)
    normal=(normal/np.linalg.norm(normal,axis=-1,keepdims=True)+1)*127.5
    stain=np.asarray(Image.fromarray(rng.normal(1,.041,(52,299)).astype('f')).resize(size,Image.Resampling.BICUBIC))
    rgb=np.asarray(pigment).astype('f')
    rgb*=(stain+grit+np.minimum(a,0)*.18)[:,:,None]
    spec=np.asarray(roughness).astype('f')
    spec[:,:,1]+=grit*170-a*53
    directory.mkdir(parents=True,exist_ok=True)
    for name,img,width,q in [('pigment',rgb,2048,89),('surface',spec,1024,87),
                           ('normal',normal,1024,92),('radiance',emission,1024,90)]:
        asset=Image.fromarray(np.clip(img,0,255).astype('uint8'))
        asset.resize((width,width),Image.Resampling.LANCZOS).save(directory/(name+'.jpg'),quality=q,subsampling=0)


if __name__=='__main__':
    paint(Path(sys.argv[1]))
