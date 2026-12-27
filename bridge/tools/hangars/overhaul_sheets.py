"""Draw original dockyard UV sheets, in sRGB, and derive relief and ORM maps.

python3 overhaul_sheets.py shop-craft /tmp/sheets  (Pillow and NumPy)
The rows and landmarks here correspond to the named UV regions in the
Blender sources. Masters keep the images packed. The distant workshop
exports share a JPEG after the share-maps.mjs step.
"""
import math
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 2048
panel_black = '#151e28'
steel = '#808c98'
jet = '#0d141c'
white = '#e2e2d9'
amber = '#e89d35'
cyan = '#77dcf3'


def mix(a, b, u):
    aa, bb = (bytes.fromhex(x.lstrip('#')) for x in (a, b))
    return '#' + ''.join(f'{int(x*(1-u)+y*u):02x}' for x, y in zip(aa, bb))


class Sheet:
    def __init__(self, seed):
        self.seed = seed
        self.rgb = Image.new('RGB', (N, N), panel_black)
        self.heights = Image.new('L', (N, N), 128)
        self.lit = Image.new('RGB', (N, N), 'black')
        self.c, self.h, self.e = map(ImageDraw.Draw, (self.rgb, self.heights, self.lit))
        self.x = self.y = 0

    def origin(self, x, y):
        self.x, self.y = x, y

    def path(self, points):
        return [(x+self.x, y+self.y) for x, y in points]

    def line(self, p, color, weight=2, height=None, lit=None):
        path = self.path(p)
        self.c.line(path, color, weight, joint='curve')
        if height is not None:
            self.h.line(path, height, weight, joint='curve')
        if lit:
            self.e.line(path, lit, weight)

    def poly(self, p, color, height=None, lit=None):
        path = self.path(p)
        self.c.polygon(path, color)
        if height is not None:
            self.h.polygon(path, height)
        if lit:
            self.e.polygon(path, lit)

    def rect(self, x, y, w, h, c, height=None, lit=None, cut=0):
        k = min(w*.5, h*.5, cut)
        self.poly([(x+k, y), (x+w-k, y), (x+w, y+k), (x+w, y+h-k),
                   (x+w-k, y+h), (x+k, y+h), (x, y+h-k), (x, y+k)], c, height, lit)

    def oval(self, x, y, r, c, height=128, lit=None):
        box = (x-r+self.x, y-r+self.y, x+r+self.x, y+r+self.y)
        self.c.ellipse(box, c)
        self.h.ellipse(box, height)
        if lit:
            self.e.ellipse(box, lit)

    def seam(self, points, n=2):
        self.line([(x+1,y+1) for x,y in points], '#bac3c8', n+1, 144)
        self.line(points, '#36404c', n, 88)

    def bolt(self, x, y, radius=4):
        self.oval(x, y, radius+1, '#b0b4b4', 136)
        self.oval(x, y, radius, '#27303a', 93)
        self.oval(x, y, radius*.59, '#53606b', 122)
        self.line([(x-1,y-1),(x+1,y+1)], jet, 1, 104)

    def hatch(self, x, y, w, h, color, cut=12, bolts=True):
        self.rect(x+2,y+2,w,h,'#bcc4c5',147,cut=cut)
        self.rect(x,y,w,h,jet,68,cut=cut)
        self.rect(x+2,y+2,w-4,h-4,color,138,cut=cut-1)
        if bolts:
            for i in [x+cut+5, x+w-cut-5]:
                for j in [y+8, y+h-8]:
                    self.bolt(i, j, 3)

    def vents(self, x, y, w, h, n, vertical=True, lit=None):
        self.rect(x-3,y-3,w+6,h+6,steel,122,cut=4)
        self.rect(x-1,y-1,w+2,h+2,jet,61,cut=3)
        for i in range(n):
            if vertical:
                k=x+w*i/n
                self.rect(k,y,w/n*.66,h,'#424d59',102,cut=1)
                self.line([(k+1,y+1),(k+1,y+h-2)],'#9aabb3', 2,136)
                if lit and i%3==0:
                    self.rect(k+1,y+h*.51,2,h*.31,lit,93,lit)
            else:
                k=y+h*i/n
                self.rect(x,k,w,h/n*.57,'#394653',104,cut=2)
                self.line([(x+1,k),(x+w-2,k)],'#a6adae',2,137)
                if lit and i%3==0:
                    self.rect(x+w*.12,k+3,w*.48,2,lit,125,lit)

    def chevrons(self,x,y,n,size,color):
        for j in range(n):
            a=x+j*size*.77
            self.poly([(a,y),(a+size*.39,y),(a+size*.82,y+size*.5),
                (a+size*.39,y+size),(a,y+size),(a+size*.4,y+size*.5)],color)

    def caution(self,x,y,w,h):
        self.rect(x,y,w,h,jet,114,cut=3)
        a=x+3
        while a+h*.97<x+w:
            self.poly([(a,y+h-2),(a+.45*h,y+h-2),(a+.95*h,y+2),(a+.5*h,y+2)],amber)
            a+=h

    def service(self,x,y,w,h,c):
        self.hatch(x,y,w,h,c,min(13,h*.14))
        self.rect(x+w*.11,y+h*.245,w*.301,h*.49,panel_black,95,cut=3)
        self.rect(x+w*.16,y+h*.403,w*.204,h*.11,steel,123)
        self.rect(x+w*.512,y+h*.32,w*.209,4,white)
        self.rect(x+w*.512,y+h*.32+8,w*.146,2,white)
        self.rect(x+w*.781,y+h*.59,w*.084,4,amber,126,'#bd6922')

    def save(self, folder, name, resolution=N, bake=None):
        rng=np.random.default_rng(self.seed)
        def field(width, height=None):
            height=height or width
            noise=rng.integers(0,255,(height,width),dtype='uint8')
            return np.array(Image.fromarray(noise).resize((N,N),Image.Resampling.BICUBIC),dtype='f')/128-1
        def clamp(a):
            return np.clip(a,0,255).astype('uint8')
        grain=field(N)
        streak=field(18,390)
        mottle=field(167)*.25+field(64)*.32+field(19)*.43
        raster=np.asarray(self.rgb).astype('f')
        height=np.asarray(self.heights.filter(ImageFilter.GaussianBlur(1.03)),dtype='f')
        edge=np.abs(np.asarray(self.heights.filter(ImageFilter.GaussianBlur(5.9)),dtype='f')-height)
        shadow=np.asarray(self.heights.filter(ImageFilter.GaussianBlur(11)),dtype='f')
        cavity=np.minimum(0,(height-shadow)*.55)+np.minimum(0,(height-129)*.19)
        worn=np.minimum(1,edge/16)*np.clip((grain*.83+streak*.27+mottle+.14)*1.76-.47,0,1)
        patina=(grain*5.1+streak*3.9+mottle*19+cavity+np.minimum(0,shadow-127)*.23)
        raster+=patina[:,:,None]
        raster+=(np.array([189,188,174],dtype='f')-raster)*(worn*.52)[:,:,None]
        raster+=(np.clip((mottle+.41*grain-.741)*5,0,1)*(edge*.38+6))[:,:,None]*[.57,-.25,-.58]
        top=np.maximum(0,np.minimum(1,(raster.mean(2)-55)/123))
        ao=clamp(251+1.6*cavity)
        rough=clamp(109+top*34+grain*4+mottle*29+edge*1.1-worn*39)
        metallic=clamp(104-top*57+grain*3+worn*64+mottle*13)
        self.normal=np.empty((N,N,3),dtype='uint8')
        dh,dw=np.gradient(height+.14*grain+.22*field(631))
        v=1/np.sqrt(1+(.047*dh)**2+(.047*dw)**2)
        self.normal[:,:,0]=clamp(127.5-6.01*v*dw)
        self.normal[:,:,1]=clamp(127.5+6.01*v*dh)
        self.normal[:,:,2]=clamp(127.5+127.48*v)
        folder.mkdir(exist_ok=True,parents=True)
        packed_size=resolution//2
        for kind,img,quality in [
            ('Base',Image.fromarray(clamp(raster)),86),
            ('Normal',Image.fromarray(self.normal),84),
            ('ORM',Image.fromarray(np.stack((ao,rough,metallic),axis=2)),89),
        ]:
            width=packed_size if kind=='ORM' else resolution
            if img.width!=width:img=img.resize((width,width),Image.Resampling.LANCZOS)
            img.save(folder/f'{name}-{kind}.jpg',quality=quality,subsampling=1 if kind=='Base' else 0,optimize=True)
        self.lit.resize((packed_size,packed_size),Image.Resampling.LANCZOS).save(folder/f'{name}-Light.png',optimize=True)

        # On the outer apron only a single colour texture is sampled. Bake
        # the same height field, cavity, metallic edges and work lights into
        # it before filtering. A grazing key keeps the service seams visible
        # without painting directional shadows across a whole curved hull.
        relief=v*(dw*.015+dh*.019)+.32*(v-1)
        shade=(ao/255)**.84*(1+relief)+worn*.081
        baked=raster*shade[:,:,None]+np.asarray(self.lit,dtype='f')*.96
        (bake or distance)(folder,name,baked)


def distance(folder,name,baked):
    # Registrations match the editable cages in overhaul_far.py. A shaded
    # window replaces the translucent canopy and the bank of instruments
    # behind it. The outer nacelles and the large exposed bearing get a
    # normal-lit, concentric graphic instead of several hundred small fins.
    def atlas(data):
        return Image.fromarray(np.clip(data,0,255).astype('uint8'))
    def aperture(pic,cx,cy,r,large=False):
        d=ImageDraw.Draw(pic)
        def circle(k,c):
            a=k*r
            d.ellipse((cx-a,cy-a,cx+a,cy+a),c)
        def arc(a,b,offset=0):
            return cx+r*b*math.cos(a+offset),cy+r*b*math.sin(a+offset)
        circle(1,'#172533')
        count=32 if large else 14
        step=math.tau/count
        for i in range(count):
            a=i*step
            c=('#ba4b27' if not i%4 else '#ccd2cb' if i%2==0 else '#78889a')
            d.polygon([arc(a+b*step,q) for b,q in [(.04,.98),(.96,.98),(.88,.82),(.095,.82)]],c)
            d.line([arc(a+.09*step,.966),arc(a+.92*step,.966)],'#ebe9cd',max(1,int(.012*r)))
            if large:
                d.line([arc(a+.16*step,.867),arc(a+.81*step,.867)],panel_black,int(.044*r))
        for k,c in [(.8,steel),(.75,jet),(.698,'#265563'),(.62,'#baffff'),(.55,'#226e89'),(.5,jet)]:
            circle(k,c)
        for i in range(14):
            a=i*math.tau/14
            d.polygon([arc(a,.212),arc(a+.16,.225),arc(a+.48,.495),arc(a+.19,.435)],'#60838f')
        circle(.219,steel)
        circle(.18,jet)
        circle(.13,'#e9b977' if large else '#c2f4ff')

    out=atlas(baked)
    d=ImageDraw.Draw(out)
    d.rectangle((0,1784,255,2047),'#0d1824')
    d.polygon([(14,1812),(241,1804),(245,1998),(173,1959),(89,1954),(14,1888)],'#294154')
    d.polygon([(14,1812),(241,1804),(241,1856),(124,1854),(14,1884)],'#496a7c')
    d.line([(17,1886),(131,1852),(239,1854)],'#92b4bc',4)
    if name=='overhaul':
        aperture(out,1792,1784,244,True)
        # Rivet's eyes, crawler and hydraulic column keep their shape at
        # a few pixels across without individual rims or piston segments.
        d.rectangle((1024,1784,1535,2047),jet)
        for r,colour in [(110,steel),(98,panel_black),(79,'#60f7ff'),(61,jet),(36,white)]:
            d.ellipse((1152-r,1916-r*.8,1152+r,1916+r*.8),colour)
        for i in range(6):
            x=1303+i*41
            for r,colour in [(18,steel),(15,panel_black),(8,amber if i%5==0 else white),(4,jet)]:
                d.ellipse((x-r,1820-r, x+r,1820+r),colour)
        for i in range(4):
            y=1859+45*i
            d.rectangle((1286,y,1527,y+32),steel)
            d.rectangle((1286,y+4,1527,y+25),amber if i==1 else panel_black)
            d.rectangle((1298,y+6,1357,y+24),white)
        for j in range(9):
            x=275+j*26
            d.rectangle((x,2018,x+17,2041),'#ffdf98' if j%3 else '#b5f2ff')
    else:aperture(out,1152,1916,119)
    out=out.resize((1024,1024),Image.Resampling.LANCZOS)
    out.save(folder/f'{name}-Far.jpg',quality=85,subsampling=1,optimize=True)


def utility_panel(t, index, base, accent, flash):
    """Half-plan, side elevation, then the two folding leaves and stabiliser."""
    t.origin(0,index*760)
    shade=mix(base,jet,.23)
    pale=mix(base,white,.23)
    burn=mix(accent,jet,.31)
    t.rect(0,0,2048,759,base)
    t.rect(0,0,2048,37,shade)
    t.rect(0,32,2048,5,panel_black)
    t.rect(0,39,2048,8,flash)
    t.poly([(0,183),(483,166),(652,111),(1236,111),(1474,73),
            (1705,73),(1904,89),(2048,89),(2048,167),(1621,147),(1432,189),(748,196),(578,229),(0,228)],accent)
    t.poly([(0,214),(381,213),(756,142),(1187,142),(1089,177),(778,177),
            (359,251),(0,251)],burn)
    t.poly([(0,230),(371,229),(704,167),(840,167),(347,248),(0,249)],flash)
    t.poly([(156,62),(451,62),(475,82),(377,127),(155,129)],shade)
    t.seam([(141,6),(141,131),(375,131),(509,79),(752,79),(786,44),(786,9)])
    t.hatch(26,67,94,69,pale,9)
    t.vents(53,91,43,22,5)
    t.seam([(52,243),(201,243),(281,179),(281,127)])
    t.chevrons(184,85,3,26,flash)
    for i in range(4):
        t.bolt(76+162*i,154)
        t.bolt(116+143*i,274)
    t.service(526,219,152,59,shade)
    t.seam([(511,127),(526,214),(701,214),(739,252),(739,326)])
    t.seam([(695,118),(759,192),(1018,192),(1018,305)])
    t.seam([(801,33),(844,67),(1075,67),(1116,97),(1116,169)])
    t.hatch(884,81,135,52,burn)
    t.vents(907,95,87,22,8)
    t.rect(882,136,141,5,pale)
    t.hatch(762,216,239,84,pale)
    t.vents(798,237,166,37,12,True,cyan)
    t.caution(770,302,237,14)
    t.hatch(1034,213,204,98,shade)
    t.vents(1065,232,136,62,6,False)
    t.seam([(1078,63),(1165,63),(1209,48),(1327,48),(1339,67),(1339,137)])
    t.chevrons(1163,121,3,34,flash)
    t.seam([(1257,312),(1257,200),(1346,156),(1521,156),(1557,199),(1779,199)])
    t.hatch(1298,206,219,105,pale)
    t.vents(1324,228,153,55,11,True)
    t.hatch(1399,22,222,92,panel_black)
    for j in range(5):
        t.rect(1423+j*36,37,27,61,steel,155,cut=6)
        t.rect(1428+j*36,38,6,49,pale,167)
    for j in range(3):
        t.hatch(1582+j*130,219,114,94,shade,9)
        t.rect(1605+j*130,233,67,54,panel_black,88,cut=5)
        t.vents(1612+j*130,237,52,41,4,False,cyan)
    t.rect(1979,2,69,325,panel_black,93)
    for j in range(9):
        t.rect(1989,12+j*35,42,24,steel,148,cut=3)
    for j in range(6):
        t.seam([(62+290*j,318),(62+290*j,301),(84+290*j,279)])
    # Chine and lower side. Long brush strokes follow the actual sweep of
    # the shoulder, with the broad area opposite the service opening intact.
    t.rect(0,337,2048,252,base)
    t.poly([(0,382),(269,372),(573,411),(816,368),(1292,368),(1533,413),(2048,382),
            (2048,488),(1481,481),(1279,428),(814,442),(682,506),(247,471),(0,464)],accent)
    t.poly([(0,446),(239,452),(633,485),(815,412),(1276,412),(1477,468),
            (2048,455),(2048,589),(0,589)],panel_black)
    t.poly([(0,465),(249,472),(664,504),(817,433),(1274,433),
            (1491,486),(2048,478),(2048,501),(1480,501),(1268,445),(818,445),(689,521),(0,479)],flash)
    t.rect(0,562,2048,26,shade)
    t.seam([(52,349),(52,434),(95,485),(254,502),(254,575)])
    t.hatch(126,371,221,67,burn)
    t.vents(154,389,161,31,7,False,cyan)
    t.chevrons(366,403,3,29,flash)
    t.service(502,358,129,59,pale)
    t.vents(525,442,153,38,12)
    t.seam([(715,337),(715,411),(760,463),(760,580)])
    for x in (755,1240):
        for y in (367,413,536):
            t.bolt(x,y)
    t.hatch(824,350,379,194,shade,27)
    t.hatch(860,365,304,151,pale,15)
    t.vents(939,414,148,51,6,False,cyan)
    t.caution(883,492,257,12)
    t.seam([(1327,342),(1327,427),(1431,515),(1431,583)])
    t.service(1371,355,171,62,shade)
    t.hatch(1592,376,267,133,jet,19)
    t.vents(1611,397,225,87,13,True,cyan)
    t.hatch(1887,354,91,171,shade)
    t.vents(1902,387,52,109,8,False)
    for j in range(12):
        t.bolt(90+163*j,547,3)
    for x in (117,490,1181,1521,1810):
        for i in range(3):
            t.rect(x+i*19,519,9,9,cyan,108,cyan)
    # Each door half has its own fitted UV island. A split diagonal carries
    # over the fold, between latch plates, pressure taps and grasp marks.
    for k in range(2):
        x=6+k*658
        t.rect(x,596,647,161,base)
        t.rect(x+4,603,638,138,panel_black,93,cut=13)
        t.rect(x+8,607,630,130,pale if k else base,134,cut=11)
        a=x+360-k*174
        t.poly([(a,607),(a+244,607),(a+68,738),(a-174,738)],accent)
        t.poly([(a+31,607),(a+49,607),(a-126,738),(a-145,738)],flash)
        t.poly([(a+222,607),(a+241,607),(a+65,738),(a+46,738)],burn)
        for u in [x+29,x+558]:
            t.hatch(u,620,58,96,shade,6)
            for j in range(3):
                t.rect(u+7,642+j*18,42,12,panel_black,72,cut=2)
                t.rect(u+7,644+j*18,27,6,steel,129)
        if k:
            t.hatch(x+292,613,223,114,shade,18)
            t.caution(x+313,634,181,17)
            t.vents(x+330,668,139,38,7,True)
        else:
            t.service(x+123,618,117,52,pale)
            t.hatch(x+406,671,116,45,shade,8)
            t.chevrons(x+437,681,3,21,flash)
        for i in range(8):
            t.bolt(x+116+i*58,727,3)
    # Pennant and rear foil.
    t.rect(1322,594,386,164,base)
    t.poly([(1323,594),(1708,594),(1708,628),(1399,628),(1323,681)],accent)
    t.poly([(1323,698),(1407,639),(1708,639),(1708,647),(1431,647),(1323,723)],panel_black)
    t.chevrons(1492,670,3,45,burn)
    t.seam([(1364,688),(1471,688),(1503,737),(1683,737)])
    t.rect(1714,594,333,164,shade)
    t.poly([(1714,611),(1868,611),(1923,664),(2048,664),(2048,717),(1902,717),(1839,651),(1714,651)],accent)
    t.hatch(1744,666,98,63,panel_black,9)
    t.vents(1761,679,65,35,7)
    t.seam([(1894,597),(1894,622),(1951,655),(2047,655)])


def shop(t):
    utility_panel(t,0,'#ccc8b9','#c9632b','#f0db96')
    utility_panel(t,1,'#415874','#24a5ac','#bdf6e2')




def portholes(t,x,y,width,height,count):
    """Three different cabins and a dark gap between pressure sections."""
    t.rect(x,y,width,height,jet,84,cut=min(17,height*.33))
    step=(width-12)/count
    for i in range(count):
        if i%11==6 or i%17==8:continue
        lit=('#ffbc69' if i%8==1 else '#ffe0a6' if i%4 else '#92d1ea')
        lit=mix(lit,jet,.11+(i*37%17)*.021)
        u=x+6+step*i
        t.rect(u,y+height*.207,step*.72,height*.553,'#253245',101,cut=1)
        if i%23!=4:
            t.rect(u+1,y+height*.235,step*.641,height*.415,lit,116,lit,1)


def badge(t,x,y,w,h,c):
    # A rising circular sun just crossing a stepped fan of three runners.
    t.oval(x+w*.712,y+h*.25,min(w,h)*.182,c)
    for i in range(3):
        a,b=x+w*(.09+i*.139),y+h*(.28+i*.214)
        t.poly([(a,b),(x+w*(.534+i*.134),b),(x+w*(.686+i*.134),b+h*.173),
                (a+w*.129,b+h*.173)],c)


def tender(t):
    # Pressure hull: half from the centreline down to the longitudinal keel.
    bone,clay,nickel='#c7c7b9','#92563c','#657383'
    pale,grey,drab='#d7d7ca','#455362','#27313d'
    t.origin(0,0)
    t.rect(0,0,2048,533,bone)
    t.rect(0,0,2048,47,panel_black)
    for i in range(13):
        u=20+i*154
        t.hatch(u,6,141,37,nickel,5,False)
        t.rect(u+11,12,14,25,drab)
        t.line([(u+42,13),(u+123,13)],pale,2,155)
    t.rect(0,52,2048,4,clay)
    t.rect(0,57,2048,3,pale)
    for i in range(8):
        u=39+i*253
        t.seam([(u-11,42),(u-11,116),(u+42,168),(u+42,222),(u+28,231),(u+28,290)])
        if i%3==1:
            t.service(u+11,76,172,71,nickel)
        else:
            t.hatch(u+18,82,171,45,grey,8)
            t.vents(u+36,91,135,26,11,True,cyan if i%3==2 else None)
        t.hatch(u+195,73,22,67,nickel,3,False)
        t.bolt(u+100,148)
        t.bolt(u+213,148)
    t.poly([(0,178),(112,166),(584,166),(627,192),(1214,192),
            (1313,152),(1919,152),(2048,186),(2048,291),(0,313)],drab)
    t.poly([(0,205),(562,181),(622,209),(1216,209),(1322,168),(2048,168),
            (2048,181),(1331,181),(1222,221),(616,221),(552,196),(0,212)],pale)
    for x,w,k in [(20,504,37),(557,389,24),(953,356,24),(1347,404,25),(1764,266,16)]:
        portholes(t,x,232,w,25,k)
        portholes(t,x+21,268,w-37,17,k-4)
    t.rect(0,297,2048,106,grey)
    t.poly([(0,294),(343,307),(866,307),(895,285),(1235,285),(1291,317),(2048,315),
            (2048,338),(1282,342),(1232,308),(905,308),(874,321),(318,321),(0,310)],bone)
    t.line([(0,354),(839,354),(898,323),(1223,323),(1260,355),(2048,355)],amber,4,146)
    t.rect(0,398,2048,131,drab)
    for i in range(14):
        u=14+i*145
        t.seam([(u-7,327),(u-7,402),(u+17,432),(u+17,530)])
        if i%3:
            t.hatch(u+3,368,129,102,nickel,12)
            t.vents(u+19,390,94,64,9,True,cyan if i%2 else None)
        else:
            t.service(u+8,377,123,66,grey)
        t.rect(u+31,493,91,16,panel_black,93)
        for j in range(3):
            t.rect(u+42+9*j,497,6,5,amber,84,amber)

    # Bow pressure spear and landing jaws. Their white line continues along
    # the hull: windows tucked behind a projecting eyebrow.
    t.origin(0,540)
    t.rect(0,0,984,298,bone)
    t.rect(0,0,985,19,grey)
    t.poly([(0,0),(311,0),(209,102),(0,102)],nickel)
    t.poly([(0,93),(344,87),(407,109),(983,109),(983,218),(337,218),(0,198)],drab)
    t.poly([(0,157),(364,176),(699,166),(764,135),(983,135),(983,273),
            (414,273),(265,197),(0,191)],jet)
    t.line([(0,119),(312,101),(380,120),(903,120)],pale,6,142)
    t.line([(0,127),(312,109),(380,128),(903,128)],clay,3)
    for i in range(4):
        x=i*238+27
        portholes(t,x,141,212,32,11)
        if i!=0:
            t.hatch(x+62,32,130,48,nickel,8)
            t.vents(x+82,43,91,25,8)
        t.seam([(x+9,0),(x+9,76),(x+70,119)])
        t.service(x+53,209,124,57,grey)
        t.bolt(x+11,271)
    t.vents(61,31,129,27,7,True,cyan)
    t.rect(0,287,981,6,amber)
    # Engine blister, instrument belt and cut-down radiator grilles.
    t.origin(991,540)
    t.rect(0,0,1056,413,bone)
    t.rect(0,0,1056,33,nickel)
    t.poly([(0,91),(202,101),(312,66),(853,66),(1056,130),(1056,282),
            (702,292),(584,269),(243,269),(0,299)],grey)
    t.poly([(0,259),(251,237),(609,237),(701,272),(1056,272),(1056,418),(0,418)],drab)
    for i in range(4):
        x=34+i*239
        t.seam([(x,1),(x,69),(x+41,98),(x+41,229)])
        t.hatch(x+48,24,149,59,pale,7)
        t.vents(x+66,37,106,32,8)
        t.service(x+45,289,160,68,nickel)
    portholes(t,37,132,413,33,19)
    portholes(t,55,177,356,21,18)
    t.hatch(493,106,441,139,jet,21)
    for i in range(11):
        x=516+i*37
        t.rect(x,123,25,105,steel,175,cut=4)
        t.rect(x+4,137,17,73,grey,79,cut=4)
        t.rect(x+7,146,10,53,cyan,95,cyan,cut=2)
        t.line([(x+4,213),(x+19,213)],pale,3,173)
    t.caution(539,251,351,14)
    t.rect(0,371,1056,9,pale)
    t.rect(0,384,1056,3,amber)
    # Panoramic navigation decks.
    t.origin(0,842)
    t.rect(0,0,983,151,bone)
    t.rect(0,0,983,28,grey)
    t.seam([(0,30),(236,30),(279,15),(432,15),(463,31),(983,31)])
    t.rect(0,38,983,7,white)
    portholes(t,13,55,954,61,41)
    for x in [92,296,587,856]:
        t.hatch(x,41,57,81,grey,6,False)
        t.vents(x+13,59,32,43,4,False)
    t.rect(341,104,230,5,steel,143)
    t.rect(688,105,127,3,amber,147)
    for i in range(32):
        u=11+30*i
        t.rect(u,42,23,7,pale if i%5 else nickel,155)
        t.rect(u+4,121,19,5,nickel,155)
    t.rect(0,129,983,18,panel_black)
    for i in range(17):
        t.rect(19+56*i,131,43,9,nickel,157)
    # One blast leaf. The second mirrors it about the centre seal.
    t.origin(0,1001)
    t.rect(0,0,528,504,grey)
    for i in range(6):
        y=10+i*81
        t.hatch(16,y,498,77,drab,8)
        t.rect(29,y+13,418,48,nickel,151,cut=7)
        t.rect(57,y+26,169,22,panel_black,92,cut=5)
        t.rect(63,y+29,109,6,steel,127)
        t.rect(451,y+7,31,62,pale,129)
        t.vents(314,y+23,111,27,11)
    for s in [-1,1]:
        tip=249+237*s
        t.poly([(47,249),(172,249),(423,tip),(298,tip)],jet)
        t.poly([(68,249),(118,249),(368,tip),(318,tip)],bone)
        t.poly([(134,249),(157,249),(407,tip),(385,tip)],amber)
    for j in range(12):
        t.rect(10,14+j*40,19,33,amber if j%2 else jet,182,cut=3)
    for j in range(4):
        t.rect(459,52+j*117,21,39,cyan,145,cyan,3)
    # Wing with the Meridian sun crest.
    t.origin(537,1001)
    t.rect(0,0,501,309,bone)
    t.poly([(0,7),(501,7),(501,68),(189,63),(0,125)],drab)
    t.poly([(0,133),(203,72),(501,72),(501,88),(231,88),(0,153)],nickel)
    t.rect(0,285,501,18,grey)
    t.seam([(50,126),(188,129),(230,169),(230,294)])
    t.seam([(422,92),(396,140),(396,222),(433,269),(433,310)])
    t.vents(85,186,86,77,6)
    badge(t,247,112,146,133,drab)
    t.caution(233,273,107,12)
    # Auxiliary pinnace, ceramic and honey-yellow with a blue-black canopy.
    t.origin(1047,960)
    t.rect(0,0,431,350,bone)
    t.poly([(0,17),(208,17),(290,44),(431,47),(431,107),(268,92),(201,61),(0,61)],amber)
    t.seam([(106,12),(106,88),(141,107),(141,147)])
    t.hatch(15,37,66,71,grey,8)
    t.vents(26,46,46,51,7)
    t.rect(0,115,431,42,drab)
    portholes(t,96,123,178,22,7)
    t.rect(0,167,431,12,amber)
    t.rect(0,191,431,64,'#152b40')
    for x in [21,113,263,342]:
        t.rect(x,194,17,56,jet,172)
        t.rect(x+1,199,4,41,steel,177)
    t.line([(27,231),(381,211)],'#38769a',5)
    t.rect(0,261,431,89,amber)
    t.vents(58,281,131,44,7)
    t.rect(276,262,27,86,white)
    t.line([(373,265),(373,347)],grey,12)
    # Recessed mooring bay alongside forward sliding door.
    t.origin(1487,960)
    t.rect(0,0,559,346,drab)
    t.hatch(10,10,534,326,nickel,19)
    t.hatch(30,24,493,287,jet,17)
    t.vents(44,51,121,216,11,False,cyan)
    t.vents(393,51,109,216,11,False,cyan)
    t.hatch(177,38,206,232,grey,18)
    t.hatch(192,51,171,207,panel_black,7,False)
    badge(t,204,84,133,125,bone)
    t.caution(152,277,256,22)
    # Turbine shield segments, turbine blades and replaceable strips.
    t.origin(537,1317)
    t.rect(0,0,815,197,nickel)
    for i in range(3):
        x=5+267*i
        t.hatch(x,7,257,181,[steel,bone,grey][i],18)
        t.rect(x+36,43,183,94,panel_black,86,cut=11)
        t.vents(x+56,61,141,56,9)
        t.rect(x+37,148,182,15,amber if i else cyan,131,amber if i else cyan,3)
    t.origin(1355,1317)
    t.rect(0,0,692,199,pale)
    t.rect(0,11,692,23,grey)
    t.rect(0,39,692,6,nickel)
    t.rect(0,173,692,14,panel_black)
    for i in range(5):
        x=6+137*i
        t.seam([(x,38),(x,87),(x+12,109),(x+12,182)])
        t.bolt(x+100,71)
        t.bolt(x+17,158)
    t.service(282,53,142,64,steel)




def racers(t):
    # The white portions of the lacquer islands receive the team paint.
    # Shadowed recesses, hinges, upholstery and telemetry use separate islands.
    blank,cream,shadow='#efeee8','#d2d5d8','#636e79'
    t.origin(0,0)
    grey=mix(steel,jet,.62)
    t.rect(0,0,2048,482,blank)
    t.poly([(0,0),(2048,0),(2048,37),(1673,37),(1591,47),(1042,47),(857,84),
            (416,84),(278,59),(0,59)],jet)
    t.poly([(0,71),(266,71),(407,97),(850,97),(919,85),(855,113),(397,113),
            (267,85),(0,86)],shadow)
    t.poly([(0,272),(512,312),(1172,312),(1285,228),(1566,229),(1694,294),
            (2047,294),(2047,481),(0,481)],panel_black)
    t.poly([(730,322),(1194,322),(1305,253),(1549,253),(1684,312),(2048,312),
            (2048,324),(1675,324),(1535,272),(1320,272),(1219,341),(687,341)],blank)
    t.line([(37,437),(409,418),(821,418),(915,395),(1894,394),(2048,422)],steel,5)
    t.rect(108,4,43,475,jet)
    t.rect(161,4,21,475,shadow)
    for x in [219,1762]:
        t.rect(x,0,51,478,jet)
        t.rect(x+7,0,6,478,blank)
        t.rect(x+66,0,8,478,jet)
    t.seam([(303,120),(614,121),(699,169),(714,273)])
    t.hatch(321,143,226,131,cream,19)
    t.vents(348,166,172,85,13,True,cyan)
    t.hatch(629,144,527,142,jet,27)
    for i in range(8):
        x=652+62*i
        t.poly([(x,166),(x+47,166),(x+18,267),(x-29,267)],steel,136)
        t.poly([(x+3,167),(x+41,167),(x+12,256),(x-25,256)],panel_black,92)
        t.poly([(x+7,178),(x+16,178),(x-4,245),(x-13,245)],cyan,113,cyan)
    t.line([(637,154),(1153,154)],cream,3,143)
    t.seam([(1152,48),(1152,88),(1202,132),(1202,260),(1163,314)])
    t.service(1218,65,157,71,cream)
    t.chevrons(1228,161,3,54,jet)
    t.poly([(1411,42),(1497,42),(1569,105),(1676,105),(1566,166),(1467,166)],jet)
    for i in range(4):
        for j in range(4):
            x=1482+39*i+12*j
            y=113+36*j
            t.poly([(x,y),(x+39,y),(x+51,y+36),(x+12,y+36)],blank if (i+j)%2 else jet)
    t.seam([(1686,39),(1686,102),(1724,136),(1724,229),(1693,268)])
    t.vents(1872,78,136,197,11,False)
    t.hatch(876,333,231,65,grey,8)
    t.vents(898,349,189,29,9)
    for j in range(11):
        x=21+183*j
        t.bolt(x,299)
        t.bolt(x,453)
        t.rect(x+42,414,93,8,steel,166)
        t.rect(x+48,426,74,3,jet,79)
    # Two long arcs lead the eye to the nose probe. White, navy and
    # gold pinstripes are carried on separate narrow UV islands.
    t.origin(0,493)
    t.rect(0,0,1091,306,blank)
    t.poly([(0,0),(1085,0),(1085,43),(533,86),(244,86),(114,53),(0,53)],jet)
    t.poly([(0,175),(484,146),(783,151),(1089,108),(1089,299),(0,299)],jet)
    t.poly([(0,195),(492,162),(895,163),(1085,122),(1085,139),(908,171),(492,171),(0,214)],cream)
    t.poly([(193,87),(413,88),(689,52),(724,21),(434,21)],shadow)
    t.chevrons(369,31,3,37,blank)
    t.hatch(42,77,120,78,cream,9)
    t.vents(68,91,72,46,7)
    t.seam([(220,0),(220,76),(243,104),(243,174),(179,232),(179,283)])
    t.seam([(618,0),(618,59),(653,99),(653,165),(606,225),(606,306)])
    t.rect(752,0,48,305,jet)
    t.rect(768,0,8,305,blank)
    t.rect(807,0,13,305,jet)
    t.vents(314,217,169,45,12)
    t.hatch(842,57,197,56,panel_black,12)
    t.rect(862,71,149,20,cyan,119,cyan,6)
    t.rect(875,91,134,7,steel,136)
    t.line([(0,271),(254,271),(398,244),(765,277),(1082,244)],grey,9)
    # Sail, air brake and swept endplates with a split lightning mark.
    t.origin(1101,493)
    t.rect(0,0,947,308,blank)
    t.poly([(0,0),(947,0),(947,76),(564,52),(286,72),(0,72)],jet)
    t.line([(0,83),(280,83),(598,62),(947,88)],shadow,6)
    t.poly([(43,235),(427,112),(796,112),(572,168),(844,166),(637,271),
            (680,202),(324,222),(511,154)],jet)
    t.poly([(84,239),(467,157),(308,222),(194,243)],steel)
    t.seam([(134,4),(134,34),(194,107),(194,277)])
    t.seam([(881,4),(881,175),(837,226),(837,288)])
    t.rect(0,281,935,17,jet)
    t.chevrons(35,98,3,28,shadow)
    # Composite wing. Span runs left to right, chord from rear to front.
    t.origin(0,811)
    t.rect(0,0,1233,336,blank)
    t.poly([(0,0),(1227,0),(1227,121),(903,66),(814,103),(203,61),(0,91)],jet)
    t.poly([(0,122),(190,98),(830,152),(1103,106),(1228,179),(1228,331),
            (897,266),(828,288),(0,318)],panel_black)
    t.poly([(4,131),(188,110),(887,183),(1209,119),(1209,158),(871,203),(5,159)],cream)
    t.poly([(13,277),(512,228),(1041,229),(1104,176),(1232,169),(1232,288),
            (981,309),(798,339),(174,321)],blank)
    t.seam([(304,4),(304,79),(341,134),(341,233),(398,267),(398,329)])
    t.hatch(31,158,121,90,steel,11)
    t.vents(56,178,67,49,6)
    for i in range(4):
        for j in range(6):
            x=517+39*i+j*11
            y=68+39*j
            t.poly([(x,y),(x+39,y),(x+50,y+39),(x+11,y+39)],cream if (i+j)%2 else jet)
    t.rect(804,0,27,334,jet)
    t.rect(858,0,7,334,jet)
    t.rect(999,6,197,320,jet)
    t.rect(1081,39,51,256,cyan,118,cyan,8)
    for i in range(14):
        t.bolt(28+i*72,39,3)
        t.bolt(67+i*72,308,3)
    # Hand control binnacle and stitched bucket insert.
    t.origin(1242,811)
    t.rect(0,0,804,335,panel_black)
    t.hatch(9,9,479,308,steel,18)
    t.hatch(18,16,459,289,'#0a1523',11)
    t.rect(39,37,410,10,cyan,125,cyan)
    for i in range(11):
        h=26+98*math.sin(i*.55)**2
        t.rect(52+33*i,242-h,19,h,cyan if i<8 else amber,111,cyan if i<8 else amber)
        t.rect(52+33*i,253,19,9,steel)
    for i in range(3):t.rect(58,61+12*i,183-33*i,7,white,124,white)
    for i in range(4):t.oval(359+i*22,78,7,amber,121,amber)
    t.rect(500,5,296,321,'#663935')
    for i in range(6):
        y=7+52*i
        t.rect(518,y,259,48,'#914d39',153,cut=11)
        t.line([(536,y+5),(761,y+5)],'#bc7c53',3,171)
        for u in range(9):t.line([(538+26*u,y+42),(551+26*u,y+42)],'#b7764f',2,156)
    # Tapered tail, bearing ribs and exhaust.
    t.origin(0,1154)
    t.rect(0,0,1405,361,blank)
    t.poly([(0,0),(1401,0),(1401,83),(1048,89),(573,41),(0,149)],jet)
    t.poly([(0,176),(594,105),(999,170),(1401,148),(1401,357),(0,357)],panel_black)
    t.line([(0,199),(617,122),(1004,191),(1401,177)],cream,7)
    t.hatch(193,218,375,81,grey,11)
    t.vents(217,235,329,46,19,True,cyan)
    t.service(683,202,174,73,steel)
    t.caution(682,294,153,12)
    for x in (39,175,996,1186):
        t.seam([(x,3),(x,87),(x+42,141),(x+42,287),(x+12,354)])
    t.hatch(1187,61,153,109,jet,14)
    t.vents(1212,81,105,71,8,False,cyan)
    t.rect(0,322,1399,11,steel)
    t.origin(1415,1154)
    t.rect(0,0,630,361,grey)
    t.hatch(5,7,298,342,steel,23)
    t.vents(23,25,263,77,11,True,cyan)
    t.hatch(25,124,261,191,grey,14)
    t.vents(45,144,217,151,9,False)
    t.rect(321,7,287,342,jet)
    for i in range(7):
        t.rect(329,32+i*43,258,21,steel,164)
        t.rect(357,53+i*43,196,8,cyan,88,cyan)


def swatches(t):
    for j,c in enumerate(['#d4d2c8','#475767','#171f2b','#94a4ae','#8d5e3e',
        '#d66b25','#229ba0','#684433','#212f44','#8899a7','#c99c5c','#121921',
        '#607686','#384354','#adc7d0','#393843']):
        t.origin(256*(j%8),1520+264*(j//8))
        t.rect(0,0,256,264,c)
        if j<8:
            t.seam([(4,249),(4,14),(246,14),(246,249)])
            for x in [14,237]:
                for y in [23,235]:
                    t.bolt(x,y,3)
            continue
        if j==8:
            t.rect(12,14,232,219,'#091623',80,cut=12)
            for i in range(13):
                h=19+int(97*(.49+.42*math.cos(i*.561)))
                t.rect(22+16*i,186-h,9,h,cyan,104,cyan)
                t.rect(22+16*i,198,9,7,amber,106,amber)
            for i in range(4):
                t.rect(29,33+i*9,125-i*13,4,'#88d1e8',133,'#88d1e8')
        elif j==9:
            t.vents(18,22,219,218,13)
        elif j==10:
            for i in range(9):
                t.caution(9,12+i*27,234,24)
        elif j==11:
            for i in range(7):
                t.rect(4,5+i*37,247,21,'#273745',141)
                t.rect(11,7+i*37,217,7,steel,184)
                if not i%3:
                    t.rect(17,21+i*37,177,5,cyan,127,cyan)
        elif j==12:
            for i in range(4):
                for k in range(4):
                    t.hatch(4+i*63,8+k*61,52,54,steel,6,False)
                    t.bolt(29+i*63,33+k*61,8)
        elif j==13:
            t.hatch(8,11,238,237,jet,14)
            t.vents(22,26,209,199,11,False,cyan)
        elif j==14:
            for i in range(11):
                t.rect(5+i*23,5,12,251,cyan,127,cyan)
        else:
            t.service(9,12,238,103,panel_black)
            t.service(9,134,238,103,steel)




def compressor(t):
    """The exchange engine replaces unused swatches in the utility sheet."""
    t.origin(1024,1784)
    t.rect(0,0,256,264,jet,106)
    for radius,c,h in [(127,steel,153),(124,jet,97),(120,'#adad9e',162),(114,'#6d7b82',147),
                        (100,'#54606a',135),(96,'#929893',159),(92,jet,82),(84,'#6d7b82',143)]:
        t.oval(128,132,radius,c,h)
    for j in range(24):
        def point(k,r):
            a=(j+k)*math.pi/12
            return 128+r*math.cos(a),132-r*math.sin(a)
        t.poly([point(-.413,115),point(.413,115),point(.418,99),point(-.418,99)],
               '#bb7046' if j%3 else '#eab24e',154)
        if j%3:
            t.poly([point(-.301,112),point(.24,112),point(.352,102),point(-.246,102)],jet,72)
            t.line([point(-.192,107),point(.212,107)],steel,2,137)
        else:
            t.bolt(*point(0,107),5)
    t.origin(1280,1784)
    t.rect(0,0,256,264,jet,106,'#000000')
    for radius,base,energy in [(123,'#04459a','#002dea'),(109,'#1273cf','#0978ff'),
                               (91,'#005bc7','#006eff'),(55,'#144c98','#0a49dd')]:
        t.oval(128,128,radius,base,110,energy)
    for j in range(24):
        def point(k,r):
            a=(j+k)*math.pi/12
            return 128+r*math.cos(a),128-r*math.sin(a)
        t.poly([point(-.419,119),point(.419,119),point(.392,111),point(-.392,111)],
               '#86dffa',132,'#8bedff')
        t.poly([point(-.334,102),point(.334,102),point(.295,54),point(-.295,54)],
               '#0059d6',127,'#0081fb')
    t.rect(2,2,36,36,'#0a79f8',129,'#008cff')
    t.rect(2,220,36,39,amber,121,'#ff7c00')
    # Gauge panel, coolant serial plates and recessed shoe inserts.
    t.origin(512,1784)
    t.rect(0,0,256,264,panel_black,117)
    t.hatch(6,8,113,246,steel,11)
    t.hatch(21,34,81,184,jet,7,False)
    for j in range(4):
        t.rect(26,48+j*38,71,26,'#283946',88,cut=4)
        t.rect(32,53+j*38,56,12,'#091318',68)
    t.hatch(128,9,119,117,'#825337',13)
    t.vents(144,29,81,51,6)
    t.caution(144,89,87,18)
    t.hatch(128,141,119,111,steel,11)
    t.vents(143,162,81,63,6,False)


def generate(name, directory, draw):
    t=Sheet(826)
    draw(t)
    swatches(t)
    if name=='shop-craft':compressor(t)
    t.save(Path(directory),name)


if __name__=='__main__':
    generate(sys.argv[1],sys.argv[2],{'shop-craft':shop,'overhaul':tender,'racers':racers}[sys.argv[1]])
