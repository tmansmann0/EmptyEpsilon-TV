"""Rigid-link landing assemblies, modelled in their deck-contact pose.

U goes from 0 on deck to 1 in flight. Pressure baskets have a separate clock
so the ship can close up before it takes any weight off its landing gear.
"""
from math import atan2, pi
from diplomats_refit import cutwell

def recess(h,g,name,x,z,y,a,b,top,skin):
    """Cut a real wheel well. The lining meets the keel above its lowest
    point. Two hinged cheeks swing clear before the cartridges descend."""
    cutwell(h,z,x,a,b,b,top-.02)
    def rim(level,extra):
        return [(x+i*(a+extra),level,z+j*(b+extra))
                for i,j in ((-1,-1),(-1,1),(1,1),(1,-1))]
    h.loop(rim(y+.004,.016),rim(top,.21),skin)
    h.loop(rim(top,0),rim(y-.004,0),'iron','pipes')
    for s in (-1,1):
        pivot=(x+s*a,y,z)
        sign='port' if s<0 else 'starboard'
        g.linkage(name+'-'+sign,pivot,(0,0,1),-s*pi*.5,start=.745)
        # A plated outside, dark inner lining and bright metal free edge.
        u=x+s*a
        v=u-s*.048
        p=z-b+.01
        q=z+b-.01
        low=y-a+.012
        A=[(u,y,p),(u,y,q),(u,low,q),(u,low,p)]
        B=[(v,y,p),(v,y,q),(v,low,q),(v,low,p)]
        flip=lambda seq:seq[::s]
        g.face(skin,flip(A))
        g.face('pipes',flip(B[::-1]))
        g.face('steel',flip([A[3],A[2],B[2],B[3]]))

def shoe(g,name,x,z,y,w,d,paint,cut=.31,thick=.277):
    g.linkage(name+'-skid',(x,y,z),travel=(0,y+.092,0),start=.214,end=.726)
    g.deck(x,thick/2,z,w,thick,d,'sole',paint,cut,.89,True)

def damper(g,x,z,y,r,paint,twin=False):
    # Inner polished piston, outer barrel on a half-speed stage.
    g.rod((x,.175,z),(x,.59*y+.48,z),r,'piston',6,r*.91)
    if twin:g.rod((x,.185,z+2.84),(x,.62*y+.31,z+2.84),.55*r,paint,6)

def cylinder(g,name,x,z,y,r,paint,top,twin=False):
    g.linkage(name+'-barrel',(x,y,z),travel=(0,.52*y+.082,0),start=.214,end=.726)
    g.rod((x,.49*y,z),(x,top+.134,z),r*1.13,paint,8,r*1.36,sealed=True)
    if twin:g.rod((x,.50*y,z+2.84),(x,top+.134,z+2.84),.75*r,paint,6,r*.95,sealed=True)

def pin(g,x,z,y,offset,r):
    # Bottom of the pressure barrel carries a cross pin. The link swings
    # outside the barrel so neither surface shears through the other.
    pivot=.5*y+.12
    g.rod((x,pivot,z),(x+offset,pivot,z),r,'steel',6,r,'brass')

def brace(g,name,x,z,y,b,r,paint,anchor):
    # A folding downlock bears on the outside of the sliding cylinder.
    # Unlock first, then slide the skid up. Stowed, the link lies fore-aft
    # alongside the pressure barrel, entirely behind the two closed doors.
    root=(x,y+.929,z-b-.029)
    end=(x,.5*y+.12,anchor)
    angle=atan2(end[1]-root[1],end[2]-root[2])
    g.linkage(name+'-lock',root,(1,0,0),angle,end=.20)
    g.rod(root,end,r,paint,6,r*.69,cap='steel')

def frontier(h,g):
    # A three-point aircraft stance. Long skids, cocked downlocks, slim
    # violet fairings and narrow polished dampers suit the flying wing.
    for x,z,y,top,name in ((0,-19,5.54,7.1,'nose'),
                           (-14.21,13,4.08,7.09,'left'),(14.21,13,4.08,7.09,'right')):
        recess(h,g,name,x,z,y,1.31,3.084,top,'violet-skin')
        shoe(g,name,x,z,y,2.31,5.86,'violet')
        damper(g,x,z,y,.405,'steel')
        cylinder(g,name,x,z,y,.405,'steel',top)
        side=-1 if x<0 else 1
        pin(g,x,z,y,side*.897,.16)
        brace(g,name,x+side*.831,z,y,3.084,.199,'violet',z)
    # The technician basket rides a dedicated pair of guides.
    from diplomats_systems import basket
    recess(h,g,'lift',0,-7,4.47,1.493,2.095,8.21,'violet-skin')
    g.linkage('lift-car',(0,4.47,-7),travel=(0,4.641,0),end=.726)
    basket(g)

def lantern(h,g):
    for s,side in ((-1,'left'),(1,'right')):
        # Thin inserts along the forward foils, two bronze cylinders each.
        x=17.54*s
        y=1.982
        name=side+'-runner'
        recess(h,g,name,x,-19,y,1.441,3.47,3.601,'jade-skin')
        shoe(g,name,x,-19,y,2.598,6.747,'jade',.387,.244)
        for z in (-21,-17):
            g.rod((x,.164,z),(x,3.791,z),.376,'brass',6,.666)
        # Tall rear bogies span the difference in height between the
        # skimming forks and the raised tail. Twin shocks share a skid.
        x=s*6.13
        name=side+'-stern'
        y=8.811
        recess(h,g,name,x,21,y,1.501,3.707,13.012,'jade-skin')
        shoe(g,name,x,21,y,2.675,7.146,'jade',.399,.401)
        damper(g,x,19.58,y,.593,'brass',True)
        cylinder(g,name,x,19.58,y,.593,'jade',13.012,True)
        pin(g,x,19.58,y,s*1.202,.206)
        brace(g,name,x+s*1.126,21,y,3.707,.251,'brass',19.58)

def patrol(h,g):
    # Keep the drone light at the tips. The short claw cuffs need only
    # one stroke. A wide central pressure foot takes the stern load.
    for x,name in ((-15,'left'),(15,'right')):
        y=1.184
        recess(h,g,name,x,-6,y,.987,1.731,2.965,'royal')
        shoe(g,name,x,-6,y,1.746,3.279,'brass',.389,.233)
        g.rod((x,.21,-6),(x,3.103,-6),.348,'black',8,.58)
        g.rod((x,.29,-6.907),(x,3.103,-6.589),.119,'brass',6,.222)
    y=5.33
    recess(h,g,'stern',0,9,y,2.365,2.467,9.08,'royal')
    g.linkage('stern-pad',(0,y,9),travel=(0,y+.094,0),start=.214,end=.726)
    g.rod((0,0,9),(0,.292,9),2.37,'sole',10,2.208,'brass',True)
    g.rod((0,.262,9),(0,.602,9),1.536,'black',8,.951,'gilt')
    damper(g,0,9,y,.827,'black')
    cylinder(g,'stern',0,9,y,.827,'black',9.08)
    for s in (-1,1):pin(g,0,9,y,s*1.57,.196)
    for s,side in ((-1,'left'),(1,'right')):
        brace(g,'stern-'+side,s*1.487,9,y,2.467,.237,'brass',9)

def retractors(ship,h,g):
    build={'patrol':patrol,'lantern':lantern,'frontier':frontier}.get(ship.name)
    if build:build(h,g)
