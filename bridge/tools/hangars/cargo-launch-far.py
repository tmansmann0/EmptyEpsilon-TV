"""Bake the berth launch in its loading position into one draw.
blender -b -P tools/hangars/cargo-launch-far.py -- --publish
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_bake import *


def atlas():
    s=Sheet('cargo-launch',768,896,.61)
    full=lambda g,n:True
    body=lambda g,n:g not in ('Ramp','Cylinders','Rams')
    s.chart('door',0,'near',(0,0,420,274),(-3.32,3.32,-.033,4.211),193,body)
    s.chart('bow',0,'away',(430,0,338,224),(-3.32,3.32,-.033,4.211),193,body)
    s.chart('plan',0,'top',(513,232,255,536),(-3.32,3.32,-2.456,9.731),193,full)
    s.chart('starboard',0,'right',(0,280,504,208),(-.083,9.731,-.033,4.211),193,full)
    s.chart('port',0,'left',(0,495,504,212),(-9.731,.083,-.033,4.211),193,full)
    s.chart('rams',0,'left',(0,714,228,54),(-.2,2.461,-.016,.673),193,full)
    s.chart('inside',1,'right',(0,772,204,124),(-.04,3.891,.54,3.25),193,body,eye=0)
    s.chart('floor',1,'top',(214,720,144,176),(-1.68,1.68,.01,3.891),193,body,eye=1.281)
    s.chart('ceiling',1,'base',(364,720,144,176),(-1.68,1.68,-3.891,-.01),193,body,eye=-2.321)
    return s


def build(b):
    paint=b.patch(all='door',away='bow',left='port',right='starboard',top='plan')
    inside=b.patch(all='door',left='inside',right='inside',top='floor',base='ceiling')
    p=b.part('Pressure shell and cabin')
    def profile(z,w,y,t,a,k):
        return [(-w+a,t,z),(w-a,t,z),(w,t-a,z),(w,y+k,z),
                (w-k,y,z),(-w+k,y,z),(-w,y+k,z),(-w,t-a,z)]
    p.loft(lambda i,j:inside if j==5 else paint,[profile(-5.72,1.836,.46,3.653,.521,.469),
        profile(-4.825,2.076,.409,3.899,.645,.501),
        profile(-1.42,2.049,.419,3.78,.637,.501),
        profile(-.318,1.923,.453,3.645,.471,.409),
        profile(-.039,1.817,.476,3.582,.397,.296),
        profile(-.039,1.374,.617,3.118,.192,.133),
        profile(-3.776,1.399,.618,3.117,.198,.136)])
    p.hull(paint,(-5.888,3.559,0,.187,1.271,.091),(-4.485,3.882,0,.266,1.272,.129),
        (-1.913,3.829,0,.273,1.212,.143),(-.583,3.541,0,.147,1.203,.104),axis='z')
    p.hull(paint,(-9.651,1.518,0,.393,.967,.17),
        (-9.241,1.464,0,.68,1.348,.263),(-8.379,1.35,0,.818,1.576,.351),
        (-6.943,1.413,0,1.053,1.919,.448),(-5.449,1.665,0,1.163,1.984,.487),axis='z')
    p.hull(paint,(-8.848,2.107,0,.208,1.184,.098),
        (-7.636,2.589,0,.843,1.604,.249),(-6.793,2.66,0,1.014,1.805,.393),
        (-5.426,2.615,0,1.136,1.937,.429),axis='z')
    p.hull(paint,(-7.831,3.264,0,.082,1.406,.069),
        (-6.541,3.602,0,.207,1.583,.116),(-5.162,3.68,0,.201,1.512,.134),axis='z')
    for s in S:
        x=s*2.49
        p.hull(paint,(-6.799,1.698,s*1.933,.358,.308,.157),
             (-5.874,1.822,s*2.103,.932,.588,.31),
             (-4.735,1.948,s*2.203,1.19,.731,.383),
             (-2.885,2.137,s*2.374,1.375,.781,.42),
             (-1.222,2.146,x,1.442,.791,.381),
             (-.547,2.123,x,1.311,.681,.28),axis='z')
        for y,r in [(1.644,.714),(2.88,.49)]:
            p.lathe(paint,x,y,0,[(-.688,r),(-.424,1.059*r),(-.058,.97*r)],n=12)
        for z,t in ((-1.538,2.28),(-6.855,1.243)):
            u=t*s
            p.box(paint,u,.115,z,.802,.23,1.588)
            for k in S:
                p.tube(paint,(u,.211,z+k*.515),(u-s*.243,1.075,z+k*.184),.095,.157,n=5)

    ramp=b.patch(all='rams',top='plan')
    p.loft(ramp,[[(-w,y,z),(w,y,z),(w,y-h,z),(-w,y-h,z)]
                for z,y,h,w in [(0,.62,.142,1.229),(1.933,.137,.128,1.229),(2.4,.02,.017,1.061)]])
    for s in S:
        p.tube(ramp,(1.327*s,2.044,-.071),(1.327*s,.498,.49),.069,.046,n=5)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Low('cargo-launch-far',atlas(),args)
    build(b)
    b.finish()
    if '--publish' in args:b.export()
