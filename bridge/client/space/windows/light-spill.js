import * as T from 'three'

// The real wall supplies its own albedo and ambient light. Only project the
// irradiance added by the ship. The same spotlight axes that light the metal
// drive these soft, fluted beams. Integrate the work lights as line sources.
export function wallSpill(scene, {width, height}, fixtures) {
  const {alerts, strips} = fixtures
  const material = new T.MeshLambertMaterial({
    color:0xb3aead, depthWrite:false, stencilWrite:true, stencilRef:0, stencilFunc:T.EqualStencilFunc
  })
  const bar = strips.map(s => new T.Vector3(s.x, s.y, s.w*.4))
  const bulb = alerts.map(() => new T.Vector4())
  const axis = alerts.map(() => new T.Vector4())
  const color = strips.map(s => s.glow)
  material.defines = {N_BEACONS:alerts.length, N_STRIPS:strips.length}
  material.onBeforeCompile = shader => {
    for (const [name,value] of Object.entries({bar, bulb, axis, tubeColor:color})) {
      if (value.length) shader.uniforms[name] = {value}
    }
    shader.fragmentShader = `
      #if N_BEACONS > 0
        uniform vec4 bulb[N_BEACONS], axis[N_BEACONS];
      #endif
      #if N_STRIPS > 0
        uniform vec3 bar[N_STRIPS], tubeColor[N_STRIPS];
      #endif
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        #if N_STRIPS > 0
          for (int i=0; i<N_STRIPS; i++) {
            vec2 d = -vViewPosition.xy - bar[i].xy;
            float u = max(0., abs(d.x) - bar[i].z*.76);
            outgoingLight += tubeColor[i] * exp(-1.94*u*u-1.77*abs(d.y))
              * (.18+.45*(1.-smoothstep(-.15,.15,d.y)));
          }
        #endif
        #if N_BEACONS > 0
          for (int i=0; i<N_BEACONS; i++) {
            vec3 ray = vec3(-vViewPosition.xy,0.) - bulb[i].xyz;
            vec3 aim = axis[i].xyz;
            float along = dot(ray,aim);
            vec2 side = normalize(vec2(aim.y,-aim.x));
            // The facets in a beacon lens spread the light more in elevation
            // than azimuth. A narrow core and faint skirt keep the edge soft.
            float width = .125 + .215*max(0., along);
            float u = dot(side,ray.xy) / width;
            float vertical = dot(ray,cross(aim,vec3(side,0.))) / (.42+width*1.63);
            float fan = exp(-u*u-vertical*vertical) + .26*exp(-.17*u*u-.56*vertical*vertical);
            float throwLight = fan*smoothstep(-.08,.40,along)*exp(-.79*max(0.,along));
            float glow = exp(-dot(ray,ray)*1.34);
            float scale = axis[i].w > .5 ? .88 : 1.33;
            outgoingLight += vec3(1.,.018,.004) * bulb[i].w * (.074*glow + scale*throwLight);
          }
        #endif
        #include <opaque_fragment>
      `)
  }
  const wall = new T.Mesh(new T.PlaneGeometry(width,height), material)
  wall.name = 'Projected fixture light'
  wall.layers.set(1)
  scene.add(wall)
  // Retain real impact and electrical lights, excluding the practical
  // fixtures modelled above and the ambient fill used to shade the room.
  scene.traverse(node => {
    if (node.isPointLight && node.parent !== fixtures.group) node.layers.enable(1)
  })
  return () => {
    alerts.forEach((a,i) => {
      const p = a.beam.position
      bulb[i].set(p.x, p.y, Math.max(.12,p.z), a.drive)
      axis[i].set(a.axis.x, a.axis.y, a.axis.z, a.wall?1:0)
    })
  }
}
