"""Parked Lagoon. Lower-density lofts from the same pressure stations.
The fixed landing gear and exact boarding slope are part of the one mesh.
"""
from math import pi,sin,cos


def build(q):
    part=q.Part('Distance airframe','FarAirframe',smooth=.759)
    strip,at=q.strip,q.at
    indices=[0,2,4,6,7,9,11,12,14,16,17]
    zs=[-31.22,-30.422,-29.19,-26.77,-24.68,-22.86,-19.34,-15.74,-8.16,-1.84,4.2,13.9,
        18.43,21.29,23.665,25.47]
    for s in (-1,1):
        def panel(x,y,z,w,h,key):
            part.face(key,[(x,y+h,z-w),(x,y+h,z+w),(x,y-h,z+w),(x,y-h,z-w)],out=(s,0,0))
        def surface(z,i,offset=0):
            return q.hull(s,z,i,offset)
        def tex(i):
            return {7:0,9:.134,11:.299,12:.935}[i]
        for a,b in zip(zs,zs[1:]):
            for i,j in zip(indices,indices[1:]):
                if a==-8.16 and i==11 and s==1:continue
                uv=[(a,i),(b,i),(b,j),(a,j)]
                if i<6 and -26.77<=a<-19.34:
                    key='visor'
                    st=[(v/6,(z+26.77)/7.43) for z,v in uv]
                else:
                    key='roof' if i<7 else 'side' if i<12 else 'belly'
                    st=[((z+31.22)/56.69,(v/7 if i<7 else tex(v) if i<12 else (v-12)/5)) for z,v in uv]
                part.face(key,[surface(z,v) for z,v in uv],st,q.normal(s)(a,(i+j)*.5))
        for z,d in [(zs[0],-1),(zs[-1],1)]:
            part.face('carbon',[surface(z,i) for i in indices],out=(0,0,d))
        # The orange sweep sits above the same row of apartment windows.
        for a,b,key in [(6.1,6.97,'rust'),(7.035,7.197,'ink')]:
            strip(part,key,lambda z,i:surface(z,i,.087),zs,[a,b],q.normal(s))
        for i in (0,1.849,3.66,5.704):
            strip(part,'ink',lambda z,k:surface(z,k,.152),zs[3:7],[i,i+.159],q.normal(s))
        panel(s*8.968,9.614,-1.191,14.751,1.046,'gun')
        for j,num in enumerate((3,0,1,3,0,3,0,2,1,3,0,2,3,0,0,1)):
            z=-14.891+j*1.746+(j//4)*.29
            panel(s*9.032,9.621,z,.659,.839,'glass'+str(num))
        for j in range(4):
            panel(s*9.007,8.366,-12.292+j*7.274,3.309,.08,'zinc')
        if s<0:panel(s*8.991,7.831,-.91,14.747,.131,'rust')
        # Tapered fan cheeks and long nacelles. Front and rear annuli are
        # biased inwards to preserve the dark intake and lit exhaust.
        for rear,rows in [
            (False,[(-28.63,5.06,6.185,.43,.519),(-27.466,5.927,6.123,1.367,1.232),
                    (-23.23,7.21,6.087,2.212,2.17),(-20.323,7.713,6.044,2.609,2.407),
                    (-15.764,8.045,6.034,1.785,2.009),(-11.083,7.922,6.52,.926,.896)]),
            (True,[(1.285,13.61,8.03,2.456,2.456),(2.547,13.61,8.03,2.929,3.142),
                   (6.52,13.61,8.071,3.399,3.8),(10.39,13.61,8.074,3.523,4.051),
                   (14.872,13.61,8.073,3.498,4.045),(20.104,13.61,8.044,3.116,3.425),
                   (22.801,13.61,8.03,2.85,2.85)])]:
            def pod(z,a,lift=0):
                _,x,h,w,r=at(rows,z)
                return (s*(x+(w+lift)*sin(a)),h+(r+lift)*cos(a),z)
            def tangent(z,a):
                return (s*sin(a),cos(a),0)
            run=[r[0] for r in rows]
            for side in (-1,1):
                strip(part,'pod',pod,run,[side*pi*i/6 for i in range(7)],tangent)
            if not rear:
                strip(part,'ink',lambda z,a:pod(z,a,.069),run,[1.11,1.57,2.02],tangent)
                strip(part,'rust',lambda z,a:pod(z,a,.094),run,[1.91,2.118],tangent)
                for j in range(4):
                    a=-24.697+j*.838
                    strip(part,'blue' if j else 'white',lambda z,t:pod(z,t,.126),[a,a+.269],[1.25,1.571,1.861],tangent)
                part.disc('white',q.axial(s*5.06,6.185,-28.663,.45,8),(0,0,-1))
            else:
                for a,b in [(1.526,2.359),(20.718,21.655)]:
                    strip(part,'rust',lambda z,t:pod(z,t,.075),[a,b],[i*pi/6 for i in range(-6,7)],tangent)
                strip(part,'carbon',lambda z,t:pod(z,t,.121),run[1:-1],[1.055,1.571,1.752],tangent)
                for j in range(5):
                    a=5.94+j*1.328
                    strip(part,'blue',lambda z,t:pod(z,t,.226),[a,a+.334],[1.19,1.56],tangent)
        for x in (1.046,1.575,2.104):
            part.disc('white',q.axial(x*s,6.658,-31.297,.214,6),(0,0,-1))
        # Axial bells and static scimitar centres.
        x=s*13.61
        for flow,profile in [(-1,[(1.285,2.456,'bone'),(.977,2.291,'carbon'),(1.738,1.892,'ink')]),
                             (1,[(22.801,2.85,'gun'),(24.09,2.552,'bronze'),(25.728,2.434,'gun'),
                                 (26.695,2.379,'blue'),(26.954,2.349,'ink'),(27.74,2.189,'zinc'),(26.776,1.842,'drive')])]:
            last=None
            for z,r,key in profile:
                ring=q.axial(x,8.03,z,r,12)
                if last is not None:
                    a,b=(last,ring) if flow<0 else (ring,last)
                    part.join(previous,a,b)
                previous=key
                last=ring
            part.disc(key,ring,(0,0,flow))
        part.disc('zinc',q.axial(x,8.03,1.326,.646,8),(0,0,-1))
        # Each pressed wing is one warped foil, closed around its wingtip.
        chord=[(7.52,-1.057,22.843,6.032,1.832),(9.62,.906,23.014,6.353,2.343),
               (10.74,2.778,23.361,6.912,2.871),(14.47,9.384,23.714,8.079,2.136),
               (17.572,14.523,23.043,8.287,.687),(19.437,18.343,22.45,9.816,.223)]
        xs=[r[0] for r in chord]
        def foil(x,u,k):
            _,a,b,h,r=at(chord,x)
            return (s*x,h+r*k*at([(0,.031),(.13,.83),(.46,1),(.884,.514),(1,.04)],u)[1],a+(b-a)*u)
        for k in (-1,1):
            strip(part,'shoulder' if k>0 else 'belly',lambda x,u:foil(x,u,k),xs,[0,.13,.46,.884,1],lambda x,u:(0,k,0))
        strip(part,'rust',lambda x,u:foil(x,u,1.061),xs,[.061,.113],lambda x,u:(0,1,0))
        for edge in (0,1):
            strip(part,'gun',lambda x,k:foil(x,edge,k),xs,[-1,1],lambda x,k:(0,0,edge-.5))
        part.box('green' if s>0 else 'red',s*19.436,9.832,20.124,.249,.317,3.689)
        for x,z in [(s*7.891,-19.88),(s*13.61,13.83)]:
            def fan(h,r):
                return [(x+r*cos(j*pi/4),h,z+r*sin(j*pi/4)) for j in range(8)]
            a,b,c=fan(5.89,1.84),fan(3.831,1.842),fan(2.931,1.644)
            part.join('gun',b,a)
            part.join('bronze',c,b)
            part.disc('drive',c,(0,-1,0))
        for x,z in [(4.61*s,-14.74),(5.44*s,13.5)]:
            part.box('rubber',x,.211,z,2.261,.422,3.318)
            part.pipe('zinc',(x,.396,z),(x,2.41,z),.424,.731,6,False)
    # Closed dorsal fin and aft cargo hatch.
    fin=[(11.019,-4.11,25.059,3.21),(14.555,.005,24.528,2.267),(15.877,9.041,24.348,1.315),
         (16.993,12.999,24.412,.977),(20.423,18.221,25.688,.652),(22.533,21.886,25.79,.294)]
    levels=[r[0] for r in fin]
    def blade(y,u,s):
        _,a,b,w=at(fin,y)
        return (s*w*at([(0,.187),(.231,1),(.727,.736),(1,.227)],u)[1],y,a+(b-a)*u)
    for s in (-1,1):
        strip(part,'fin',lambda y,u:blade(y,u,s),levels,[0,.231,.727,1],lambda y,u:(s,0,0))
        strip(part,'rust',lambda y,u:blade(y,u,s*1.126),[20.766,21.798],[0,.231,.727,1],lambda y,u:(s,0,0))
        part.box('red',s*5.146,8.244,25.511,.39,1.516,.227)
    for u in (0,1):
        strip(part,'gun',lambda y,s:blade(y,u,s),levels,[-1,1],lambda y,s:(0,0,u-.5))
    part.box('red',0,22.532,24.042,.341,.187,1.331)
    q.panel(part,'airlock',lambda u,v:(u,8.234+v,25.694),9.817,5.261,.754,(0,0,1))
    # Fixed open door and gangway with the same crew contact points.
    part.box('wall',.038,5.567,-5,.127,4.82,6.342)
    part.box('honey',.127,5.652,-5,.113,3.997,2.96)
    part.box('carpet',4.517,3.114,-5,8.988,.172,6.31)
    part.box('white',9.064,7.896,-5,.206,.253,6.752)
    for s in (-1,1):
        part.box('wall',4.514,5.55,-5+s*3.179,8.992,4.748,.12)
        part.box('honey',9.119,5.554,-5+s*3.125,.245,4.864,.132)
        z=-5+s*2.292
        part.pipe('saffron',(9.17,4.218,z),(18.567,1.184,z),.094,n=5,cap=False)
        for x in (9.28,12.36,15.407,18.51):
            y=.32*(19-x)
            part.pipe('zinc',(x,y,z),(x,y+1.013,z),.071,n=4,cap=False)
    part.face('bridge',[(9,3.2,-7.426),(19,0,-7.426),(19,0,-2.574),(9,3.2,-2.574)],out=(0,1,0))
    part.finish()
