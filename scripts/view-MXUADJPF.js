import{g as de,h as bt,i as Se,j as ke,k as yt,l as kt,m as At,s as jt}from"./chunk-H3YSHL6J.js";import{g as Xe,h as ve,i as Ne,j as me,k as Ze}from"./chunk-PCRBMU6D.js";import{A as Lt,B as Pt,C as Rt,a as xt,b as wt,c as Ce,e as Mt,f as ze,g as Bt,i as St,k as Ct,l as zt,y as Ge,z as Ft}from"./chunk-PEDY4CK4.js";import"./chunk-6JKJYJHE.js";import"./chunk-BLBKK74S.js";import"./chunk-KTJB6XMO.js";import"./chunk-ITUJYKSE.js";import"./chunk-4YUL66GB.js";import"./chunk-BQEXFS5H.js";import"./chunk-I3AS5CFN.js";import"./chunk-J2NTPZAA.js";import"./chunk-2RPSNIWL.js";import"./chunk-UPR5APHW.js";import{e as He,f as Ie,g as Oe}from"./chunk-RTJSFF3T.js";import{p as Ke,r as $e}from"./chunk-BHY7OMMU.js";import"./chunk-3JHZUK2M.js";import{a as Tt}from"./chunk-FUAFZRFP.js";import"./chunk-E5LQUTDJ.js";import{a as Be,b as vt}from"./chunk-PDGKLSRR.js";import{a as ht,b as gt}from"./chunk-U7D36GPU.js";import"./chunk-BKVWBOGD.js";import"./chunk-6EJOQEYK.js";import"./chunk-YIHZB6VM.js";import"./chunk-VRLI6RZ3.js";import"./chunk-JIFF663J.js";import"./chunk-HGFFOFAF.js";import{a as mt}from"./chunk-P3NMIOW5.js";import{A as et,Ad as ye,B as De,Bd as it,De as st,Ed as I,Gd as te,Ie as lt,J as tt,Jd as oe,Le as ct,Nd as Ee,Qc as rt,Sa as be,Wd as O,Yd as J,ac as fe,af as ft,ca as we,cf as ut,eg as pt,fg as re,ge as Y,hf as se,if as dt,jd as $,je as Te,kd as H,kh as Me,ld as Ve,md as U,n as xe,na as ot,ne as nt,p as Qe,q as he,rf as Z,sd as at,t as Je,tf as N,va as ge,vd as ue,ya as ce}from"./chunk-GNCIVZER.js";import"./chunk-JDNPVIEK.js";var io=`
varying vec3 vBary, vWidths, vSlopes;
varying float distanceFromBreak;
uniform float edge, thickness;
void main(){
  vec3 d=vBary/max(fwidth(vBary),vec3(.00001));
  vec3 w=abs(vWidths)*thickness;
  vec3 lines=(1.-smoothstep(max(vec3(0.),w-.7),w+.7,d))*step(vec3(.01),w);
  vec3 bright=lines*step(vec3(0.),vWidths);
  float ridge=max(max(lines.x,lines.y),lines.z);
  float rim=max(max(bright.x,bright.y),bright.z);
  float r=distanceFromBreak;
  float a=(1.-smoothstep(edge-.23,edge,r))*(1.-smoothstep(.6,1.36,r));
  float glint=pow(max(0.,dot(vSlopes.xy,vec2(-.42,.69))),4.);
  float sugar=(1.-smoothstep(.01,.13,r))*(.24+.36*vSlopes.z+glint);
  float tint=clamp(.31+.42*vSlopes.z+.37*glint,.28,1.);
  float face=(1.-smoothstep(.06,.79,r))*(.019+.08*vSlopes.z+.16*glint);
  vec3 sheen=vec3(.59,.8,1.);
  vec3 color=mix(sheen*tint,vec3(.015,.025,.04),clamp(ridge-rim,0.,1.));
  gl_FragColor=vec4(color,a*clamp(face+ridge*.81+sugar,0.,1.));
}`;function Dt(e){let r=new I;r.visible=!1,e.add(r);let t;function c(){for(let f of r.children)f.geometry.dispose(),f.material.dispose();r.clear(),r.visible=!1,t=void 0}function d(f,g,p,x){if(!Be(f)){r.visible&&c();return}let a=f.shipLoss,o=a.seed??a.id;if(t!==o){c(),t=o;let s=t%2?1:-1;for(let[v,w,u,l]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let h={run:{value:0},edge:{value:0},thickness:{value:1}},n=new Z({uniforms:h,defines:{FRACTURE:1},vertexShader:St,fragmentShader:io,toneMapped:!1,transparent:!0,depthWrite:!1,side:xe}),i=new Y(Bt(Math.imul(t,l)),n);i.position.set(v*s,w,-.14),i.scale.setScalar(u),r.add(i)}}r.visible=!0;for(let[s,v]of r.children.entries()){let w=x?5:Math.max(0,g-a.at-s*.15),u=v.material.uniforms;u.thickness.value=Math.max(.95,p/910),u.edge.value=1.39*(1-Math.exp(-w*9))}}return{update:d,clear:c}}function no(){let e=document.createElement("canvas");e.width=64,e.height=36;let r=e.getContext("2d",{alpha:!1}),t=new st(e);t.colorSpace=fe;let c,d=-1/0;function f(g,p,x){c===g&&p>=d&&p-d<(x?300:110)||(r.drawImage(g,0,0,e.width,e.height),t.needsUpdate=!0,c=g,d=p)}return{texture:t,sample:f,reset(){c=null}}}function Vt(e){let r=no(),t=new ue(256,144,{depthBuffer:!1,generateMipmaps:!0,minFilter:ce}),c=new oe,d=new pt,f=e.map(a=>{let o=new Y(a.geometry,a.material);return o.frustumCulled=!1,c.add(o),o}),g={uWindow:{value:r.texture},uProjection:{value:t.texture},uProjecting:{value:!1},uFull:{value:!1},uBrightness:{value:1}};function p(){r.reset(),g.uProjecting.value=g.uFull.value=!1}function x(a,o,s,v,w){let u=!!w.id&&w.phase>0,l=u&&w.phase===1;if(g.uProjecting.value=u,g.uFull.value=l,l?r.reset():r.sample(o,s,v),!u)return;for(let n=0;n<e.length;n++)f[n].visible=e[n].visible,f[n].renderOrder=e[n].renderOrder,f[n].material.uniforms.metering.value=!0;let h=a.getRenderTarget();try{a.setRenderTarget(t),a.render(c,d)}finally{for(let n of f)n.material.uniforms.metering.value=!1;a.setRenderTarget(h)}}return{uniforms:g,update:x,reset:p}}var Et=["map","emissiveMap","normalMap","bumpMap","roughnessMap","metalnessMap","specularMap","alphaMap","aoMap"],Gt=["deck","concourse","workshop","deck","concourse","workshop","deck","concourse","deck","concourse"];function qt(e){let r=new re(59,1.7777777777777777,.002,700),t=new nt,c=new ye,d=new ue(1,1,{colorSpace:fe}),f,g=new WeakSet,p=0,x=0,a=[],o=[],s=new Set,v,w=()=>{for(let i of a)i.removeEventListener("dispose",u);a.length=o.length=0,s.clear(),g=new WeakSet,p=x=0,f=void 0,d.dispose()};function u({target:i}){i.removeEventListener("dispose",u);let m=a.indexOf(i);m>=0&&a.splice(m,1)}function l(i){!i?.isTexture||g.has(i)||!i.version||i.isRenderTargetTexture||(i.isCubeTexture?!i.images?.[5]?.width:!i.image?.width)||(g.add(i),i.addEventListener("dispose",u),a.push(i))}function h(i){let m=i.material;if(!(i.isMesh||i.isPoints||i.isSprite)||!m||Array.isArray(m)||!m.visible||i.frustumCulled&&!i.isSkinnedMesh&&!(i.isSprite?t.intersectsSprite(i):t.intersectsObject(i)))return;for(let T of Et)l(m[T]);m.isShaderMaterial&&(l(m.uniforms.globalSky?.value),l(m.uniforms.localSky?.value));let y=[v,i.type,m.type,m.vertexColors,m.side,m.transparent,m.flatShading,m.toneMapped,i.isSkinnedMesh,i.isInstancedMesh,!!i.instanceColor,i.geometry.attributes.color?.itemSize,i.geometry.morphAttributes?.position?.length,!!i.geometry.attributes.tangent,m.vertexShader,m.fragmentShader,m.customProgramCacheKey(),...Et.map(T=>!!m[T])].join("/");s.has(y)||(s.add(y),o.push(i))}function n(i,m,y,T){if(!m||!y||!["enter","parked"].includes(y.phase)){f&&w();return}let F=[y.host,y.bay,y.lane,y.crew?.seed].join("/");if(f!==F&&(f&&w(),f=F,p=T+1.6),x<Gt.length&&T>=p){let M={...y,phase:"parked",at:T},R={x:m.position.x,y:-m.position.z,hangar:y.style,heading:-$.radToDeg(m.rotation.y)},C=$e(M,T),j=Ke(R,C.x,C.depth);j.heading=R.heading+C.yaw,Mt(r,j,{berth:M},T,!0,Gt[x],y.style),t.setFromProjectionMatrix(c.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse));let P={remaining:1,more:!1};if(m.userData.selectView(r,P),P.more)return;if(m.updateMatrixWorld(),v="",i.traverseVisible(z=>{z.isLight&&(v+=z.type)}),i.traverseVisible(h),o.length){let z=e.getRenderTarget(),B=new I;B.children=o;try{e.setRenderTarget(d),e.compile(B,r,i)}finally{e.setRenderTarget(z),o.length=0}}x++,p=T+1.23;return}if(a.length){let M=a.shift();M.removeEventListener("dispose",u),mt(e,M)}}return{prepare:n,cancel:w}}var Wt=`
  // Mode, reveal, and how far the picture has settled.
  uniform vec3 optics;
  uniform vec2 lift; // Width of the lit base and exposure of the feed
  uniform vec3 emitter;
  uniform vec3 lamps;

  // Intersect the view with three overlapping fans of light. Each starts
  // at a physical diffuser, spanning a third of the luminous edge at focus.
  float throwLight(vec2 st,float top,float bottom){
    float x=abs(st.x-.5);
    if(framed==0. || x<.47 || x>emitter.x+.012)return 0.;
    float flight=clamp((emitter.x-x)/(emitter.x-.495),0.,1.);
    vec3 source=emitter.y+vec3(-emitter.z,0.,emitter.z);
    float span=top-bottom;
    vec3 target=bottom+span*vec3(.17,.5,.83);
    vec3 ray=mix(source,target,flight);
    float width=mix(.047,.019+.195*span,flight);
    vec3 rel=(st.y-.5-ray)/width;
    vec3 core=exp2(-rel*rel*2.55);
    vec3 tail=exp2(-rel*rel*14.);
    vec3 dust=.5+.5*cos(22.*rel+vec3(0.,.78,1.48)+t*1.41);
    float flux=dot(lamps,core*(.78+.12*dust)+.38*tail);
    float ends=smoothstep(.47,.498,x)*(1.-smoothstep(emitter.x-.004,emitter.x+.009,x));
    return flux*ends*(.40-.255*optics.z)*(.9-.49*flight+.84*pow(flight,6.));
  }
`,_t=`
    float aa=max(.0006,.82/extent.y);
    float ignition=1.-optics.z;
    float progress=optics.y;
    float relY=st.y-.5;
    float h=.5,top=.5,bottomField=-.5;
    float cut=-1.;
    float excite=0.;
    float wake=0.;
    float ray=0.;
    float engage=smoothstep(0.,.14,phase);

    bool dome=optics.x>2.5;
    float feedGain=dome?lift.y:1.;
    float rimWeight=1.,tips=0.;
    float halfWidth=.5*aspectRatio;
    vec2 pane=p;

    // The base grows across the glass just above the recessed dome.
    // Lift the top edge while keeping the live image stationary behind it.
    if(dome) {
      float bend=.011*(1.-min(1.,4.*(st.x-.5)*(st.x-.5)))*sin(3.14159*progress);
      h=.002+.498*progress+.5*bend;
      halfWidth*=.044+.956*lift.x;
      pane.y=abs(relY+.5-h);
      float moving=relY+.5-2.*h;
      float intensity=(1.-smoothstep(.77,.999,progress))*ignition;
      float motor=smoothstep(.018,.103,progress);
      excite=.48*intensity*exp2(-pow(abs(moving)/.021,2.))*motor;
      wake=.41*intensity*exp2(-pow(abs(moving+.012)/.052,2.));
      ray=.31*intensity*stripe(moving+.009,.0014+aa);
      float end=(abs(st.x-.5)-.489)/.051;
      tips=.52*intensity*exp2(-pow(abs(moving)/.046,2.)-end*end);
      rimWeight=mix(smoothstep(.018,.64,progress),smoothstep(.002,.078,progress),ignition);
      ignition=intensity*(.50+.25*smoothstep(.001,.092,progress));
      engage=smoothstep(0.,.10,phase);
    // The first channel primes from both jambs. A thread meets in the
    // middle, then splits into two luminous edges traveling up and down.
    } else if(optics.x<.5) {
      float rise=smoothstep(.2,.953,phase);
      h=.002+.498*rise;
      top=h;
      bottomField=-h;
      float arrival=1.-smoothstep(.04,.255,phase);
      cut=.5*aspectRatio*arrival-p.x-.030*(1.-arrival);
      excite=stripe(p.y-h,.028)*ignition;
      wake=stripe(p.y-h+.023,.010)*ignition;
      ray=stripe(relY,.013)*stripe(cut,.041)*arrival;
    } else if(optics.x<1.5) {
      // Two independent curtains expose the left and right halves of the
      // feed simultaneously. Carry the join just beyond the center line.
      cut=(.5-progress*.56)*aspectRatio-p.x;
      excite=stripe(cut,.041)*ignition;
      wake=(stripe(cut+.027,.009)+.5*stripe(cut+.051,.006))*ignition;
      ray=stripe(cut,.012)*(.34+.46*stripe(relY,.13))*ignition;
    } else {
      // The top row locks first. The lower bank follows the moving raster.
      float cursor=.504-1.08*progress;
      bottomField=max(-.5,cursor);
      cut=cursor-relY;
      excite=stripe(cut,.051)*ignition;
      float lines=.5+.5*cos(660.*cut);
      wake=(stripe(cut+.061,.051)*lines+stripe(cut+.085,.005))*ignition;
      ray=stripe(cut,.011)*(.41+.38*stripe(st.x-.5,.27))*ignition;
    }
    // All animations resolve to the same softly bowed sheet of glass.
    vec2 halfFrame=vec2(halfWidth,h);
    float r=min(.056,min(halfFrame.x,h)*.83);
    vec2 bow=.014*pane.yx*pane.yx*vec2(2.1,.25/(halfWidth*halfWidth));
    bow.y*=min(1.,h*9.);
    vec2 edge=pane+bow-halfFrame+r;
    float aperture=min(max(edge.x,edge.y),0.)+length(max(edge,0.))-r;
    float d=max(aperture,cut);
    float beamCast=dome?0.:throwLight(st,top,bottomField);
    // One tube owns the luminous border. The departing signal leaves
    // charge only inside the aperture, never on the physical surround.
    if((d>.058 && beamCast<.001) || phase<=.001 || (change.x<0. && d>aa))discard;
    // Only the projector throw may bridge the gap to the physical frame.
    // Feather the bright sweep where it meets a curved corner or cut.
    float falloff=1.-smoothstep(.0,.025,d);
    excite*=falloff;
    ray*=falloff;
    float shape=1.-smoothstep(-aa,aa,d);
    float edgeFlow=sin(t*1.65+st.x*8.+st.y*4.);
    float flare=pow(.5+.5*edgeFlow,8.);
    float lip=stripe(d,.0015+aa*1.2);
    float halo=exp2(-abs(d)*100.);
    float outer=stripe(d-.008,.001+aa);
    float echo=stripe(d+.0058,.0011+aa);
    float glint=pow(min(1.,2.*abs(relY)),7.)*pow(min(1.,abs(st.x-.5)*2.),5.);
    float contact=exp2(-abs(aperture)*68.)*stripe(p.x-.499*aspectRatio,.037);
    float accent=outer*(.079+.17*flare+.52*glint)+excite*.28+ray;
    float glow;
    if (dome) {
      glow=(lip*(.58+.38*ignition)+halo*(.165+.42*ignition)+echo*.13
        +accent+contact*.17*falloff)*rimWeight+tips*(.84*exp2(-abs(aperture)*52.)+.33*halo);
    } else {
      glow=lip*(.74+.32*ignition)+halo*(.235+.44*ignition)+echo*.17+accent+contact*.17;
    }
    float transmission=engage*clamp(.27+.91*brightness-.22*fault,.08,1.);
    float linePower=(.82+.23*flare+.22*glint)*transmission;
    vec3 rim=mix(vec3(.18,.67,1.),vec3(.83,1.,1.),clamp(.23+.34*flare+.29*lip+.43*excite,0.,1.));
    if (dome) {
      vec3 ice=vec3(.237,.758,1.);
      rim=mix(ice,mix(ice,vec3(1.),.88),clamp(.145+.32*flare+.36*lip+.45*excite+.71*tips,0.,1.));
    }
    if (d>aa) {
      float energy=glow*linePower;
      float density=beamCast+energy;
      vec3 shafts=vec3(.23,.73,1.)*beamCast;
      gl_FragColor=vec4((rim*energy+shafts)/max(.001,density),min(.995,density));
      return;
    }
`,Yt=`
    // The edges are partly transmissive. A grazing reflection picks up
    // the active projector without placing marks over radar labels or faces.
    float inset=smoothstep(.0,.041,-d);
    float beam=glow*linePower;
    float sliver=exp2(-abs(aperture+.014)*100.);
    float edgeLight=halo*.092+sliver*(.034+.033*flare)+contact*.077;
    float interference=.5+.5*sin(1370.*relY+t*3.);
    if(dome)glass=mix(glass,vec3(.237,.758,1.)*light*1.15,.58*optics.z*(1.-feedGain));
    glass+=rim*((dome?.061:.13)*ignition+edgeLight+excite*(.32+.11*interference)+.27*wake);
    glass+=vec3(.061,.25,.38)*beamCast;
    float opacity=shape*mix(.49,mode==2?.991:.967,inset)*transmission*feedGain;
    opacity*=1.-stress*(.14+dropout*.39);
    vec3 lit=mix(max(glass,vec3(0.)),rim,clamp(beam,0.,1.));
    gl_FragColor=vec4(lit,max(opacity,min(.995,beam)));
`;var so=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed, metering;
  uniform vec2 pixels, surface, drive, change;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${Wt}

  float hash(vec2 p) {
    vec3 p3=fract(vec3(p.xyx)*.1031);
    p3+=dot(p3,p3.yzx+33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  float stripe(float d, float w) {
    return 1.-smoothstep(.0,w,abs(d));
  }
  // A fixed line count gives the beam the same visual weight on 720p,
  // 1080p and UHD TVs. Phosphor triads remain locked to physical pixels.
  float rows() { return min(mode==4?272.:mode==2?218.:176.,floor(pixels.y*surface.y/3.)); }
  vec3 phosphors(vec2 st, float light) {
    float line=st.y*rows();
    float distanceToBeam=abs(fract(line)-.5);
    // Bright beams spread into the gaps. Shadows retain pronounced dark lines.
    float width=.11+.165*smoothstep(.08,.96,light);
    float gap=smoothstep(width,.51,distanceToBeam);
    float depth=mode==4?.26:mode==2?.38:.65;
    float beam=1.+depth*(.35-gap);
    float roll=fract(st.y+t*.173);
    float hum=.98+.16*stripe(roll-.71,.081)-.092*stripe(roll-.798,.047);
    float slot=floor(gl_FragCoord.x+.5*mod(floor(line),2.));
    vec3 mask=cos(slot*2.094395+vec3(0.,2.094395,4.18879));
    return beam*hum*(vec3(1.)+.12*mask);
  }
  void signal() {
    // Measure the light in units of image height, so the phosphor line
    // and its spill keep their weight from a 720p wall to a 4K TV.
    vec2 delta=screen-vec2(.5,center);
    vec2 extent=pixels*surface;
    vec2 st=delta/surface+.5;
    vec2 p=abs(delta*pixels)/extent.y;
    float aspectRatio=extent.x/extent.y;

    ${_t}
    float field=floor(t*24.);
    float line=floor(gl_FragCoord.y*.63);
    float tracking=fract(st.y+.72*t);
    float tear=stripe(tracking-.48,.043)+.46*stripe(tracking-.55,.012);
    float flutter=hash(vec2(line,field))-.5;
    float band=hash(vec2(floor(line/14.),field*.21))-.5;
    float snow=hash(vec2(floor(gl_FragCoord.x*.62),line)+field)-.5;
    float jitter=stress*(.005*flutter+.021*band+.057*tear)+fault*.0013*flutter;
    float dropout=smoothstep(.86,1.,hash(vec2(line*.18,field)))*tear;
    float snowGain=.047+.118*fault+stress*(.2+tear*.48);

    // An empty carrier is only for a missing or still-loading source.
    if(mode==3){
      if(change.x<0.)discard;
      float wave=.5+.5*cos(relY*rows()*6.283);
      vec3 residue=vec3(.053,.116,.149)*(.84+snow*.96)+rim*(glow+.12*wave+.15*excite);
      gl_FragColor=vec4(residue,transmission*min(1.,max(glow*.82,shape*feedGain*(.29+.19*phase))));
      return;
    }

    // Fields. The new picture is already full size. Its two scan fields
    // briefly disagree about horizontal sync while the old ones decay.
    float age=change.y;
    float parity=mod(floor(st.y*162.),2.);
    float tail=1.-smoothstep(.45,1.,age);
    float chromaDrag=0.;
    if(change.x!=0.){
      float offsetSign=2.*parity-1.;
      float errorX=hash(vec2(floor(st.y*288.),82.))-.5;
      if(change.x<0.){
        st.x+=offsetSign*(.005+.018*age)+.002*errorX;
        st.y+=offsetSign*.0019;
      }else{
        float lock=exp2(-age*8.)*tail;
        st.x+=lock*(offsetSign*.0035+.0016*errorX);
        chromaDrag=.0045*lock;
      }
    }
    // Deflection toward the corners bends the raster on the face of
    // the tube. The picture can lose sync independently of the glass.
    vec2 offset=st-.5;
    float radius=dot(offset,offset);
    st+=offset*(radius-.18)*(mode==1?.116:mode==4?.07:.046);
    vec2 raster=st;
    float row=st.y*rows();
    float run=hash(vec2(floor(row),field))-.5;
    float drift=.00039*sin(st.y*24.+t*3.2)+.00082*run;
    st.x+=jitter+drift*(mode==1?1.:.34);
    st.y+=(.5-fract(row))*(mode==1?.46:.1)/rows();
    float syncY=stress*.019*sin(field*1.9)+stress*.007*sin(st.y*56.+field);
    st.y+=syncY;
    vec2 picture=st;
    vec3 jump=vec3(0.);
    float bottom=.070;
    if (mode==1) {
      picture.y=(st.y-bottom)/(1.-bottom);
      float fit=aspectRatio/((1.-bottom)*aspect);
      picture.x=(picture.x-.5)*min(1.,fit)+.5;
      picture.y=(picture.y-.96)*min(1.,1./fit)+.96;
    } else if (mode==4) {
      vec2 axis=.5-picture;
      float distanceToCenter=length(axis);
      picture+=drive.x*log(.5*distanceToCenter+.75)*axis/max(.00001,distanceToCenter);
      if (drive.y>0.) {
        vec3 s=sin(picture.y*vec3(10.,1.,4.)+t);
        vec3 wave=clamp(tan(picture.y*vec3(12.,30.,14.)+t),-2.,2.);
        jump=drive.y*s*wave*sin(picture.y*vec3(50.,23.,42.)+t)/1024.;
      }
    } else if (mode==2) {
      // The tactical painter has already reserved the real frame's margins.
      // Preserve all of the compass, scale marks and the side contact lists.
      picture=(st-.5)*mix(vec2(1.),vec2(.92,.835),framed)+vec2(.5,center);
    }

    // The luminance channel is sharper than the chroma. Each electron
    // gun converges best near the center. Warm highlights bleed right.
    float shift=(.00092+radius*.0037+fault*.0011+stress*.0038)*(mode==1?1.:.50);
    shift+=chromaDrag;
    vec2 split=vec2(shift,offset.y*shift*.58);
    vec3 color=texture2D(feed,picture+vec2(jump.g,0.)).rgb;
    vec3 left=texture2D(feed,picture-split+vec2(jump.b,0.)).rgb;
    vec3 right=texture2D(feed,picture+split+vec2(jump.r,0.)).rgb;
    vec3 afterglow=texture2D(feed,picture-3.8*split).rgb;
    color=mix(color,vec3(right.r,color.g,left.b),mode==1?.84:.54);
    color=mix(color,(left+right)*.5,.16);
    color=mix(color,afterglow,.074+.116*stress);
    vec2 scatter=vec2(2.4/pixels.x,2.4/pixels.y);
    vec3 bloom=.25*(texture2D(feed,picture+scatter).rgb+texture2D(feed,picture-scatter).rgb+
      texture2D(feed,picture+vec2(scatter.x,-scatter.y)).rgb+
      texture2D(feed,picture+vec2(-scatter.x,scatter.y)).rgb);
    // Render targets sample in linear light. The vintage monitor treats
    // its input as a video signal, just like the canvas and GIF paths.
    if (linearFeed) {
      color=sRGBTransferOETF(vec4(max(color,vec3(0.)),1.)).rgb;
      bloom=sRGBTransferOETF(vec4(max(bloom,vec3(0.)),1.)).rgb;
    }
    color+=bloom*bloom*.175;
    bool scope=mode==1 && st.y<bottom;
    if (scope) {
      float traceY=(raster.y+syncY)/bottom;
      // One byte per audio sample, with a soft green phosphor bloom. The
      // derivative keeps steep crossings connected even on a 4K screen.
      float sampleV=(texture2D(trace,vec2(st.x,.5)).r*255.-128.)/127.;
      float center=.5+.43*sampleV-.008*sin(st.x*132.+t*12.);
      float d=abs(traceY-center);
      float core=1.-smoothstep(.011,.03+min(.15,fwidth(center)*.58),d);
      color=(vec3(.34,1.,.54)*core + vec3(.035,.30,.11)*exp(-d*16.))*1.44;
    }
    float light=dot(color,vec3(.23,.68,.09));
    vec3 glass=mix(color,vec3(light),.115+fault*.45);
    // Cool phosphor lift below the blacks and a broad falloff at the lip.
    glass=glass*vec3(1.00,1.125,1.11)+vec3(-.012,.022,.027);
    glass*=mix(phosphors(raster,light),vec3(1.),scope?.78:0.)*(1.-1.21*pow(radius,1.26));
    // A soft reflection on the curved glass should survive downscaling.
    float upper=stripe(raster.y+.078*offset.x-.87,.08);
    glass+=vec3(.03,.048,.055)*upper*smoothstep(.20,.50,-offset.x);
    glass+=vec3(.02,.044,.047)*stripe(fract(raster.y+t*.173)-.706,.034);
    glass=glass*brightness*(1.-stress*(.09+dropout*.52)) + snow*snowGain;
    glass+=vec3(.13,.19,.19)*stress*tear*(flutter+.61);

    if(change.x!=0.){
      float energy=dot(max(glass,vec3(0.)),vec3(.25,.64,.11));
      if(change.x<0.){
        float held=exp2(-age*mix(6.5,2.05,parity))*tail*mix(.44,1.28,parity);
        float amount=held*(1.1*clamp(energy-.068,0.,1.)+.08*energy);
        vec3 tint=mix(vec3(.39,.89,1.),vec3(.32,1.,.64),parity);
        float mask=smoothstep(.0,.012,-d)*transmission*feedGain;
        gl_FragColor=vec4(min(tint*amount*mask,vec3(.95)),0.);
        return;
      }
      float k=exp2(-age*5.1)*tail;
      glass=mix(glass,vec3(.33,1.22,.83)*energy,.82*k);
      glass*=1.+k*(.18-.26*parity);
    }
    ${Yt}
  }
  void main() {
    signal();
    // Average light in linear space. A few hot lamps on a dark set
    // would otherwise disappear when the light map is blurred.
    if(metering)gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
  }
`;function lo(e){let r=new at(e);return r.generateMipmaps=!1,r.minFilter=ge,r.needsUpdate=!0,r}function Ut(e,r){return e?.rigTexture?e.rigTexture:e?.drawn!=null||e?.rigShown?e:r?.naturalWidth&&r.complete?r:null}function Ht(e){return e!=="hail"?!0:!!Ut(document.querySelector(".channel .actor"),document.querySelector(".channel img"))}function It(e,r){let t={optics:{value:new U},lift:{value:new H},emitter:{value:new U(1,0,0)},lamps:{value:new U},feed:{value:null},linearFeed:{value:!1},metering:{value:!1},trace:{value:null},pixels:{value:new H},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},change:{value:new H},phase:{value:0},drive:{value:new H},surface:{value:new H},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},c=new Y(new se(2,2),new Z({uniforms:t,depthWrite:!1,transparent:!0,blendSrc:tt,blendDst:De,blendSrcAlpha:et,blendDstAlpha:De,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:so}));c.visible=!1,c.frustumCulled=!1,c.renderOrder=-1;let d,f,g,p;function x(){if(!g)return;t.trace.value?.dispose(),t.trace.value=null;let s=g;g=null,s.gpuUntil=0,s.projectedHail=null,s.onProjectionEnd?.()}function a(){c.visible=!1,f?.isTexture||t.feed.value?.dispose(),t.feed.value=null,f=d=null,p=void 0,x()}function o(s,v,w,u,l,h,n,i,m,y,T=ke(i,void 0,v)){let{id:F,phase:M,live:R}=i,C=F==="hail"&&R&&s.hail?.onScreen,j=F==="hail"&&!R&&g?.projectedHail,P=C||j,z=j&&!He(j,s.hail),B=C?document.querySelector(".channel #signal"):j?g:null,L=Ie(F),E=L&&(R?document.querySelector("#tactical-feed"):f?.id==="tactical-feed"&&f);E&&!R&&E.isConnected===!1&&s.time!==p&&(kt(E,{...s,view:F},l),E.frameChanged=!0),E&&(p=s.time);let D=P&&!z&&document.querySelector(".channel img"),W=P&&!z&&document.querySelector(".channel .actor");W&&(W.tvRenderer=e);let G=z?f:y||E||Ut(W,D),b=G?P?1:L?2:4:3;if(c.visible=!!F&&M>0,y){let{warp:S,glitch:A}=xt(!u&&s.classic?s.player:null);t.drive.value.set(S,A)}let k=i.side===-1;if(c.renderOrder=k?-.5:-1,c.material.blending=k?Je:Qe,t.change.value.set(i.side??0,i.exchange?.age??1),t.phase.value=M,t.optics.value.set(T.kind,T.progress,T.settled),t.lift.value.set(T.spread??1,T.exposure??1),t.lamps.value.set(T.bottom,T.middle,T.top),r&&l){let S=18/(18-r.z);t.emitter.value.set(r.x*S/(16*m.width),(.5+r.y*S/9-m.center)/m.height,.715*S/(9*m.height))}if(t.surface.value.set(m.width,m.height),t.center.value=m.center,t.mode.value=b,t.pixels.value.set(h,n),z||(t.t.value=u?0:w),t.stress.value=v.stress,t.fault.value=v.fault,t.brightness.value=v.brightness,t.framed.value=Number(l),!z&&(G!==f||d!==D?.currentSrc)&&(f?.isTexture||t.feed.value?.dispose(),t.feed.value=G?.isTexture?G:G?lo(G):null,t.linearFeed.value=!!G?.isTexture,t.aspect.value=W?.width/W?.height||D?.naturalWidth/D?.naturalHeight||16/9,f=G,d=D?.currentSrc),(L||R||j&&!z)&&G?.frameChanged&&(t.feed.value.needsUpdate=!0,G.frameChanged=!1),B!==g){if(x(),B){B.voltages=new Uint8Array(1200).fill(128),B.silent=!0;let S=new Te(B.voltages,B.voltages.length,1,be);S.magFilter=S.minFilter=ge,S.needsUpdate=!0,t.trace.value=S}g=B}if(C&&B){let{id:S,session:A,npc:q,name:V,portrait:X}=s.hail;B.projectedHail={id:S,session:A,npc:q,name:V,portrait:X}}return B&&(B.gpuUntil=performance.now()+300),!z&&B?.frameChanged&&(t.trace.value.needsUpdate=!0,B.frameChanged=!1),G}return{mesh:c,update:o,reset:a}}function Ot(e,r){let t=new re(59,1.7777777777777777,.1,700),c=t.clone(),d=new oe;d.userData.linearSky=!0;let f,g,p,x,a,o,s;function v(){f?.reset(),p=a=s=void 0,g?.dispose(),g=null}function w(u,l,h,n,i,m,y,T,F){let M=a==null?0:Math.min(.1,Math.max(0,(n-a)/1e3)),[R,C]=u.split("/");(!p||Ce(p,l)||i<x-.5||n-a>1500)&&(p&&f?.reset(),p=null,o=n);let j=l.view===C?l:{...l,view:C},P=h.quality==="low"||h.quality==="auto"&&T<=740,z=h.quality==="fsr2"?1:(h.renderScale??100)/100,B=Math.max(1,Math.round(T*z)),L=Math.max(1,Math.round(F*z));c.aspect!==B/L&&(c.aspect=B/L,c.updateProjectionMatrix()),c.userData.outputHeight=F;let E=Oe.includes(C)&&r?.(c,l,C,m),D=E?c:t;E||(f??=ze(d,t),(l!==p||u!==s)&&f.sync(j)),p=l,s=u,x=i,a=n,g||(g=new ue(B,L,{colorSpace:fe,generateMipmaps:!0,minFilter:ce})),(g.width!==B||g.height!==L)&&g.setSize(B,L),D.aspect!==B/L&&(D.aspect=B/L,D.updateProjectionMatrix()),E||f.draw(j,M,i,(n-o)/1e3,0,void 0,m,{chase:R==="chase",still:y,low:P,hud:h.flightHud});let W=e.getRenderTarget(),G=e.toneMappingExposure;try{e.toneMappingExposure=1.07,e.setRenderTarget(g),e.render(E||d,D)}finally{e.setRenderTarget(W),e.toneMappingExposure=G}return g.texture}return{reset:v,render:w}}function Xt(e,r,t){function c(){let x=It(e,r),a="",o;function s(){a&&(x.reset(),a.includes("/")&&o?.reset(),a="")}function v(w,u,l,h,n,i,m,y,T,F,M,R){if(a!==F.id&&s(),a=F.id,!a)return null;let C;return a.includes("/")&&(o||=Ot(e,t),C=o.render(a,w,l,h,n,i,m,y*M.width,T*M.height)),x.update(w,u,n,i,l.frame,y,T,F,M,C,R)}return{get id(){return a},mesh:x.mesh,show:v,clear:s}}let d=c(),f=c(),g=[d.mesh,f.mesh];function p(x,a,o,s,v,w,u,l,h,n,i,m){let{id:y,exchange:T}=n;if(y&&(y===f.id||d.id===T?.from)){let C=d;d=f,f=C}let F;if(T){let C={...n,id:T.from,side:T.waiting?0:-1,live:!1};F=f.show(x,a,o,s,v,w,u,l,h,C,i,m)}else f.clear();let M=T&&!T.waiting?{...n,side:1}:n,R=d.show(x,a,o,s,v,w,u,l,h,M,i,m);return T?.waiting&&(d.mesh.visible=!1),{source:R,outgoing:F}}return{meshes:g,draw:p,reset(){d.clear(),f.clear()}}}function Fe(){let e=new ft;e.moveTo(0,4.02),e.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),e.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),e.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),e.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),e.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let r=e.getPoints(24);return r.concat(r.slice(1,-1).reverse().map(t=>new H(-t.x,t.y)))}var co=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],fo=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function qe(e,r,t){let c=[],d=[],f=[],g=[],p=e.length,x=new te(t);for(let o=0;o<r.length;o++){let[s,v,w]=r[o];for(let u=0;u<p;u++){let l=e[(u+1)%p].clone().sub(e[(u+p-1)%p]).normalize(),h=e[u].x-s*l.y,n=e[u].y+s*l.x,i=Math.max(0,Math.abs(h)-4.63),m=n<0?Math.exp(-i*5-Math.max(0,n+3.78)*9):0,y=w*(1-.74*m);if(c.push(h,n,v),d.push(x.r*y,x.g*y,x.b*y),f.push((h+v*.72)*.68,(n-v*.7)*.68),!o)continue;let T=(o-1)*p+u,F=(o-1)*p+(u+1)%p;g.push(T,F,T+p,F,F+p,T+p)}}let a=new J;return a.setAttribute("position",new O(c,3)),a.setAttribute("color",new O(d,3)),a.setAttribute("uv",new O(f,2)),a.setIndex(g),a.computeVertexNormals(),a}function uo(){let e=245,r=new Uint8Array(256*256);for(let c=0;c<r.length;c++)e=Math.imul(e,1664525)+1013904223>>>0,r[c]=e>>>24;let t=new Te(r,256,256,be);return t.wrapS=t.wrapT=ot,t.generateMipmaps=!0,t.minFilter=ce,t.magFilter=ge,t.needsUpdate=!0,t}function Nt(e,r){let t=Fe();function c(g,p,x,a,o){let s=new Y(qe(t,x,p),new N({vertexColors:!0,roughness:a,metalness:o}));s.name=g,e.add(s)}c("Ferrule",9936296,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66),c("Pinstripe",8029068,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58);let d=e.children[1].material,f=r.children[0].material;d.color.setHex(8949402),d.roughness=.47,d.metalness=.38,d.bumpScale=.0019,f.color.copy(d.color).multiplyScalar(1.18),f.bumpMap=d.bumpMap,f.bumpScale=.00112,f.roughness=.47,f.metalness=.247,r.children[1].material.roughness=.43,e.children[0].material.roughness=.29}function Zt(){let e=new I;e.name="Viewscreen recess";let r=Fe();return e.add(new Y(qe(r,co,3420982),new N({vertexColors:!0,roughness:.46}))),e.add(new Y(qe(r,fo,11908017),new N({vertexColors:!0,roughness:.8,bumpMap:uo(),bumpScale:.0032}))),e}function po(e){let r=e.children[1].geometry.attributes.position,t=[];for(let a=0;a<r.count;a++)Math.abs(r.getX(a))<2e-4&&r.getY(a)<-3.4&&t.push(new U().fromBufferAttribute(r,a));let c=a=>t.reduce((o,s)=>Math.abs(s.y-a)<Math.abs(o.y-a)?s:o),d=c(-3.475),f=c(-3.584),g=f.clone().lerp(d,.453),p=d.clone().sub(f).normalize(),x=new U(0,-p.z,p.y);return{center:g,up:p,normal:x}}function mo(e){let r=[],t=[],c=[];function x(v,w,u,l,h){let n=r.length/3;for(let[m,y,T]of l){let F=r.length/3,M=new te(T);for(let R=0;R<u;R++){let[C,j]=h(R,m);if(r.push(v+C,j,w+y),t.push(M.r,M.g,M.b),F===n)continue;let P=F+R,z=F+(R+1)%u;c.push(P-u,z-u,P,z-u,z,P)}}let i=r.length/3-u;for(let m=1;m<u-1;m++)c.push(i,i+m,i+m+1)}function a(v,w,u,l,h,n){x(v,w,20,n,(i,m)=>{let y=Math.floor(i/5),T=(y+i%5/4)*Math.PI/2,F=Math.max(1e-4,h-m);return[(y===0||y===3?1:-1)*(u*.5-h)+F*Math.cos(T),(y<2?1:-1)*(l*.5-h)+F*Math.sin(T)]})}function o(v,w,u,l,h){x(v,w,u,h,(n,i)=>{let m=l+n*2*Math.PI/u;return[i*Math.cos(m),i*Math.sin(m)]})}a(0,0,e.x*2,e.y*2,e.z,[[0,-.012,593428],[.002,.003,2435122],[.006,.008,10267325],[.01,.008,13949921],[.015,.007,6779260],[.019,.004,3621970],[.021,.002,593685],[.024,-.012,1580328],[.027,-.039,527637],[.034,-.048,1119514],[.04,-.052,527120]]);for(let v of[-1,1]){a(v*(e.x-.099),-.051,.109,.121,.033,[[0,0,593428],[.004,.011,3423305],[.009,.012,4870239],[.011,.013,1713715]]);let w=v*(e.x-.096),u=.026;o(w,-.031,20,0,[[u*1.3,0,1053981],[u*1.22,.003,593428],[u,.003,10267325],[u*.85,.007,13949921],[u*.7,.008,3423305],[u*.56,.007,3422538]]),o(w,-.024,6,.34*w,[[u*.52,.001,1053981],[u*.45,.002,66825]]),a(v*(e.x-.17),-.044,.019,.089,.009,[[0,0,2106410],[.002,.004,9661001],[.004,.005,13148523],[.006,.006,4536617]])}a(0,-.049,.666,.145,.071,[[0,0,593428],[.003,.015,1053981],[.006,.023,10267325],[.011,.024,2107704],[.016,.023,13145943],[.021,.021,1251876]]);let s=new J;return s.setIndex(c),s.setAttribute("position",new O(r,3)),s.setAttribute("color",new O(t,3)),s.computeVertexNormals(),s}function ho(){let e=new dt(0,1,80,16),{position:r,normal:t,uv:c}=e.attributes,d=.307,f=.059,g=.036,p=new U;for(let x=0;x<r.count;x++){let a=r.getX(x),o=r.getY(x),s=Math.sqrt(Math.max(0,1-a*a-o*o));r.setXYZ(x,a*d,o*f,s*g),c.setXY(x,a,o),p.set(a/d,o/f,s/g).normalize(),t.setXYZ(x,p.x,p.y,p.z)}return e}function go(e){let r=new N({vertexColors:!0,roughness:.38,metalness:.56});return r.onBeforeCompile=t=>{t.uniforms.lensPower=e.power,t.uniforms.lensColor=e.tint,t.fragmentShader=`uniform vec3 lensColor;uniform float lensPower;
`+t.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      vec3 vv=normalize(vViewPosition),R=reflect(-vv,normal);
      float brush=.085*sin(vViewPosition.y*2260.+sin(vViewPosition.x*317.));
      float fresnel=pow(1.-clamp(dot(normal,vv),0.,1.),3.);
      float bounce=exp(-11.*abs(R.y-.53+.21*abs(R.x)))+.82*exp(-20.*abs(R.y+.42));
      float box=pow(max(0.,dot(R,normalize(vec3(.73*sign(vv.x),.15,.71)))),18.);
      float source=pow(max(0.,dot(R,normalize(vec3(-.52*sign(vv.x),-.24,.92)))),11.);
      float l=dot(diffuseColor.rgb,vec3(.23,.63,.14));
      vec3 studio=vec3(.47,.67,.99)*(.17+1.75*bounce+2.68*box+1.27*fresnel);
      reflectedLight.indirectSpecular+=studio*(.014+l*.66)*(1.+brush);
      reflectedLight.indirectSpecular+=lensColor*lensPower*(.049+l*.46)*(.11+.82*source+.27*fresnel);
    `)},r}var We=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`;function vo(e){return new Z({uniforms:e,vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:We+`
      varying vec3 toward,axis;
      void main(){
        float r=length(st),a=atan(st.y,st.x+.00001);
        vec3 n=normalize(axis),v=normalize(toward),reflected=reflect(-v,n);
        float fres=pow(1.-clamp(abs(dot(n,v)),0.,1.),2.);
        float spec=g((reflected.y-.464+.32*reflected.x)/.085)+.51*g((reflected.y+.41)/.195);
        float beauty=pow(max(.0,dot(reflected,normalize(vec3(-.48,.9,1.)))),39.);
        float gloss=pow(max(.0,dot(reflected,normalize(vec3(.37,-.3,1.)))),25.);
        vec3 c=vec3(.034,.058,.104)+vec3(.27,.44,.68)*fres+vec3(.18,.25,.39)*spec+
          vec3(.5,.7,1.)*beauty+vec3(.86,.63,.4)*gloss;
        float w=r+.091*sin(a*3.+clock*2.65+r*7.)+.04*sin(a*5.-clock*2.3+r*11.);
        float caustic=pow(.5+.5*cos(w*14.-clock*4.),6.);
        c+=vec3(.008,.17,.24)*(.3+caustic*.35+.5*r)+vec3(.12,.43,.52)*g((r-.91)/.043);
        float light=.24+.46*g((r-.39)/.45)+.41*caustic+.56*fres;
        float core=.29*caustic+.65*g((r-.121)/.21)+.53*g((w-.5)/.118);
        float intensity=power*light;
        c=mix(c,tint*min(1.,intensity*1.12)+.44*c,smoothstep(.0,.30,intensity));
        gl_FragColor=vec4(c+vec3(1.)*power*core*.67,1.);
      }`})}function xo(e){return new Z({uniforms:e,depthWrite:!1,transparent:!0,blending:he,vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:We+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})}function wo(e){let r=new Z({uniforms:e,depthWrite:!1,transparent:!0,blending:he,side:xe,vertexShader:`
      uniform vec3 origin;
      uniform vec2 target;
      uniform float spread,deploy;
      varying vec2 st;
      void main(){
        float h=uv.y,u=2.*uv.x-1.;
        float z=mix(origin.z+.085,1.23,h)+.078*(1.-u*u)*sin(h*3.14159);
        float base=origin.y*18./(18.-origin.z);
        float y=mix(base,target.y+.17+.065*(1.-u*u),deploy*h);
        float span=mix(.21,max(.21,target.x*spread),h*deploy);
        st=vec2(1.12*u,h);
        vec3 v=vec3(vec2(st.x*span,y)*(1.-z/18.),z);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,fragmentShader:We+`
      uniform float flash;
      void main(){
        float u=st.x,a=abs(u),h=st.y;
        float roll=.45*cos(13.*u-1.32*clock)+.32*sin(19.*u+.57*clock)+.23*cos(17.*u+clock);
        float feather=1.-smoothstep(.85,1.09,a);
        float cut=(1.-smoothstep(.79,1.,h))*smoothstep(.0,.033,h);
        float swirl=u+roll*.068+.036*sin(8.*h+clock*4.+5.*u);
        float ribs=pow(.5+.5*cos(15.*swirl-clock*1.45),4.);
        // Modulate the strands even at full lock. Each crest fades at
        // both ends so a new one can start without snapping back.
        float climb=pow(.5+.5*cos((h-.083*u*u)*9.-clock*3.52),10.);
        float base=.62/((h+.32)*3.9);
        float haze=(.15+.19*base)*feather*(.80+.78*ribs+.41*climb+.41*roll);
        haze+=.072*g(swirl/.44)+.101*g((a-.982)/.044)+.38*feather*g(h/.132);
        vec3 ink=haze*tint+.072*ribs*g(u/.58)*mix(tint,vec3(1.),.65);
        float strength=max(.00001,max(ink.r,max(ink.b,ink.g)));
        gl_FragColor=vec4(ink/strength,min(1.,power*cut*(1.+.25*flash)*strength));
      }`});r.forceSinglePass=!0;let t=new Y(new se(1,1,46,30),r);return t.name="Dome beam",t.renderOrder=-3,t.frustumCulled=!1,t}function Kt(e,r){let t=po(r),{center:c,up:d,normal:f}=t,g=new U(.5185,.1015,.083),p=c.clone().addScaledVector(f,.011),x=Se(!0),a={origin:{value:p},target:{value:new H(8*x.width,9*(x.center-.5-x.height/2))},tint:{value:new U(.237,.758,1)},power:{value:0},clock:{value:0},spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0}},o=new I,s=new I;o.name="Recessed projector",s.position.copy(c),s.rotation.x=Math.atan2(d.z,d.y);let v=new Y(ho(),vo(a));v.name="Dome lens",v.position.z=-.025,s.add(new Y(mo(g),go(a)),v);let w=wo(a),u=new Y(new se(3.61,1.88),xo(a));u.renderOrder=4,u.position.set(0,p.y*(18-p.z-.13)/(18-p.z),p.z+.13),o.add(s,u,w),e.add(o);let l={value:!1};return{mount:t,size:g,enabled:l,u:a,group:o,update(h,n){o.visible=l.value=h.kind===3,a.power.value=o.visible?h.light:0,w.visible=u.visible=a.power.value>0,o.visible&&(a.clock.value=w.visible?n:0,a.spread.value=h.spread,a.deploy.value=$.smoothstep(h.spread,0,.75),a.flash.value=h.flash,a.travel.value=h.progress)}}}var $t=.36,Le=Fe(),bo=Le.length,_e=(e,r)=>new U().fromBufferAttribute(e,r);function yo(e){let r=e.children[1].geometry.attributes.position,t=[];for(let o=0;o<r.count;o+=bo){let s=_e(r,o);t.push({i:o,d:Math.hypot(s.x-Le[0].x,s.y-Le[0].y)})}function c(o){let s=t.findIndex(h=>h.d>=o),v=t[s-1],w=t[s],u=Le.map((h,n)=>_e(r,v.i+n).lerp(_e(r,w.i+n),(o-v.d)/(w.d-v.d))),l=u.slice(1).map((h,n)=>[u[n],h]).filter(([h,n])=>h.x>6.9&&h.y>n.y);return h=>{let[n,i]=l.find(([m,y])=>m.y>=h&&y.y<=h);return n.clone().lerp(i,(n.y-h)/(n.y-i.y))}}let d=c(.162),f=c(.31),g=o=>d(o).lerp(f(o),.5),p=new Map;function x(o){if(p.has(o))return p.get(o);let s=g(o),v=g(o+.105).sub(g(o-.105)).normalize(),w=f(o).sub(d(o)).cross(v).normalize(),u=v.clone().cross(w).normalize(),l={center:s,across:u,up:v,normal:w};return p.set(o,l),l}function a(o,s,v,w){let u=o.attributes.position,l=o.attributes.normal,h=new U,n=new U;for(let i=0;i<u.count;i++){let{center:m,across:y,up:T,normal:F}=x(v+u.getY(i));h.copy(m).addScaledVector(y,s*u.getX(i)).addScaledVector(F,w+u.getZ(i)),u.setXYZ(i,s*h.x,h.y,h.z),n.copy(F).multiplyScalar(l.getZ(i)).addScaledVector(y,s*l.getX(i)).addScaledVector(T,l.getY(i)).normalize(),l.setXYZ(i,n.x*s,n.y,n.z)}}return{fit:a,...x($t)}}function To(e){let r=new J,t=[],c=0;for(let d of e){for(let f of d.index.array)t.push(f+c);c+=d.attributes.position.count}for(let[d,{itemSize:f}]of Object.entries(e[0].attributes)){let g=new Float32Array(c*f),p=0;for(let x of e){let a=x.attributes[d].array;g.set(a,p),p+=a.length}r.setAttribute(d,new Ee(g,f))}return r.setIndex(t),r}function Mo(e,r,t){let c=new N({vertexColors:!0,metalness:.44,roughness:.39}),d=new N({vertexColors:!0,metalness:.13,roughness:.54}),f=new N({color:12435911,metalness:.27,roughness:.32}),g=new N({color:1316122,metalness:.16,roughness:.56});c.onBeforeCompile=l=>{l.uniforms.sideLight=t,l.fragmentShader=`uniform vec3 sideLight;
`+l.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)};let p=new Z({uniforms:{signal:t},vertexShader:`
     attribute vec3 cell;
     varying vec3 weights;
     varying vec2 lens;
     varying vec3 n, eye;
     void main(){
       lens=uv;
       weights=cell;
       n=normalMatrix*normal;
       vec4 view=modelViewMatrix*vec4(position,1.);
       eye=-view.xyz;
       gl_Position=projectionMatrix*view;
     }`,fragmentShader:`
     uniform vec3 signal;
     varying vec3 weights;
     varying vec2 lens;
     varying vec3 n,eye;
     float sq(float x){return x*x;}
     void main(){
      float x=lens.x, y=lens.y;
      vec3 N=normalize(n), V=normalize(eye);
      float mu=max(dot(N,V),0.);
      vec3 R=reflect(-V,N);
      float side=sign(-eye.x);
      // Reeds inside the diffuser. Suppress only the fine fluting if
      // a rib projects smaller than a couple of screen pixels.
      float phase=18.*y+.37*x*x;
      float rods=.5+.5*sin(3.14159*phase)*(1.-smoothstep(.68,1.4,fwidth(phase)));
      float ribs=smoothstep(.14,.86,rods);
      float power=dot(weights,signal);
      float core=exp(-sq(x*1.87)-sq(y*1.36));
      float transmission=(1.-.51*pow(abs(x),3.))*(1.-.5*pow(abs(y),5.))*(.30+.70*mu);
      vec3 shell=vec3(.029,.085,.141)*(.84+.22*ribs);
      vec3 blue=vec3(.14,.76,1.)*(.81+.20*ribs);
      vec3 hot=vec3(.92,.99,1.)*sqrt(core)*(.42+.58*ribs);
      // Reflections move to opposite shoulders of the two lenses.
      float streak=exp(-sq((R.x*side+.148)/.187))*(1.-.36*y*y);
      float sky=max(0.,dot(R,normalize(vec3(.37*side,.59,.78))));
      vec3 reflection=vec3(.37,.45,.52)*(.72*streak+.26*pow(sky,8.));
      reflection+=vec3(.036,.19,.25)*min(power*3.,1.)*streak;
      gl_FragColor=vec4((shell+pow(power,.58)*blue+hot*power)*transmission+reflection,1.);
     }`}),x=new Z({transparent:!0,blending:he,depthWrite:!1,uniforms:{signal:t},vertexShader:"varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`}),a=.021,o=new Map;function s(l,h,n,i,m=0){o.has(l)||o.set(l,[]),r.fit(h,n,i,m+(l===d?0:a)),o.get(l).push(h)}function v(l,h,n,i){let m=new J;return m.setAttribute("position",new O(l,3)),n&&m.setAttribute("color",new O(n,3)),i&&m.setAttribute("uv",new O(i,2)),m.setIndex(h),m.computeVertexNormals(),m}function w(l,h,n,i,m,y,T,F=!0){let M=[],R=[],C=[],P=m>1?9:1,z=28+2*P;for(let[B,L,E]of T){let D=new te(E),W=y-B,G=i/2-y,b=m/2-y,k=M.length/3;for(let S=0;S<4;S++){let A=[1,-1,-1,1][S],q=S<2?1:-1;for(let V=0;V<=6;V++){let X=(S+V/6)*Math.PI/2;M.push(A*G+Math.cos(X)*W,q*b+Math.sin(X)*W,L)}if(S%2)for(let V=1;V<=P;V++)M.push(A*(G+W),q*b*(1-2*V/(P+1)),L)}for(let S=0;S<z;S++){if(R.push(D.r,D.g,D.b),!k)continue;let A=k-z+S,q=k-z+(S+1)%z;C.push(A,q,A+z,q,q+z,A+z)}}if(F){let B=M.length/3-z;for(let L=1;L<z-1;L++)C.push(B,B+L,B+L+1)}s(l,v(M,C,R),h,n)}function u(l,h,n){let i=[],m=[],y=[];for(let C=0;C<=14;C++){let j=(C-7)/7,P=(1-Math.pow(1-Math.abs(j),2.5))*Math.sign(j),z=Math.max(0,(Math.abs(P)-.934)/.066);for(let B=0;B<=16;B++){let L=B/16*2-1,E=.047+.026*Math.sqrt(Math.max(0,1-L*L))-.008*z*z-.01*Math.pow(L,12);if(i.push(.0475*L*(.6+.4*Math.sqrt(Math.max(0,1-z*z))),.326*P,E),m.push(L,P),C&&B){let D=C*17+B;y.push(D-16-2,D-16-1,D-1,D-16-1,D,D-1)}}}let M=v(i,y,null,m),R=new Float32Array(M.attributes.position.count*3);for(let C=0;C<M.attributes.position.count;C++)R[3*C+n+1]=1;M.setAttribute("cell",new Ee(R,3)),s(p,M,l,h)}for(let l of[-1,1]){let h=$t;w(d,l,h,.194,2.57,.063,[[.005,-.013,855832],[0,-.005,2500919],[0,.005,1579297],[.004,.012,3618628],[.008,.013,1645092],[.014,.013,921619]]),w(c,l,h,.172,2.534,.054,[[.002,.004-a,921878],[0,.012-a,4014410],[0,.015-a,5527650],[0,.018,10132643],[0,.024,7831176],[.001,.027,4737876],[.002,.033,10267330],[.005,.038,13358304],[.007,.04,10198956],[.01,.04,6580852],[.011,.039,3224896],[.014,.036,1316640],[.015,.034,1250841]]);for(let n=-1;n<=1;n++){let i=h+n*.715;w(c,l,i,.136,.695,.031,[[0,.033,1579810],[.001,.041,3355195],[.004,.045,10001573],[.008,.046,6449014],[.011,.045,2632242],[.016,.039,1321015],[.018,.037,463390]]),u(l,i,n)}for(let n of[-1,1]){let i=h+n*1.148;s(f,new ct(.027,.034,.015,24).rotateX(Math.PI/2),l,i,.039),s(g,new lt(.038,.008,.003).rotateZ(l*.58),l,i,.047),w(c,l,h+.3575*n,.14,.014,.006,[[0,.034,1379858],[.002,.044,7436421],[.005,.045,11315373]])}s(x,new se(2.36,3.6),l,h,.078)}for(let[l,h]of o){let n=new Y(To(h),l);n.name=l===p?"Projector lenses":l===x?"Projector glow":"Projector housing",e.add(n),h.forEach(i=>i.dispose())}return l=>{c.emissive.setRGB(5e-4*l,.006*l,.014*l),f.emissive.setRGB(.006*l,.045*l,.074*l),x.visible=l>0}}function Qt(e,r){let t=yo(r),c=t.center.clone().addScaledVector(t.normal,.094),d={value:new U},f=Kt(e,r),g=new I;g.name="Side projectors",e.add(g);let p;return{mount:t,cells:d,point:c,dome:f,update(x,a=0){f.update(x,a),d.value.set(x.bottom,x.middle,x.top),g.visible=!f.enabled.value,g.visible&&(p??=Mo(g,t,d),p(x.light))}}}var Bo=`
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
`,So=`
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
`;function Jt(e,r,t,c,d){let{mount:f,cells:g,dome:p}=d,x={value:0},a={uDome:p.enabled,uTravel:p.u.travel,uDrive:p.u.power,uLens:p.u.origin,uCast:p.u.tint,uLipCenter:{value:p.mount.center},uLipUp:{value:p.mount.up},uSize:{value:p.size},...t.uniforms,uAlarm:x,uCells:g,uBulbs:{value:c.bulbs},uAxes:{value:c.axes},uSeat:{value:new H(Ge.x,Ge.y)},uCenter:{value:f.center},uAcross:{value:f.across},uUp:{value:f.up}};function o(s,v){let w=s.material;w.customProgramCacheKey=()=>"bridge-surround-"+v,w.onBeforeCompile=u=>{Object.assign(u.uniforms,a),u.fragmentShader="#define PART "+v+`
`+Bo+u.fragmentShader.replace("#include <aomap_fragment>",So).replace("#include <tonemapping_fragment>",`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)}}return e.children.forEach((s,v)=>o(s,v<2?v:3)),o(r.children[0],2),o(r.children[1],4),x}var Ye={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},Re=.72,eo=Math.sqrt(1-Re*Re);function Pe(e,r,t){let c=$.smoothstep(Math.abs(e),4.66,4.96);return[e*(1+(.023-.056*c)*r),-3.93+Re*r+eo*t,Math.max(.31,.575-eo*r+Re*t)]}function to([e,r,t,c,d],f=0){let g=d-f,p=t/2-d,x=c/2-d,a=[];for(let o=0;o<4;o++){let s=e+(o===0||o===3?p:-p),v=r+(o<2?x:-x);for(let w=0;w<=4;w++){let u=(o+w/4)*Math.PI/2;a.push(new H(s+g*Math.cos(u),v+g*Math.sin(u)))}}return a}function oo(){let e=new I;e.name="Viewscreen indicator desk",e.userData.lamps=[];let r=new Map;function t(o,s,v){let w=new N({roughness:s,vertexColors:!0});w.name=o,v&&(w.userData.lamp=v,w.emissive.setHex(Ye[v]),w.emissiveIntensity=v==="alert"?.55:.48);let u={material:w,positions:[],colors:[],indices:[]};return r.set(o,u),u}let c=t("Warm grey enamel",.81),d=t("Bakelite",.71),f={};for(let o of Object.keys(Ye))f[o]=t(o,.54,o);function g(o,s,v,w,u=Pe,l=[]){let{positions:h,colors:n,indices:i}=o,m=new te(s);function y(T,F,M){h.push(...u(T.x,T.y,F)),n.push(M*m.r,M*m.g,M*m.b)}for(let T=0;T<w.length;T++){let[F,M,R=1]=w[T],C=to(v,M),j=C.length,P=h.length/3;for(let z=0;z<j;z++)if(y(C[z],F,R),T){let B=P+z-j,L=P+(z+1)%j-j;i.push(B,L,B+j,L,L+j,B+j)}if(!(T!==w.length-1||!l))if(l.length){let z=l.map(B=>to(B));for(let B of z)for(let L of B)y(L,F,R);for(let[B,L,E]of ut.triangulateShape(C,z))i.push(P+B,P+L,P+E)}else{let z=h.length/3;y(new H(v[0],v[1]),F,R);for(let B=0;B<j;B++)i.push(z,P+B,P+(B+1)%j)}}}let p=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];g(c,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(o,s,v)=>[o,s,v]),g(c,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],Pe,p);for(let o of p)g(c,11576728,o,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],Pe,null),g(d,2565159,o,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function a(o,s,v,w,u,l=.012){let h=Ye[u];g(d,1315349,[o,s,v+.022,w+.022,l+.01],[[-.04,0,.58],[-.033,.007,.85]]),g(f[u],h,[o,s,v,w,l],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[n,i,m]=Pe(o,s,-.025);e.userData.lamps.push({x:n,y:i,z:m,w:v,h:w,lamp:u,color:h})}for(let o of[.068,-.058])a(-3.98,o,.59,.092,"power"),a(2.65,o,.298,.092,"power");a(-3.417,.073,.222,.104,"port"),a(-3.155,.073,.222,.104,"port"),a(-2.593,.073,.497,.137,"power"),a(3.536,.031,.51,.151,"starboard"),a(4.052,.031,.368,.151,"power");for(let o of[-.61,0,.61])a(o,-.034,.202,.09,o?"alert":"radio",.032);for(let[o,{positions:s,colors:v,indices:w,material:u}]of r){let l=new J;if(l.setAttribute("position",new O(s,3)),l.setAttribute("color",new O(v,3)),u===c.material){let n=[];for(let i=0;i<s.length;i+=3){let m=s[i+2];n.push((s[i]+m*.72)*.68,(s[i+1]-m*.7)*.68)}l.setAttribute("uv",new O(n,2))}l.setIndex(w),l.computeVertexNormals();let h=new Y(l,u);h.name=o,e.add(h)}return e}function ko(e,r){let t=new Me({alpha:!0,antialias:!0,powerPreference:"high-performance"}),c=t.domElement;c.style.removeProperty("display"),c.id="viewscreen",c.setAttribute("aria-hidden","true"),document.body.append(c),t.toneMapping=we,t.toneMappingExposure=.95;let d=new oe,f=new re($.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);f.position.z=18;let g=oo(),p=Zt();Nt(p,g);let x=new I;x.add(p,g),d.add(x);let a=Ft(x,e),o=Qt(x,p),s=Xt(t,o.point,r),v=Vt(s.meshes),w=Jt(p,g,v,a,o),u=Pt(d,g,a),l=zt(),h=Dt(d);d.add(...s.meshes,l.mesh),t.compileAsync(s.meshes[0],f,d).catch(()=>{}),t.compileAsync(o.dome.group,f,d).catch(()=>{});let n=-1/0,i,m,y,T=!1,F=!1,M,R=!1;function C(z){if(!(!r?.prepare||R))try{!M&&z.player.berth&&(M=qt(t)),M&&r.prepare(M,z)}catch(B){R=!0,M?.cancel(),M=null,console.warn("Could not preload dock cameras",B)}}function j(){M?.cancel(),M=null,F=!1,h.clear(),s.reset(),a.reset(),v.reset(),T=!1,c.hidden=!0,document.body.classList.remove("tv-feed-ready"),c.dataset.projection="window",n=-1/0}function P(z,B,L,E,D,W,G,b,k,S){let{frame:A,projectionStyle:q}=D,V=k.id,X=ve(D,b),{width:ae,height:Q}=me(D,innerWidth,innerHeight,devicePixelRatio,b),ee=c.hidden||F||q!==m||A!==y||V!==i||c.width!==ae||c.height!==Q;if(!ee&&!k.moving&&!V.includes("/")&&L-n<1e3/30-2)return;let _=Lt(B,E,W),Ae=!W&&a.moving,le=A&&!Ae&&!V&&!G&&!_.alarm&&!_.fault&&!_.hit;if(le&&T&&!ee&&L-n<(X?400:125))return;T=le,A!==y&&(a.reset(),v.reset()),F=k.moving,m=q,y=A,i=V,c.hidden=!1,n=L,(c.width!==ae||c.height!==Q)&&t.setSize(ae,Q,!1);let ie=gt(_,ht(B,E,W));document.body.classList.toggle("tv-feed-ready",V.includes("/")&&k.live&&k.phase>.88&&!k.exchange?.waiting);let pe=Se(A),ne=ke(k,q,ie);s.draw(B,ie,D,L,E,W,S,ae,Q,k,pe,ne),l.update(t,G,E,A),h.update(B,E,Q,W),x.visible=A,A&&(a.update(_),o.update(ne,W?0:E),w.value=_.redLight,v.update(t,z,L,X,k)),v.uniforms.uBrightness.value=(V?.65+.35*ie.brightness**1.8:1)*(1-.26*_.redLight),c.dataset.projection!==(V||"window")&&(c.dataset.projection=V||"window"),u(_,A,G),f.position.x=_.kick*_.side*.05,f.position.y=_.kick*.028,f.rotation.z=_.kick*_.side*.0036,t.render(d,f)}return{node:c,draw:P,reset:j,prepare:C}}function ro(e,r){let t,c=!1,d=!1,f=yt(Ht);function g(a){a!==d&&(d=a,document.body.classList.toggle("tv-capture",d))}function p(){f.reset(),t?.reset(),g(!1)}function x(a,o,s,v,w,u,l,h,n){if(!o||c)return p();let i=f.step(h,v,u||!de(o),s.projectionStyle),m=Ct(o,w,u,0,e);if(g(!0),!s.frame&&!i.id&&!m&&!Be(o))return t&&!t.node.hidden&&t.reset(),!1;try{return t||=ko(s.quality,r),t.draw(a,o,v,w,s,u,m,l,i,n),!i.id&&!n&&t.prepare(o),i.moving}catch(y){c=!0,p(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",y)}}return Object.assign(x,{reset:p,prepare:()=>g(!c)})}var Co=$.degToRad,Ue=(...e)=>new U(...e),ao=window.matchMedia("(prefers-reduced-motion: reduce)");async function zo(e,r,t,c,d){if(c==="fsr2"&&navigator.gpu){let{fsrView:p}=await import("./fsr2-view-YUVSAK3P.js"),x=await p(e,r,t);return t.coordinateSystem=x.renderer.coordinateSystem,t.updateProjectionMatrix(),x}t.coordinateSystem=rt,t.updateProjectionMatrix();let f=new Me({canvas:e,antialias:d,alpha:!1,powerPreference:"high-performance"});e.dataset.backend="webgl";let g=wt(f);return{renderer:f,antialias:d,drive:g,draw:()=>f.render(r,t),dispose:()=>{g.dispose(),f.dispose(),f.forceContextLoss()}}}async function Dr(e){let r=At(),t=jt(r),c=new oe,d=new re(50,1,.1,700),f=ze(c,d),g=ro(d,f.deckScene),p=vt(),x=Rt(),a=Tt("epsilon"),o=new Ve().setFromRotationMatrix(new ye().lookAt(Ue(-1,.6,-1.02),Ue(),Ue(0,1,0))).invert(),s=new Ve;c.add(a);let v=!0,w=!0,u=0,l=0,h=!1;c.userData.wake=()=>{w=!0};let n,i,m=0,y=-1/0,T=0,F,M,R=!1,C=!0,j=!1,P;function z(){let b=e.cloneNode(!1);return b.removeAttribute("title"),b.style.removeProperty("background"),delete b.dataset.backend,b}async function B(b,k=!1){R=!0,r.device(performance.now(),"starting"),F=b;let S=M||e.dataset.backend||k?z():e;try{P=await zo(S,c,d,k?"webgl":b,b!=="webgl"),b==="fsr2"&&S.dataset.backend==="webgl"&&(S.title="FSR 2 unavailable. Using WebGL.",console.warn(S.title))}catch(A){if(b==="fsr2"&&!k)return console.warn(A),B(b,!0);console.warn("Graphics unavailable",A),!M||e.dataset.backend!=="webgl"?(M?.dispose(),M=null,r.device(performance.now(),"failed"),e.style.background="url(../client/assets/nebula.webp) center/cover"):C=!0}R=!1}function L(){let b=P.renderer.domElement;e!==b&&e.replaceWith(b),e=b,M?.dispose(),M=P,P=null,M.renderer.toneMapping=we,M.renderer.toneMappingExposure=1.07,x.reset(),y=-1/0,u=0,C=!0}function E(){let b=Math.max(1,e.clientWidth),k=Math.max(1,e.clientHeight);d.aspect=b/k,d.updateProjectionMatrix();let{settings:S}=n,A=e.dataset.backend==="webgpu-fsr2",q=me(S,b,k,devicePixelRatio,x.width());d.userData.outputHeight=me(S,b,k,devicePixelRatio,3840).height;let V=Ze(S,q.width,q.height,A),X=A?q:V;M.renderer.setSize(X.width,X.height,!1),r.device(performance.now(),e.dataset.backend,e.width,e.height,V,q),C=!1}window.addEventListener("resize",()=>{C=!0}),document.addEventListener("visibilitychange",()=>{r.update(performance.now(),n,document.hidden),w=!0,y=-1/0,x.reset()});let D=new U;function W(){d.position.set(0,0,0),d.rotation.set(0,0,0);let b=ao.matches||n.settings.reduced?0:T,k=d.aspect<1,S=2*Math.tan(Co(d.fov/2)),A=Math.max(1.94,4.03/d.aspect);D.set(k?0:.013*d.aspect*S*A,(k?.235:-.022)*S*A+.014*Math.sin(b*.51),-A),a.position.copy(D),a.quaternion.copy(o).multiply(s.setFromEuler(new it(.035*Math.sin(b*.13),.13*Math.sin(b*.19),.04*Math.sin(b*.28))))}function G(b){if(requestAnimationFrame(G),!n||document.hidden||(t(n,b),R))return;let{game:k,settings:S,status:A}=n,q=S.antialias==="on"||S.antialias!=="off"&&S.quality!=="low"&&!j,V=S.quality==="fsr2"?"fsr2":q?"msaa":"webgl";if(F!==V){P?.dispose(),P=null,B(V);return}if(P&&L(),!M)return;let X=bt(k,S),ae=ve(S,x.width()),Q=Ne(S,x.width(),k,X,h),ee=ao.matches||S.reduced,_=k?A!=="running"||n.replay?.hold:ee;if(!C&&!w&&(b<u-2||_&&b>l))return;if(w=!1,u=Math.max(u+1e3/Q,b+500/Q),Xe(S)&&k&&!_&&Number.isFinite(y)&&x.observe(b-y)){if(x.width()<=960&&M.antialias&&S.antialias!=="on"){j=!0,B("webgl");return}C=!0}let Ae=b-m,le=Math.min(.1,Ae/1e3);m=b,A!=="paused"&&(T+=le),C&&E();let ie=k?k.time+(_?0:Math.min(.25,Math.max(0,(b-i)/1e3))):0;v&&(f.sync(k),v=!1),a.visible=!k;let pe=k?k.classic?60:S.frame?61:57:37;d.fov!==pe&&(d.fov=pe,d.updateProjectionMatrix()),k||W(),f.draw(k,le,ie,T,S.frame?-.05:k?.classic?0:.008,0,ee,{chase:!1,still:_,low:ae,hud:S.flightHud&&!X&&de(k)});try{let ne=b-y;M.draw(Number.isFinite(ne)?ne:1e3,k?[n.selected,k.player.id,pe].join("/"):"lobby",S),k?.classic&&!ae&&!ee&&M.drive?.draw(k.player,ie),y=b;let je=p(n,le,ee);h=g(e,k,S,b,ie+je,ee,x.width(),X,_),k&&!_&&r.drawn(performance.now(),Q),(h||je>0&&je<4)&&(l=b+130)}catch(ne){console.warn("Graphics backend failed",ne),e.dataset.backend.startsWith("webgpu")?B("fsr2",!0):(M.dispose(),M=null,r.device(performance.now(),"failed"))}}return requestAnimationFrame(G),b=>{let k=n?.settings,S=b.settings;(k?.quality!==S.quality||k?.resolution!==S.resolution||k?.antialias!==S.antialias||k?.renderScale!==S.renderScale)&&(x.restart(),j=!1,C=!0),k?.fsrPreset!==S.fsrPreset&&(C=!0),(C||k?.frameLimit!==S.frameLimit||k?.fsrSharpness!==S.fsrSharpness)&&(w=!0,u=0);let A=n?.selected!==b.selected||Ce(n?.game,b.game),q=A||n?.replay?.revision!==b.replay?.revision||n?.game&&(!b.game||b.game.time<n.game.time);q&&(f.reset(),h=!1,g.reset()),M&&b.game&&g.prepare();let V=performance.now();r.update(V,b,document.hidden,!!q),(b.game?.time!==n?.game?.time||b.status!==n?.status)&&(i=V,l=V+500),(de(n?.game)!==de(b.game)||A||n?.status!==b.status||n?.game?.view!==b.game?.view||n?.game?.camera!==b.game?.camera||n?.settings.camera!==b.settings.camera||n?.settings.frame!==b.settings.frame||n?.settings.projectionStyle!==b.settings.projectionStyle||n?.settings.reduced!==b.settings.reduced||n?.settings.flightHud!==b.settings.flightHud||n?.replay?.revision!==b.replay?.revision||!!n?.game?.hail?.onScreen!=!!b.game?.hail?.onScreen)&&(w=!0,l=V+825,y=-1/0),n=b,v=!0}}export{Dr as createView};
