// [model, x, height, depth, yaw, work surface width, depth, suspended]
export function maintenanceStands(style,seed=0){
  const port=style==='orbital'
  const livery=['Blue','Red','Yellow','White','Green']
  return [
    [port?'AtlasHeavyFighterWhite':'dark_fighter_6',-1.57,-.139,16.918,Math.PI/2,port?1.412:1.41,.883],
    [port?'space_tug':'small_fighter_1',-2.306,.31,3.486,0,.828,1.477,true],
    [port?'HeavyCorvette'+livery[(seed>>>8)%5]:'AdlerLongRangeScout'+livery[seed%5],
      2.29,.052,6.78,Math.PI,.815,1.33,true],
    [port?'AtlasHeavyFighterYellow':'small_frigate_3',-5.24,-.315,12.727,-1.136,1.66,1.354],
    [port?'transport_2_1':'small_frigate_1',5.81,-.553,15.139,1.183,2.072,1.454],
  ]
}

export const lineZ=16.89,shoulderX=.81,shoulderY=-.41,arm=1.67,forearm=1.56
export function welderPose(t,target){
  const f=t%6
  const ease=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x))
  const lift=.457*ease((f-4.56)/.65)*(1-ease((f-5.27)/.73))
  const x=target.x,y=target.y+.626+lift
  const dx=x-shoulderX,dy=y-shoulderY,r=Math.hypot(dx,dy)
  const tilt=Math.atan2(dy,dx)-Math.acos(Math.max(-1,Math.min(1,(r*r+arm*arm-forearm*forearm)/(2*arm*r))))
  const elbowX=shoulderX+arm*Math.cos(tilt),elbowY=shoulderY+arm*Math.sin(tilt)
  return {tilt,elbowX,elbowY,reach:Math.atan2(y-elbowY,x-elbowX),x,y}
}
