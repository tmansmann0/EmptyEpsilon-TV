"""Light recovery hauler paint. See road_fleet_recovery.py for rebuild order."""
from math import pi,cos
from pathlib import Path
import sys
from road_fleet_finish import (Sheet,setup,save,plate,cockpit,wheel,tread,
    ivory,cream,pearl,alloy,silver,zinc,steel,iron,coal,tar,rust,amber,
    gold,teal,red,ice,white,sun)

out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
atlas,regions=setup(2048)

with Sheet('cab',0,0,320,320,ivory) as p:
    p.rect(0,0,304,34,alloy)
    p.rect(0,33,304,130,steel)
    p.rect(0,166,304,15,amber)
    p.rect(0,183,304,3,rust)
    p.rect(0,270,304,35,zinc)
    p.armor([(52,26),(231,26),(257,52),(278,128),(249,159),(51,159)],pearl)
    p.window(67,49,172,91,14,17,bridge=True)
    p.armor([(159,46),(168,46),(184,141),(175,141)],alloy)
    p.lamp(91,33,64,6,ice,4)
    p.lampbank(128,147,43,5)
    p.vent(9,50,24,86,10)
    p.seam([(53,0),(53,193),(76,220),(203,220),(232,190),(270,190)])
    p.hatch(71,190,52,23,pearl,False)
    p.rect(78,195,38,13,coal,relief=81)
    p.rect(81,196,32,6,silver,relief=161,metal=148)
    p.hatch(55,228,112,49,alloy)
    p.vent(70,239,81,28,5)
    p.slots(184,231,62,34,5,12)
    p.flag(266,252,5,'#ce2420')
    p.lamp(245,197,28,8,sun,3)
    p.slots(65,10,91,12,11,4)
    for x in (59,226):
        p.bolt(x,201,2.5)
        p.bolt(x,282,2.5)
with Sheet('face',320,0,320,320,ivory) as p:
    cockpit(p)
with Sheet('roof',640,0,320,320,pearl) as p:
    # The driver uses this emergency hatch when the cab is on its side.
    p.hatch(7,29,288,243,alloy)
    p.panel(15,39,73,224,steel,14)
    p.vent(27,62,49,79,9)
    p.vent(27,162,49,79,9)
    p.inset(plate(100,52,175,200,31))
    p.panel(109,62,158,180,ivory,24,155)
    p.stripe(132,80,109,13)
    p.stripe(132,211,109,13)
    p.panel(143,126,91,54,steel,9,103)
    p.rect(150,137,74,32,tar,relief=78)
    p.rect(155,139,64,10,'#bd3022',relief=166)
    p.rect(155,139,64,2,'#ef6948')
    for x in (121,255):
        p.bolt(x,117,4)
        p.bolt(x,185,4)
    p.flag(187,108,6,'#c0271e')
    p.lamp(157,192,60,7,red,5)
    for y in (9,279):
        p.rect(0,y,p.w,15,amber)
        p.rect(0,y,p.w,3,rust)
with Sheet('rubber',960,0,64,320,'#242427',183,4) as p:
    tread(p)

with Sheet('case',0,320,256,192,ivory) as p:
    # Side rails at ±.241 m match the helpers' two hand targets.
    p.panel(4,6,231,163,alloy,15)
    p.panel(36,13,168,149,ivory,15)
    p.armor([(49,42),(63,28),(177,28),(191,42),(191,132),
             (176,147),(64,147),(49,132)],pearl)
    p.panel(62,58,115,61,steel,12,98)
    p.panel(74,71,92,35,tar,6,81)
    p.rect(80,73,80,11,silver,relief=161,metal=141)
    p.rect(80,73,80,3,cream)
    for x in (24,216):
        p.panel(x-13,3,26,169,coal,6,144)
        p.panel(x-14,43,28,90,zinc,6,153)
        p.rect(x-10,55,20,67,tar,relief=80)
        p.rect(x-7,59,14,59,silver,relief=167,metal=132)
        p.rect(x-6,62,3,51,cream)
        p.bolt(x,20,3)
        p.bolt(x,156,3)
    for y in (39,130):
        p.lamp(93,y,54,6,ice,4)
with Sheet('cap',256,320,256,192,ivory) as p:
    p.panel(6,9,227,155,pearl,14)
    p.panel(21,22,197,131,ivory,14)
    p.slots(38,44,61,87,6,12)
    p.panel(131,38,69,99,alloy,13,116)
    p.lampbank(149,65,31,6)
    p.stripe(142,95,49,17)
    for x in (31,208):
        for y in (29,143):
            p.bolt(x,y,3)
with Sheet('lock',512,320,512,96,amber) as p:
    p.rect(0,4,p.w,8,ivory)
    p.rect(0,67,p.w,14,steel)
    for i in range(3):
        x=6+i*164
        p.panel(x,15,154,49,alloy,9)
        p.panel(x+29,22,92,29,coal,7,106)
        p.stripe(x+39,28,72,16)
        for dx in (13,127):
            p.lamp(x+dx,29,11,17,ice)
with Sheet('storage',512,416,320,96,steel) as p:
    # A pair of pressure flasks behind guards, a removable service
    # drawer and a marked first-response latch on each chassis flank.
    p.panel(4,5,169,69,coal,8,91)
    for y in (12,43):
        p.shape(plate(18,y,132,22,7),'#9c2416',141,122,88)
        for j in range(14):
            q=int(141+87*cos((j-5)*.22))
            p.rect(26,y+2+j,113,1,(q,int(q*.3),int(q*.16)),relief=152+j)
        p.rect(148,y+6,13,11,silver,relief=144)
    for x in (41,110):
        p.panel(x,5,12,68,zinc,3,160)
        p.bolt(x+6,10)
        p.bolt(x+6,68)
    p.hatch(181,5,116,69,pearl)
    p.panel(199,23,78,28,steel,5)
    p.rect(208,30,59,11,tar,relief=72)
    p.rect(212,30,51,6,silver,relief=148)
    p.lamp(220,57,37,6,red,3)
with Sheet('stripe',832,416,192,96,steel) as p:
    p.rect(0,4,176,72,pearl)
    p.rect(0,24,176,39,amber)
    for x in (9,119):
        p.panel(x,16,47,48,zinc,7)
        p.slots(x+9,24,21,30,4,8)
    p.flag(88,33,8,tar)
    p.lamp(74,50,29,5,red,3)

with Sheet('wheel',0,512,224,224,'#18181a',194,4) as p:
    wheel(p)
with Sheet('jack',224,512,128,224,steel,96,131) as p:
    for x in range(p.w):
        q=x/p.w*2*pi
        k=round(142+53*cos(q*3)+31*cos(q*6)**9)
        p.rect(x,0,1,208,(k-10,k,k+13))
    p.rect(0,107,p.w,101,amber,relief=153,rough=134,metal=51)
    for y,c in ((8,coal),(85,tar),(94,zinc),(112,coal),(180,coal),(198,silver)):
        p.rect(0,y,p.w,7,c,relief=158)
    p.stripe(0,131,111,22)
with Sheet('pad',352,512,224,224,amber) as p:
    p.panel(8,8,191,191,pearl,15)
    for y in (20,159):
        p.stripe(24,y,159,25)
    for r,c,h in ((53,steel,96),(41,silver,164),(32,coal,113)):
        p.ring(104,104,r,c,h)
    for x in (21,186):
        for y in (62,142):
            p.bolt(x,y)
with Sheet('underside',576,512,448,152,steel) as p:
    p.panel(6,5,416,126,coal,11,91)
    for y in (11,111):
        p.rect(0,y,p.w,14,tar)
        p.rect(0,y+2,p.w,7,silver,relief=169)
        for x in range(12,p.w,51):
            p.rect(x,y-2,10,18,alloy,relief=149)
    p.hatch(133,31,112,75,zinc)
    p.vent(145,46,87,44,7)
    p.panel(254,31,98,75,pearl)
    p.slots(266,65,59,29,7,11)
    p.lampbank(285,47,36,8)
    p.vent(44,42,38,54,7)
    for x in (15,98,377):
        p.panel(x,2,21,132,steel,5)
        p.rect(x+6,6,9,123,silver,relief=158)
with Sheet('tow',576,664,448,72,steel) as p:
    p.panel(129,5,174,45,alloy,7)
    p.panel(156,11,120,34,coal,6,95)
    p.rect(172,17,88,19,tar,relief=71)
    p.rect(179,21,74,8,silver,relief=161,metal=149)
    p.bolt(141,28,5)
    p.bolt(291,28,5)
    for x in (21,329):
        p.vent(x,12,83,26,4)
        p.rect(x,43,83,4,amber)
with Sheet('bed',0,736,448,288,zinc,115,124) as p:
    for i in range(3):
        x=5+i*141
        p.hatch(x,9,138,253,silver)
        for u in (x+14,x+94):
            p.panel(u,21,26,230,coal,7,81)
            for y in range(32,242,19):
                p.rect(u+3,y,20,7,zinc,relief=153)
                p.rect(u+4,y,18,2,cream)
        p.panel(x+47,37,43,196,steel,8,97)
        for y in (54,113,177):
            p.a.polygon([(x+52,y+23),(x+69,y),(x+85,y+23),
                         (x+85,y+37),(x+69,y+15),(x+52,y+37)],amber)
    p.rect(0,254,430,6,amber)
with Sheet('rear',448,736,320,288,zinc) as p:
    p.hatch(12,13,277,243,ivory)
    p.window(34,26,234,94,14,0,bridge=True)
    p.hatch(38,142,226,94,steel)
    p.vent(64,165,167,48,5)
    p.stripe(49,242,211,19)
with Sheet('fork',768,736,256,128,amber,93,134) as p:
    for x in (2,198):
        p.rect(x,0,36,p.h,coal,relief=112)
        p.rect(x+6,0,18,p.h,silver,relief=160)
    for y in range(8,114,23):
        p.rect(51,y,135,14,tar)
        p.rect(51,y,135,9,steel,relief=155)
        p.rect(51,y,135,3,cream)
with Sheet('chock',768,864,112,160,steel) as p:
    p.panel(5,3,85,137,zinc,7)
    p.panel(18,13,59,83,coal,7)
    p.vent(23,21,50,62,7)
    p.stripe(12,103,72,21)
    p.bolt(13,12)
    p.bolt(82,12)
colors={'dark':coal,'black':tar,'ivory':ivory,'amber':amber,'teal':zinc,'steel':steel,'silver':silver,'red':coal}
for i,(name,c) in enumerate(colors.items()):
    with Sheet(name,880+i%3*48,864+i//3*48,48,48,c) as p:
        if name=='red':
            p.lamp(2,4,27,24,red,3)
        if name=='silver':
            p.rect(0,0,32,32,c,rough=91,metal=154)
        p.rect(0,1,32,1,steel,relief=109)
with Sheet('beacon',976,960,48,48,'#dc5318',71,85) as p:
    p.rect(0,0,32,32,'#d7400c','#ff5313',118)
    p.rect(0,1,32,4,'#ff9d24','#ff7d26',157)
    p.rect(0,11,32,5,'#fff0b2','#ff9b26',134)
    p.rect(0,26,32,6,'#7e2a15','#8d2300',125)
save(out,atlas,regions,1024)
