// Match the cockpit's installed controls. An empty charge is temporary and
// must never turn an attempted strafe into a course change.
export function flightControls(game) {
  const p=game?.player
  const tv=!!p && !game.classic
  const combat=p?.classicCombat && p.classicProperties?.canCombatManeuver!==false
  return {
    boost:tv || !!combat && p.combatBoostSpeed>0,
    strafe:tv || !!combat && p.combatStrafeSpeed>0,
    lift:!!p?.manual,
    reverse:tv || !!p && (p.reverseMaxSpeed??p.impulseMaxSpeed??1)>0,
  }
}

// One 100 ms step. A shallow deflection gives 1% increments. Even at full
// deflection start gently and brake to neutral before changing direction.
export function trimImpulse(game,current,direction,step=5) {
  const next=current+direction*step
  if (next*current<0) return 0
  return Math.max(flightControls(game).reverse?-100:0,Math.min(100,next))
}

export function stickImpulse(game,current,y) {
  const step=Math.round(1+7*(y/100)**2)
  return trimImpulse(game,current,-Math.sign(y),Math.abs(current)<10?Math.min(step,3):step)
}

export function stickCourse(p,x) {
  const rate=Math.min(120,Math.max(15,(p.rotationRate??40)*1.5))
  const step=Math.sign(x)*Math.max(1,Math.round(rate*(x/100)**2/10))
  // Keep a sustained turn on the intended side, even on slow hulls.
  const lead=((p.course??p.heading)-p.heading+540)%360-180
  if (Math.sign(step)*lead>=90) return p.course
  return (Math.round(p.course??p.heading)+step+360)%360
}
