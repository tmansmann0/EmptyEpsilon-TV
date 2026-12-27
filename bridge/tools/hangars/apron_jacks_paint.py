"""Paint the recovery skates, portable control and powered capstan.
Run this with Pillow and NumPy, then apron_jacks.py in Blender's Python.
"""
from pathlib import Path
import sys
from road_fleet_finish import (Sheet, setup, save, wheel, ivory, pearl, zinc, silver,
    steel, coal, tar, amber, gold, rust, ice, white, teal, red, sun)

out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
atlas, regions = setup(2048)

# Top of the low carrier. The exposed tread strip goes either side of
# the pressure column, flanked by quick disconnects and inspection ports.
with Sheet('saddle', 0, 0, 416, 384, steel, 149, 92) as p:
    p.panel(4, 6, 392, 356, zinc, 19)
    p.panel(13, 14, 374, 339, coal, 13)
    for x in (19, 297):
        p.hatch(x, 20, 84, 328, amber)
        p.vent(x+14, 36, 55, 111, 12)
        p.vent(x+14, 215, 55, 111, 12)
        p.lamp(x+18, 179, 46, 7, ice, 6)
        for y in (29, 335):
            for k in (8, 74):
                p.bolt(x+k, y, 2)
    p.panel(108, 23, 184, 322, zinc, 10)
    for y in (30, 260):
        p.vent(120, y, 160, 72, 10)
    for d,c,h in [(115,tar,68),(104,silver,157),(99,steel,141),(85,coal,109),(78,tar,76)]:
        p.ring(200, 184, d, c, h)
    for x in (121,278):
        for y in (115,252):
            p.bolt(x,y,6)

with Sheet('guard',416,0,384,160,amber) as p:
    p.panel(4,6,360,133,rust,11)
    p.hatch(12,12,344,120,amber)
    p.vent(19,34,45,77,7)
    p.vent(304,34,45,77,7)
    p.stripe(79,83,204,21)
    p.inset([(81,22),(274,22),(286,34),(286,64),(81,64)])
    p.lamp(94,32,31,12,ice,4)
    p.lamp(246,32,29,12,sun,3)
    p.rect(131,34,109,6,pearl)
    p.rect(131,49,57,3,teal)
    for x in (75,294):
        for y in (22,118):
            p.bolt(x,y,3)

with Sheet('drum',416,160,384,224,tar,111,146) as p:
    for i in range(22):
        x=4+i*16.4
        p.rect(x,0,14,209,steel,relief=144)
        p.rect(x+3,0,7,209,zinc,relief=166)
        p.rect(x+5,0,2,209,silver,relief=170)
        for j in range(-1,17):
            y=j*14
            p.seam([(x,y),(x+14,y+6)],.9)
    for x in (0,331):
        p.rect(x,0,37,209,coal,relief=136)
        p.rect(x+11,0,15,209,amber,relief=147)

with Sheet('hub',800,0,224,224,coal,110,116) as p:
    wheel(p)

with Sheet('piston',800,224,224,160,steel,82,172) as p:
    for x in range(0,208,26):
        p.rect(x,0,22,144,silver if x%52 else zinc,relief=143)
        p.rect(x+1,0,3,144,ivory,relief=156)
    for y in (3,123):
        p.rect(0,y,208,16,steel,relief=152)
        p.rect(0,y,208,7,amber,relief=151)
        p.rect(0,y+11,208,3,tar,relief=106)

with Sheet('drive',0,384,384,256,teal) as p:
    p.panel(2,3,364,233,coal,11)
    p.hatch(11,12,172,217,ivory)
    p.vent(32,37,130,52,5)
    p.vent(32,144,130,55,6)
    p.lampbank(41,113,54,8,ice)
    p.panel(193,11,164,218,amber,12)
    p.hatch(208,28,136,131,steel)
    p.vent(222,44,109,61,7)
    p.lamp(223,128,107,9,sun,12)
    p.stripe(206,175,135,24)
    for x in (23,171,204,342):
        for y in (23,216):
            p.bolt(x,y,3)

with Sheet('control',384,384,352,256,zinc) as p:
    p.panel(3,6,329,228,steel,17)
    p.panel(11,15,311,144,tar,8)
    for i in range(2):
        x=84+i*157
        p.ring(x,87,60,coal,141)
        p.ring(x,87,56,silver,158)
        p.ring(x,87,50,tar,104)
        p.ring(x,87,44,'#163249',122)
        p.a.arc((x-36,51,x+36,123),151,380,ice,4)
        p.a.arc((x-36,51,x+36,123),314,380,red,5)
        p.a.line([(x,90),(x-29+i*52,58)],white,3)
        p.ring(x,88,5,silver,143)
        p.lamp(x-25,112,50,4,ice,9)
        p.lamp(x-47,180,94,26,sun if i else ice,4)

with Sheet('case',736,384,288,256,ivory) as p:
    p.panel(6,6,260,228,amber,20)
    p.hatch(14,13,244,214,teal)
    p.vent(57,32,158,82,9)
    p.stripe(59,167,154,23)
    for x in (36,236):
        p.rect(x-5,11,10,212,steel)
        for y in (29,123,208):
            p.bolt(x,y,3)
    p.lampbank(87,138,86,6,sun)

with Sheet('bar',0,640,512,128,steel) as p:
    p.panel(5,4,486,105,amber,12)
    p.vent(33,18,96,74,8)
    p.vent(367,18,96,74,8)
    p.hatch(152,13,191,86,coal)
    p.stripe(172,57,151,17)
    p.lamp(186,29,123,9,ice,8)
    for x in (16,142,354,480):
        p.bolt(x,55,3)

with Sheet('track',0,768,512,128,tar,185,18) as p:
    for i in range(29):
        x=1+i*17
        p.panel(x,4,14,104,coal,3)
        p.rect(x+1,30,12,50,steel,relief=149)
        p.rect(x+1,35,4,43,zinc,relief=152)

with Sheet('strap',0,896,512,128,steel,154,101) as p:
    p.panel(3,4,488,104,tar,9)
    p.vent(21,18,457,74,7)
    for x in (58,121,367,430):
        p.rect(x,0,12,112,amber,relief=157)
        p.bolt(x+6,13,3)
        p.bolt(x+6,96,3)

with Sheet('access',512,640,320,384,steel) as p:
    p.panel(3,4,298,360,coal,9)
    p.hatch(9,10,286,349,ivory)
    p.panel(26,29,254,136,teal,8)
    p.vent(55,47,198,65,8)
    p.lampbank(61,134,67,7,ice)
    p.vent(36,191,232,106,8)
    p.stripe(42,316,218,17)
    for x in (19,284):
        for y in (20,171,345):
            p.bolt(x,y,3)

for i,(name,c) in enumerate([('steel',steel),('silver',silver),('shadow',coal),
                             ('black',tar),('amber',amber),('blue',teal),
                             ('rubber',coal),('ivory',ivory),('emitter',ice),
                             ('brass',gold),('red',rust),('beacon',sun)]):
    with Sheet(name,832+i%2*96,640+i//2*64,96,64,c) as p:
        p.rect(0,1,80,46,c,rough=201 if name=='rubber' else 112,
               metal=149 if name in ('silver','steel') else 23)
        if name in ('emitter','beacon'):
            p.lamp(4,5,72,38,c,2)
        if name in ('blue','silver','steel','ivory'):
            p.rect(0,12,80,2,coal,relief=101)
            for x in (9,71):
                p.bolt(x,27,2)
save(out,atlas,regions,1024)
