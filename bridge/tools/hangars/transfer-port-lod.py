"""Bake the distant receiving station from its packed Blender master.
blender -b -P tools/hangars/transfer-port-lod.py -- --publish
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_bake import *


def atlas():
    s=Sheet('transfer-port',768,512,.36)
    def deck(g,n):
        return (g in ('Bridge','Truck','Outside','Inside','Roll') or g.startswith('Drum')
                or n.startswith(('Ground plate','Drive rail','Side guides')))
    def machine(g,n):
        return (g in ('Hull','Fuel','Signal')) and not deck(g,n)
    s.chart('front',0,'left',(0,268,352,244),(-2.101,2.101,-.004,2.882),121,machine)
    s.chart('side',0,'near',(352,290,236,222),(3.471,6.498,-.004,2.882),121,machine)
    s.chart('back',0,'right',(588,384,180,128),(-2.101,2.101,-.004,2.882),121,machine)
    s.chart('crown',0,'top',(558,0,204,286),(3.504,6.498,-2.101,2.101),121,machine)
    s.chart('bed',1,'top',(0,0,354,253),(.719,4.271,-1.293,1.293),121,deck)
    s.chart('rails',1,'near',(356,0,200,48),(.719,4.271,-.004,.671),121,deck)
    s.chart('rollers',1,'left',(357,200,194,61),(-1.314,1.314,-.016,.671),121,deck)
    s.chart('shutter',2,'left',(358,92,196,105),(-.852,.852,.657,1.552),1,lambda g,n:g.startswith('Door'))
    return s


def build(b):
    wall=b.patch(all='side',left='front',right='back',top='crown')
    deck=b.patch(all='rails',left='rollers',right='rollers',top='bed')
    lid=b.patch(all='shutter')
    p=b.part('Receiver')
    p.hull(wall,(4.112,.254,0,.172,1.856,.084),(4.361,.271,0,.271,2.046,.114),
                 (6.341,.254,0,.251,1.943,.148))
    p.hull(wall,(3.688,2.342,0,.083,1.459,.054),(3.973,2.374,0,.205,1.758,.106),
                 (4.354,2.417,0,.353,2.024,.177),(5.842,2.389,0,.324,2.01,.198),
                 (6.372,2.34,0,.138,1.799,.075))
    p.hull(wall,(4.285,2.712,0,.061,1.242,.042),(4.684,2.793,0,.075,1.332,.047),
                 (5.844,2.729,0,.072,1.319,.054))
    p.box(wall,5.041,1.879,0,2.402,.668,3.416)
    p.box(wall,6.264,1.359,0,.373,1.966,3.579)
    p.box(wall,3.774,1.722,0,.284,.321,2.013)
    for s in S:
        p.hull(wall,(3.783,1.365,1.34*s,.817,.501,.124),
                     (4.302,1.397,s*1.398,1.091,.566,.148),
                     (6.273,1.303,s*1.397,.967,.533,.189))
        p.box(wall,3.818,1.07,.996*s,.267,1.093,.317)
        p.box(wall,5.099,1.573,s*1.959,1.337,1.255,.201)
    p.box(deck,3.076,.046,0,2.484,.092,2.437)
    p.box(deck,3.203,.326,0,2.382,.554,1.556)
    p.box(deck,2.993,.564,0,2.077,.195,1.656)
    p.box(deck,5.013,.573,0,2.1,.177,1.416)
    for s in S:
        p.box(deck,2.846,.354,s*.814,1.732,.426,.161)
    door=b.part('Sealing leaf','Door')
    door.box(lid,4.127,1.101,0,.098,.861,1.639)
    ext=b.part('Levelling bridge','Bridge')
    ext.box(deck,1.337,.566,0,1.204,.193,1.258)
    for s in S:ext.box(deck,1.372,.491,s*.523,1.041,.138,.145)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Low('transfer-port-lod',atlas(),args)
    build(b)
    b.finish()
    if '--publish' in args:b.export()
