"""Paint the telescoping arms' compact PBR sheet. No image inputs.
python3 tools/hangars/transfer_bridge_texture.py /tmp/bridge-skin
"""
from pathlib import Path
import sys
import numpy as np
from PIL import Image,ImageDraw

BONE=(187,188,178)
DARK=(29,38,48)
BLUE=(36,75,81)
SLATE=(72,87,99)
SKY=(117,164,179)
IRON=(120,134,137)
BLACK=(14,22,32)
AMBER=(207,130,45)
RED=(165,62,37)
ICE=(123,205,226)
WARM=(240,176,92)
PAINT=(BONE,DARK,BLUE,SLATE,SKY,IRON,BLACK,AMBER,RED,ICE,WARM)
SIZE=1024


def paint(directory):
    rng=np.random.default_rng(572)
    rgb=Image.new('RGB',(SIZE,SIZE),DARK)
    glow=Image.new('RGB',(SIZE,SIZE))
    relief=Image.new('L',(SIZE,SIZE),128)
    surface=Image.new('RGB',(SIZE,SIZE),(255,155,91))
    c,light,h,rm=[ImageDraw.Draw(t) for t in (rgb,glow,relief,surface)]
    def rect(x,y,u,v,color,z=130,r=0,hot=None,spec=None):
        for canvas,value in [(c,color),(h,z),(light,hot or (0,0,0)),(rm,spec or (255,155,91))]:
            canvas.rounded_rectangle((x,y,u,v),r,fill=value)
    def bolt(x,y,r=3):
        c.ellipse((x-r-1,y-r-1,x+r+1,y+r+1),fill=(36,48,53))
        c.ellipse((x-r,y-r,x+r,y+r),fill=(111,119,121))
        c.line((x-r,y+r,x+r,y-r),fill=(48,64,69),width=2)
        h.ellipse((x-r,y-r,x+r,y+r),fill=95)
    def plate(x,y,u,v,tone):
        rect(x,y,u,v,(27,37,44),78,7)
        rect(x+2,y+2,u-2,v-2,(206,211,197),157,6)
        rect(x+4,y+5,u-4,v-4,tone,132,4)
        for a in (x+11,u-11):
            for b in (y+11,v-11):bolt(a,b,2)
    def grille(x,y,u,v,step=10):
        rect(x,y,u,v,BLACK,87,3)
        for k in range(y+3,v-4,step):
            rect(x+4,k,u-4,k+4,SLATE,139)
            c.line((x+5,k,u-5,k),fill=IRON)
    def tracer(x,y,u,v,warm=False):
        rect(x,y,u,v,BLACK,82,3)
        rect(x+3,y+2,u-3,v-2,WARM if warm else ICE,145,2,
             (158,82,37) if warm else (71,152,180),(255,89,18))

    # Pressure windows. Broad reveal, inset rubber, cool electrochromic
    # glazing, cabin lamp pockets and reflected service rails at eye level.
    rect(0,0,1023,278,SLATE)
    rect(0,15,1023,40,BONE,165)
    rect(0,34,1023,185,DARK,92)
    rect(0,171,1023,202,BLUE,95)
    rect(0,190,1023,193,(118,142,144),136)
    for j in range(5):
        x=24+194*j
        plate(x,203,x+190,268,BONE if j not in (0,4) else (167,169,162))
        if j==0:grille(x+19,215,x+169,257,8)
        if j==2:
            rect(x+34,222,x+88,245,IRON,111,5)
            rect(x+39,226,x+83,239,DARK,90,3)
            for k in range(4):rect(x+106,219+8*k,x+157-5*k,221+8*k,SLATE,115)
        if j==4:
            for k in range(3):
                a=x+60+k*22
                c.polygon([(a,252),(a+17,217),(a+27,217),(a+10,252)],fill=RED)
        rect(x,41,x+190,174,(70,79,83),139,12)
        rect(x+4,46,x+186,170,BLACK,69,10)
        paint=(134,166,171) if j!=1 else (174,167,134)
        for yy in range(51,164):
            t=(yy-51)/113
            v=.18+.59*(1-t)**1.8+.26*max(0,1-abs(t-.36)*10)
            col=tuple(round(d*v) for d in paint)
            rect(x+10,yy,x+180,yy,col,116,0,tuple(int(w*.26) for w in col),(255,51,152))
        for k in range(2):
            u=x+18+k*81
            rect(u,55,u+57,60,(172,190,184),135,1,(54,78,75))
        rect(x+12,139,x+179,146,(26,39,51),95)
        rect(x+12,149,x+179,151,(67,102,115),111)
        rect(x+70,75,x+74,126,(38,56,68),98)
        rect(x+68,99,x+76,122,(61,77,83),109)
        if j in (0,4):tracer(x+26,21,x+135,32,j==4)

    # Raised dorsal paint, narrow heat exchangers, cable channels and a
    # service panel with offset fasteners replacing a broad safety stripe.
    rect(0,282,1023,576,SLATE,95)
    for j in range(4):
        x=9+252*j
        plate(x,291,x+249,562,(182-j*5,185-j*5,179-j*4))
        for k in (308,527):
            rect(x+35,k,x+212,k+13,(95,115,121),85,3)
            rect(x+37,k+3,x+210,k+7,SLATE,108,2)
        for t in (x+23,x+226):
            for k in (337,517):bolt(t,k)
        if j in (0,3):grille(x+49,381,x+205,473,13)
        else:
            plate(x+37,382,x+213,473,(78,101,104))
            rect(x+93,407,x+155,451,DARK,96,4)
            rect(x+102,414,x+146,443,IRON,155,4)
            rect(x+109,421,x+139,436,SLATE,91,3)
    for k in (344,489):
        rect(0,k,1023,k+20,BLUE,114)
        rect(0,k+14,1023,k+15,(107,148,145),139)
        for x in [69,893]:tracer(x,k+5,x+61,k+15)
    rect(0,577,1023,678,(27,39,53),93)
    for x in range(14,795,100):
        rect(x,583,x+58,670,SLATE,134,6)
        rect(x+7,591,x+50,661,DARK,111,4)
    # Ship-side doors and the rotary lock are exposed in transit.
    plate(805,578,910,676,(113,132,134))
    rect(811,580,905,602,BLUE,111,3)
    tracer(828,585,887,595,True)
    rect(818,630,897,664,SLATE,102,5)
    grille(829,638,885,658,6)
    for x in (819,887):bolt(x,650)
    for k in range(5):
        x=814+18*k
        c.polygon([(x,670),(x+9,661),(x+17,661),(x+8,670)],fill=AMBER)
    for r,pigment,depth in [(46,DARK,84),(40,IRON,166),(35,BLUE,151),
                                 (29,BLACK,78),(23,SLATE,121),(11,DARK,87)]:
        bounds=(969-r,628-r,969+r,628+r)
        c.ellipse(bounds,fill=pigment)
        h.ellipse(bounds,fill=depth)
    for k in range(8):
        a=np.pi*k/4
        bolt(int(969+34*np.cos(a)),int(628+34*np.sin(a)),2)

    # Circumferential ribbing on a steel-braided service hose. Width and
    # period are independent of the ring radii on the modeled sleeves.
    rect(0,679,1023,905,DARK)
    for j in range(46):
        x=6+22*j
        rect(x,681,x+18,903,(53,62,74),109)
        rect(x+1,681,x+13,903,(76,89,103),149)
        rect(x+4,681,x+9,903,(114,126,132),168)
        c.line((x+13,681,x+13,903),(40,51,62),2)
    for y in (696,752,808,864):
        rect(0,y,1023,y+20,BLACK,103)
        rect(0,y+2,1023,y+16,(86,103,111),159)
        rect(0,y+4,1023,y+7,(131,143,140),182)
        for j in range(4):
            x=94+254*j
            rect(x,y,x+43,y+20,BLUE,179,2)
            bolt(x+10,y+10)
            bolt(x+33,y+10)
    for j,x in enumerate((47,511,938)):
        rect(x,680,x+22,905,(29,41,51),105)
        rect(x+3,680,x+16,905,RED if j==2 else IRON,156)
        for y in (706,765,827,884):bolt(x+10,y)
    rect(0,909,1023,967,SLATE,121)
    for j in range(15):
        x=2+68*j
        rect(x,911,x+65,962,IRON,174,5)
        rect(x+4,915,x+61,960,BLUE if j%4==0 else SLATE,146,3)
        bolt(x+14,937,4)
        if j%5==1:tracer(x+21,932,x+53,945,j==6)
    for j,tint in enumerate(PAINT):
        hot=(61,134,168) if tint==ICE else (141,77,33) if tint==WARM else None
        rect(j*92,970,j*92+91,1023,tint,128,0,hot)

    # Grain embedded in roughness, capillary dirt beside seams and the
    # fine scratches left by repeated sliding contact.
    for _ in range(1700):
        x,y=map(int,rng.integers(1,980,2))
        w=int(rng.integers(2,18))
        if y>957 or 950<y<973 or 50<y<168:continue
        if rng.random()<.32:c.line((x,y,x+w,y-1),fill=(129,138,137))
        h.line((x,y,x+w,y-1),fill=int(rng.integers(95,158)))
    z=(np.asarray(relief).astype('f')-128)/104
    grain=rng.normal(0,.031,z.shape)
    y,x=np.gradient(z+grain*.25)
    n=np.stack((-x*2.56,y*2.56,np.ones_like(x)),axis=-1)
    normal=(n/np.linalg.norm(n,axis=-1,keepdims=True)+1)*127.5
    dye=np.asarray(rgb).astype('f')
    water=Image.fromarray(rng.normal(.984,.036,(19,120)).astype('f')).resize(z.shape,Image.Resampling.BICUBIC)
    dye*=(np.asarray(water)+grain+np.minimum(z,0)*.17)[:,:,None]
    spec=np.asarray(surface).astype('f')
    spec[:,:,1]+=grain*138-z*37
    directory.mkdir(parents=True,exist_ok=True)
    for name,image,size in [('pigment',dye,1024),('radiance',glow,512),
                            ('normal',normal,1024),('surface',spec,512)]:
        pixels=Image.fromarray(np.clip(image,0,255).astype('uint8'))
        pixels.resize((size,size),Image.Resampling.LANCZOS).save(directory/(name+'.jpg'),quality=91,subsampling=0)


if __name__=='__main__':
    paint(Path(sys.argv[1]))
