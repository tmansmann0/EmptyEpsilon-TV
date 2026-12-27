"""Gannet heavy recovery vessel. Author the native editable vessel and
export one indexed, textured draw per moving assembly.

python3 tools/hangars/salvager_texture.py /tmp/trim
blender -b -P tools/hangars/salvager.py -- /tmp/trim --publish
Use --preview /tmp/review.png to inspect the complete ship. Standalone
bpy 4.5 accepts the same arguments after the Python filename.
"""
from pathlib import Path
import sys
sys.path.insert(0,str(Path(__file__).resolve().parent))
from salvager_studio import *


def fuselage(b):
    # The narrow pressure spine sits behind the working well. Smooth shoulders
    # merge the off-axis reactor with a forward diving bell and a deep keel.
    skin=b.part('Pressure spine',bevel=.2,steps=2)
    skin.hull(lambda i,j: DARK if i in (4,5) else TEAL,
        (-23.2,8.75,-3.21,3.19,4.06,1.48),(-21.4,8.46,-3.11,5.39,5.95,2.14),
        (-16,8.29,-3.11,6.091,6.72,2.7),(-8.5,8.91,-3.53,6.45,6.31,1.64),
        (-6.6,9.064,-7.59,6.53,1.432,.602),(6.5,9.064,-7.59,6.53,1.432,.602),
        (9.6,8.924,-3.024,6.663,4.92,1.645),(15.47,8.624,-3.024,6.473,4.92,2.278),
        (19.86,8.281,-2.973,5.302,5.12,2.717),(24.424,7.91,-2.946,2.705,3.524,1.501))
    shell=b.part('Raised turtleback',bevel=.18,steps=2)
    shell.hull(lambda i,j: TEAL if i in (0,1,7) else DARK,
        (-21.39,13.21,.055,.735,5.325,.55),(-17.42,14.91,-.68,1.332,7.157,.8),
        (-10.09,15.343,-.72,1.512,7.43,.77),(-6.23,16.274,-.3,.854,7.791,.71),
        (-2.03,16.844,-.41,1.426,8.034,1.096),(4.95,16.334,-.29,.92,7.626,.665),
        (9.3,15.725,-.924,1.592,7.24,.912),(15.041,14.026,-1.35,1.377,6.616,.722))
    shell.hull(TEAL,(-22.72,8.24,3.62,3.613,2.856,1.915),(-19.664,8.55,3.664,5.316,4.467,1.66),
        (-16.3,8.758,3.572,6.392,5.6,1.374),(-10.641,8.73,3.506,6.344,5.469,1.746),
        (-6.064,8.87,3.12,6.37,4.153,1.626))
    # Keel cutaways follow the sponsons instead of a slab under the engines.
    keel=b.part('Keel shoes',bevel=.127,steps=2)
    keel.hull(DARK,(-21.54,4.233,.641,1.212,3.703,.682),
        (-17.643,2.633,-.588,1.203,7.703,.732),(-9.53,2.033,-.364,.81,7.518,.605),
        (-5.876,1.802,.238,.598,6.635,.293),(5.876,1.802,.238,.598,6.635,.293),
        (9.73,1.708,.268,.609,7.202,.519),(16.54,1.746,-.142,.591,7.98,.536),
        (21.294,4.441,-1.25,1.129,5.64,.72))
    # Forward navigation wedge, with a rollover chine sweeping into the bow.
    cowl=b.part('Starboard cheek',bevel=.204,steps=2)
    cowl.hull(lambda i,j: TEAL if i in (0,1) else OXIDE if i==3 else STONE,
        (6.051,11.81,2.151,3.854,4.989,1.08),(7.941,11.474,2.11,4.392,5.883,1.716),
        (12.336,11.171,2.043,4.336,6.13,1.677),(16.866,10.55,1.571,3.841,6.746,1.255),
        (20.739,9.668,.913,3.367,6.322,1.861),(24.897,8.352,.146,1.755,4.993,.894))
    cowl.hull(DARK,(6.431,5.102,3.831,3.029,4.042,.806),(8.121,5.318,3.988,3.294,4.266,.846),
        (9.998,5.018,3.701,2.955,4.053,.544))
    cowl.hull(TEAL,(16.047,5.651,3.527,3.37,4.242,.575),(18.546,5.912,2.94,3.879,4.88,.969),
        (22.221,6.74,1.674,3.071,4.396,.939),(25.144,6.336,.542,2.097,3.906,.76))
    rib=b.part('Brow armour',bevel=.073)
    rib.plate(DARK,[(7.25,10.313),(8.85,12.955),(16.64,12.755),(19.651,10.904),
                   (18.614,8.615),(11.572,8.145),(8.102,8.675)],7.863,1.293)
    rib.plate(TEAL,[(7.71,10.442),(9.02,12.675),(16.46,12.546),(19.214,10.815),
                   (18.46,8.949),(11.511,8.489),(8.433,8.898)],8.502,.291)
    rib.plate(BONE,[(7.85,10.557),(9.114,12.714),(11.32,12.653),(8.882,8.897),(8.554,8.927)],8.683,.142)
    rib.plate(OXIDE,[(9.461,8.771),(11.93,12.663),(12.594,12.627),(10.092,8.707)],8.68,.112)
    rib.plate(BONE,[(17.347,9.115),(18.079,9.17),(17.831,10.773),(15.771,12.023),
                    (13.063,12.056),(13.734,10.992),(16.756,10.817)],8.692,.126)
    rib.plate(DARK,[(12.191,9.176),(15.531,9.446),(16.143,10.517),(13.042,10.627)],8.661,.213)
    rib.plate(VENT,[(12.571,9.352),(15.388,9.573),(15.79,10.351),(13.122,10.466)],8.743,.143)
    for j in range(4):
        rib.box(ALLOY,12.951+j*.793,11.541,8.808,.396,.118,.094)
    for j in range(3):
        rib.box(ICE,12.93+j*.738,8.816,8.689,.491,.119,.156)
    for x in (7.73,17.931):
        rib.plate(STONE,[(x-1.05,6.47),(x-.69,7.989),(x+1.087,7.841),(x+1.204,4.011),
                         (x+.492,2.103),(x-.53,2.058),(x-.926,3.201)],7.484,1.485)
        rib.box(DARK,x,5.452,8.254,1.547,3.438,.384)
        rib.box(VENT,x,5.467,8.398,1.279,2.961,.182)
        rib.box(OXIDE,x,3.663,8.317,1.587,.342,.397)
    bars=b.part('Bow capture horns',bevel=.112)
    for s in S:
        z=-1.374+s*5.8
        x=25.7+s*.697
        bars.hull(DARK,(18.744,6.17,z,1.839,1.246,.698),(21.635,6.17,z,2.173,1.637,.677),
            (x,6.174,z,1.073,1.115,.33))
        bars.hull(OXIDE,(x-.418,6.179,z,1.422,1.146,.371),(x+.251,6.171,z,1.617,1.245,.323),
            (x+.755,6.169,z,1.389,1.138,.355))
        bars.box(RUBBER,x+.734,6.176,z,.383,2.257,1.461)
        bars.plate(CAUTION,[(20.171,5.67),(23.642,5.706),(24.143,6.696),(20.679,6.826)],
                   z+1.72*s,.185)
        bars.box(ICE,x+.949,6.721,z,.075,.28,.81)
        bars.box(SLATE,x+.95,5.934,z,.067,.724,.954)
    bars.box(DARK,23.848,6.717,-.945,2.271,2.576,9.301)
    bars.box(VENT,25.035,6.901,-.961,.248,1.461,6.11)
    for j in range(-2,3):
        bars.box(SLATE,25.326,6.835,-.96+1.337*j,.339,2.069,.178)


def wheelhouse(b):
    shell=b.part('Pilot house',bevel=.149,steps=2)
    shell.hull(TEAL,(5.732,15.446,-.944,1.61,4.61,.698),(10.97,16.569,-1.231,2.723,6.017,.981),
        (15.89,15.434,-1.201,2.64,6.349,1.278),(19.29,14.771,-1.322,1.461,5.22,.911))
    shell.hull(RUBBER,(7.91,17.884,-1.178,.965,5.55,.37),(10.399,18.083,-1.215,1.291,6.657,.426),
        (16.646,17.452,-1.205,1.171,6.708,.442),(20.474,16.541,-1.208,.857,4.154,.397))
    shell.hull(STONE,(7.226,18.966,-1.09,.614,5.61,.385),(10.644,19.527,-1.177,.627,6.983,.41),
        (17.049,18.823,-1.217,.682,6.991,.427),(20.961,17.589,-1.274,.422,4.638,.252))
    glass=b.part('Panoramic forward windows',bevel=.052)
    for s in S:
        for j in range(5):
            x=10.491+j*1.215
            h=18.049-.123*j
            glass.plate(GLASS,[(x,h-.67),(x+.975,h-.778),(x+1.239,h+.603),(x+.267,h+.714)],
                        s*6.733-1.206,.107)
        for j in range(3):
            u=16.695+j*1.205
            h=17.398-j*.275
            z=(6.72-j*.809)*s-1.21
            glass.loft(GLASS,[[(u+a,h+k-.214*a,z-.664*a*s+w) for k,w in
                [(-.617,-.118),(.68,-.118),(.68,.118),(-.617,.118)]] for a in (.058,1.04)])
        for j in range(3):
            z=-1.214+s*(.61+j*1.199)
            glass.box(GLASS,20.463,16.521,z,.242,1.144,.989)
        for k in range(5):
            glass.box(VENT,11.615+k*1.048,19.878-k*.105,s*3.746-1.129,.861,.351,1.916)
        glass.box(AMBER if s>0 else ICE,18.926,18.437,s*5.291-1.246,1.053,.199,.873)
    tower=b.part('Survey mast',bevel=.087)
    tower.hull(SLATE,(-5.71,18.617,-2.398,1.64,2.408,.685),(-3.88,18.627,-2.468,2.361,2.373,.619),
        (-1.193,18.37,-2.501,1.356,1.923,.43))
    tower.plate(TEAL,[(-5.092,19.518),(-3.892,24.768),(-3.14,24.768),(-2.11,19.58)],-2.414,1.442)
    tower.box(OXIDE,-3.65,23.472,-2.405,3.161,.716,3.986)
    tower.box(STONE,-3.722,24.761,-2.442,3.219,.57,1.034)
    for s in S:
        tower.tube(ALLOY,(-3.618+s*1.385,23.42,-2.167),(-3.618+s*1.385,25.782,-2.167),.087,n=6)
        tower.box(AMBER,-3.618+s*1.385,25.822,-2.167,.183,.205,.214)
        tower.tube(ALLOY,(-4.905,19.217,-2.394+s*1.943),(-3.629,23.413,-2.31+s*1.093),.126,n=6)


def machinery(b):
    bank=b.part('Counterweight and reactor',bevel=.15)
    cowl=b.part('Reaction vessel end casting',bevel=.15,steps=2)
    cowl.hull(TEAL,(-23.282,8.237,-11.741,3.33,3.594,1.832),(-20.888,8.023,-11.694,4.348,4.543,1.721),
        (-12.332,8.265,-11.64,4.711,4.833,2.126),(-7.165,8.151,-11.437,3.477,3.659,1.991))
    bank.lathe(STONE,0,8.163,-11.757,[(-10,3.1),(-7,3.594),(10.76,3.594),(13.631,3.087),(15.461,1.967)],'x')
    for i in range(5):
        x=-6.962+4.621*i
        bank.lathe(OXIDE if i%2 else DARK,x,8.163,-11.757,[(-.532,3.49),(-.32,3.749),(.31,3.749),(.52,3.49)],'x',16,False)
        bank.tube(SLATE,(x,11.526,-11.235),(x,13.91,-6.905),.426,.811)
    for i in range(6):
        bank.box(VENT,-18.921+i*1.708,8.167,-16.23,1.327,3.732,.835)
    bank.box(DARK,-15.028,12.679,-10.967,9.521,.478,5.915)
    for j in range(8):
        bank.panel(VENT,-19.116+j*1.153,12.93,-11.547,.782,3.903,'y')
    bells=b.part('Three thrust bells')
    for z,r in [(-11.714,3.324),(-3.296,3.044),(3.53,2.912)]:
        bells.lathe(lambda i,j: [TEAL,SLATE,ALLOY,RUBBER,GLASS,ICE,DARK][max(0,j)],
            -23.062,8.226,z,[(1,1.03*r),(-.4,.889*r),(-3.377,.996*r),(-3.757,.993*r),
                (-3.756,.81*r),(-3.224,.648*r),(-2.979,.613*r),(-2.921,.23*r)],'x',16)
        for j in range(8):
            a=j*pi/4
            bells.tube(ALLOY,(-23.933,8.226+.913*r*cos(a),z+.913*r*sin(a)),
            (-26.298,8.226+r*cos(a),z+r*sin(a)),.177,.112,4)
    drum=b.part('Recessed salvage windlass')
    x,h=-14.419,8.592
    drum.lathe(lambda i,j: WINDLASS if j==-2 else [DARK,SLATE,TEAL,OXIDE,RUBBER,DARK][max(j,0)],x,h,0,
        [(7.237,5.698),(8.576,5.798),(9.726,5.476),(10.568,5.043),(10.588,4.779),(10.278,4.368),(10.024,4.231)],n=24)
    drum.lathe(lambda i,j: [SLATE,DARK,TEAL,ALLOY,DARK,OXIDE][max(j,0)],x,h,0,
        [(9.742,2.566),(10.271,2.346),(10.28,1.893),(10.842,1.457),(10.913,1.181),(10.994,.883),(11.19,.625)],n=16)
    fair=b.part('Fairlead arms',bevel=.083)
    for s in S:
        def sign(path):return [(x+s*u,h+v) for u,v in path]
        fair.plate(STONE,sign([(4.452,-5.517),(5.865,-4.28),(5.611,.061),(4.409,3.677),
                               (2.975,4.347),(3.988,1.96),(4.303,-.912),(3.504,-3.111)]),9.721,2.291)
        fair.plate(OXIDE,sign([(3.074,4.562),(4.764,3.781),(5.722,.623),(4.971,.382),(4.006,2.989)]),10.483,.998)
        fair.plate(DARK,sign([(4.477,-3.255),(5.323,-3.331),(5.319,.133),(4.51,.197)]),10.894,.342)
        fair.tube(ALLOY,(x+s*4.891,h-2.758,11.159),(x+s*4.891,h-.275,11.159),.319,n=12)
    fair.box(DARK,x,13.915,7.432,8.33,1.011,2.754)
    for j in range(9):
        fair.box(GLASS if j%4 else AMBER,x-3.417+.856*j,13.973,8.853,.712,.594,.127)
    fair.box(SLATE,x,3.239,8.638,10.163,1.034,2.255)
    fair.box(CAUTION,x,3.459,9.842,6.953,.492,.231)
    fair.box(DARK,x,3.271,10.021,4.635,.589,.373)
    fair.tube(ALLOY,(x-2.224,3.327,10.246),(x+2.224,3.327,10.246),.283,n=12)


def well(b):
    structure=b.part('Recovery well',bevel=.056)
    structure.box(SLATE,0,1.972,.1,12.71,.856,13.617)
    structure.box(SLATE,0,8.871,-6.449,12.42,13.252,.551)
    structure.box(DARK,0,15.752,.357,12.897,.604,14.861)
    structure.box(CAUTION,0,1.836,6.923,10.153,.353,.108)
    structure.box(TEAL,0,14.945,7.223,12.673,2.245,.59)
    structure.box(RUBBER,0,15.385,7.574,10.441,1.275,.575)
    for i in range(12):
        structure.box(GLASS if i%5 else ICE,-4.678+.846*i,15.41,7.851,.727,.717,.151)
    structure.box(RIBS,0,10.584,-6.07,6.82,5.713,.208)
    structure.box(ICE,0,10.186,-5.912,5.253,.196,.185)
    for x,z in [(0,-5.863),(13,2.268)]:
        structure.box(RUBBER,x,3.834,z,2.447,2.86,.278)
        for s in S:
            structure.box(SLATE,x+s*.472,3.69,z+.152,.899,2.495,.151)
            structure.panel(GLASS,x+s*.492,4.076,z+.239,.611,.584)
            structure.box(ICE,x+s*1.09,3.822,z+.207,.103,2.106,.093)
        structure.box(AMBER,x,5.143,z+.175,.547,.118,.109)
    for s in S:
        x=6.062*s
        structure.box(ALLOY,x,8.89,0,.532,13.261,13.202)
        structure.box(SLATE,x,8.141,7.161,.605,11.875,1.109)
        structure.box(OXIDE,x,8.141,7.742,.563,11.547,.437)
        for j in range(3):
            h=4.096+3.688*j
            structure.box(DARK,x,h,7.881,.628,2.995,.223)
            structure.box(AMBER,x,h,8.043,.211,2.71,.156)
            structure.box(ALLOY,5.634*s,8.822,-4.526+4.481*j,.174,11.172,.324)
            structure.box(ICE,5.537*s,9.221,-4.526+4.481*j,.138,3.766,.192)
            structure.box(AMBER,5.497*s,4.571,-4.526+4.481*j,.187,2.159,.234)
        structure.box(ICE,3.435*s,13.991,7.59,2.377,.177,.383)
        structure.box(TEAL,3.616*s,7.644,-5.978,3.909,2.408,.544)
        for j in range(3):
            structure.box(AMBER if j==1 else GLASS,s*(2.439+j*1.135),7.886,-5.646,.884,1.052,.234)
            structure.box(OXIDE if j==1 else ALLOY,s*(2.246+j*1.141),3.093,-4.538,1.054,1.366,1.508)
            structure.box(GOLD,s*(2.246+j*1.141),3.096,-3.762,.107,1.248,.067)
        for j in range(4):
            structure.tube(ALLOY,(1.87*s,9.352+.316*j,-5.883),(5.237*s,9.352+.316*j,-5.883),.115,n=6)
        structure.tube(SLATE,(4.646*s,5.95,1.2),(5.91*s,5.95,1.2),.847,n=12)
        structure.box(GOLD,3.651*s,2.423,.169,.133,.042,12.347)
        structure.box(BONE,s*1.388,4.533,-5.93,.45,4.243,.375)
        structure.box(AMBER,s*1.381,4.671,-5.72,.17,3.438,.119)
        for j in range(8):
            structure.box(ICE if j%3==0 else STONE,s*3.176,2.417,-4.536+1.471*j,.377,.026,.21)
    gallery=b.part('Starboard boarding lobby',bevel=.047)
    gallery.box(SLATE,13,2.101,4.735,6.598,.598,5.73)
    gallery.box(STONE,13,5.138,1.984,6.54,5.776,.247)
    gallery.box(DARK,13,6.991,4.621,6.874,.583,6.351)
    gallery.box(ICE,13,6.717,7.621,3.819,.17,.554)
    for s in S:
        x=13+s*2.854
        gallery.box(TEAL,x,4.544,4.681,.435,4.613,5.908)
        gallery.box(OXIDE,x,4.625,7.622,.498,4.532,.517)
        gallery.box(AMBER,x,4.531,7.939,.122,1.987,.109)
        gallery.box(SLATE,13+s*1.97,3.029,4.315,1.333,1.245,3.124)
        gallery.box(ALLOY,13+s*1.97,3.682,4.315,1.388,.186,3.196)
        gallery.box(RUBBER,13+s*1.97,4.238,4.334,1.188,.915,.361)
        gallery.box(GLASS,13+s*1.97,4.243,4.504,1.056,.707,.117)
        for j in range(4):
            gallery.box(ICE,13+s*(1.652+j*.178),4.163,4.586,.083,.167+j*.076,.052)
            gallery.box(AMBER,13+s*1.726,6.638,2.953+j*1.187,1.256,.183,.269)
        gallery.box(CAUTION,13+s*1.97,3.12,5.883,1.324,.406,.052)
    ramp=b.part('Boarding brow')
    def p(u,d,h=0):return (13+u,2.4-2.361*d/9.8+h,7.6+d)
    ramp.loft(SLATE,[[p(-1.562,d),p(1.562,d),p(1.562,d,-k),p(-1.562,d,-k)]
                      for d,k in [(0,.321),(8.51,.321),(9.8,.036)]])
    for j in range(28):
        d=.044+.347*j
        ramp.loft(ALLOY if j%3 else STONE,[[p(-1.425,z,.012),p(1.425,z,.012),p(1.425,z,-.016),p(-1.425,z,-.016)]
                    for z in [d,d+.246]])
    for s in S:
        x=1.503*s
        for d in [0,1.96,3.92,5.88,7.84,9.8]:
            ramp.tube(ALLOY,p(x,d),p(x,d,1.06),.057,n=6)
            ramp.tube(AMBER,p(x,d,.821),p(x,d,.96),.061,n=6)
        ramp.tube(GOLD,p(x,0,1.066),p(x,9.8,1.066),.081,n=7)
        ramp.tube(ALLOY,p(x,0,.511),p(x,9.8,.511),.046,n=6)
        ramp.box(DARK,13+x,.535,13.438,.251,1.07,.35)
    legs=b.part('Load-bearing shoes',bevel=.043)
    for s in S:
        for x,z,w in [(16.773*s,5.386,4.056),(7.686*s,5.286,3.353),(12.831*s,-8.173,5.139)]:
            legs.hull(RUBBER,(x-w*.5,.135,z,.116,.921,.071),(x-w*.41,.148,z,.148,1.229,.083),
                (x+w*.41,.148,z,.148,1.229,.083),(x+w*.5,.135,z,.116,.921,.071))
            legs.box(DARK,x,.445,z,w*.812,.34,1.998)
            for k in S:
                u=x+k*w*.232
                legs.tube(ALLOY,(u,.48,z),(u,2.877,z),.264,n=8)
                legs.tube(TEAL,(u,1.112,z),(u,3.901,z),.377,.468,n=8)
                legs.box(GOLD,u,.512,z+1.03,.396,.136,.115)
            if z<0:legs.tube(DARK,(x,2.982,z),(x,6.738,z-3.447),1.92,1.527,n=10)


def skiff(b):
    hull=b.part('Recovery boat | lifeboat shell','Skiff',.055,2)
    hull.hull(TEAL,(-3.69,1.28,0,.718,1.438,.433),(-2.89,1.303,0,.89,1.733,.359),
            (2.281,1.333,0,.933,1.679,.432),(3.674,1.233,0,.619,1.123,.212))
    hull.hull(BONE,(-1.742,2.091,0,.264,1.37,.223),(-.812,2.381,0,.563,1.425,.252),
            (1.254,2.321,0,.662,1.371,.239),(2.811,2.093,0,.217,1.241,.151))
    hull.hull(GLASS,(-1.163,2.481,0,.232,1.453,.143),(-.633,2.521,0,.352,1.48,.186),
              (1.314,2.491,0,.379,1.465,.174),(2.511,2.314,0,.233,1.273,.159))
    hull=b.part('Recovery boat | thrusters and landing gear','Skiff',.048)
    for s in S:
        z=s*1.861
        hull.hull(OXIDE,(-3.752,1.107,z,.467,.428,.186),(-3.144,1.251,z,.646,.477,.266),
                  (2.651,1.282,z,.656,.466,.217),(3.791,1.098,z,.343,.343,.214))
        hull.box(BONE,.15,2.426,s*1.493,.117,.797,.124)
        hull.box(ICE,3.775,1.18,z,.14,.261,.341)
        hull.box(DARK,-.051,1.231,s*2.307,3.861,.831,.194)
        hull.box(VENT,-.64,1.261,2.406*s,2.038,.673,.083)
        hull.plate(BONE,[(.514,.936),(1.249,1.531),(1.865,1.531),(1.133,.936)],s*2.427,.103)
        for t in S:
            x=2.41*t
            hull.box(RUBBER,x,.137,z,1.442,.274,.689)
            hull.box(ALLOY,x,.541,z,.607,.759,.422)
            hull.box(DARK,x,1.23,z,.416,1.386,1.152)
            hull.box(AMBER,x,1.027,s*2.457,.148,.212,.061)
            hull.tube(ALLOY,(x,1.819,s*1.389),(x,2.992,s*1.389),.158,.144,n=8)
            hull.box(GOLD,x,2.998,s*1.389,.529,.178,.495)
        hull.lathe(DARK,-3.664,1.15,z,[(.21,.555),(-.335,.51),(-.401,.392)],'x',12)
    hull.box(ALLOY,-1.65,2.39,0,.722,.447,.827)
    scan=b.part('Retractable scanner','Scanner',.023)
    scan.tube(SLATE,(0,-1.828,0),(0,.067,0),.112,n=8)
    scan.box(GOLD,0,-.052,0,.293,.254,1.568)
    for s in S:
        scan.box(DARK,0,.072,s*.55,.382,.252,.424)
        scan.box(AMBER if s>0 else ICE,.16,.094,s*.557,.068,.136,.273)


def rig(b):
    for name,width in [('Shoulder',.65),('Forearm',.553)]:
        boom=b.part(name+' | telescopic pin forgings',name,.067)
        for s in S:
            x=4.593*s
            boom.plate(GOLD,[(-.08,-.576),(6.905,-.428),(8.513,-.311),(8.52,.398),
                           (6.92,.483),(1.113,.571),(-.097,.537)],x,width,'x')
            for t in S:
                boom.plate(DARK,[(.768,-.378),(7.123,-.316),(7.316,.283),(1.245,.362)],x+t*width/2,.095,'x')
            for j in range(4):
                boom.box(ALLOY,x,0,1.341+1.829*j,width+.127,1.181,.165)
            boom.tube(SLATE,(x,.62,.424),(x,.62,3.641),.193)
            boom.tube(ALLOY,(x,.62,3.64),(x,.62,7.782),.117)
            for z in [0,8.25]:
                boom.tube(DARK,(x-.481,0,z),(x+.481,0,z),.65,n=12)
                boom.tube(GOLD,(x+.462*s,0,z),(x+.57*s,0,z),.427,n=12)
    head=b.part('Crosshead','Winch',.066)
    head.box(DARK,0,0,0,9.238,.723,.817)
    head.box(CAUTION,0,.009,.452,8.61,.529,.183)
    head.box(GOLD,0,.387,0,8.966,.173,1.031)
    frame=b.part('Four shoe magnetic spreader','Yoke',.046)
    cable=b.part('Lifting falls','Cables')
    for s in S:
        x=2.41*s
        head.box(GOLD,x,0,0,.664,.713,3.41)
        frame.box(DARK,x,.296,0,.552,.365,3.323)
        frame.box(CAUTION,0,.289,1.389*s,5.318,.344,.409)
        for t in S:
            z=1.389*t
            head.tube(SLATE,(x-.555,0,z),(x+.555,0,z),.45,n=12)
            head.tube(GOLD,(x-.197,0,z),(x+.197,0,z),.497,n=12)
            frame.box(ALLOY,x,.114,z,.637,.228,.565)
            frame.box(DARK,x,.443,z,.486,.254,.55)
            for j in S:cable.box(ALLOY,x+.174*j,.5,z,.061,1,.062)
    slat=b.part('Roller shutter | leaf','Slat',.029)
    slat.box(TEAL,0,0,0,11.611,.735,.21)
    slat.box(DARK,0,-.318,.129,11.563,.08,.084)
    for s in S:
        slat.panel(ALLOY,2.088*s,0,.116,3.753,.138)
        slat.panel(CAUTION,4.881*s,.014,.116,1.011,.562)


def pose(b,u,key=False):
    def f(a,c):
        q=min(1,max(0,(u-a)/(c-a)))
        return q*q*(3-2*q)
    swing=f(15.8,31.58)
    z=3.04+13.684*swing
    h=(2.4+f(12.26,15.48)*1.22)*(1-f(31.9,40.61))
    stretch=f(48.11,55.15)
    out=z+(7.758-z)*stretch
    top=9.7+sin(pi*swing)*.84+stretch*.682
    bottom=8.187+(h+3.087-8.187)*f(7.5,11.15)
    bottom+=(7.466-bottom)*f(41.52,47.81)
    pitch=atan2(top-5.95,out-1.2)
    from math import acos
    fold=acos(hypot(top-5.95,out-1.2)/16.5)
    b.pose('Shoulder',(0,5.95,1.2),-pitch-fold,key=key)
    b.pose('Forearm',(0,5.95+8.25*sin(pitch+fold),1.2+8.25*cos(pitch+fold)),-pitch+fold,key=key)
    b.pose('Winch',(0,top,out),key=key)
    b.pose('Yoke',(0,bottom,out),key=key)
    b.pose('Cables',(0,bottom+.515,out),scale=(1,top-bottom-.904,1),key=key)
    b.pose('Skiff',(0,h,z),key=key)
    b.pose('Scanner',(-1.651,h+2.711+1.384*f(48.71,52.98),z),key=key)
    for j in range(16):
        d=(j+.5)*.721+f(1,7)*13.01
        k=max(0,d-10.835)
        angle=min(pi/2,k/2.064)
        b.pose('Slat' if j==0 else 'Leaf %02d'%j,
               (0,2.4+min(d,10.835)+2.064*sin(angle),
                6.84-2.064*(1-cos(angle))-max(0,k-1.032*pi)),-angle,key=key)


if __name__=='__main__':
    args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else sys.argv[1:]
    b=Studio('salvager',args[0],9.22)
    for group in (fuselage,wheelhouse,machinery,well,skiff,rig):group(b)
    b.finish()
    # Linked copies are editable in Blender. The glTF stores just the
    # first leaf, instantiated sixteen times by the browser.
    for j in range(1,16):
        o=b.objects['Slat'][0].copy()
        b.context.objects.link(o)
        o.parent=b.control('Leaf %02d'%j)
    b.animate(114,lambda t:pose(b,min(t,114-t),True),27)
    b.inspection((42,19,69),(0,10,0),47)
    b.deliver(args,min_bevel=.16)
