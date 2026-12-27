"""Blender 4.5 production kit. Run the paint script first, then
python tools/hangars/yard_robots.py PAINT_DIR. Use --export to preserve
edits to the packed master. Each articulated group has one distant mesh.
"""
import sys
from math import pi, sin, cos
from pathlib import Path

import bpy
from yard_robots_mesh import M, V, X, Y, Z, start, family, build, point, part

bridge=Path(__file__).resolve().parents[2]
source=bridge/'docs/hangars/ships/yard-robots.blend'
target=bridge/'client/assets/hangar/yard-robots.glb'
sides=(-1,1)


def hitch(m,k):
    # Drawbar is separate so the case can follow through turns.
    for s in sides:
        m.rod((-.548,.231,.197*s),(-.77,.203,.046*s),.043,'metal',5,False,False)
    m.pin((-.771,.206,0),Y,.071,.158,k,6,'hub')
    t=M('Hitch',(-.771,.206,0))
    t.cub((-.931,.206,0),(.306,.078,.097),'metal',top='warning')
    t.cub((-1.06,.209,0),(.048,.111,.297),'iron',front='alloy',top='warning')


def tyres(m,kind):
    for steering,x in [(False,-.363),(True,.363)]:
        r,z,h=(.222,.449,.177) if kind=='A' else (.168,.435,.149) if steering else (.262,.439,.182)
        m.pin((x,r,0),Z,.055,2*z-.05,'iron')
        for i,s in enumerate(sides):
            p=(x,r,s*z)
            steer=M('PivotF'+str(i),p) if steering else None
            tyre=M('Wheel'+('F' if steering else 'R')+str(i),p,steer)
            tyre.pin(p,Z*s,r,h,'tire',12,'wheel')
            tyre.rod(V(p)+Z*s*h*.47,V(p)+Z*s*(h*.5+.016),.375*r,
                     'honey' if kind=='A' else 'petrol',6,'hub',False)


def far_tyres(m,kind):
    for x in [-.363,.363]:
        r,z=(.222,.449) if kind=='A' else (.168,.435) if x>0 else (.262,.439)
        for s in sides:
            m.rod((x,r,s*(z-.092)),(x,r,s*(z+.083)),r,'rubber',6,'wheel',False)


def scope(m,p,lift,r,offset):
    p=V(p)
    m.pin(p-Y*.03,Y,r,.076,'bellows',8,'hub')
    e=M('Mast',p)
    e.rod(p-Y*(lift+.023),p+Y*.064,r*.77,'satin',8,False,False)
    a=M('Scan',p+Y*.06,e)
    a.pin(p+Y*.074,Y,r,.038,'metal',8,'hub')
    return a,M('Tilt',p+V(offset),a)


def tractor():
    family('A')
    m=M('Hull')
    tyres(m,'A')
    hitch(m,'honey')
    # Wheel housings stay clear of both steering stops.
    m.case((-.012,.257,0),(1.247,.249,.559),'metal',.062,side='block',back='clutch')
    m.cub((.648,.232,0),(.124,.133,.734),'iron',front='warning',top='alloy')
    m.cub((.612,.354,0),(.107,.123,.424),'metal',front='deep')
    m.loft([(.333,.338,0,.653,.499,.046),(.34,.444,0,.66,.539,.068),
            (.273,.659,0,.461,.432,.044)],['metal','honey'],
           front=['iron','intake'],top='honey',base=False)
    for t in sides:
        m.plate([(-.637,.394),(-.562,.483),(-.187,.483),(-.094,.381),
                 (-.198,.451),(-.557,.451),(-.625,.351)],
                .272*t,.542*t,'honey',['oat','ochrecase','iron','metal','iron','iron','iron'],False)
        m.plate([(.068,.377),(.158,.49),(.525,.49),(.66,.414),(.671,.367),
                 (.526,.454),(.149,.454),(.093,.348)],
                .269*t,.529*t,'oat',['iron','honey','honey','iron','iron','iron','iron','iron'],False)
        m.plate([(.033,.46),(.125,.69),(.382,.69),(.653,.525),(.65,.458)],
                t*.198,t*.369,'apron',['iron','ochrecase','honey','metal','soot'])
        m.hose([(.048,.517,t*.388),(.126,.652,t*.388),(.397,.652,t*.388),
                (.54,.568,t*.388),(.54,.543,t*.355)],.014,'metal')
        m.cub((.642,.479,t*.306),(.054,.061,.107),'iron',front='work')
        m.cub((.669,.479,t*.306),(.009,.064,.008),'metal')
        m.hose([(.385,.678,t*.203),(.55,.59,t*.203),(.647,.524,t*.203),(.656,.445,t*.203)],.011,'iron')
        m.rod((.622,.4,t*.467),(.677,.4,t*.467),.023,'iron',8,'work',False)
        m.cub((-.618,.389,t*.459),(.036,.039,.057),'metal',back='stop')
        m.cub((-.007,.28,t*.332),(.169,.167,.114),'metal',side='skid')
        m.cub((-.007,.188,t*.37),(.19,.026,.157),'metal',top='perfo')
        m.hose([(.684,.206,t*.267),(.73,.192,t*.267),(.734,.263,t*.267),(.675,.278,t*.267)],.014,'maroon')
    # Headers use the same centre lines as the full-size detail study.
    m.cub((-.313,.425,0),(.67,.175,.526),'metal',side='block',back='clutch')
    m.cub((-.266,.547,0),(.426,.194,.382),'iron',side='power',top='service')
    m.case((-.565,.525,0),(.142,.305,.463),'iron',.023,back='intake',top='block',side='deep')
    for t in sides:
        for i in range(4):
            x=-.423+.084*i
            m.rod((x,.483,t*.157),(x,.674,t*.191),.043,'bellows',6,'hub',False)
            m.hose([(x,.65,t*.181),(x,.695,t*.207),(x,.648,t*.272),(x,.529,t*.279)],
                   .018,'brass' if i in (1,2) else 'satin')
        m.rod((-.521,.535,t*.273),(-.071,.535,t*.273),.03,'pipe',6,'hub')
        m.hose([(-.545,.541,t*.205),(-.481,.562,t*.302),(-.365,.555,t*.325),
                (-.145,.576,t*.325),(-.078,.401,t*.25)],.014,'hose')
    m.rod((-.489,.618,0),(-.242,.618,0),.093,'perfo',10,'fan')
    m.hose([(-.26,.601,0),(-.186,.723,0),(.011,.723,0),(.061,.623,0)],.031,'iron',6)
    m.pin((-.499,.63,-.293),Y,.053,.329,'perfo',8,'metal')
    m.pin((-.499,.816,-.293),Y,.04,.083,'metal',8,'soot')
    m.cub((-.543,.51,.393),(.103,.083,.104),'metal')
    p=(-.544,.529,.382)
    aerial=M('Aerial',p)
    aerial.rod(p,(-.544,.638,.382),.023,'bellows',6)
    aerial.rod((-.544,.626,.382),(-.544,1.056,.382),.009,'satin',5)
    aerial.pin((-.544,1.041,.382),Y,.015,.042,'bulb',5)
    a,b=scope(m,(.239,.662,0),.104,.097,(0,.137,0))
    a.cub((.24,.745,0),(.112,.034,.317),'metal')
    for t in sides:
        a.plate([(.181,.742),(.214,.822),(.284,.816),(.307,.736)],
                t*.142,t*.168,'king','iron')
    b.cub((.249,.799,0),(.169,.091,.273),'oat',front='iron',back='deep')
    b.cub((.278,.842,0),(.202,.021,.297),'honey')
    b.cub((.327,.794,-.027),(.04,.053,.192),'soot',front='smoke')
    b.rod((.318,.796,.1),(.361,.796,.1),.025,'metal',8,'soot')
    b.rod((.359,.796,.1),(.365,.796,.1),.013,'metal',8,'blues',False)
    b.cub((.347,.796,-.072),(.016,.016,.038),'laser')
    # The tiny version is a single, stationary part.
    f=M('far')
    far_tyres(f,'A')
    f.cub((-.002,.309,0),(1.271,.286,.608),'metal',side='block',front='warning')
    f.plate([(.018,.414),(.117,.686),(.415,.674),(.656,.428)],
            -.355,.355,'apron',['iron','honey','intake','iron'])
    f.cub((-.331,.525,0),(.597,.281,.527),'iron',side='power',back='deep',top='block')
    for x,k in [(-.374,'honey'),(.36,'oat')]:
        f.cub((x,.459,0),(.449,.036,1.055),k)
    f.cub((.244,.706,0),(.134,.113,.195),'metal')
    f.cub((.253,.793,0),(.207,.117,.303),'oat',front='smoke',top='honey')
    f.rod((-.539,.484,.374),(-.641,1.044,.374),.014,'iron',4)
    f.rod((-.486,.505,-.286),(-.486,.858,-.286),.054,'perfo',6)
    f.cub((-.844,.213,0),(.46,.106,.108),'iron',top='warning')
    return build()


def belt(i,z):
    """The UV seam is at the rear tangent of the upper straight.
    Positive V runs forward across the top and back beneath the rollers.
    """
    b=M('Belt'+str(i))
    d,r=.936,.203
    frame=[(-.468,0,1,0)]
    for end in (0,1):
        for j in range(9):
            angle=(.5-end-j/8)*pi
            f=(1+end)*d+pi*r*(end+j/8)
            frame.append((.468-d*end,cos(angle),sin(angle),f))
    def at(data,rad,dz):
        c,u,v,_=data
        return (c+u*rad,.203+v*rad,z+dz)
    wrap=2*d+2*pi*r
    cross=[(-.098,.203,0),(.098,.203,1),(.098,.172,.84),(-.098,.172,.16)]
    for a,c in zip(frame,frame[1:]):
        for (z0,r0,tx),(z1,r1,ty) in zip(cross,cross[1:]+cross[:1]):
            up=(a[1]+c[1])/2
            uv=(a[2]+c[2])/2
            b.face([at(a,r0,z0),at(a,r1,z1),at(c,r1,z1),at(c,r0,z0)],
                   'belt',((z1-z0)*up,(z1-z0)*uv,r0-r1),
                   [(tx,a[3]/wrap),(ty,a[3]/wrap),(ty,c[3]/wrap),(tx,c[3]/wrap)])


def crawler():
    family('B')
    m=M('Hull')
    hitch(m,'scarlet')
    m.case((.005,.244,0),(1.177,.324,.595),'iron',.094,side='block',front='skid',back='rib')
    m.cub((-.005,.388,0),(1.247,.091,.603),'metal',front='pipe',top='alloy')
    for i,s in enumerate(sides):
        z=.419*s
        belt(i,z)
        m.cub((0,.225,z),(.988,.172,.088),'iron',side='block')
        for j,(x,r) in enumerate(zip([-.468,-.15,.15,.468],[.168,.115,.115,.168])):
            p=V((x,r+.035,z))
            a=M('Roll'+str(i)+str(j),p)
            a.rod(p-Z*s*.115,p+Z*s*.087,r,'rubber',8,
                  'sprocket' if j in (0,3) else 'hub','iron')
        for t in (-1,1):
            m.hose([(.46*t,.205,.501*s),(.33*t,.244,.531*s),(.248*t,.233,.527*s),
                    (.15*t,.15,.503*s)],.021,'metal')
            m.rod((.286*t,.242,.478*s),(.286*t,.352,.478*s),.034,'bellows',5)
        m.plate([(-.635,.404),(-.526,.456),(.555,.452),(.648,.394),(.626,.382),
                 (.511,.424),(-.529,.424),(-.622,.385)],.288*s,.532*s,
                'scarlet',['metal','scarlet','warning','metal','soot','iron','iron','iron'],False)
    # Drum and geared flanges share one winding axis.
    p=V((-.256,.705,0))
    w=M('Winch',p)
    w.rod(p-Z*.206,p+Z*.206,.159,'spool',12,False,False)
    for s in sides:
        w.rod(p+Z*s*.186,p+Z*s*.222,.205,'iron',12,'sprocket','metal')
        m.plate([(-.497,.454),(-.326,.734),(-.271,.775),(-.205,.748),(-.04,.447)],
                s*.248,s*.307,'scarlet','maroon')
        m.beam((-.489,.479,s*.313),(-.251,.694,s*.313),.046,.034,'metal','satin')
        m.beam((-.034,.481,s*.313),(-.25,.694,s*.313),.044,.035,'iron','alloy')
        m.rod((-.256,.705,s*.212),(-.256,.705,s*.358),.078,'iron',8,'hub',False)
        m.cub((-.569,.517,s*.271),(.096,.193,.06),'iron',back='stop')
        m.rod((-.432,.522,.411*s),(-.078,.522,.411*s),.064,
              'oat' if s>0 else 'petrol',6,'hub')
        m.hose([(-.422,.518,.409*s),(-.479,.535,.409*s),(-.454,.61,.337*s),
                (-.286,.684,.312*s)],.016,'hose')
        m.hose([(-.084,.52,.413*s),(-.032,.529,.413*s),(.037,.431,.431*s)],.014,'brass')
    m.pin((-.586,.575,0),Z,.046,.633,'satin',8,'hub')
    m.hose([(-.559,.474,-.243),(-.557,.715,-.243),(-.557,.715,.243),(-.553,.476,.243)],.02,'scarlet')
    m.hose([(-.382,.62,-.069),(-.481,.547,-.069),(-.596,.525,-.069),
            (-.652,.56,-.069),(-.663,.39,-.069)],.018,'brass')
    m.cub((-.616,.358,0),(.104,.117,.594),'iron',back='warning')
    m.loft([(.312,.421,-.064,.628,.72,.071),(.304,.562,-.064,.67,.705,.074),
            (.214,.794,-.058,.484,.57,.056),(.177,.822,-.049,.37,.494,.055)],
           ['maroon','scarlet','bone'],front=['metal','rescue','bone'],
           side=['iron','redcase','oat'],top='deep',base=False)
    m.cub((.188,.828,-.047),(.312,.038,.363),'iron',top='rib')
    m.cub((.31,.515,-.367),(.561,.129,.244),'scarlet',side='clutch',front='deep')
    m.pin((.224,.659,-.369),-Z,.132,.127,'iron',12,'fan')
    m.rod((.021,.573,-.405),(.003,.767,-.405),.047,'perfo',8,'hub')
    m.hose([(.448,.574,-.401),(.416,.711,-.398),(.333,.797,-.392),(.087,.819,-.325),(.059,.76,-.293)],.016,'satin')
    m.cub((.643,.505,0),(.079,.111,.447),'oat',front='clutch')
    m.cub((.613,.259,0),(.161,.251,.464),'metal',front='deep',top='alloy')
    m.cub((.697,.177,0),(.073,.107,.58),'iron',front='warning')
    for s in sides:
        m.plate([(.585,.22),(.617,.412),(.694,.423),(.716,.184)],
                s*.19,s*.238,'iron','alloy')
        m.cub((.672,.367,s*.108),(.054,.041,.105),'iron',front='work')
    # The ranging boom sits to one side of the low engine cover.
    x,z=.302,.325
    m.case((x,.54,z),(.334,.207,.276),'scarlet',.033,side='nav',top='alloy',front='rib')
    m.rod((x,.593,z),(x,.783,z),.114,'metal',8,'hub',False)
    m.pin((x,.699,z),Y,.122,.042,'scarlet',8,'hub')
    m.hose([(.049,.429,.345),(.089,.731,.339),(.164,.748,.356),(.204,.69,.354)],.018,'hose')
    m.hose([(.102,.431,.431),(.155,.639,.486),(.259,.71,.443),(.315,.687,.398)],.014,'brass')
    a,b=scope(m,(x,.794,z),.28,.085,(0,.174,0))
    for t in sides:
        a.parent.rod((x+.06*t,.527,z+.058),(x+.06*t,.843,z+.058),.014,'alloy',4,False,False)
        a.plate([(.265,.862),(.268,.987),(.336,.99),(.337,.873)],z+.066*t,z+.09*t,'alloy','metal')
        a.rod((x,.968,z+.072*t),(x,.968,z+.11*t),.033,'metal',6,'sprocket',False)
    a.cub((x,.877,z),(.113,.035,.177),'maroon')
    b.rod((.184,.968,z),(.353,.968,z),.065,'oat',8,False,'fan')
    b.rod((.344,.968,z),(.466,.968,z),.059,'bellows',8,'smoke',False)
    b.cub((.412,1.018,z),(.112,.027,.116),'iron',top='honey')
    b.cub((.339,.977,z-.067),(.23,.054,.056),'scarlet',front='laser')
    b.rod((.297,1.049,z-.017),(.458,1.049,z-.017),.021,'brass',6,'go')
    b.cub((.34,1.023,z-.015),(.051,.068,.049),'scarlet')
    m.cub((.532,.518,.404),(.116,.142,.144),'metal',side='perfo',front='fan')
    m.rod((.532,.584,.404),(.532,.614,.404),.036,'metal',6,'bulb',False)
    # One atlas island replaces the two belts and all eight idlers at distance.
    f=M('far')
    f.cub((0,.26,0),(1.336,.278,.612),'iron',front='warning',back='warning')
    for t in sides:
        f.plate([(-.671,.24),(-.565,.399),(.559,.399),(.671,.251),
                 (.671,.135),(.51,0),(-.514,0),(-.671,.139)],t*.32,t*.518,
                'bogie','rubber',False)
    f.cub((0,.432,0),(1.131,.046,1.05),'scarlet')
    f.plate([(-.022,.421),(-.022,.843),(.395,.843),(.654,.551),(.647,.427)],
            -.406,.193,'redcase',['iron','deep','rescue','clutch','iron'])
    f.pin((-.256,.705,0),Z,.196,.431,'spool',10,'sprocket')
    for s in sides:
        f.plate([(-.485,.435),(-.251,.76),(-.036,.435)],s*.218,s*.329,'scarlet','metal')
    f.cub((x,.54,z),(.331,.201,.276),'scarlet',side='nav')
    f.pin((x,.743,z),Y,.088,.317,'metal',6)
    f.rod((.176,.956,z),(.46,.956,z),.081,'oat',6,'smoke')
    f.cub((-.844,.213,0),(.46,.106,.108),'iron',top='warning')
    return build()


def salvage():
    family('C')
    m=M('Hull')
    tyres(m,'C')
    hitch(m,'petrol')
    m.loft([(-.081,.127,0,.858,.431,.06),(-.066,.194,0,1.206,.54,.075),
            (-.063,.368,0,1.219,.562,.073),(-.176,.483,0,.845,.592,.054)],
           ['soot','iron','metal'],front=['iron','deep','alloy'],
           side=['metal','block','sage'],top='perfo')
    m.cub((.537,.255,0),(.219,.208,.4),'iron',front='skid',top='access')
    m.cub((.612,.205,0),(.144,.117,.607),'metal',front='clutch',top='alloy')
    m.plate([(.232,.478),(.282,.483),(.491,.405),(.491,.36),(.231,.395)],
            -.182,.182,'iron',['metal','deep','iron','iron','iron'])
    # Exposed lifting scissors, flywheel and counterweighted chassis.
    m.loft([(-.34,.378,0,.561,.494,.059),(-.351,.571,0,.589,.664,.113),
            (-.403,.775,0,.354,.56,.046)],['iron','petrol'],
           back=['iron','clutch'],side=['metal','redcase'],top='petrol',base=False)
    m.cub((-.481,.682,0),(.299,.221,.491),'iron',back='intake',top='skid',side='deep')
    m.rod((-.542,.788,-.105),(-.542,1.09,-.105),.091,'honey',8,'hub',False)
    m.rod((-.502,.781,.111),(-.502,1.035,.111),.084,'perfo',8,'hub',False)
    m.cub((-.504,.949,0),(.206,.035,.366),'metal')
    m.hose([(-.543,1.07,-.11),(-.555,1.176,-.11),(-.411,1.191,-.11),(-.324,1.114,-.156)],.016)
    m.pin((-.126,.679,0),Z,.168,.443,'pipe',10,'fan')
    for s in sides:
        m.plate([(.081,.222),(.192,.395),(.522,.383),(.607,.321),(.601,.286),
                 (.511,.355),(.204,.359),(.112,.209)],.267*s,.521*s,
                 'petrol',['metal','bluecase','alloy','iron','iron','iron','iron','iron'],False)
        m.plate([(-.688,.407),(-.504,.567),(-.237,.567),(-.074,.468),(-.031,.319),
                 (-.061,.331),(-.132,.481),(-.249,.538),(-.482,.538),(-.656,.396)],
                .267*s,.532*s,'metal',['oat','bluecase','petrol','warning']+['iron']*6,False)
        m.cub((-.007,.31,s*.347),(.16,.193,.091),'iron',side='deep')
        m.beam((.247,.505,s*.197),(.483,.418,s*.197),.032,.029,'honey','warning')
        m.cub((.541,.397,s*.138),(.066,.047,.071),'metal',front='work')
        m.beam((-.293,.507,.276*s),(-.023,.921,.276*s),.058,.055,'metal','satin')
        m.beam((.022,.399,.234*s),(-.286,.947,.234*s),.061,.052,'iron','metal')
        m.rod((.252,.367,.266*s),(.089,.905,.266*s),.039,'pipe',6,False,False)
        m.hose([(.217,.368,.292*s),(.314,.414,.318*s),(.317,.591,.314*s),
                (.191,.882,.237*s)],.018,'hose')
        m.hose([(-.512,.647,.226*s),(-.44,.806,.347*s),(-.214,.813,.362*s),
                (.139,.919,.236*s)],.021,'hose')
        m.hose([(-.493,.534,.38*s),(-.536,.769,.373*s),(-.444,1.087,.328*s),
                (-.32,1.092,.187*s)],.027,'sage')
        m.rod((-.486,.582,s*.406),(-.239,.618,s*.406),.046,'pipe',6,'hub')
    # The heavy upper maintenance cover caps the open waist.
    m.loft([(-.074,.828,0,.443,.342,.059),(-.086,.941,0,.669,.534,.071),
            (-.131,1.116,0,.641,.534,.085),(-.182,1.245,0,.391,.462,.054)],
           ['metal','petrol','bone'],front=['metal','service','intake'],
           side=['iron','buoy','bonecase'],back=['metal','deep','metal'],top='bone')
    m.cub((.197,.973,.004),(.104,.126,.337),'iron',front='clutch')
    m.cub((-.2,1.258,0),(.304,.049,.431),'metal',top='deep')
    for s in sides:
        m.plate([(-.391,.943),(-.309,1.251),(-.145,1.251),(.066,1.105),(-.035,.981)],
                s*.225,s*.284,'bluecase',['metal','bone','petrol','iron','metal'],False)
        m.hose([(-.419,.902,s*.205),(-.365,1.192,s*.285),(-.276,1.241,s*.297),(.039,1.091,s*.236)],.014,'alloy')
        m.rod((.084,1.036,.199*s),(.084,1.036,.379*s),.135,'metal',8,'king',False)
    tools()
    # Scanning truss carries unlike instruments on the same elevating rail.
    a,b=scope(m,(-.183,1.294,0),.12,.088,(.034,.156,0))
    for s in sides:
        a.plate([(-.215,1.36),(-.181,1.467),(-.105,1.46),(-.139,1.367)],
                s*.077,s*.107,'hub','petrol')
    a.cub((-.169,1.374,0),(.137,.04,.226),'petrol')
    b.pin((-.149,1.45,0),Z,.028,.517,'pipe',6,'hub')
    b.hose([(-.157,1.45,-.2),(-.18,1.506,-.158),(-.18,1.509,.175),(-.154,1.45,.225)],.014,'metal')
    b.cub((-.118,1.455,-.233),(.194,.089,.095),'oat',front='smoke',side='access')
    b.cub((-.09,1.507,-.231),(.208,.021,.121),'petrol')
    b.pin((-.064,1.535,-.23),X,.024,.14,'iron',6,'glint')
    b.rod((-.154,1.449,.218),(-.059,1.541,.218),.032,'metal',6)
    b.cub((-.078,1.543,.216),(.159,.043,.081),'petrol',top='perfo')
    b.rod((-.139,1.553,.218),(.074,1.553,.218),.046,'bellows',6,'smoke',False)
    b.hose([(-.154,1.449,.164),(-.23,1.447,.188),(-.241,1.55,.197),(-.142,1.55,.22)],.012,'hose')
    # Keep the high rail and low fork at walking distances.
    f=M('far')
    far_tyres(f,'C')
    f.plate([(-.634,.191),(-.621,.656),(-.381,.784),(.349,.371),(.674,.23),(.67,.146)],
            -.292,.292,'buoy',['clutch','petrol','metal','deep','alloy','iron'])
    f.plate([(-.48,.859),(-.357,1.25),(-.036,1.25),(.211,1.05),(.187,.91)],
            -.253,.253,'bluecase',['metal','bone','intake','clutch','iron'])
    f.cub((-.198,.761,0),(.328,.389,.43),'iron',side='fan')
    f.cub((-.173,1.346,0),(.146,.184,.157),'alloy')
    f.cub((-.134,1.478,0),(.131,.063,.503),'pipe')
    for s in sides:
        f.cub((-.101,1.505,.213*s),(.187,.101,.094),'petrol',front='smoke')
        f.plate([(-.031,1.103),(.121,1.13),(.57,.616),(.461,.577)],
                s*.273,s*.438,'buoy','metal')
        f.cub((.573,.622,.382*s),(.187,.094,.085),'alloy',front='hub')
    f.cub((-.844,.213,0),(.46,.106,.108),'iron',top='warning')
    return build()


def tools():
    for i,s in enumerate(sides):
        z=.397*s
        h=V((.084,1.036,z))
        e=V((.313,.81,z))
        p=V((.481,.616,z))
        a=M('Shoulder'+str(i),h)
        b=M('Elbow'+str(i),e,a)
        c=M('Wrist'+str(i),p,b)
        a.beam(h,e,.114,.091,'petrol','deep')
        a.rod(h-Z*s*.058,h+Z*s*.069,.084,'petrol',6,'hub',False)
        a.hose([h,h+V((.072,.046,.017*s)),e+V((.023,.133,.017*s)),e],.014,'hose')
        a.rod(h+V((-.035,-.052,0)),e+V((-.041,-.051,0)),.023,'pipe',5)
        b.pin(e,Z*s,.071,.137,'metal',6,'sprocket')
        b.beam(e,p,.097,.079,'petrol','bluecase')
        b.hose([e,e+V((-.017,-.083,0)),p+V((-.073,-.015,0)),p],.016,'hose')
        b.rod(e+V((.041,.031,0)),p+V((.04,.026,0)),.023,'brass',5)
        c.pin(p,Z*s,.056,.129,'iron',6,'king')
        c.rod(p+X*.021,p+X*.093,.056,'pipe',6,False,False)
        if i==0:
            u=M('Rotor0',p+X*.081,c)
            u.rod(p+X*.081,p+X*.203,.043,'perfo',8,'hub',False)
            c.cub((p.x+.094,p.y+.063,z),(.069,.033,.077),'honey',front='work')
        else:
            c.cub((p.x+.103,p.y,z),(.062,.104,.093),'honey',side='alloy')
            for sign,name in [(1,'Upper1'),(-1,'Lower1')]:
                f=p+V((.11,.044*sign,0))
                u=M(name,f,c)
                u.pin(f,Z,.026,.104,'metal',6,'king')
                u.plate([(f.x+x,f.y+q*sign) for x,q in [(0,.019),(.047,.035),(.121,.027),
                         (.127,-.007),(.112,-.023),(.096,.006),(.054,.009),(.012,-.012)]],
                        z-.033,z+.033,'satin',['iron','honey','metal','iron','rubber','rib','iron','metal'])


def shell(ob,levels,inks,bottom=None,top=None,count=2):
    """Return the outer rim down the cavity walls to the insulated floor.
    Horizontal rings can taper and step back independently at the lip.
    """
    def ring(row):
        x,y,l,w,r=row
        out=[]
        for i,(a,b) in enumerate([(1,-1),(1,1),(-1,1),(-1,-1)]):
            for j in range(count+1):
                t=(i-1+j/count)*pi*.5
                out.append(V((x+a*(l*.5-r)+r*cos(t),y,b*(w*.5-r)+r*sin(t))))
        return out
    rings=[ring(row) for row in levels]
    if bottom:ob.face(rings[0],bottom,-Y)
    if top:ob.face(rings[-1],top,Y)
    for ink,r,s in zip(inks,rings,rings[1:]):
        perimeter=[0]
        for a,b in zip(r,r[1:]+r[:1]):
            perimeter.append(perimeter[-1]+(a-b).length)
        for j,p in enumerate(r):
            n=(j+1)%len(r)
            material=ink
            u=perimeter[j]/perimeter[-1]
            w=perimeter[j+1]/perimeter[-1]
            coords=[(u,1),(u,0),(w,0),(w,1)]
            if isinstance(ink,tuple):
                material=ink[0]
                if j%(count+1)==count:
                    material=ink[1+j//(count+1)]
                    coords=None
            ob.face([p,s[j],s[n],r[n]],material,None,coords)


def pennant(f,distant=False):
    if distant:
        f.rod((-.327,.465,-.207),(-.369,1.084,-.251),.012,'iron',4)
        f.plate([(-.36,.941),(-.36,1.06),(-.507,1.02),(-.498,.966)],
                -.259,-.255,'honey','scarlet')
        return
    f.rod((-.327,.465,-.207),(-.328,.559,-.254),.013,'bellows',5)
    f.rod((-.328,.549,-.249),(-.341,.87,-.259),.006,'satin',5)
    f.rod((-.341,.846,-.259),(-.372,1.091,-.263),.005,'iron',5)
    f.rod((-.367,1.055,-.262),(-.372,1.099,-.263),.013,'bulb',6,'work')
    ribbon=[(-.356,1.045,.934,-.261),(-.407,1.038,.942,-.247),
            (-.453,1.029,.946,-.265),(-.503,1.022,.958,-.239)]
    def along(q,c):
        return V((q[0],q[1]+(q[2]-q[1])*c,q[3]))
    for a,b in zip(ribbon,ribbon[1:]):
        for v,u,k in [(0,.24,'safety'),(.24,.38,'bone'),(.38,.93,'scarlet'),(.93,1,'honey')]:
            p=[along(a,v),along(b,v),along(b,u),along(a,u)]
            f.face(p,k,Z)
            f.face([q-Z*.001 for q in p],k,-Z)


def delivery():
    family('D')
    m=M('Hull')
    shell(m,[(0,.057,.569,.307,.08),(0,.118,.672,.361,.084),
             (0,.197,.712,.385,.073),(0,.254,.738,.411,.065)],
          ['soot','iron','rubber'],'soot',count=1)
    for i,s in enumerate(sides):
        z=s*.244
        m.plate([(-.373,.149),(-.347,.222),(-.3,.249),(.302,.249),(.351,.212),
                 (.364,.158),(.341,.147),(.307,.193),(-.29,.196),(-.343,.141)],
                s*.172,s*.284,'metal',['soot','alloy','oat','alloy','soot']+['iron']*5,False)
        for x in (-.127,.127):
            m.plate([(x-.055,.211),(x+.054,.211),(x+.024,.098),(x-.024,.098)],
                    s*.17,s*.269,'iron','metal',False)
        for j,x in enumerate([-.254,0,.254]):
            p=V((x,.092,z))
            m.rod((x,.092,.143*s),(x,.092,.23*s),.027,'metal',5,False,False)
            w=M('Roll'+str(i)+str(j),p)
            w.pin(p,s*Z,.092,.068,'tire',12,'wheel')
            w.rod(p+s*Z*.033,p+s*Z*.041,.043,'alloy',10,'bone',False)
            w.rod(p+s*Z*.041,p+s*Z*.042,.021,'metal',8,'king',False)
        m.cub((.302,.204,s*.281),(.041,.012,.006),'bulb')
        m.cub((-.305,.204,s*.281),(.047,.012,.006),'stop')
    # The well stays empty. The order sits on the 277 mm insulated floor.
    shell(m,[(-.004,.222,.691,.456,.082),(-.004,.252,.723,.482,.082),
             (-.004,.306,.743,.499,.086),(-.004,.321,.741,.492,.085),
             (-.004,.455,.701,.461,.069),(-.004,.515,.685,.447,.071),
             (-.004,.547,.666,.433,.071),(-.004,.568,.651,.427,.066),
             (-.009,.568,.553,.406,.021),(-.009,.516,.55,.404,.021),
             (-.009,.277,.546,.404,.022)],
          ['rubber','iron','petrol','bone','soot','petrol','iron','oat','alloy','oat'],
          'metal','iron')
    m.cub((.356,.399,0),(.044,.059,.22),'soot',front='smoke')
    m.cub((.378,.399,0),(.008,.006,.063),'go')
    for s in sides:
        m.rod((.337,.483,.109*s),(.362,.483,.109*s),.024,'metal',8,'smoke',False)
        m.rod((.36,.483,.109*s),(.365,.483,.109*s),.01,'soot',6,'blues',False)
        m.cub((.356,.453,.109*s),(.012,.008,.047),'work')
        m.cub((.371,.269,.113*s),(.031,.029,.107),'soot',front='work')
        m.cub((-.369,.274,.118*s),(.019,.034,.114),'iron',back='stop')
        m.cub((.011,.482,.227*s),(.266,.01,.007),'metal',side='go')
        m.hose([(-.166,.33,.236*s),(-.105,.426,.238*s),(.105,.426,.238*s),(.166,.341,.236*s)],.009,'petrol')
        m.cub((-.154,.48,.229*s),(.034,.028,.01),'iron',side='glint')
        m.rod((.299,.478,.193*s),(.321,.478,.222*s),.018,'rubber',8,'smoke',False)
        m.cub((.198,.379,.241*s),(.067,.056,.014),'oat',side='access')
    m.cub((.343,.533,.021),(.058,.028,.084),'soot',front='glint',top='honey')
    m.cub((-.35,.405,.012),(.036,.071,.167),'petrol',back='clutch')
    m.pin((-.325,.571,0),Z,.013,.34,'satin',8,'hub')
    for t in sides:
        m.cub((-.323,.544,.137*t),(.041,.061,.056),'metal')
        m.pin((-.325,.571,.134*t),Z,.021,.054,'rubber',8,'hub')
    l=M('Lid',(-.325,.571,0))
    l.pin((-.325,.571,0),Z,.021,.201,'petrol',8,'hub')
    shell(l,[(-.005,.571,.625,.418,.059),(-.005,.582,.641,.428,.058),
             (-.005,.605,.624,.411,.064),(-.005,.618,.559,.355,.059)],
          ['rubber','oat','bone'],'oat','bone')
    l.case((.287,.601,0),(.065,.035,.131),'petrol',.01,front='honey',top='iron')
    l.cub((.288,.616,0),(.021,.011,.079),'satin',top='honey')
    l.cub((-.004,.574,0),(.507,.01,.362),'iron')
    l.cub((-.011,.569,0),(.447,.002,.309),'oat')
    m.rod((-.317,.406,-.165),(-.327,.465,-.215),.019,'iron',6)
    m.pin((-.327,.454,-.21),Y,.021,.066,'metal',6,'hub')
    pennant(M('Flag',(-.327,.465,-.207)))
    f=M('far')
    shell(f,[(0,.089,.68,.354,.064),(0,.255,.741,.473,.079),
             (0,.534,.684,.451,.065),(0,.618,.61,.378,.059)],
          ['iron',('bone','order','locker','clutch','locker'),'bone'],'soot','bone',count=1)
    for s in sides:
        f.cub((0,.205,s*.236),(.716,.047,.094),'metal')
        for x in [-.254,0,.254]:
            f.rod((x,.092,.203*s),(x,.092,.279*s),.092,'rubber',6,'wheel',False)
    pennant(f,True)
    return build()


def case_cart():
    """Standalone near and distant instances share the live tow pin as
    their origin. The new bed clears the roller crown by 3 mm.
    """
    family('Cart')
    # A direct root mesh keeps both versions instanceable. No nested axle.
    m=part('Cart')
    m.cub((-.928,.014,0),(1.312,.163,2*.588*.767),'metal',side='clutch')
    m.cub((-.928,.11525,0),(1.312,.0325,1.11),'iron',top='perfo')
    m.loft([(-.8915,.1315,0,1.179,.893,.026),(-.8915,.197,0,1.179,.966,.036),
            (-.8915,.713,0,1.179,.966,.036),(-.8915,.816,0,1.179,.745,.039)],
           ['oat','bone','bone'],side=[None,'crate',None],front=[None,'crate',None],
           back=[None,'crate',None],base=False,top='crate')
    for x in (-1.242,-.564):
        m.cub((x,.482,0),(.079,.701,1.019),'iron',side='metal',top='metal',base=False)
        for t in sides:
            m.cub((x,.445,t*.512),(.064,.178,.024),'metal',side='honey',top='satin')
    for t in sides:
        m.cub((-1.566,.137,t*.463),(.034,.066,.123),'metal',back='stop')
    f=M('far')
    f.cub((-.928,.042,0),(1.312,.176,.91),'iron')
    f.cub((-.8915,.474,0),(1.179,.687,.973),'crate')
    for x in (-1.285,-.482):
        for t in sides:
            f.rod((x,-.055,t*.451),(x,-.055,t*.588),.151,'rubber',6,'wheel',False)
    return build()


def lineup():
    # Only the linked display instances are keyed. Game pivots remain neutral.
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    preview=bpy.data.collections.new('00 • Working studies')
    scene.collection.children.link(preview)
    scene.frame_start,scene.frame_end,scene.render.fps=1,121,24
    for frame,label in [(1,'Stow'),(43,'Locate'),(71,'Handle'),(121,'Stow')]:
        scene.timeline_markers.new(label,frame=frame)

    def instance(src,parent=None):
        ob=src.copy()
        ob.name='Study '+src.name
        preview.objects.link(ob)
        ob.parent=parent
        for child in src.children:
            if not child.name.startswith('Study '):
                instance(child,ob)
        return ob

    for i,k in enumerate('ABCD'):
        ob=instance(bpy.data.objects[k])
        ob.location=point(((i-1.5)*2.08+.65,0,(i-1.5)*.53))
    # The display copy of the cart hangs from the first tractor only.
    cart=instance(bpy.data.objects['Cart'],preview.objects['Study A-Hitch'])
    cart.location=(0,0,0)
    for x in (-.482,-1.285):
        for side in sides:
            wheel=bpy.data.objects['D-Roll00'].copy()
            wheel.name='Study • cart tyre'
            preview.objects.link(wheel)
            wheel.parent=cart
            w=.588*(1-.767)/.076
            wheel.location=point((x,-.055,side*(.588-.042*w)))
            wheel.scale=(.151/.092,w,.151/.092)
            if side>0:wheel.rotation_euler.z=pi

    def key(name,axis,amount):
        ob=preview.objects['Study '+name]
        prop,j=('location',2) if axis=='lift' else ('rotation_euler',2 if axis=='yaw' else 1)
        factor=-1 if axis=='pitch' else 1
        channel=getattr(ob,prop)
        start=channel[j]
        for frame,t in ((1,0),(43,.84),(71,1),(103,.035),(121,0)):
            channel[j]=start+amount*t*factor
            ob.keyframe_insert(data_path=prop,index=j,frame=frame)

    for k,h in zip('ABC',[.092,.22,.11]):
        key(k+'-Mast','lift',h)
        key(k+'-Scan','yaw',-.61)
        key(k+'-Tilt','pitch',.134)
    for n,v in [('A-Aerial',.71),('B-Winch',-.87),('C-Shoulder1',.235),
                ('C-Elbow1',.518),('C-Upper1',.18),('C-Lower1',-.18),
                ('D-Lid',1.81),('D-Flag',.116)]:
        key(n,'pitch',v)
    scene.frame_set(56)
    for ob in bpy.data.collections['01 • Game parts'].objects:
        ob.hide_set(True)
        ob.hide_render=True
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                view=area.spaces.active
                view.shading.color_type='TEXTURE'
                view.overlay.show_overlays=False
                view.region_3d.view_location=(0,0,.61)
                view.region_3d.view_distance=6
                view.region_3d.view_rotation=V((-3,6,-2.37)).to_track_quat('-Z','Y')


def export():
    bpy.ops.object.select_all(action='DESELECT')
    collection=bpy.data.collections['01 • Game parts']
    for ob in collection.objects:
        ob.hide_set(False)
        ob.hide_render=False
        ob.select_set(True)
    assert len(bpy.context.selected_objects)==len(collection.objects)
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',use_selection=True,
        export_materials='EXPORT',export_image_format='AUTO',export_yup=True,
        export_cameras=False,export_lights=False,export_animations=False)


def generate(folder):
    start(folder)
    for model in [tractor,crawler,salvage,delivery]:
        counts=model()
        assert sum(counts.values())-counts['far']<=2000 and counts['far']<=220
    assert sum(case_cart().values())<360
    lineup()
    bpy.ops.wm.save_as_mainfile(filepath=str(source),compress=True)


if __name__=='__main__':
    if sys.argv[1]=='--export':
        bpy.ops.wm.open_mainfile(filepath=str(source))
    else:
        generate(sys.argv[1])
    export()
