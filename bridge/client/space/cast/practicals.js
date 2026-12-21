// Hail sets use the same 832 × 466 camera. Work in deck coordinates so
// glints stay attached to the fixtures through camera recoil and zoom.
// Feed linear paint into the existing damage pass so a short can still
// extinguish a lamp. Negative time means an unmodified reference pose.
export const practicals = `
  uniform vec2 setClock;
  float deckGlow(vec2 offset, float strength) {
    return strength / (1. + .16 * dot(offset, offset));
  }
  vec3 deckLights(vec3 paint, vec2 p) {
    float t = setClock.y;
    if (t < 0.) return paint;
    if (setClock.x>3.5) {
      float fixture = smoothstep(.14,.52,max(paint.r,max(paint.g,paint.b)));
      float swing = sin(1.7*t+.006*p.x)+.4*sin(3.4*t+.023*p.y);
      return paint*(1.+.076*fixture*swing);
    }
    if (setClock.x < 1.5) {
      // Crown. Running lights pass the two upper ports, with a slow cycle
      // on the long amber strips. The dark sill is outside the mask.
      float lamp = smoothstep(.12,.54,paint.r-paint.b);
      float cycle = sin(1.35*t+.0019*p.x) + .4*sin(2.26*t);
      paint *= 1.+.105*lamp*cycle;
      if (p.y>67. && p.y<149. && max(0.,abs(p.x-416.)-.51*(p.y-67.))<226.) {
        float u = fract(.039*t+.085);
        vec2 d = p-vec2(175.+485.*u,133.-51.*u);
        float duty = smoothstep(.01,.09,u)*(1.-smoothstep(.91,.99,u));
        float pulse = smoothstep(.75,1.,sin(4.78*t));
        paint += duty * (vec3(.15,.22,.34)*deckGlow(d, .75) +
                       vec3(.56,.075,.017)*deckGlow(d+vec2(6.,-.6),.87*pulse));
      }
    } else if (setClock.x < 2.5) {
      // Hearthline. Blue glass is the matte for two depths of slanting
      // rain. The local cabin, horizontal rim and mullions stay dry.
      if (p.y<307. && p.x>110.) {
        float glass = smoothstep(.016,.065,paint.b-paint.r);
        vec2 grid = vec2(p.x+.39*p.y,p.y) * vec2(.042,.014);
        vec2 cell = floor(grid);
        float offset = fract(sin(cell.x*47.11+19.32)*147.6);
        float drop = fract(grid.y-t*(2.25+offset)-offset*41.);
        float streak = 1.-smoothstep(.003,.045,abs(fract(grid.x)-.14-.67*offset));
        paint += vec3(.023,.042,.075)*glass*streak*(1.-smoothstep(.02,.23,drop));
        float blink = smoothstep(.22,.96,sin(2.54*t));
        float harbor = deckGlow(p-vec2(734.,115.),blink) +
                       deckGlow(p-vec2(607.,170.),1.-blink) +
                       deckGlow(p-vec2(246.,198.),.6*blink);
        paint += vec3(.47,.078,.009)*harbor;
      }
    } else {
      // Lantern. One scanning pulse moves along the status strip and
      // the two navigation keys alternate, well below the distress flash.
      if (p.x<139. && p.y>142. && p.y<252.) {
        float d = p.x-15.-128.*fract(t*.39);
        float sweep = exp(-.002*d*d);
        float upper = smoothstep(.09,.22,paint.g-paint.r);
        float keys = smoothstep(.06,.17,paint.b-paint.r)*(1.-upper);
        paint *= 1.+upper*(.76*sweep-.15)+keys*(p.y<228.?1.:-1.)*.31*sin(3.7*t);
      }
    }
    return paint;
  }
`
