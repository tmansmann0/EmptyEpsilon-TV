"""Bake the transport atlas. Usage from bridge: python3 tools/hangars/road_fleet_paint.py OUT.
Requires Pillow and NumPy. All four textures are packed into road-fleet.blend.
"""
import sys
from pathlib import Path
from road_fleet_atlas import fan
from road_fleet_finish import (Sheet, setup, save, plate, cockpit, wheel, tread,
    ivory, cream, pearl, alloy, silver, zinc, steel, iron, coal, tar, rust, amber,
    gold, teal, red, ice, white, sun)

out=Path(sys.argv[1])
out.mkdir(parents=True,exist_ok=True)
atlas,regions=setup(4096)


def arc(p,x,y,r,dx,dy):
    line=[(x+a*r*dx,y-b*r*dy) for a,b in ((-1.41,.47),(-1.39,1.34),(-1.02,2.022),(-.58,2.228),
           (.58,2.228),(1.02,2.022),(1.39,1.34),(1.41,.47))]
    p.d.line(line,152,23)
    p.a.line(line,steel,18)
    p.a.line(line,'#95938a',12)
    p.a.line(line,coal,6)
    p.b.line(line,91,7)
    for u,v in line[1:-1]:
        p.bolt(u,v,2)


with Sheet('bus',0,0,1536,384,pearl) as p:
    px=lambda v:round((v+5.9)*p.w/11.84)
    py=lambda v:round((3.125-v)*p.h/2.875)
    p.rect(0,0,p.w,16,alloy)
    p.rect(0,34,p.w,166,'#464643',relief=103)
    p.rect(0,24,p.w,11,amber)
    p.rect(0,206,p.w,16,amber)
    p.rect(0,224,p.w,3,rust)
    p.rect(0,321,p.w,50,steel,relief=92)
    for i in range(8):
        u=px(-4.779+i*1.294)
        p.armor([(u-78,46),(u-65,33),(u+65,33),(u+78,46),(u+78,181),
                 (u+66,195),(u-66,195),(u-78,181)],ivory)
        p.window(u-62,61,124,106,15,6,i not in (1,4,7),(1,0,3,1,2,2,1,0)[i],i==7)
        p.seam([(u-82,198),(u-82,228),(u-69,241),(u-69,304),(u-81,319)])
        p.seam([(u-82,0),(u-82,30)])
        p.slots(u-48,7,61,11,8,4)
        p.lamp(u-20,43,40,4,sun if i in (0,2,3,6) else ice,3)
        p.flag(u+46,45,4,'#d3261e')
        p.flag(u-46,45,4)
        p.slots(u-36,179,72,7,12)
        for dx in (-68,68):
            p.bolt(u+dx,52)
            p.bolt(u+dx,176)
        p.hatch(u-51,240,119,67,ivory)
        if i in (0,2,5,7):
            p.vent(u-30,256,78,34,6)
        else:
            p.slots(u-26,264,51,23,5,12)
            p.lamp(u+42,258,8,22,red)
        p.panel(u-53,327,99,21,coal,4,96)
        p.slots(u-44,331,82,12,11)
        p.lamp(u-60,310,28,4,red,3)
        p.rect(u+21,229,25,4,alloy)
        p.rect(u+49,229,13,4,rust)
    for x in (-3.658,3.714):
        arc(p,px(x),py(0),.531,p.w/11.84,p.h/2.875)
    for u in (7,p.w-65):
        p.panel(u,47,53,139,alloy,12)
        p.vent(u+12,62,29,107,14)
        p.panel(u+6,240,41,83,steel)
        p.lamp(u+18,252,15,37,sun)
        p.stripe(u+7,300,39,12)
    for u in (px(-3.658),px(3.714)):
        p.panel(u-33,199,66,27,steel)
        p.lamp(u-22,208,44,8,red,4)
        p.flag(u+47,236,4)


with Sheet('nose',1536,0,384,384,ivory) as p:
    cockpit(p,True)
with Sheet('grill',1584,768,464,464,ivory) as p:
    cockpit(p)
    # The bottom of this island maps to a separate, heavier bumper.
    p.rect(0,374,p.w,74,steel,'black',110,136,80)
    p.rect(0,376,p.w,2,zinc,relief=151)
    for x in (39,300):
        p.panel(x,388,109,36,alloy,7)
        p.vent(x+17,398,74,14,3)
        p.rect(x+17,429,74,3,amber)
    p.panel(168,387,112,47,coal,9,88)
    p.rect(186,393,76,21,tar,relief=71)
    p.rect(194,396,60,9,silver,relief=158,metal=164)
    p.stripe(181,418,86,9)

with Sheet('post',1920,0,128,384,steel) as p:
    p.rect(13,0,86,p.h,coal,relief=84)
    p.rect(28,2,56,363,alloy,relief=146)
    p.rect(35,21,43,326,'#f8d891','#f4b467')
    for j in (12,101,264,356):
        p.rect(11,j-4,91,9,zinc,'black',146)
        p.bolt(53,j,3)
with Sheet('leaf',1920,384,128,384,coal) as p:
    p.panel(4,3,103,358,ivory,9)
    p.window(15,38,82,170,14,7)
    p.lamp(28,49,50,3,sun,2)
    p.rect(16,158,78,5,steel,'black',132)
    p.rect(16,159,78,1,silver)
    p.panel(13,222,86,74,alloy,9)
    p.vent(25,256,62,24,4)
    p.rect(2,239,108,15,silver,'black',161,90,159)
    p.rect(3,242,106,3,cream)
    p.rect(4,306,104,14,amber,relief=112)
    p.flag(56,309,5,'#151b1d')
    p.panel(7,326,98,31,steel,6)
    p.stripe(14,334,84,13)
    p.lamp(25,14,60,7,ice,3)
    for j in (14,97):
        p.bolt(j,31)
        p.bolt(j,217)
        p.lamp(j-4,227,8,9,red)

with Sheet('roof',0,384,1536,192,'#aaa69b') as p:
    for j in range(9):
        x=j*166+61
        p.seam([(x,0),(x,p.h)])
        for y in (14,152):
            p.panel(x+29,y,98,9,pearl,3)
            p.bolt(x+39,y+4)
            p.bolt(x+118,y+4)
    p.panel(198,23,902,130,'#676862',16,99)
    for x in (346,962):
        p.vent(x-76,37,152,50,9)
        p.vent(x-76,93,152,44,9)
        for q in (x-102,x+86):
            p.panel(q,39,14,98,ivory,4,154)
            p.rect(q,71,14,28,amber,relief=156)
    for x in (451,663):
        p.hatch(x,37,196,103,alloy)
        p.slots(x+22,51,147,74,16,10)
    for x in (80,1157,1328):
        p.hatch(x,27,134,122,ivory)
        p.panel(x+19,82,96,44,pearl,8)
        p.slots(x+20,48,80,20,6,11)
        p.lamp(x+35,99,64,6,red,5)
    for y in (4,168):
        p.rect(0,y,p.w,5,amber)

with Sheet('tail',1536,384,384,384,pearl) as p:
    p.rect(0,32,368,161,coal)
    p.rect(0,24,368,9,amber)
    p.rect(0,195,368,12,amber)
    p.rect(0,312,368,56,steel)
    p.panel(59,13,250,178,alloy,21,133)
    p.window(78,43,212,110,18,0,True,3)
    p.lampbank(159,167,50,11)
    p.hatch(78,213,212,91,ivory)
    p.vent(104,238,160,42,6)
    for x in (31,305):
        p.panel(x-7,57,46,231,steel)
        for y in (63,140,217):
            p.lamp(x+6,y,17,59,red,2)
        p.lamp(x-2,319,34,9,sun)
    p.stripe(120,328,128,18)

# Armoured cab. The aft quarter is solid where both rider handrails return
# into it, even on the smaller baggage tractor. The broad visor is forward.
with Sheet('tractor',832,768,752,464,ivory) as p:
    p.rect(0,0,736,43,alloy)
    p.rect(0,60,736,207,steel,relief=113)
    p.rect(0,275,736,23,amber)
    p.rect(0,300,736,4,rust)
    p.rect(0,399,736,55,pearl)
    p.armor([(8,32),(231,32),(278,77),(278,205),(225,264),(8,264)],pearl)
    p.panel(10,41,76,210,'#777369',13)
    p.vent(29,70,36,153,18)
    p.armor([(98,54),(179,54),(222,99),(222,189),(183,225),(98,225)],ivory)
    p.slots(118,87,56,53,5,15)
    p.slots(118,146,56,29,5,9)
    p.lampbank(124,195,54,8)
    p.hatch(185,238,41,24,steel,False)
    p.armor([(245,42),(601,42),(658,76),(672,182),(642,253),
             (602,266),(279,266),(246,229),(260,151),(239,91)],pearl)
    p.window(277,76,337,154,23,46,bridge=True)
    p.armor([(451,70),(465,70),(499,238),(483,238)],alloy)
    for x in (278,523):
        p.lamp(x,51,63,6,ice,4)
    p.lampbank(421,251,42,7)
    for x in (247,623):
        p.flag(x,284,6,tar)
    p.armor([(87,318),(265,318),(291,342),(350,342),(373,319),(568,319),
             (617,372),(645,429),(87,429)],pearl)
    p.hatch(99,332,117,82,ivory)
    p.vent(117,352,80,37,6)
    p.panel(249,354,114,43,steel,6)
    p.rect(264,363,84,21,tar,relief=74)
    p.rect(268,362,75,10,silver,relief=160,metal=146)
    p.slots(391,347,94,50,5,23)
    p.lampbank(526,384,40,7)
    for x in (16,213):
        p.hatch(x,270,48,40,zinc,False)
        p.rect(x+9,282,30,15,steel,relief=86)
        p.bolt(x+23,289,4)
    p.seam([(235,0),(235,21),(258,39)])
    p.seam([(235,267),(235,300),(266,325),(348,325),(381,287),(381,269)])
    for x in (308,461):
        p.slots(x,12,84,12,8,5)
    p.rect(0,434,736,14,steel)
    p.rect(0,436,736,2,silver)
    for x in (25,148,210,305,493,564):
        p.bolt(x,417,2.4)
    for x in (87,258,623):
        p.bolt(x,53,2.8)
        p.bolt(x,243,2.8)

# The running gear below the cab has a separate continuous projection.
with Sheet('aft',640,1232,752,160,alloy) as p:
    p.rect(0,3,p.w,23,steel,relief=89)
    p.rect(0,29,p.w,9,rust)
    p.rect(0,112,p.w,30,coal,relief=84)
    for i in range(6):
        x=7+i*51
        p.panel(x,33,47,69,pearl,4)
        p.vent(x+8,44,30,41,6)
    p.panel(335,32,157,64,pearl)
    p.vent(353,44,121,29,5)
    p.lamp(369,83,82,5,red,6)
    for u in (17,310,693):
        p.lamp(u,72,13,17,sun)
    for x in (-1.67,1.503):
        arc(p,(x+2.42)*736/4.84,196,.492,736/4.84,160)
    for u in (18,135,225,404,538,668):
        p.rect(u,8,44,7,amber)

with Sheet('tractortop',1392,1232,656,304,pearl) as p:
    # Flush aft coupling, with a ribbed socket and a radial latch.
    p.panel(9,18,248,253,steel,19)
    for y in (26,242):
        p.stripe(25,y,209,17)
    for r,col,h in ((93,coal,80),(89,alloy,134),(81,steel,104),(70,tar,69),
                    (61,zinc,122),(56,alloy,142),(44,'#2a2c31',91),(29,tar,71)):
        p.ring(130,144,r,col,h)
    for x in (24,218):
        p.bolt(x,62,4)
        p.bolt(x,222,4)
    p.panel(273,24,270,240,ivory,24)
    fan(p,401,144,74)
    for y in (39,220):
        p.hatch(326,y,127,27,silver)
        p.lamp(468,y+7,52,8,sun,3)
    p.vent(502,67,29,153,15)
    for x in (263,300,544):
        p.seam([(x,0),(x,p.h)])
    for x in (285,551):
        p.slots(x,53,34,184,4)

with Sheet('backplate',896,576,272,192,pearl) as p:
    p.panel(6,8,244,159,steel,14)
    for x in (12,198):
        p.vent(x+5,23,35,122,15)
    p.hatch(62,19,130,135,ivory)
    p.slots(75,35,91,27,10,7)
    p.vent(81,77,94,41,6)
    p.lampbank(101,137,55,6)
    for x in (11,200):
        p.stripe(x,150,44,10)

# Two mirrored, pressurised cargo chambers. Slots at the ends house the
# reefer packs and the central latches sit below a recessed hinge rail.
with Sheet('trailer',0,768,832,464,pearl) as p:
    p.rect(0,0,p.w,59,steel,relief=101)
    p.rect(0,45,p.w,11,amber)
    p.rect(0,337,p.w,110,coal,relief=85)
    p.armor([(40,72),(61,44),(339,44),(385,87),(385,286),
             (332,337),(64,337),(40,308)],ivory)
    p.panel(68,67,240,245,alloy,26,105)
    p.panel(83,79,208,223,pearl,23)
    p.vent(108,123,152,93,14)
    p.panel(100,231,167,48,steel,7)
    p.slots(116,240,105,26,7,12)
    p.lamp(246,241,9,23,red)
    p.flag(188,89,6,'#bc241e')
    p.lampbank(160,102,57,9)
    for y in (63,290):
        p.hatch(316,y,43,27,alloy,False)
        p.bolt(336,y+14,4)
    p.armor([(448,77),(483,41),(805,41),(823,65),(823,316),(783,348),
             (473,348),(448,321)],ivory)
    p.armor([(480,112),(519,73),(779,73),(800,87),(800,296),
             (759,325),(480,325)],pearl)
    p.inset([(504,139),(540,103),(752,103),(777,128),
             (777,265),(752,288),(505,288)],'#4c4b46',94)
    p.armor([(515,145),(543,116),(745,116),(765,139),(765,257),(743,278),
             (515,278)],ivory)
    p.panel(562,174,153,70,steel,11)
    p.panel(574,182,130,51,coal,7,94)
    p.rect(583,185,112,17,silver,relief=158,metal=148)
    p.rect(583,187,112,5,cream)
    p.lampbank(604,150,72,11,red,5)
    for x in (524,730):
        p.slots(x,174,22,70,3)
        p.flag(x+10,256,6,'#cb231b')
    p.seam([(476,134),(476,182),(459,192),(459,283)])
    p.stripe(563,298,156,13)
    for u in (24,427):
        p.rect(u-20,0,45,364,coal,relief=91)
        p.panel(u-18,4,36,337,steel,5,137)
        p.panel(u-10,70,20,185,zinc,4,151)
        for y in (12,270):
            p.hatch(u-15,y,30,51,alloy)
            p.rect(u-15,y+17,30,13,amber)
        p.lamp(u-10,329,20,8,red)
    for x in range(72,800,93):
        p.rect(x,17,52,8,alloy,relief=127)
        p.rect(x+4,18,43,2,cream)
        p.rect(x,360,49,6,amber)
    p.hatch(469,375,331,55,zinc)
    p.vent(506,389,108,26,3)
    p.slots(650,389,128,26,12,6)
    p.lamp(97,350,109,8,sun,7)

with Sheet('top',0,576,896,192,pearl) as p:
    for x in range(78,870,58):
        p.panel(x,22,33,134,alloy,9,104)
        p.seam([(x+11,22),(x+11,156)])
    for y in (7,158):
        p.panel(23,y,852,12,steel)
        p.stripe(626,y,108,11)
    for x in (26,460):
        p.hatch(x-23,3,46,170,steel)
        p.panel(x-12,22,23,128,zinc,6)
        for y in (13,142):
            p.rect(x-18,y,36,21,amber,relief=154)
            p.bolt(x,y+10)
    p.hatch(127,35,221,109,ivory)
    p.vent(163,56,150,62,11)

with Sheet('end',0,1232,320,304,steel) as p:
    p.rect(0,10,p.w,216,coal,relief=96)
    for x in (17,156):
        p.hatch(x,21,132,193,ivory)
        p.panel(x+16,37,101,127,pearl,11)
        p.slots(x+29,56,61,35,6,12)
        p.flag(x+65,120,7,'#dc1c14')
        p.lamp(x+41,136,51,9,red,4)
        p.stripe(x+16,185,101,13)
        p.lamp(x+19,228,80,10,red,4)
        p.panel(x+104,68,21,94,steel)
        p.hatch(x+68,101,58,20,alloy,False)
        p.rect(x+84,108,38,6,coal,relief=92)
    p.panel(122,247,59,29,coal)

with Sheet('rail',640,1392,752,144,steel) as p:
    p.rect(0,0,p.w,24,coal,relief=90)
    for u in range(11,730,90):
        p.hatch(u,29,80,77,zinc)
        p.vent(u+12,42,55,42,7)
        p.lamp(u+16,92,42,5,red,3)
        p.rect(u,5,58,7,amber)

# The courier uses the former motor cover island for its two upper
# surfaces. These are shared across both wheel arches and both sides.
with Sheet('crown',1168,576,224,192,ivory) as p:
    p.panel(9,14,193,148,pearl,24)
    p.panel(17,21,90,134,steel,18,109)
    for y in (34,96):
        p.vent(34,y,58,45,6)
        for x in (26,99):
            p.bolt(x,y+22,2.8)
    p.panel(111,26,70,124,ivory,13)
    p.panel(121,47,46,82,pearl,9)
    p.slots(127,57,30,24,5,5)
    p.rect(124,92,39,16,coal,relief=87)
    p.lamp(129,97,29,6,sun,4)
    p.flag(143,118,6,'#af391b')
    for y in (8,160):
        p.rect(25,y,151,8,amber)
    p.rect(184,0,29,176,amber)
    p.rect(189,0,5,176,'#a14714')
    p.rect(203,0,5,176,cream)

with Sheet('guard',1392,576,144,192,amber) as p:
    arch=[(2,145),(15,70),(42,31),(85,31),(108,58),(124,133)]
    p.a.line(arch,coal,28)
    p.a.line(arch,'#817f77',15)
    p.a.line(arch,iron,10)
    p.b.line(arch,89,18)
    p.a.line([(10,75),(40,18),(90,18),(114,52)],cream,5)
    p.a.line([(10,55),(40,1),(90,1),(114,32)],rust,6)
    p.panel(40,10,49,20,steel,4)
    p.slots(46,14,34,11,6,4)
    for x in (13,116):
        p.bolt(x,74,4)
        p.bolt(x,93,4)
    p.lamp(113,103,9,15,sun)
    p.lamp(6,106,8,17,red)

# Curbside footboard, handrails and safety trim. Shared with finishRunningBoard.
with Sheet('fascia',320,1232,320,64,alloy,109,122) as p:
    p.panel(2,4,299,39,iron,6)
    p.stripe(38,10,225,26)
    for x in (19,280):
        p.lamp(x-6,16,11,14,sun)
with Sheet('support',320,1296,320,64,steel,136,110) as p:
    p.panel(10,5,284,38,'#26292d',6,95)
    p.rect(18,11,265,9,'#65696b',relief=149)
    p.rect(33,29,119,4,zinc,relief=126)
    for x in (27,275):
        p.bolt(x,24,5)
    p.rect(196,25,66,10,rust)
    p.rect(196,25,53,10,amber)
with Sheet('clamp',320,1360,320,64,amber,132,85) as p:
    p.rect(0,6,304,3,rust)
    p.rect(0,39,304,3,rust)
    p.rect(73,13,155,22,iron,relief=81)
    p.rect(93,17,115,10,alloy,relief=139)
with Sheet('handrail',320,1424,320,112,silver,95,156) as p:
    for y in range(p.h):
        shade=int(130+60*max(0,1-abs(25-y)/19))
        p.rect(0,y,p.w,1,(shade,shade+3,shade+5))
    for x in (9,135,191,275):
        p.rect(x,0,17,p.h,coal,relief=145,rough=135)
        p.rect(x+3,0,11,p.h,amber,relief=153,metal=37)
        p.rect(x+11,0,3,p.h,rust)

with Sheet('aisle',896,1536,320,512,steel) as p:
    p.gradient(0,0,p.w,p.h,(83,87,92),(16,26,36))
    p.panel(18,15,267,445,steel,18)
    p.window(31,37,241,198,24,6,True,3)
    p.gradient(29,245,247,37,(65,77,91),(30,42,57))
    p.hatch(46,309,208,121,zinc)
    p.vent(77,337,146,60,7)
    p.lamp(47,275,210,5,ice,6)
    p.rect(136,0,11,262,coal,'black',137)
    p.rect(19,0,7,p.h,amber)
    p.rect(278,0,7,p.h,amber)
    p.stripe(38,449,228,14)

# The taper and the shell seam leave two interlocking amber flanks
# around the pressure bottle hatch. Recesses line up with the ribs.
with Sheet('courier',0,1536,448,256,pearl) as p:
    p.rect(0,171,p.w,70,steel,relief=93)
    p.armor([(0,114),(114,46),(202,25),(161,148),(104,184),(0,184)],amber)
    p.armor([(0,147),(69,107),(146,83),(134,137),(81,162),(0,171)],steel,106)
    p.slots(66,123,49,20,7,10)
    p.lamp(22,149,27,7,red,3)
    p.armor([(54,178),(169,146),(248,165),(255,222),(70,222)],zinc)
    p.panel(151,172,94,47,steel,9)
    p.vent(164,180,68,30,5)
    p.armor([(160,71),(185,19),(277,0),(399,14),(431,151),
             (361,178),(250,178),(218,154),(139,154),(136,142)],ivory)
    p.armor([(272,0),(361,6),(421,169),(339,169)],amber)
    p.a.polygon([(307,0),(324,0),(388,169),(371,169)],'#a6421c')
    p.a.polygon([(329,0),(335,0),(399,169),(393,169)],cream)
    p.inset([(165,89),(191,61),(268,61),(296,83),(306,128),
             (275,154),(242,154),(226,137),(161,137),(155,127)])
    p.hatch(181,72,81,56,pearl)
    p.slots(194,83,39,20,6,8)
    p.lamp(203,112,39,6,sun,4)
    p.bolt(279,94,5)
    p.bolt(282,120,5)
    p.flag(260,44,9,'#c22a1d')
    p.panel(303,62,35,86,steel,10)
    p.lamp(315,72,11,17,ice)
    p.slots(312,105,14,28,2,4)
    p.stripe(260,173,64,11)
    # On the simplified body the flat sides carry the wheel guards.
    # The near shell tucks these same strips under real outer arches.
    for x in (95,337):
        p.armor([(x-76,202),(x-42,175),(x+25,171),(x+64,183),
                 (x+76,216),(x+58,213),(x+30,193),(x-33,193),
                 (x-63,218),(x-74,217)],amber)
        p.slots(x-21,179,40,9,6,3)
        p.lamp(x-64,199,9,6,red,1)
    for x,y in ((124,109),(100,173),(155,99),(182,48),(283,43),
                (379,117),(351,154),(247,143),(300,162)):
        p.bolt(x,y,3.2)

with Sheet('crate',448,1536,448,256,ivory) as p:
    p.panel(7,11,418,213,pearl,17)
    for x in (29,368):
        p.slots(x,48,28,143,4,6)
    p.panel(90,32,239,173,ivory,22)
    p.panel(109,45,200,145,alloy,16,103)
    p.hatch(131,61,159,113,ivory)
    p.panel(150,97,126,55,coal,8,81)
    p.rect(163,104,99,15,silver,relief=154,metal=136)
    p.rect(163,104,99,4,cream)
    p.lampbank(178,81,60,7,red,4)
    p.stripe(157,158,114,12)
    for x in (62,334):
        p.rect(x,0,29,240,coal,relief=148)
        p.hatch(x+3,105,24,65,amber)

# Projection here is elliptical on the atlas, circular on the actual
# sloping face. The lens and its iris are inset behind an armoured lip.
with Sheet('optics',0,1792,256,128,coal,114,85) as p:
    p.armor([(1,39),(38,5),(201,5),(238,38),(238,74),
             (213,106),(30,106),(1,74)],iron)
    for x in (19,187):
        p.panel(x,32,34,48,steel,7,101)
        p.lamp(x+9,42,16,6,sun,2)
        p.lamp(x+9,55,16,6,sun,2)
        p.slots(x+9,68,15,7,3,2)
        p.bolt(x+17,88,3)
    def optic(rx,ry,c,h,light='black',rough=72,metal=115,x=120,y=56):
        box=(x-rx,y-ry,x+rx,y+ry)
        for pen,color in ((p.a,c),(p.e,light),(p.b,h),(p.r,rough),(p.m,metal)):
            pen.ellipse(box,color)
        return box
    optic(67,49,tar,95)
    rim=optic(63,46,zinc,133)
    p.a.arc(rim,195,318,cream,2)
    optic(58,42,coal,114)
    for angle in range(0,360,30):
        p.a.arc(rim,angle+1,angle+5,iron,6)
        p.b.arc(rim,angle+1,angle+5,98,6)
    optic(53,39,tar,79)
    optic(49,36,teal,119,'#074353',53,43)
    optic(44,32,'#54cccf',130,'#23b6c0',46,29)
    optic(37,27,'#b5ffff',135,'#86effe',46,29)
    optic(28,20,'#14344a',134,'#082635',44,29,124,54)
    optic(21,15,'#0a1120',133,'#060b12',41,32,127,53)
    optic(9,6,'#c2faff',137,'#b7eeff',37,24,136,43)
    optic(4,3,white,137,ice,37,24,112,61)

# The forward heat sink is quarter-turned in the final atlas strip.
with Sheet('intake',1984,1920,64,128,steel,142,125) as p:
    p.panel(4,3,40,106,iron,9,92)
    p.slots(12,23,24,66,6)
    for y in (11,93):
        p.lamp(13,y,22,8,sun,2)
    for y in (9,103):
        p.bolt(7,y,2)
        p.bolt(41,y,2)
    p.rect(39,27,4,58,amber)
with Sheet('hub',1216,1536,256,256,'#17181b',188,5) as p:
    wheel(p)
with Sheet('tread',1472,1536,128,256,'#242427',183,4) as p:
    tread(p)
with Sheet('deck',1600,1536,256,256,'#575856',149,114) as p:
    p.hatch(4,4,231,231,zinc)
    p.panel(15,14,209,208,steel,9,103)
    for y in range(24,207,14):
        for x in range(26,203,23):
            p.shape([(x,y),(x+8,y+8),(x+16,y),(x+16,y+4),(x+8,y+12),(x,y+4)],'#767775',137,123,121)
    p.stripe(14,221,214,12)
    for x in (13,224):
        for y in (14,116,225):
            p.bolt(x,y,4)
with Sheet('wall',1856,1536,192,384,silver) as p:
    p.hatch(7,8,160,330,zinc)
    p.panel(21,21,129,175,coal)
    p.rect(45,47,80,33,tar)
    p.lamp(60,54,52,10,ice,4)
    p.flag(87,121,8)
    p.slots(45,138,67,38,5,14)
    p.vent(38,248,89,53,6)
    p.rect(0,330,176,38,steel)

for i,(name,c) in enumerate({
    'ivory':ivory,'steel':steel,'coal':coal,'orange':amber,'rubber':'#181b1e',
    'white':'#fff1b1','marker':'#ff9827','brake':'#ef3221','ice':ice,
    'teal':teal,'rim':silver,'visor':'#111d31','shadow':'#0e1015',
}.items()):
    x=256+i*128 if i<5 else 1856 if i==12 else (i-5)*128
    y=1792 if i<5 else 1920
    with Sheet(name,x,y,128,128,c,108 if i==10 else 148,131 if i==10 else 45) as p:
        if 5<=i<=8:
            p.rect(0,0,p.w,p.h,c,c)
            for y in (13,37,61,85):
                p.rect(0,y,p.w,3,rust,'#401e0e',relief=75)
        elif i in (0,1,2,3,9,10):
            p.seam([(0,8),(111,8)],.75)
            p.seam([(0,103),(111,103)],.75)
            for x in (7,104):
                p.bolt(x,16,1.5)
                p.bolt(x,96,1.5)
        elif i==11:
            p.slots(12,8,79,94,7,9)

with Sheet('spine',1216,1792,640,256,steel,131,85) as p:
    p.rect(0,15,p.w,202,coal,relief=84)
    for x in range(10,600,124):
        p.hatch(x,31,107,165,'#656562')
        p.vent(x+21,55,65,91,12)
        p.lamp(x+31,169,45,6,red,4)
    p.rect(0,214,p.w,6,iron)

save(out,atlas,regions,2048)
