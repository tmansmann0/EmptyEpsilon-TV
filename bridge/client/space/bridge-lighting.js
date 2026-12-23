import * as T from 'three'
import {beaconSeat} from './bridge-beacons.js'

// The casing receives light from the live feed, both projector banks and
// the physical alarm reflectors. Shade only real geometry, never the sky.
const definitions=`
  uniform sampler2D uProjection,uWindow;
  uniform bool uDome,uProjecting,uFull;
  uniform float uTravel,uDrive;
  uniform vec3 uLens,uLipCenter,uLipUp,uSize,uCast;
  uniform float uBrightness,uAlarm;
  // The light map stores premultiplied linear light. Its uncovered
  // fraction still sees the sky while the mask moves across the window.
  vec3 spill(vec4 layer,vec3 windowLight){
    return layer.rgb+windowLight*(1.-smoothstep(.0,.93,layer.a));
  }
  uniform vec4 uBulbs[2];
  uniform vec3 uAxes[2], uCells, uCenter, uAcross, uUp;
  uniform vec2 uSeat;
  float sqx(float x){return x*x;}
  float gaussian(float x){return exp(-x*x);}
  float reflectBar(vec3 p,vec3 n,vec3 viewDir,vec3 source,float width,float height){
    vec3 v=reflect(-viewDir,n);
    if(v.z<.07)return 0.;
    vec2 offset=p.xy+(source.z-p.z)*v.xy/v.z-source.xy;
    vec2 f=offset/vec2(width,height);
    return exp(-dot(f,f));
  }
`

const shade=`
  #include <aomap_fragment>
  vec2 st=vec2(.5,.46)-vViewPosition.xy/vec2(16.,9.);
  vec3 edge=vec3(0.),room=vec3(0.);
  if(!uFull){
    edge=textureLod(uWindow,mix(st,vec2(.5),.175),2.4).rgb;
    room=textureLod(uWindow,mix(st,vec2(.5),.44),4.).rgb;
  }
  if(uProjecting){
    // The pane spans 80% of the aperture. A local reflection and a wider
    // diffuse sample each follow the real curved, moving edge of the feed.
    vec2 origin=vec2(.5,.54);
    edge=spill(textureLod(uProjection,origin+(st-.5)*.648,3.5),edge);
    room=spill(textureLod(uProjection,origin+(st-.5)*.448,5.6),room);
  }
  float incidence=max(dot(normal.xy,normalize(vec2(.5)-st)),0.);
  #ifdef USE_BUMPMAP
    float grain=texture2D(bumpMap,vBumpMapUv*.68).r-.5;
    float paint=texture2D(bumpMap,vBumpMapUv*.073).r-.5;
    float mottling=1.+.62*(.31*grain+.092*paint);
    reflectedLight.directDiffuse*=mottling;
    reflectedLight.indirectDiffuse*=mottling;
  #endif
  vec3 screenLight=edge*.68+room*.32;
  float luma=dot(screenLight,vec3(.2126,.7152,.0722));
  vec3 incoming=clamp(mix(vec3(luma),screenLight,1.37)*(2.6/(1.+10.*luma)),0.,.51);
  reflectedLight.indirectDiffuse+=diffuseColor.rgb*incoming*(.36+6.25*incidence)*uBrightness*.91;

  vec3 wp=cameraPosition-vViewPosition*mat3(viewMatrix);
  float X=abs(wp.x);
  float Y=wp.y;
  vec3 V=normalize(vViewPosition);
  float power=uAlarm;
  float side=sign(wp.x);
  vec3 ruby=vec3(1.,.003,.006);

  float neck=sqx(1.-max(0.,normal.z));
  float bounced=0., flare=0., glint=0.;

  #if PART==3
    float chrome=1.;
  #else
    float chrome=0.;
  #endif

  // Contact shadows from the gasket, the collar and the lamp itself.
  #if PART==1
    vec2 localB=vec2(X,Y)-uSeat;
    float deepB=smoothstep(.267,.329,wp.z);
    vec2 underB=localB+vec2(.004,.038);
    float xB=clamp((underB.x+.575)/.769,0.,1.);
    float arcB=.026-xB*(.39+xB*(.070+xB*.201));
    float gapB=max(max(abs(underB.x+.164)-.506,underB.y-.34),max(-.685-underB.y,arcB-underB.y));
    float aoB=.62*gaussian(max(0.,gapB)/.055)+.18*gaussian(length(localB+vec2(.013,.074))/.41);
    float attachB=max(.12,1.-deepB*aoB);
    reflectedLight.directDiffuse*=attachB;
    reflectedLight.directSpecular*=attachB;
    reflectedLight.indirectDiffuse*=attachB;
    reflectedLight.indirectSpecular*=attachB;
  #endif

  // Direction, origin and filament strength are shared with the reflector
  // and spot light. The cast is evaluated only on the physical surround.
  for(int i=0; i<2; i++) {
    if(uBulbs[i].w<=0.) continue;
    vec3 rayB=wp-uBulbs[i].xyz;
    vec3 aimB=uAxes[i];
    float runB=dot(rayB,aimB);
    float advB=max(0.,runB);
    float distanceB=max(.001,length(rayB));
    vec3 tangentB=normalize(vec3(aimB.y,-aimB.x,0.));
    vec3 elevationB=cross(aimB,tangentB);
    float widthB=.075+.173*advB;
    float lateralB=dot(rayB,tangentB)/widthB;
    float vB=dot(rayB,elevationB)/(.35+widthB*1.83);
    float tightB=exp(-sqx(lateralB)-sqx(vB));
    float haloB=exp(-.18*sqx(lateralB)-.55*sqx(vB));
    float stripB=exp(-.4*sqx(lateralB)-.66*sqx(vB));
    float vaneB=.90+.1*cos(7.8*lateralB+vB);
    float fluxB=(tightB*vaneB+.18*haloB+.14*stripB)*smoothstep(-.05,.33,runB)*exp(-.274*distanceB);
    float angB=max(0.,dot(normal,-rayB/distanceB));
    float sheenB=pow(max(0.,dot(normal,normalize(V-rayB/distanceB))),21.);
    float shaftB=uBulbs[i].w*fluxB*1.22;
    float lensB=uBulbs[i].w*exp(-distanceB*distanceB*1.23);
    bounced+=shaftB*(.92+angB*1.12)+lensB*.30;
    glint+=shaftB*(sheenB*.55+.19*neck+.094*chrome+.077*angB)+.048*lensB;
    flare+=shaftB*(.024+.083*neck)+.007*lensB;
  }
  bounced+=power*(.072+.235*gaussian((X-7.33)/.95)*gaussian(Y/3.82));
  bounced+=gaussian((X-.59)/.97)*gaussian((Y+3.94)/.57)*power*1.06;

  // Small softboxes in the ceiling, reflected on the sealing ring and switch grain.
  float skyReturn=.235*reflectBar(wp,normal,V,vec3(4.65*side,5.4,2.9),2.2,.55)+.18*reflectBar(wp,normal,V,vec3(8.6*side,.82,2.55),.53,3.65);
  vec3 satin=vec3(.57,.69,.96)*(skyReturn*(.33+.67*chrome)+(.128*neck+.032)*chrome);
  #if PART==4
    satin*=.26;
  #endif
  #if PART==0
    satin*=.23;
  #endif
  #ifdef USE_BUMPMAP
    bounced*=mottling;
    glint*=mottling;
  #endif
  reflectedLight.indirectSpecular+=satin*(1.-power*.61);
  reflectedLight.directDiffuse+=diffuseColor.rgb*ruby*bounced*2.22;
  reflectedLight.directSpecular+=ruby*(glint*(.54+chrome*.75)+flare*(.66+neck*.5));

  if (uDome) {
    // Cut the socket only in the sloped casting, leaving the seal,
    // glass, and console below untouched.
    #if PART==1
      vec2 local=vec2(X,abs(dot(wp-uLipCenter,uLipUp)));
      vec2 offset=local-uSize.xy+uSize.z;
      float dist=length(max(offset,0.))+min(max(offset.x,offset.y),0.)-uSize.z;
      if (dist<-.012) discard;
      float ao=1.-.38*exp(-max(dist,0.)*91.);
      reflectedLight.directDiffuse*=ao;
      reflectedLight.indirectDiffuse*=ao;
    #endif
    if (uDrive>0.) {
      vec3 fromLens=wp-uLens;
      vec3 film=pow(uCast,vec3(1.93));
      float spread=.32+1.11*uTravel;
      float trace=gaussian((Y+3.348)/.195)*gaussian(X/spread);
      float distanceToLens=length(fromLens);
      float nDotL=dot(normal,-fromLens/max(.001,distanceToLens));
      float by=gaussian(distanceToLens/.362);
      float secondary=gaussian(distanceToLens/.88)*.085;
      float caustic=gaussian((Y+3.305)/.112)*gaussian((X-.12-.47*uTravel)/(.14+.67*uTravel));
      float glow=uDrive*(.177*trace+.29*caustic+by*(.28+.69*max(0.,nDotL))+secondary);
      reflectedLight.directDiffuse+=film*diffuseColor.rgb*(2.43*glow);
      reflectedLight.directSpecular+=film*(.16+.15*chrome+.21*neck)*glow;
    }
  } else {
    // Both banks sit under the raised rim. Darken the area in contact with
    // each gasket, then reflect each lens along the sloping metal return.
    #if PART==0 || PART==1 || PART==3
      vec3 toBank=vec3(X,Y,wp.z)-uCenter;
      vec2 local=vec2(dot(toBank,uAcross),dot(toBank,uUp));
      #if PART==1
        vec2 box=abs(local)-vec2(.033,1.225);
        float seat=length(max(box,vec2(0.)))+min(max(box.x,box.y),0.)-.064;
        float contact=.62*exp(-max(seat,0.)*76.)+.16*exp(-max(seat,0.)*20.);
        reflectedLight.indirectDiffuse*=1.-contact;
        reflectedLight.directDiffuse*=1.-contact;
      #endif
      if(uCells.y>0.){
        float band=clamp(local.y/.715,-1.,1.);
        float level=mix(uCells.y,band<0.?uCells.x:uCells.z,abs(band));
        float run=gaussian(max(abs(local.y)-.89,0.)/.58);
        float mask=1.-.82*smoothstep(.04,.225,local.x);
        float bank=gaussian(local.x/.39)*run*mask;
        float bevel=gaussian((local.x+.154)/.063)*run;
        float spill=gaussian((X-7.25)/1.36)*gaussian(local.y/2.);
        vec3 blue=vec3(.047,.548,1.)*level;
        reflectedLight.directDiffuse+=blue*diffuseColor.rgb*(1.85*bank+.44*spill);
        reflectedLight.directSpecular+=blue*(.095*bank+.127*bevel+.056*chrome*run+.044*spill);
      }
    #endif
  }
`

export function lightFrame(wall,desk,feed,beacons,projectors) {
  const {mount,cells,dome}=projectors
  const alarm={value:0}
  const uniforms={
    uDome:dome.enabled,uTravel:dome.u.travel,uDrive:dome.u.power,uLens:dome.u.origin,uCast:dome.u.tint,
    uLipCenter:{value:dome.mount.center},uLipUp:{value:dome.mount.up},uSize:{value:dome.size},
    ...feed.uniforms,
    uAlarm:alarm, uCells:cells, uBulbs:{value:beacons.bulbs}, uAxes:{value:beacons.axes},
    uSeat:{value:new T.Vector2(beaconSeat.x,beaconSeat.y)},
    uCenter:{value:mount.center}, uAcross:{value:mount.across}, uUp:{value:mount.up},
  }
  function apply(mesh,part) {
    const material=mesh.material
    material.customProgramCacheKey=()=> 'bridge-surround-'+part
    material.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uniforms)
      shader.fragmentShader='#define PART '+part+'\n'+definitions+shader.fragmentShader
        .replace('#include <aomap_fragment>',shade)
        .replace('#include <tonemapping_fragment>',`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)
    }
  }
  wall.children.forEach((mesh,i)=>apply(mesh,i<2?i:3))
  apply(desk.children[0],2)
  apply(desk.children[1],4)
  return alarm
}
