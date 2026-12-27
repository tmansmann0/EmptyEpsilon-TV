"""Emergency tenders and low-sill treatment launch. Shared repair atlas.
The ambulance origin is at the tail on the ground. +Z points to the nose.
"""
from road_fleet import Model, side, roof


def dispatch_kit(lathe):
    pair=(-1,1)
    m=Model('Tender')
    # Fixed lift eyes under an armoured bridge. Two counter-rotating
    # fans carry the coils. Guide lights and surface detail use the atlas.
    m.hull([(-1.62,.41,-.144,.272),(-.74,.586,-.196,.312),
            (-.521,1.029,-.324,.44),(.521,1.029,-.324,.44),
            (.74,.586,-.196,.312),(1.62,.41,-.144,.272)],
            side('guard',-1.62,1.62,-.324,.44),roof('drive',-1.62,1.62,1.03),
            'bar','steel',(.062,.137))
    m.box(0,.045,.992,.871,.263,.106,'black',facing='control',top='steel')
    m.box(0,.183,-1.031,.612,.159,.073,'black',facing='emitter')
    m.box(0,.466,0,.651,.124,1.213,'steel',top='piston',facing='amber')
    for s in pair:
        lathe(m,1,(s*1.52,0,0),[(-.348,.432),(-.288,.543),(.209,.543),(.365,.483),(.38,.377)],
              ['brass','ivory','amber','rubber'],'hub',12)
        lathe(m,1,(s*1.52,0,0),[(-.399,.292),(-.348,.316)],'steel','blue',10)
        m.box(s*.497,-.124,.83,.143,.186,.294,'amber',facing='emitter')
        m.box(s*.512,.293,-.665,.126,.404,.547,'steel',facing='strap',top='amber')
    m.finish(562)
    m=Model('Medic')
    # Structural stretcher bed. Height is shared with incident-transfer.
    m.box(0,.111,3.287,2.749,.138,4.274,'steel',top='track')
    for x in (-1.392,1.392):
        m.box(x,1.418,2.753,.139,2.583,5.398,'ivory',front='case',top='bar')
    for i,j,surface in [(.035,.18,'track'),(0,.145,'steel')]:
        a=(-1.356,i,0);b=(1.356,i,0);c=(1.356,j,1.15);d=(-1.356,j,1.15)
        m.quad(a,b,c,d,surface,(0,1 if i else -1,0))
    for s in pair:
        x=s*1.355
        m.quad((x,0,0),(x,.035,0),(x,.18,1.15),(x,.145,1.15),'amber',(s,0,0))
        m.box(s*1.343,1.413,.208,.139,2.782,.417,'steel',facing='strap')
        m.box(s*1.344,1.428,-.021,.09,1.183,.075,'amber',facing='emitter')
        m.box(s*1.239,1.739,3.362,.183,.487,3.83,'steel',front='control',facing='case')
        m.box(s*1.281,.637,3.431,.075,.823,3.692,'blue',front='case')
        m.box(s*1.562,1.778,2.734,.276,1.249,4.97,'steel',front='drive')
        m.box(s*1.703,1.726,2.734,.041,.393,5.122,'red',front='amber')
        m.box(s*1.734,1.735,2.828,.059,1.197,1.418,'ivory',front='ivory')
        m.box(s*1.774,1.74,2.828,.035,.859,.226,'red',front='blue')
        m.box(s*1.777,1.74,2.828,.035,.231,.859,'red',front='blue')
        for z in [1.04,4.964]:
            m.box(s*1.515,.726,z,.583,.514,1.287,'steel',front='drive',facing='amber')
            lathe(m,1,(s*1.799,0,z),[(.152,.418),(.207,.499),(.879,.499),(1.066,.45)],
                  ['black','ivory','steel'],'hub',10)
            lathe(m,1,(s*1.799,0,z),[(.081,.348),(.153,.435)],'brass','blue',10)
        m.box(s*1.327,2.699,.48,.254,.407,.768,'black',facing='beacon')
        m.box(s*1.102,2.499,2.853,.242,.118,4.893,'ivory',top='emitter',facing='bar')
    m.box(0,2.753,2.691,2.885,.274,5.463,'steel',top='guard')
    m.box(0,2.724,.01,2.53,.295,.165,'black',facing='control')
    m.box(0,2.924,3.936,2.226,.129,2.371,'ivory',top='case')
    m.box(0,1.411,5.411,2.841,2.664,.132,'steel',facing='drive')
    start=len(m.points)
    m.hull([(-1.49,.548,.343,2.126),(-1.201,.9,.154,2.535),
            (1.201,.9,.154,2.535),(1.49,.548,.343,2.126)],
            side('case',-1.49,1.49,.154,2.535),roof('guard',-1.49,1.49,.9),
            'drive','drive',(.132,.189))
    m.points={(x,y,z+5.977 if i>=start else z):i for (x,y,z),i in m.points.items()}
    m.box(0,1.845,6.838,2.288,.936,.139,'black',facing='shadow')
    m.box(0,1.836,6.918,.074,.953,.042,'steel')
    for s in pair:
        m.box(s*.834,.72,6.904,.503,.214,.042,'black',facing='emitter')
    m.finish(1050)
    m=Model('MedicDoor')
    m.box(0,.5,0,2.604,1,.083,'ivory',facing='track')
    m.box(0,.087,-.044,2.622,.116,.047,'red',facing='guard')
    m.box(0,.631,-.056,1.409,.17,.043,'black',facing='control')
    m.finish(36)

def dispatch_lineup(show):
    show('Medic',-9.8,0,-6.38)
    show('Tender',0,4.82,3.52)
