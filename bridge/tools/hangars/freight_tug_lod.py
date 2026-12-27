"""Two-mesh distance edition of the shunter. Called from freight_tug.py."""
import math
from mathutils import Matrix


def build(Skin):
    group='05 • Distance'
    body=Skin('Tug',(0,0,0),group)
    # Fold the cab, running gear, tow bar and pallet into a single instance.
    body.loft(1,(0,0,1.354),[
        (.151,.377,.241,.075,'ink'),(.332,.541,.342,.102,'teal'),
        (.587,.527,.371,.116,'teal'),(.747,.364,.359,.138,'body')],2)
    body.box('ink',0,.4,1.898,.597,.211,.081)
    body.patch('lamp',2,(0,.428,1.944),.446,.052,.011,n=1)
    body.axle('chrome2',(0,.721,1.36),(0,.95,1.36),.148,.116,n=8)
    body.axle('tire',(-.081,.137,1.731),(.081,.137,1.731),.137,n=8)
    for s in (-1,1):
        body.tube(0,(.441*s,.322,1.257),[
            (-.128,.274,'tire'),(-.095,.322,'tread'),(.095,.322,'tire'),(.129,.274,'tire')],12)
        body.patch('rim',0,(.575*s,.322,1.257),.487,.487,.242,s<0,3)
        def arc(t,x,r):
            return (s*x,.322+r*math.cos(t),1.257+r*math.sin(t))
        for j in range(6):
            a=-1.17+.407*j
            b=a+.407
            body.panel('cream',[arc(a,.293,.38),arc(b,.293,.38),arc(b,.604,.38),arc(a,.604,.38)],
                       (0,math.cos(a),math.sin(a)))
            body.panel('alloy',[arc(a,.604,.38),arc(b,.604,.38),arc(b,.604,.327),arc(a,.604,.327)],(s,0,0))
    first=len(body.vertices)
    z=1.36
    body.loft(2,(0,1.103,z),[
        (-.264,.327,.199,.106,'cream'),(-.136,.421,.245,.117,'white'),
        (.123,.413,.229,.117,'cream'),(.184,.376,.197,.111,'ink'),
        (.278,.351,.16,.111,'black')],2)
    body.patch('screen',2,(0,1.111,z+.281),.661,.309,.098,n=2)
    for s in (-1,1):
        body.axle('teal',(s*.376,1.1,z-.076),(s*.472,1.1,z-.076),.158,.111,n=8)
        body.axle('amber',(s*.47,1.1,z-.076),(s*.484,1.1,z-.076),.052,n=6)
    body.axle('steel',(-.191,1.293,z-.118),(-.308,1.617,z-.162),.026,n=5)
    body.axle('warning',(-.308,1.57,z-.162),(-.308,1.651,z-.162),.057,n=6)
    end=len(body.vertices)
    body.box('graphite',0,.49,.495,.239,.143,.919)
    body.box('amber',0,.562,.495,.131,.022,.593)
    body.loft(1,(0,0,-.921),[
        (.253,.923,.534,.118,'ink'),(.346,1.032,.697,.139,'teal'),
        (.483,1.043,.705,.136,'teal'),(.538,.986,.688,.126,'blue')],1)
    body.patch('transport',1,(0,.649,-1.228),1.345,1.268,.019,n=1)
    body.box('blue',0,.578,-1.228,1.348,.133,1.287,.018)
    body.patch('body',1,(0,.542,-.239),1.202,.481,.066,n=1)
    for s in (-1,1):
        body.patch('cell',0,(s*.707,.409,-1.036),.859,.137,.014,s<0,1)
        body.box('red',s*.429,.442,-1.956,.256,.048,.03)
        for pad in (-.194,-1.754):
            body.tube(1,(s*.532,0,pad),[
                (.185,.086,'mint'),(.241,.131,'seal'),(.317,.204,'cream'),(.414,.164,'graphite')],7)
    obj=body.finish()
    pivot=Matrix.Translation((0,-1.36,1.103))
    rotation=pivot@Matrix.Rotation(-.587,4,'Z')@pivot.inverted()
    for v in list(obj.data.vertices)[first:end]:v.co=rotation@v.co
    obj.data.update()
    # The battery remains a separate instance. Its pivot is the centre of
    # the contact plane, identical to the high-resolution transfer rig.
    box=Skin('FarBattery',(0,.649,-1.228),group)
    z=-1.228
    box.loft(1,(0,.649,z),[
        (0,.418,.487,.041,'blue'),(.069,.452,.558,.047,'amber'),
        (.567,.452,.558,.047,'amber'),(.635,.421,.505,.051,'steel')],1)
    box.patch('lid',1,(0,1.293,z),.653,.778,.03,n=1)
    for s in (-1,1):
        box.loft(0,(.387*s,.989,z),[(-.046,.34,.484,.044,'ink'),(.046,.34,.484,.044,'ink')],1)
        box.patch('bolt',0,(.5635*s,.988,z),.473,.363,.041,s<0,1)
        box.patch('panel',2,(0,.989,z+.457*s),.621,.37,.026,s<0,1)
    box.finish()
