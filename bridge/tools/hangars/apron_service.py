"""Line maintenance kit. All parts share the handling fleet's 2K PBR sheet.
Game space is Y up, metres. Tools pivot at the centre of the gripping palm.
The named objects are also editable in ships/apron-jacks.blend.
"""
from math import hypot
from road_fleet import Model, side, roof

def service_kit(lathe):
    pair=(-1,1)
    def beam(name,w,y,h,d,panel='bar'):
        m=Model(name)
        m.box(0,y,0,w,h,d,'steel',facing=panel,top='track')
        m.finish(12)

    m=Model('SurveyCamera')
    m.hull([(-.149,.064,-.058,.067),(-.132,.079,-.072,.076),
            (.116,.079,-.072,.076),(.148,.062,-.064,.062)],
            side('control',-.149,.148,-.072,.076),roof('bar',-.149,.148,.079),
            'black','drive',(.014,.015))
    for s in pair:
        for i in pair:
            m.box(s*.158,i*.062,0,.062,.022,.034,'silver')
        lathe(m,1,(s*.18,0,0),[(-.069,.017),(.069,.017)],'rubber','steel',8)
    lathe(m,2,(0,0,0),[(.073,.062),(.102,.068),(.13,.062),(.133,.049),(.15,.047)],
          ['steel','drum','amber','black'],'blue',12)
    lathe(m,2,(0,0,0),[(.15,.034),(.153,.031)],'steel','emitter',12)
    m.box(.057,.091,.005,.03,.06,.05,'steel')
    m.box(.057,.124,.009,.133,.062,.053,'ivory',facing='emitter',top='bar')
    m.box(-.092,.086,-.012,.044,.032,.038,'rubber',facing='beacon')
    m.finish(395)

    m=Model('Ratchet')
    lathe(m,1,(0,0,0),[(-.103,.017),(-.088,.021),(.062,.019),(.074,.013),(.162,.012)],
          ['silver','rubber','amber','silver'],'black',8)
    lathe(m,2,(0,.164,0),[(-.019,.029),(.027,.029),(.031,.019),(.072,.014),(.083,.023),(.114,.023)],
          ['silver','steel','brass','steel','silver'],'hub',10)
    m.finish(206)

    m=Model('Spanner')
    lathe(m,1,(0,0,0),[(-.101,.015),(.079,.015)],'rubber','black',8)
    m.box(0,-.093,-.015,.059,.034,.086,'steel',facing='drive',top='black')
    lathe(m,2,(0,.086,0),[(-.073,.033),(-.056,.042),(.021,.042),(.046,.031),(.066,.024)],
          ['rubber','amber','amber','steel'],'drive',10)
    m.box(0,.059,.025,.017,.018,.026,'red')
    m.finish(158)
    m=Model('Chuck')
    lathe(m,2,(0,0,0),[(.063,.02),(.086,.018),(.099,.011),(.142,.009)],
          ['steel','silver','brass'],'steel',8)
    m.finish(66)

    # Two actual holsters, kept open so the tools can lift out vertically.
    m=Model('Stand')
    m.box(0,.435,0,.047,.84,.069,'steel',facing='piston')
    m.box(0,.052,0,.137,.104,.162,'black',facing='bar')
    m.box(0,.866,0,.083,.057,.098,'amber',facing='case',top='black')
    m.finish(36)

    # A two-stage lift. Pivots span 2.98 m on both tiers. The outside
    # rollers run in slotted rails. Stairs fold in half during ascent.
    m=Model('Scaffold')
    m.hull([(-1.91,.845,.14,.30),(-1.77,1.037,.117,.303),
            (1.77,1.037,.117,.303),(1.91,.835,.14,.30)],
            side('guard',-1.91,1.91,.12,.32),roof('control',-1.91,1.91,1.037),
            'case','drive',(.032,.038))
    for s in pair:
        m.box(0,.323,s*.827,3.35,.053,.24,'steel',facing='bar',top='piston')
        for t in pair:
            m.box(1.63*t,.225,s*1.065,.34,.074,.121,'black',facing='beacon')
    m.finish(186)
    m=Model('Strut')
    m.box(0,0,0,3.067,.093,.086,'black',facing='bar',top='amber')
    for x in [-1.49,0,1.49]:
        lathe(m,2,(x,0,0),[(-.055,.057),(.055,.057)],'amber','hub',8)
    m.finish(108)
    m=Model('Basket')
    m.box(0,-.055,0,3.92,.11,2.34,'steel',facing='guard',top='track',front='bar')
    for x in [-1.926,1.926]:
        for z in [-1.131,1.13]:
            m.box(x,.548,z,.055,1.096,.055,'amber',facing='strap')
        m.box(x,.54,.73,.049,1.08,.052,'steel')
        for y in [.44,1.06]:
            m.box(x,y,.93,.056,.043,.43,'amber')
            if x>0:
                m.box(x,y,-.2,.055,.052,1.9,'amber')
    for y in [.063,.477]:
        m.box(0,y,-1.131,3.89,.094 if y<.1 else .045,.052,'steel',facing='guard' if y<.1 else 'amber')
    for s in pair:
        m.box(s*1.277,.94,-1.131,1.33,.045,.052,'steel',facing='amber')
        m.box(s*1.434,.52,1.13,1.01,.042,.057,'amber')
        m.box(s*1.434,1.06,1.13,1.01,.042,.057,'amber')
        m.box(s*.962,.546,1.13,.051,1.093,.055,'steel')
    # Outboard console. A fixed left hand rail and a spring-return
    # raise/lower lever stay in the basket's frame at every elevation.
    m.box(1.695,.593,.035,.36,.72,.64,'steel',facing='drive',front='control',top='case')
    m.box(1.691,.178,.035,.28,.332,.49,'black',front='piston')
    m.box(1.608,1.082,.035,.17,.303,.672,'black',front='control',facing='strap')
    m.box(1.518,1.201,.026,.036,.051,.327,'steel',front='emitter')
    m.box(1.428,.899,.212,.24,.102,.186,'black',top='case')
    m.box(1.4,1.07,-.167,.028,.286,.028,'amber')
    for y in [.937,1.201]:
        m.box(1.467,y,-.167,.134,.024,.032,'steel')
    # Open pocket for the hand extinguisher. The bottle lifts clear
    # of the two lips before the operator swings the nozzle around.
    m.box(1.082,.292,.596,.075,.584,.082,'steel',facing='piston')
    m.box(1.082,.59,.596,.258,.035,.195,'steel',top='track')
    for x in [.962,1.202]:
        m.box(x,.641,.596,.016,.091,.198,'amber')
    m.finish(475)
    m=Model('FoamBottle')
    # Origin is the trigger grip. The nozzle and the foregrip are rigid.
    lathe(m,1,(.143,0,.042),[(-.443,.076),(-.411,.092),(-.139,.092),(-.092,.062),(-.074,.035),(.049,.035)],
          ['rubber','red','red','silver','steel'],'steel',10)
    m.box(.143,-.235,-.048,.072,.121,.01,'ivory',facing='case')
    lathe(m,1,(0,0,0),[(-.081,.019),(.076,.019)],'rubber','brass',8)
    m.box(.071,.071,.028,.176,.046,.101,'steel',top='red')
    m.box(.041,.022,.044,.026,.072,.015,'red')
    lathe(m,2,(.143,.063,0),[(.031,.028),(.135,.026),(.147,.041),(.257,.051)],
          ['steel','amber','rubber'],'black',8)
    lathe(m,1,(.143,0,.122),[(-.073,.021),(.06,.021)],'rubber','steel',8)
    m.finish(288)
    m=Model('LiftLever')
    lathe(m,1,(0,0,0),[(0,.025),(.096,.016),(.105,.032),(.231,.032),(.24,.028)],
          ['piston','amber','black','amber'],'brass',8)
    m.finish(85)
    # The moving portion of the aft rail nests in the fixed lower bar.
    m=Model('CargoGate')
    m.box(0,0,0,1.222,.045,.052,'steel',facing='amber')
    for s in pair:
        m.box(s*.592,-.213,0,.039,.428,.039,'steel',facing='piston')
    m.finish(36)
    m=Model('Gangway')
    l=hypot(2.45,.68)/2
    m.box(-l*.5,-.019,0,l,.038,1.805,'steel',front='black',facing='bar',top='track')
    for s in pair:
        m.box(-l*.5,.011,s*.866,l,.073,.048,'amber',facing='strap')
    m.finish(36)

    # The top rail lifts the outer fascia, exposing the manifold. Front
    # faces point towards -Z in the aircraft work frame.
    m=Model('Bay')
    m.hull([(-.849,.106,.64,1.51),(-.736,.116,.555,1.63),
            (.736,.116,.555,1.63),(.849,.106,.64,1.51)],
            side('drive',-.849,.849,.555,1.63),roof('bar',-.849,.849,.116),
            'steel','steel',(.042,.064))
    m.box(0,1.105,-.114,1.141,.797,.042,'shadow',facing='control')
    for s in pair:
        m.box(.629*s,1.395,-.215,.082,1.554,.236,'black',facing='piston')
        m.box(.72*s,1.118,-.123,.082,.744,.102,'steel',facing='strap')
        lathe(m,1,(.414*s,0,-.224),[(.722,.047),(.775,.062),(.83,.041),(1.393,.041),(1.433,.062),(1.501,.058)],
              ['steel','brass','piston','steel','black'],'steel',8)
        m.box(0,1.105+s*.32,-.174,.997,.087,.091,'steel',facing='bar')
    # A separate, fixed handhold below the sliding panel's track.
    for side_ in pair:
        m.box(.312,1.18+.129*side_,-.245,.034,.029,.151,'steel')
    m.box(.312,1.18,-.318,.026,.266,.026,'ivory')
    m.finish(504)
    m=Model('Fascia')
    m.hull([(-.571,.04,-.37,.37),(-.504,.045,-.44,.44),
            (.504,.045,-.44,.44),(.571,.04,-.37,.37)],
            side('case',-.571,.571,-.44,.44),roof('steel',-.571,.571,.045),
            'steel','steel',(.012,.028))
    for s in pair:
        m.box(s*.551,0,0,.092,.39,.12,'steel',facing='strap')
    m.finish(113)
    m=Model('Pump')
    # Removable cartridge with copper collars and two carry pads.
    m.box(0,-.012,.049,.493,.176,.083,'steel',facing='drive',top='bar')
    lathe(m,0,(0,0,-.022),[(-.252,.055),(-.221,.065),(-.195,.065),(-.187,.078),
          (.187,.078),(.195,.065),(.221,.065),(.252,.055)],
          ['silver','brass','black','drum','black','brass','silver'],'hub',10)
    for s in pair:
        m.box(.179*s,-.094,0,.099,.028,.196,'steel',facing='amber')
        m.box(.124*s,.002,-.026,.032,.181,.174,'amber',facing='silver')
    m.box(0,.012,-.104,.156,.054,.02,'black',facing='control')
    m.finish(237)

    # Twin duct utility runner with a telescoping centre slide. No
    # character rig, and its fork tines clear both sets of fingers.
    m=Model('Porter')
    m.hull([(-.387,.32,-.16,.173),(-.302,.428,-.203,.214),
            (.315,.428,-.203,.214),(.387,.32,-.16,.173)],
            side('guard',-.387,.387,-.21,.21),roof('control',-.387,.387,.428),
            'case','case',(.063,.079))
    for s in pair:
        m.box(.409*s,0,0,.24,.085,.291,'steel')
        lathe(m,1,(s*.584,0,.014),[(-.112,.163),(-.095,.215),(.061,.215),(.112,.178)],
              ['steel','amber','ivory'],'hub',12)
        m.box(.218*s,.138,.41,.16,.04,.057,'black',facing='emitter')
    m.box(0,-.099,.468,.25,.178,.41,'steel',facing='drive',top='piston')
    m.box(-.241,.276,-.22,.029,.238,.031,'steel')
    m.box(-.241,.408,-.22,.054,.067,.054,'red',facing='beacon')
    m.finish(362)
    beam('Slide',.161,-.158,.077,.673,'steel')
    m=Model('Forks')
    m.box(0,-.135,-.214,.211,.052,.07,'amber')
    for s in pair:
        m.box(s*.059,-.13,-.061,.034,.044,.329,'silver')
    m.finish(36)

    m=Model('Exchange')
    m.hull([(-2.22,.85,.147,2.76),(-2.028,1.012,.093,2.92),
            (2.028,1.012,.093,2.92),(2.22,.85,.147,2.76)],
            side('control',-2.22,2.22,0,2.92),roof('saddle',-2.22,2.22,1.012),
            'case','case',(.099,.149))
    for s in pair:
        m.box(1.52*s,1.45,1.155,1.124,2.619,.442,'steel',facing='access',top='guard')
        m.box(1.866*s,.162,0,.38,.324,2.144,'black',facing='bar')
        m.box(.886*s,1.49,1.263,.157,2.535,.60,'steel',facing='strap')
    m.box(0,.777,1.265,1.77,1.17,.589,'black',facing='drive',top='track')
    m.box(0,2.577,1.237,1.77,.504,.61,'steel',facing='guard')
    m.box(0,2.266,1.508,1.503,.069,.126,'black',facing='emitter')
    m.finish(218)
    m=Model('Hatch')
    m.box(0,.0,0,1.672,.871,.053,'steel',facing='track')
    m.box(0,-.388,.049,1.645,.084,.049,'amber',facing='guard')
    m.finish(24)
    # Fork clearance down the middle of the shelf. No solid wall
    # through the courier's tines during a handover.
    m=Model('Shelf')
    m.box(0,-.184,-.171,.797,.047,.45,'steel',facing='bar',top='track')
    for s in pair:
        m.box(s*.174,-.137,0,.087,.059,.475,'steel',facing='bar',top='amber')
    m.finish(36)
