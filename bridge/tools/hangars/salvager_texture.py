"""Paint original PBR trim sheets for the three utility ships.

python3 salvager_texture.py /tmp/trim
Requires Pillow and NumPy. No source images are needed.
"""
from pathlib import Path
import math
import sys
import numpy as np
from PIL import Image, ImageDraw

SIZE = 512
PALETTE = [
    (181, 183, 173), (198, 71, 32), (37, 86, 93), (42, 51, 63),
    (113, 124, 124), (71, 86, 101), (222, 211, 177), (220, 153, 42),
    (35, 41, 48), (23, 30, 39), (32, 81, 109), (72, 174, 209),
    (142, 51, 42), (246, 157, 65), (220, 144, 35), (121, 134, 146),
]


def hardware(i,images):
    """Spare space on four trim tiles carries the fine relief. The
    bottom sixth of each tile remains available for the regular trim."""
    if i not in (9,11,13,15):return
    rng=np.random.default_rng(834+i)
    def stamp(paint,depth,heat,left,top,matte=.55):
        base=np.asarray(paint).astype('f')
        relief=(np.asarray(depth).astype('f')-127)/114
        y,x=relief.shape
        grit=rng.normal(0,1,(y,x))
        gy,gx=np.gradient(relief+.022*grit)
        n=np.stack((-gx*2.7,gy*2.7,np.ones_like(gx)),axis=-1)
        normal=(n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*127.5
        rough=np.clip(matte+.052*grit-relief*.18,.12,.87)
        metal=np.clip(.36+.04*grit+relief*.21,.08,.86)
        surface=np.stack((np.ones_like(rough),rough,metal),axis=-1)*255
        patina=.962+.052*grit+.034*relief
        patina-=.042*np.cumsum(rng.normal(0,.08,(y,x)),axis=0)
        for image,item in zip(images,(base*patina[:,:,None],heat,surface,normal)):
            image.paste(Image.fromarray(np.clip(item,0,255).astype('uint8')),(left,top))
    if i in (9,11):
        for cell,code in enumerate(([2,12,0,1] if i==9 else [5,14,3,None])):
            paint=Image.new('RGB',(496,96),(34,41,48))
            depth=Image.new('L',(496,96),83)
            color=ImageDraw.Draw(paint)
            h=ImageDraw.Draw(depth)
            def bar(rect,pigment,z):
                color.rectangle(rect,pigment)
                h.rectangle(rect,z)
            def value(k):return tuple(min(255,round(v*k)) for v in PALETTE[code])
            if code is None:
                # Replacement ridges, anti-slip inserts and bolts across
                # each individual ramp plank.
                bar([0,3,495,88],(74,87,100),122)
                for k in (8,51):
                    bar([1,k,494,k+19],(55,68,81),103)
                    bar([1,k,494,k+2],(124,136,149),149)
                for u in (43,408):
                    bar([u,8,u+46,84],(40,46,53),89)
                    for j in range(6):bar([u+3,10+12*j,u+43,13+12*j],(97,104,107),141)
                bar([3,4,492,7],(190,180,147),158)
            else:
                bar([5,4,490,91],value(.56),115)
                bar([10,7,485,88],value(.9),121)
                for j in range(22):
                    a=17+j*15
                    bar([a-2,9,a+9,87],value(.56),103)
                    bar([a,9,a+7,84],value(1.13),152)
                    bar([a,9,a+1,83],value(1.38),162)
                for u in (4,346,482):
                    bar([u,2,u+9,93],(49,60,69),138)
                    bar([u+2,3,u+6,92],(137,140,135),171)
                for v in (2,87):
                    bar([2,v,493,v+5],(33,44,55),126)
                    bar([4,v,491,v+1],value(1.19),149)
                    for u in (5,482):bar([u,v,u+9,v+4],(184,168,137),182)
                bar([371,14,463,70],(39,46,50),104)
                bar([373,15,461,67],(219,206,173),147)
                for j,w in enumerate([68,51,24]):
                    bar([381,22+8*j,381+w,26+8*j],(51,63,65),143)
                for j in range(21):
                    x=383+j*3
                    bar([x,51,x+int(rng.integers(0,2)),61],(63,70,71),133)
                bar([28,23,92,39],(220,145,34),157)
                for j in range(5):
                    x=29+12*j
                    color.polygon([(x,38),(x+7,24),(x+13,24),(x+6,38)],fill=(38,45,47))
            stamp(paint,depth,np.zeros((96,496,3)),8,6+104*cell)
        return
    # Shrouded drive vanes and the wire rope turns on the salvage spool.
    yy,xx=np.mgrid[-201:201,-201:201]
    r=np.hypot(xx,yy)
    a=np.arctan2(yy,xx)
    if i==13:
        fin=np.sin(18*a+.042*r)
        tone=49+14*np.cos(7*a)
        annulus=(r>113)&(r<180)
        tone=np.where(annulus,55+32*fin+55*(fin>.78),tone)
        tone=np.where((r>179)&(r<187),159,tone)
        tone=np.where((r<124)&(r>111),127,tone)
        tone=np.where((r>59)&(r<73),26,tone)
        light=np.clip((1-abs(r-97)/13),0,1)
        relief=105+annulus*(33*fin)+46*((r>180)&(r<187))-27*light
        heat=light[:,:,None]*[32,81,122]
    else:
        phase=(r+1.4*np.sin(4*a))*.477
        strand=(np.sin(phase)+1.)/2
        rope=np.cos(81*a+.51*r)
        tone=45+83*strand+rope*14+11*np.sin(a*6)
        tone=np.where((r<89)|(r>188),34,tone)
        relief=93+74*strand+13*rope
        heat=np.zeros((402,402,3))
    tone=np.stack((tone*.89,tone*1.02,tone*1.134),axis=-1)
    stamp(tone,relief,heat,55,8,.42)


def panel(i):
    rng = np.random.default_rng(377 + i)
    shape = (SIZE, SIZE)
    Y, X = np.mgrid[0:SIZE, 0:SIZE]

    def noise(a, b=None):
        r = rng.standard_normal((b or a, a)).astype('f')
        return np.asarray(Image.fromarray(r).resize(shape, Image.Resampling.BICUBIC))

    def choose(low, high):
        return int(rng.integers(low, high))

    # Fine powder, primer, bleaching, rain tracks and residue.
    tone = 1.0 + .03 * noise(9) + .028 * noise(66, 5) + .016 * noise(150) + .018 * noise(512)
    worn = np.clip((noise(31) * .38 + noise(139) * .63 + noise(411) * .23 - 1.08) * 1.7, 0, 1)
    stain = np.clip(noise(81, 5) * .28 + noise(13) * .67 - .6, 0, 1)
    shade, height, shade_metal = [Image.new('L', shape, v) for v in (159, 127, 0)]
    d, h, metal = (ImageDraw.Draw(t) for t in (shade, height, shade_metal))

    def slot(b, value, depth, radius=1):
        d.rounded_rectangle(b, radius, value)
        h.rounded_rectangle(b, radius, depth)

    def trim(x, y, w, l, k=4):
        slot((x-2, y-2, x+w+1, y+l+1), 126, 105, k)
        slot((x, y, x+w-1, y+l-1), 43, 50, k)
        slot((x+2, y+2, x+w-2, y+l-2), 209, 146, k)
        slot((x+3, y+4, x+w-3, y+l-3), choose(138, 172), choose(115, 138), k)
        for a in [x+7, x+w-8]:
            for b in [y+7, y+l-8]:
                d.ellipse((a-2,b-2,a+2,b+2),fill=83,outline=121)
                d.line((a-1,b+2,a+1,b+2),195)
                h.ellipse((a-2,b-2,a+2,b+2),fill=86)

    if i in [0,1,2,3,4,5,6,12,14]:
        y = 0
        while y < SIZE:
            l = min(choose(2,6)*32, SIZE-y)
            x = 0
            while x < SIZE:
                w = min(choose(3,9)*32, SIZE-x)
                if 0 < SIZE-x-w < 64:
                    w = SIZE-x
                trim(x, y, w, l, choose(2,7))
                if w>104 and l>62:
                    k = choose(0,8)
                    if k <= 2:
                        a, b = x+choose(14,w//2), y+choose(11, l-43)
                        slot((a,b,a+40,b+27),70,91,3)
                        for p in range(4):
                            slot((a+3,b+3+6*p,a+37,b+6+6*p),132,112)
                    if k in [3,4]:
                        a, b = x+14, y+17
                        trim(a,b,65,32,5)
                        for j in range(3):
                            d.line((a+14,b+11+j*4,a+38-4*j,b+11+j*4),69)
                    if k==5:
                        a, b = x+w-72, y+l-41
                        d.rectangle((a,b,a+51,b+26),97)
                        for j in range(7):
                            d.line((a+6+j*6,b+7,a+6+j*6,b+19),192,2)
                    if k>=6:
                        a,b=x+15,y+l-22
                        for j in range(3):
                            d.line((a,b+j*4,a+55-j*7,b+j*4),81)
                x+=w
            y+=l
    if i==8:
        for k in range(16):
            a = k*32
            slot((0,a,511,a+31),39,80,0)
            slot((0,a+1,511,a+7),218,182,0)
            slot((0,a+8,511,a+18),144,136,0)
            slot((0,a+19,511,a+27),72,92,0)
        for a in [11,248,487]:
            slot((a,0,a+17,511),121,179)
            d.line((a+1,0,a+1,511),229,2)
    if i==15:
        for x in range(0,SIZE,32):
            slot((x+5,0,x+29,511),203,172,0)
            slot((x+9,0,x+25,511),151,175,0)
            slot((x+28,0,x+31,511),75,108,0)
        for y in [2,480]:
            trim(0,y,511,30)
    if i in (9,7):
        for j in range(16,512,64):
            d.line((0,j,511,j),97,2)
            h.line((0,j,511,j),105,2)
    for _ in range(257):
        x,y=choose(0,SIZE),choose(0,SIZE)
        a=(x+choose(1,24),y+choose(-2,4))
        d.line(((x,y),a),choose(77,221))
        metal.line(((x,y),a),120)
    base = np.full((*shape,3),PALETTE[i],dtype=np.float32)
    light = np.zeros_like(base)
    relief = (np.asarray(height,dtype=np.float32)-127) / 127
    tone *= np.asarray(shade)/159
    rough = .46+.12*noise(9)+.039*noise(82)
    metallic = np.full(shape,.23)
    if i in (3,4,5,8,9):
        metallic += .33
    if i == 7:
        dark = (X+Y*.587)%148 < 75
        base[dark] = (29,32,35)
        worn *= 1.4
    if i == 10:
        k = (Y/512)[:,:,None]
        base = (1-k) * np.array([98,156,185]) + k*np.array([7,23,38])
        base += np.clip((.13-abs(k-.294))*7,0,1.0) * [33,49,62]
        base *= np.where((X+Y*.44)%278 < 53,1.18,1.0)[:,:,None]
        rough[:]=.176
        metallic[:]=.47
        light = base*.37
        worn *= .12
    if i in [11,13]:
        light=base*1.07
        base*=.67
        metallic[:]=0
        rough[:]=.32
        worn*=0
    if i in [9,10,11,13]:
        tone = .97+.025*noise(28,6)
        stain*=.11
    base *= (tone*(1-.174*stain))[:,:,None]
    edge = np.clip((abs(relief)+np.asarray(shade_metal)/255)*2,0,1)
    wear = np.clip(worn*(.47+edge),0,1)
    base = base * (1-.615*wear[:,:,None]) + np.array([92,94,94])*wear[:,:,None]
    base -= stain[:,:,None]*[0.,4.,7.]
    rough = np.clip(rough+stain*.14+wear*.21,.15,.91)
    metallic = np.clip(metallic+wear*.24,0,1)
    surf = np.stack((np.ones(shape),rough,metallic),axis=-1)*255
    dy,dx=np.gradient(relief+noise(128)*.023)
    n=np.stack((-dx*1.85,dy*1.85,np.ones(shape)),axis=-1)
    normal=(n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*127.5
    images=[Image.fromarray(np.clip(a,0,255).astype('uint8')) for a in (base,light,surf,normal)]
    hardware(i,images)
    return images


def create(path):
    path.mkdir(parents=True,exist_ok=True)
    textures = [Image.new('RGB',(SIZE*4,)*2) for _ in range(4)]
    for i in range(16):
        for src,dest in zip(panel(i),textures):
            dest.paste(src,((i%4)*SIZE,(i//4)*SIZE))
    for item,name,w,q in zip(textures,['pigment','radiance','surface','normal'],
                             [2048,512,1024,1024],[91,93,90,93]):
        item.resize((w,w),Image.Resampling.LANCZOS).save(path/(name+'.jpg'),quality=q,subsampling=0)


if __name__=='__main__':
    create(Path(sys.argv[1]))
