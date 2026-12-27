"""Opaque distance edition of the two-seat Kite. Built by taxi.py."""
from math import pi,cos,sin


def build(q):
    base=q.Skin('Distance chassis','FarChassis',.831)
    stripe=q.Skin('Distance enamel','FarFairings',.831)
    zs=[-3.962,-3.763,-3.487,-2.973,-2.221,-1.269,.029,1.334,1.869,2.6,3.298,3.711]
    for s in (-1,1):
        for z,w in zip(zs,zs[1:]):
            for j,k in [(0,2),(2,4),(4,5),(5,7),(7,8)]:
                ps=[(z,j),(w,j),(w,k),(z,k)]
                target=stripe if j==5 else base
                uv=[((t+3.962)/7.673,(8-i if j>=4 else 4-i)/4) for t,i in ps]
                target.panel('keel' if j<4 else 'hull',[q.side(t,i,s) for t,i in ps],
                             (s*min(1,.2*k),-.7 if k<5 else 0,0),uv)
        for z,d in [(zs[0],-1),(zs[-1],1)]:
            base.panel('ink',[q.side(z,k,s) for k in (0,2,4,5,7,8)]+[(0,q.side(z,8,s)[1],z)],(0,0,d))
        # A continuous lit chine, short foreplane and swept bridge.
        base.skin('ink',lambda z,v:q.side(z,v,s,.041),zs[:4],[5.14,6.996],lambda z,v:(s,0,-1))
        base.skin('lamp',lambda z,v:q.side(z,v,s,.057),zs[1:3],[5.57,6.32],lambda z,v:(s,0,-1))
        tip=(s*1.758,.87,-2.253)
        a=(s*1.324,.702,-2.972)
        b=(s*1.461,.842,-1.39)
        for t in (-1,1):
            p=(s*1.383,.817+t*.192,-2.16)
            stripe.panel('trim',[a,tip,b,p],(s*.26,t,0))
        lip=[(.154,1.36),(.821,1.991),(1.314,1.53),(1.789,1.437),
             (2.312,1.534),(2.781,1.98),(3.22,1.12)]
        for (v,x),(t,y) in zip(lip,lip[1:]):
            base.panel('cream',[(s*1.111,1.29,v),(s*x,1.12,v),(s*y,1.12,t),(s*1.111,1.29,t)],(0,1,0))
        base.block('red',s*.686,1.1,3.716,.49,.115,.068)
        x,z=2.144*s,1.789
        n=12
        def surround(w,h):
            return [(x+w*a,h+.065*b,z+1.156*w*b) for a,b in q.ring(n)]
        sections=[(.568,.538,'ink'),(.928,.908,'carbon'),(.955,1.131,'trim'),
                  (.925,1.367,'trim'),(.817,1.49,'duct'),(.649,1.439,'ink'),(.592,1.216,'duct')]
        for (w,h,key),(w2,h2,_) in zip(sections,sections[1:]):
            obj=stripe if key=='trim' else base
            if key!='duct':obj.band(key,surround(w2,h2),surround(w,h))
            else:
                for i in range(n):
                    j=(i+1)%n
                    r,v=surround(w,h),surround(w2,h2)
                    p=[r[i],r[j],v[j],v[i]]
                    base.panel(key,p,(0,1,0),[(.5+(u-x)*.502,.5+(q-z)*.432) for u,_,q in p])
        base.panel('duct',surround(.592,1.216),(0,1,0),[(.5+.296*i,.5+.296*j) for i,j in q.ring(n)])
        base.panel('gun',surround(.568,.538),(0,-1,0))
    for tile,target,spanz in [('bonnet',stripe,zs[:5]),('boot',base,zs[7:])]:
        def cap(z,u):
            _,w,h,t=q.section(q.stations,z)
            camber=.116 if z<0 else q.section([(1.334,.495),(1.869,.344),(2.6,.268),(3.298,.102),(3.711,.042)],z)[1]
            return (u*w*.968,t+(1-u*u)*camber,z)
        target.skin(tile,lambda u,z:cap(z,u),[-1,-.69,0,.69,1],spanz,lambda u,z:(0,1,0))
        if tile=='bonnet':
            for s in (-1,1):
                base.skin('cream',lambda z,u:(cap(z,u)[0],cap(z,u)[1]+.01,z),spanz,[.654*s,.728*s],lambda z,u:(0,1,0))
    base.skin('canopy',q.roof,[-2.221,-1.832,-1.466,-1.071,-.652,-.231,.168,.609,1.128,1.334],
              [-1,-.974,-.867,-.56,0,.56,.867,.974,1],lambda z,u:(u,1-abs(u),-.2 if z<-1 else 0))
    for z,d,b,h,w in [(-3.962,-1,1.018,.116,.459*.968),(3.711,1,1.258,.042,.926*.968)]:
        obj=stripe if d<0 else base
        obj.panel('trim',[(w*u,b+h*(1-u*u),z) for u in [-1,-.69,0,.69,1]],(0,0,d))
    base.block('aqua',0,.945,-3.996,1.109,.054,.102)
    base.block('ink',0,1.005,3.726,.952,.413,.11)
    base.panel('door',[(1.59,1.519,-1.246),(1.59,1.519,.006),(1.59,.768,.006),(1.59,.768,-1.246)],(1,0,0))
    for x,z in [(0,-2.62),(-1.034,1.87),(1.034,1.87)]:
        base.block('steel',x,.069,z,.426,.138,.685)
        base.block('ink',x,.336,z,.177,.476,.178)
    base.finish()
    stripe.finish()
