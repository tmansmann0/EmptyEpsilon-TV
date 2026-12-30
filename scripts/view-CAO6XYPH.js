import{b as st,e as we,f as ct,g as Me,h as Fe,i as ft,l as ut,m as Ue,n as dt,o as pt,p as Ge,t as Xt}from"./chunk-W4JIR76R.js";import"./chunk-LMWXTWWP.js";import{g as at,h as Ce,i as nt,j as xe,k as it}from"./chunk-BWK2GV2V.js";import{a as Vt,b as jt,c as qt,e as Wt,g as _t,h as Ht,u as Ne,v as Yt,w as Ut,x as It,y as Ot}from"./chunk-H6RR77HK.js";import{a as ke,d as Gt,e as Ee}from"./chunk-CP47KSB7.js";import"./chunk-RX3RQML5.js";import"./chunk-6LV4A742.js";import"./chunk-ITUJYKSE.js";import"./chunk-4YUL66GB.js";import"./chunk-ORINLLMX.js";import"./chunk-6JKJYJHE.js";import"./chunk-D3425XYD.js";import"./chunk-PKLSPRXD.js";import{G as At}from"./chunk-DYIK6N2P.js";import"./chunk-BQEXFS5H.js";import{p as mt,r as ht}from"./chunk-BHY7OMMU.js";import"./chunk-3JHZUK2M.js";import{e as tt,f as rt,g as ot}from"./chunk-RTJSFF3T.js";import{a as Et}from"./chunk-FUAFZRFP.js";import"./chunk-E5LQUTDJ.js";import{a as Rt,b as Dt}from"./chunk-U7D36GPU.js";import{a as ze,b as lt}from"./chunk-G2XXXVWB.js";import"./chunk-4T7FXVQ2.js";import"./chunk-VRLI6RZ3.js";import"./chunk-VNEKLTWQ.js";import"./chunk-YIHZB6VM.js";import"./chunk-73WP5MZN.js";import{a as se,b as Pt}from"./chunk-FROHXG3H.js";import"./chunk-HGFFOFAF.js";import{A as xt,Ad as Ae,B as Ie,Bd as Tt,De as St,Ed as $,Gd as fe,Ie as Bt,J as wt,Jd as ue,Le as kt,Nd as Xe,Qc as De,Sa as Re,Wd as Q,Yd as ie,ac as ye,af as Ct,ca as Pe,cf as zt,eg as Lt,fg as de,ge as I,hf as me,if as Ft,jd as ae,je as Ve,kd as K,kh as je,ld as Oe,md as Z,n as Le,na as bt,ne as Mt,p as gt,q as Se,rf as re,sd as yt,t as vt,tf as ee,va as Be,vd as Te,ya as be}from"./chunk-GNCIVZER.js";import"./chunk-JDNPVIEK.js";var br=["road-fleet","yard-robots","tram","road-console","landing-shoe","transfer-bridge","pier-intake","transfer-port-lod","meal-kit","spill-kit","inspector","taxi-far","shop-craft-far","freight-tug-far","cargo-launch-far","liner-far","transfer-far","racers","cargo-launch","taxi","ferry-far","salvager-far"];function yr(){return import("./reception-72FE264C.js").catch(()=>{}),import("./apron-detail-3QWNSOKK.js").catch(()=>{}),At(br)}function Tr(){let t=new WeakSet,o=0;function e(){o--}function i(c){!c?.then||t.has(c)||(t.add(c),o++,c.then(e,e))}return{get pending(){return o},inspect(c){let f=!1;return i(c.userData.skyReady),c.traverse(w=>{i(w.userData.ready),w.userData.buildingCrew&&(f=!0)}),o?"models":f?"crew":null}}}function Mr(){let t=document.createElement("div");t.className="berth-assembly",t.setAttribute("role","status");let o=document.createElement("strong"),e=document.createElement("span");return o.textContent="Preparing flight deck",t.append(o,e),document.body.append(t),{update(i){i!==e.textContent&&(e.textContent=i)},remove(){t.remove()}}}function Nt(t=yr,o=Mr){let e,i,c,f,w,h;function m(){i=null,c?.remove(),c=null,e?.(),e=null}function s(g,x,u){let{game:p,selected:d}=g,v=p?.player?.berth?.phase==="parked"&&p.player.hull!==0;x&&v?(i=Tr(),f=u+2e4,w=h=0,c??=o(),c.update("Docking bay")):v||((i||p||d!=="docked")&&m(),!se&&!p&&d==="docked"&&(e??=t()))}function r(g){return i?g>=f?(m(),!1):i.pending?(w||c.update("Loading models \xB7 "+i.pending+" remaining"),!0):!1:!1}function n(g,x){if(!i)return!1;let u=i.inspect(g);return u?(!w&&u==="crew"&&c.update("Ground crews"),!0):x(w)?((!i.inspect(g)||++h>=5)&&(w++,h=0),c.update("Calibrating cameras"),!0):(m(),!1)}return{sync:s,waiting:r,advance:n,stop:m,get active(){return!!i}}}var Sr=`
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
}`;function Zt(t){let o=new $;o.visible=!1,t.add(o);let e;function i(){for(let f of o.children)f.geometry.dispose(),f.material.dispose();o.clear(),o.visible=!1,e=void 0}function c(f,w,h,m){if(!ze(f)){o.visible&&i();return}let s=f.shipLoss,r=s.seed??s.id;if(e!==r){i(),e=r;let n=e%2?1:-1;for(let[g,x,u,p]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let d={run:{value:0},edge:{value:0},thickness:{value:1}},v=new re({uniforms:d,defines:{FRACTURE:1},vertexShader:Wt,fragmentShader:Sr,toneMapped:!1,transparent:!0,depthWrite:!1,side:Le}),a=new I(qt(Math.imul(e,p)),v);a.position.set(g*n,x,-.14),a.scale.setScalar(u),o.add(a)}}o.visible=!0;for(let[n,g]of o.children.entries()){let x=m?5:Math.max(0,w-s.at-n*.15),u=g.material.uniforms;u.thickness.value=Math.max(.95,h/910),u.edge.value=1.39*(1-Math.exp(-x*9))}}return{update:c,clear:i}}function Br(t){let o=document.createElement("canvas");o.width=64,o.height=36;let e=o.getContext("2d",{alpha:!1}),i=new St(o);i.colorSpace=ye;let c,f,w=-1/0;function h(m,s,r,n){c===m&&s>=w&&(t?f===n:s-w<(r?300:110))||(f=n,e.drawImage(m,0,0,o.width,o.height),i.needsUpdate=!0,c=m,w=s)}return{texture:i,sample:h,reset(){c=null}}}function Kt(t,o=!1){let e=Br(o),i=new Te(256,144,{depthBuffer:!1,generateMipmaps:!0,minFilter:be}),c=new ue,f=new Lt,w=t.map(r=>{let n=new I(r.geometry,r.material);return n.frustumCulled=!1,c.add(n),n}),h={uWindow:{value:e.texture},uProjection:{value:i.texture},uProjecting:{value:!1},uFull:{value:!1},uBrightness:{value:1}};function m(){e.reset(),h.uProjecting.value=h.uFull.value=!1}function s(r,n,g,x,u,p){let d=!!u.id&&u.phase>0,v=d&&u.phase===1;if(h.uProjecting.value=d,h.uFull.value=v,v?e.reset():e.sample(n,g,x,p),!d)return;for(let l=0;l<t.length;l++)w[l].visible=t[l].visible,w[l].renderOrder=t[l].renderOrder,w[l].material.uniforms.metering.value=!0;let a=r.getRenderTarget();try{r.setRenderTarget(i),r.render(c,f)}finally{for(let l of w)l.material.uniforms.metering.value=!1;r.setRenderTarget(a)}}return{uniforms:h,update:s,reset:m}}var $t=["map","emissiveMap","normalMap","bumpMap","roughnessMap","metalnessMap","specularMap","alphaMap","aoMap"],Qt=["deck","concourse","workshop","deck","concourse","workshop","deck","concourse","deck","concourse"];function Jt(t){let o=new de(59,1.7777777777777777,.002,700),e=new Mt,i=new Ae,c=new Te(1,1,{colorSpace:ye}),f,w=new WeakSet,h=0,m=0,s=[],r=[],n=new Set,g,x=()=>{for(let a of s)a.removeEventListener("dispose",u);s.length=r.length=0,n.clear(),w=new WeakSet,h=m=0,f=void 0,c.dispose()};function u({target:a}){a.removeEventListener("dispose",u);let l=s.indexOf(a);l>=0&&s.splice(l,1)}function p(a){!a?.isTexture||w.has(a)||!a.version||a.isRenderTargetTexture||(a.isCubeTexture?!a.images?.[5]?.width:!a.image?.width)||(w.add(a),a.addEventListener("dispose",u),s.push(a))}function d(a){let l=a.material;if(!(a.isMesh||a.isPoints||a.isSprite)||!l||Array.isArray(l)||!l.visible||a.frustumCulled&&!a.isSkinnedMesh&&!(a.isSprite?e.intersectsSprite(a):e.intersectsObject(a)))return;for(let S of $t)p(l[S]);l.isShaderMaterial&&(p(l.uniforms.globalSky?.value),p(l.uniforms.localSky?.value));let M=[g,a.type,l.type,l.vertexColors,l.side,l.transparent,l.flatShading,l.toneMapped,a.isSkinnedMesh,a.isInstancedMesh,!!a.instanceColor,a.geometry.attributes.color?.itemSize,a.geometry.morphAttributes?.position?.length,!!a.geometry.attributes.tangent,l.vertexShader,l.fragmentShader,l.customProgramCacheKey(),...$t.map(S=>!!l[S])].join("/");n.has(M)||(n.add(M),r.push(a))}function v(a,l,M,S){if(!l||!M||!["enter","parked"].includes(M.phase)){f&&x();return}let b=[M.host,M.bay,M.lane,M.crew?.seed].join("/");if(f!==b&&(f&&x(),f=b,h=S+1.6),m<Qt.length&&S>=h){let z={...M,phase:"parked",at:S},L={x:l.position.x,y:-l.position.z,hangar:M.style,heading:-ae.radToDeg(l.rotation.y)},C=ht(z,S),P=mt(L,C.x,C.depth);P.heading=L.heading+C.yaw,Gt(o,P,{berth:z},S,!0,Qt[m],M.style),e.setFromProjectionMatrix(i.multiplyMatrices(o.projectionMatrix,o.matrixWorldInverse));let D={remaining:1,more:!1};if(l.userData.selectView(o,D),D.more)return;if(l.updateMatrixWorld(),g="",a.traverseVisible(y=>{y.isLight&&(g+=y.type)}),a.traverseVisible(d),r.length){let y=t.getRenderTarget(),k=new $;k.children=r;try{t.setRenderTarget(c),t.compile(k,o,a)}finally{t.setRenderTarget(y),r.length=0}}m++,h=S+1.23;return}if(s.length){let z=s.shift();z.removeEventListener("dispose",u),Pt(t,z)}}return{prepare:v,cancel:x}}var er=`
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
`,tr=`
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
`,rr=`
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
`;var kr=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed, metering;
  uniform vec2 pixels, surface, drive, change;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${er}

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

    ${tr}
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
    ${rr}
  }
  void main() {
    signal();
    // Average light in linear space. A few hot lamps on a dark set
    // would otherwise disappear when the light map is blurred.
    if(metering)gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
  }
`;function Cr(t){let o=new yt(t);return o.generateMipmaps=!1,o.minFilter=Be,o.needsUpdate=!0,o}function or(t,o){return t?.rigTexture?t.rigTexture:t?.drawn!=null||t?.rigShown?t:o?.naturalWidth&&o.complete?o:null}function ar(t){return t!=="hail"?!0:!!or(document.querySelector(".channel .actor"),document.querySelector(".channel img"))}function nr(t,o){let e={optics:{value:new Z},lift:{value:new K},emitter:{value:new Z(1,0,0)},lamps:{value:new Z},feed:{value:null},linearFeed:{value:!1},metering:{value:!1},trace:{value:null},pixels:{value:new K},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},change:{value:new K},phase:{value:0},drive:{value:new K},surface:{value:new K},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},i=new I(new me(2,2),new re({uniforms:e,depthWrite:!1,transparent:!0,blendSrc:wt,blendDst:Ie,blendSrcAlpha:xt,blendDstAlpha:Ie,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:kr}));i.visible=!1,i.frustumCulled=!1,i.renderOrder=-1;let c,f,w,h;function m(){if(!w)return;e.trace.value?.dispose(),e.trace.value=null;let n=w;w=null,n.gpuUntil=0,n.projectedHail=null,n.onProjectionEnd?.()}function s(){i.visible=!1,f?.isTexture||e.feed.value?.dispose(),e.feed.value=null,f=c=null,h=void 0,m()}function r(n,g,x,u,p,d,v,a,l,M,S=Fe(a,void 0,g)){let{id:b,phase:z,live:L}=a,C=b==="hail"&&L&&n.hail?.onScreen,P=b==="hail"&&!L&&w?.projectedHail,D=C||P,y=P&&!tt(P,n.hail),k=C?document.querySelector(".channel #signal"):P?w:null,R=rt(b),_=R&&(L?document.querySelector("#tactical-feed"):f?.id==="tactical-feed"&&f);_&&!L&&_.isConnected===!1&&n.time!==h&&(Ge(_,{...n,view:b},p),_.frameChanged=!0),_&&(h=n.time);let j=D&&!y&&document.querySelector(".channel img"),E=D&&!y&&document.querySelector(".channel .actor");E&&(E.tvRenderer=t);let A=y?f:M||_||or(E,j),H=A?D?1:R?2:4:3;if(i.visible=!!b&&z>0,M){let{warp:V,glitch:q}=Vt(!u&&n.classic?n.player:null);e.drive.value.set(V,q)}let Y=a.side===-1;if(i.renderOrder=Y?-.5:-1,i.material.blending=Y?vt:gt,e.change.value.set(a.side??0,a.exchange?.age??1),e.phase.value=z,e.optics.value.set(S.kind,S.progress,S.settled),e.lift.value.set(S.spread??1,S.exposure??1),e.lamps.value.set(S.bottom,S.middle,S.top),o&&p){let V=18/(18-o.z);e.emitter.value.set(o.x*V/(16*l.width),(.5+o.y*V/9-l.center)/l.height,.715*V/(9*l.height))}if(e.surface.value.set(l.width,l.height),e.center.value=l.center,e.mode.value=H,e.pixels.value.set(d,v),y||(e.t.value=u?0:x),e.stress.value=g.stress,e.fault.value=g.fault,e.brightness.value=g.brightness,e.framed.value=Number(p),!y&&(A!==f||c!==j?.currentSrc)&&(f?.isTexture||e.feed.value?.dispose(),e.feed.value=A?.isTexture?A:A?Cr(A):null,e.linearFeed.value=!!A?.isTexture,e.aspect.value=E?.width/E?.height||j?.naturalWidth/j?.naturalHeight||16/9,f=A,c=j?.currentSrc),(R||L||P&&!y)&&A?.frameChanged&&(e.feed.value.needsUpdate=!0,A.frameChanged=!1),k!==w){if(m(),k){k.voltages=new Uint8Array(1200).fill(128),k.silent=!0;let V=new Ve(k.voltages,k.voltages.length,1,Re);V.magFilter=V.minFilter=Be,V.needsUpdate=!0,e.trace.value=V}w=k}if(C&&k){let{id:V,session:q,npc:U,name:O,portrait:T}=n.hail;k.projectedHail={id:V,session:q,npc:U,name:O,portrait:T}}return k&&(k.gpuUntil=performance.now()+300),!y&&k?.frameChanged&&(e.trace.value.needsUpdate=!0,k.frameChanged=!1),A}return{mesh:i,update:r,reset:s}}function Ze(t,o){let e=new de(59,1.7777777777777777,.1,700),i=e.clone(),c=new ue;c.userData.linearSky=!0;let f=[];function w(d,v){let a=o?.borrow?.(e,d,v);return a?(f.push(a),!0):!1}let h,m,s,r,n,g,x;function u(d=!1){h?.reset(),s=n=x=void 0,d||(m?.dispose(),m=null)}function p(d,v,a,l,M,S,b,z,L,C=!1){let P=n==null?0:Math.min(.1,Math.max(0,(l-n)/1e3)),[D,y]=d.split("/");(!s||ke(s,v)||M<r-.5||l-n>1500)&&(s&&(v.player.berth?.phase!=="parked"||ke(s,v)||M<r-.5)&&h?.reset(),s=null,g=l);let k=v.view===y?v:{...v,view:y},R=a.quality==="low"||a.quality==="auto"&&z<=740,_=a.quality==="fsr2"?1:(a.renderScale??100)/100,j=Math.max(1,Math.round(z*_)),E=Math.max(1,Math.round(L*_));i.aspect!==j/E&&(i.aspect=j/E,i.updateProjectionMatrix()),e.userData.opening=i.userData.opening=C,e.userData.outputHeight=i.userData.outputHeight=L;let A=ot.includes(y)&&o?.(i,v,y,S),H=A?i:e;A||(h??=Ee(c,e,{borrowHangar:w}),(v!==s||d!==x)&&h.sync(k)),s=v,x=d,r=M,n=l,m||(m=new Te(j,E,{colorSpace:ye,generateMipmaps:!0,minFilter:be})),(m.width!==j||m.height!==E)&&m.setSize(j,E),H.aspect!==j/E&&(H.aspect=j/E,H.updateProjectionMatrix()),f.length=0,A||h.draw(k,P,M,(l-g)/1e3,0,void 0,S,{chase:D==="chase",still:b,low:R,hud:a.flightHud});let Y=t.getRenderTarget(),V=t.toneMappingExposure,q=c.children.length;try{for(let U of f)c.children.push(U);t.toneMappingExposure=1.07,t.setRenderTarget(m),t.render(A||c,H)}finally{c.children.length=q,f.length=0,t.setRenderTarget(Y),t.toneMappingExposure=V}return m.texture}return{reset:u,render:p}}function ir(t,o,e){function i(){let s=nr(t,o),r="",n,g=!1;function x(d=!1){!r&&(!g||d)||(r&&s.reset(),(!d||r.includes("/"))&&n?.reset(d),g=!!n&&d,r="")}function u(d,v,a,l,M,S,b,z){n||=Ze(t,e),g=!0,n.render(d,v,a,l,M,S,!0,b,z,!0)}function p(d,v,a,l,M,S,b,z,L,C,P,D){if((r!==C.id||!C.id)&&x(!!C.id||d.player?.berth?.phase==="parked"),r=C.id,!r)return null;let y;return r.includes("/")&&(n||=Ze(t,e),y=n.render(r,d,a,l,M,S,b,z*P.width,L*P.height)),s.update(d,v,M,S,a.frame,z,L,C,P,y,D)}return{get id(){return r},mesh:s.mesh,show:p,clear:x,prime:u}}let c=i(),f=i(),w=[c.mesh,f.mesh];function h(s,r,n,g,x,u,p,d,v,a,l,M){let{id:S,exchange:b}=a;if(S&&(S===f.id||c.id===b?.from)){let P=c;c=f,f=P}let z;if(b){let P={...a,id:b.from,side:b.waiting?0:-1,live:!1};z=f.show(s,r,n,g,x,u,p,d,v,P,l,M)}else f.clear(!!S||s.player?.berth?.phase==="parked");let L=b&&!b.waiting?{...a,side:1}:a,C=c.show(s,r,n,g,x,u,p,d,v,L,l,M);return b?.waiting&&(c.mesh.visible=!1),{source:C,outgoing:z}}function m(s,...r){(s%2?f:c).prime(...r)}return{meshes:w,draw:h,prime:m,reset(){c.clear(),f.clear()}}}function qe(){let t=new Ct;t.moveTo(0,4.02),t.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),t.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),t.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),t.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),t.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let o=t.getPoints(24);return o.concat(o.slice(1,-1).reverse().map(e=>new K(-e.x,e.y)))}var zr=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],Fr=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ke(t,o,e){let i=[],c=[],f=[],w=[],h=t.length,m=new fe(e);for(let r=0;r<o.length;r++){let[n,g,x]=o[r];for(let u=0;u<h;u++){let p=t[(u+1)%h].clone().sub(t[(u+h-1)%h]).normalize(),d=t[u].x-n*p.y,v=t[u].y+n*p.x,a=Math.max(0,Math.abs(d)-4.63),l=v<0?Math.exp(-a*5-Math.max(0,v+3.78)*9):0,M=x*(1-.74*l);if(i.push(d,v,g),c.push(m.r*M,m.g*M,m.b*M),f.push((d+g*.72)*.68,(v-g*.7)*.68),!r)continue;let S=(r-1)*h+u,b=(r-1)*h+(u+1)%h;w.push(S,b,S+h,b,b+h,S+h)}}let s=new ie;return s.setAttribute("position",new Q(i,3)),s.setAttribute("color",new Q(c,3)),s.setAttribute("uv",new Q(f,2)),s.setIndex(w),s.computeVertexNormals(),s}function Lr(){let t=245,o=new Uint8Array(256*256);for(let i=0;i<o.length;i++)t=Math.imul(t,1664525)+1013904223>>>0,o[i]=t>>>24;let e=new Ve(o,256,256,Re);return e.wrapS=e.wrapT=bt,e.generateMipmaps=!0,e.minFilter=be,e.magFilter=Be,e.needsUpdate=!0,e}function sr(t,o){let e=qe();function i(w,h,m,s,r){let n=new I(Ke(e,m,h),new ee({vertexColors:!0,roughness:s,metalness:r}));n.name=w,t.add(n)}i("Ferrule",9936296,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66),i("Pinstripe",8029068,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58);let c=t.children[1].material,f=o.children[0].material;c.color.setHex(8949402),c.roughness=.47,c.metalness=.38,c.bumpScale=.0019,f.color.copy(c.color).multiplyScalar(1.18),f.bumpMap=c.bumpMap,f.bumpScale=.00112,f.roughness=.47,f.metalness=.247,o.children[1].material.roughness=.43,t.children[0].material.roughness=.29}function lr(){let t=new $;t.name="Viewscreen recess";let o=qe();return t.add(new I(Ke(o,zr,3420982),new ee({vertexColors:!0,roughness:.46}))),t.add(new I(Ke(o,Fr,11908017),new ee({vertexColors:!0,roughness:.8,bumpMap:Lr(),bumpScale:.0032}))),t}function Pr(t){let o=t.children[1].geometry.attributes.position,e=[];for(let s=0;s<o.count;s++)Math.abs(o.getX(s))<2e-4&&o.getY(s)<-3.4&&e.push(new Z().fromBufferAttribute(o,s));let i=s=>e.reduce((r,n)=>Math.abs(n.y-s)<Math.abs(r.y-s)?n:r),c=i(-3.475),f=i(-3.584),w=f.clone().lerp(c,.453),h=c.clone().sub(f).normalize(),m=new Z(0,-h.z,h.y);return{center:w,up:h,normal:m}}function Rr(t){let o=[],e=[],i=[];function m(g,x,u,p,d){let v=o.length/3;for(let[l,M,S]of p){let b=o.length/3,z=new fe(S);for(let L=0;L<u;L++){let[C,P]=d(L,l);if(o.push(g+C,P,x+M),e.push(z.r,z.g,z.b),b===v)continue;let D=b+L,y=b+(L+1)%u;i.push(D-u,y-u,D,y-u,y,D)}}let a=o.length/3-u;for(let l=1;l<u-1;l++)i.push(a,a+l,a+l+1)}function s(g,x,u,p,d,v){m(g,x,20,v,(a,l)=>{let M=Math.floor(a/5),S=(M+a%5/4)*Math.PI/2,b=Math.max(1e-4,d-l);return[(M===0||M===3?1:-1)*(u*.5-d)+b*Math.cos(S),(M<2?1:-1)*(p*.5-d)+b*Math.sin(S)]})}function r(g,x,u,p,d){m(g,x,u,d,(v,a)=>{let l=p+v*2*Math.PI/u;return[a*Math.cos(l),a*Math.sin(l)]})}s(0,0,t.x*2,t.y*2,t.z,[[0,-.012,593428],[.002,.003,2435122],[.006,.008,10267325],[.01,.008,13949921],[.015,.007,6779260],[.019,.004,3621970],[.021,.002,593685],[.024,-.012,1580328],[.027,-.039,527637],[.034,-.048,1119514],[.04,-.052,527120]]);for(let g of[-1,1]){s(g*(t.x-.099),-.051,.109,.121,.033,[[0,0,593428],[.004,.011,3423305],[.009,.012,4870239],[.011,.013,1713715]]);let x=g*(t.x-.096),u=.026;r(x,-.031,20,0,[[u*1.3,0,1053981],[u*1.22,.003,593428],[u,.003,10267325],[u*.85,.007,13949921],[u*.7,.008,3423305],[u*.56,.007,3422538]]),r(x,-.024,6,.34*x,[[u*.52,.001,1053981],[u*.45,.002,66825]]),s(g*(t.x-.17),-.044,.019,.089,.009,[[0,0,2106410],[.002,.004,9661001],[.004,.005,13148523],[.006,.006,4536617]])}s(0,-.049,.666,.145,.071,[[0,0,593428],[.003,.015,1053981],[.006,.023,10267325],[.011,.024,2107704],[.016,.023,13145943],[.021,.021,1251876]]);let n=new ie;return n.setIndex(i),n.setAttribute("position",new Q(o,3)),n.setAttribute("color",new Q(e,3)),n.computeVertexNormals(),n}function Dr(){let t=new Ft(0,1,80,16),{position:o,normal:e,uv:i}=t.attributes,c=.307,f=.059,w=.036,h=new Z;for(let m=0;m<o.count;m++){let s=o.getX(m),r=o.getY(m),n=Math.sqrt(Math.max(0,1-s*s-r*r));o.setXYZ(m,s*c,r*f,n*w),i.setXY(m,s,r),h.set(s/c,r/f,n/w).normalize(),e.setXYZ(m,h.x,h.y,h.z)}return t}function Ar(t){let o=new ee({vertexColors:!0,roughness:.38,metalness:.56});return o.onBeforeCompile=e=>{e.uniforms.lensPower=t.power,e.uniforms.lensColor=t.tint,e.fragmentShader=`uniform vec3 lensColor;uniform float lensPower;
`+e.fragmentShader.replace("#include <aomap_fragment>",`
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
    `)},o}var $e=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`;function Vr(t){return new re({uniforms:t,vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:$e+`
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
      }`})}function jr(t){return new re({uniforms:t,depthWrite:!1,transparent:!0,blending:Se,vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:$e+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})}function Er(t){let o=new re({uniforms:t,depthWrite:!1,transparent:!0,blending:Se,side:Le,vertexShader:`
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
      }`,fragmentShader:$e+`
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
      }`});o.forceSinglePass=!0;let e=new I(new me(1,1,46,30),o);return e.name="Dome beam",e.renderOrder=-3,e.frustumCulled=!1,e}function cr(t,o){let e=Pr(o),{center:i,up:c,normal:f}=e,w=new Z(.5185,.1015,.083),h=i.clone().addScaledVector(f,.011),m=Me(!0),s={origin:{value:h},target:{value:new K(8*m.width,9*(m.center-.5-m.height/2))},tint:{value:new Z(.237,.758,1)},power:{value:0},clock:{value:0},spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0}},r=new $,n=new $;r.name="Recessed projector",n.position.copy(i),n.rotation.x=Math.atan2(c.z,c.y);let g=new I(Dr(),Vr(s));g.name="Dome lens",g.position.z=-.025,n.add(new I(Rr(w),Ar(s)),g);let x=Er(s),u=new I(new me(3.61,1.88),jr(s));u.renderOrder=4,u.position.set(0,h.y*(18-h.z-.13)/(18-h.z),h.z+.13),r.add(n,u,x),t.add(r);let p={value:!1};return{mount:e,size:w,enabled:p,u:s,group:r,update(d,v){r.visible=p.value=d.kind===3,s.power.value=r.visible?d.light:0,x.visible=u.visible=s.power.value>0,r.visible&&(s.clock.value=x.visible?v:0,s.spread.value=d.spread,s.deploy.value=ae.smoothstep(d.spread,0,.75),s.flash.value=d.flash,s.travel.value=d.progress)}}}var fr=.36,We=qe(),Gr=We.length,Qe=(t,o)=>new Z().fromBufferAttribute(t,o);function qr(t){let o=t.children[1].geometry.attributes.position,e=[];for(let r=0;r<o.count;r+=Gr){let n=Qe(o,r);e.push({i:r,d:Math.hypot(n.x-We[0].x,n.y-We[0].y)})}function i(r){let n=e.findIndex(d=>d.d>=r),g=e[n-1],x=e[n],u=We.map((d,v)=>Qe(o,g.i+v).lerp(Qe(o,x.i+v),(r-g.d)/(x.d-g.d))),p=u.slice(1).map((d,v)=>[u[v],d]).filter(([d,v])=>d.x>6.9&&d.y>v.y);return d=>{let[v,a]=p.find(([l,M])=>l.y>=d&&M.y<=d);return v.clone().lerp(a,(v.y-d)/(v.y-a.y))}}let c=i(.162),f=i(.31),w=r=>c(r).lerp(f(r),.5),h=new Map;function m(r){if(h.has(r))return h.get(r);let n=w(r),g=w(r+.105).sub(w(r-.105)).normalize(),x=f(r).sub(c(r)).cross(g).normalize(),u=g.clone().cross(x).normalize(),p={center:n,across:u,up:g,normal:x};return h.set(r,p),p}function s(r,n,g,x){let u=r.attributes.position,p=r.attributes.normal,d=new Z,v=new Z;for(let a=0;a<u.count;a++){let{center:l,across:M,up:S,normal:b}=m(g+u.getY(a));d.copy(l).addScaledVector(M,n*u.getX(a)).addScaledVector(b,x+u.getZ(a)),u.setXYZ(a,n*d.x,d.y,d.z),v.copy(b).multiplyScalar(p.getZ(a)).addScaledVector(M,n*p.getX(a)).addScaledVector(S,p.getY(a)).normalize(),p.setXYZ(a,v.x*n,v.y,v.z)}}return{fit:s,...m(fr)}}function Wr(t){let o=new ie,e=[],i=0;for(let c of t){for(let f of c.index.array)e.push(f+i);i+=c.attributes.position.count}for(let[c,{itemSize:f}]of Object.entries(t[0].attributes)){let w=new Float32Array(i*f),h=0;for(let m of t){let s=m.attributes[c].array;w.set(s,h),h+=s.length}o.setAttribute(c,new Xe(w,f))}return o.setIndex(e),o}function _r(t,o,e){let i=new ee({vertexColors:!0,metalness:.44,roughness:.39}),c=new ee({vertexColors:!0,metalness:.13,roughness:.54}),f=new ee({color:12435911,metalness:.27,roughness:.32}),w=new ee({color:1316122,metalness:.16,roughness:.56});i.onBeforeCompile=p=>{p.uniforms.sideLight=e,p.fragmentShader=`uniform vec3 sideLight;
`+p.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)};let h=new re({uniforms:{signal:e},vertexShader:`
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
     }`}),m=new re({transparent:!0,blending:Se,depthWrite:!1,uniforms:{signal:e},vertexShader:"varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`}),s=.021,r=new Map;function n(p,d,v,a,l=0){r.has(p)||r.set(p,[]),o.fit(d,v,a,l+(p===c?0:s)),r.get(p).push(d)}function g(p,d,v,a){let l=new ie;return l.setAttribute("position",new Q(p,3)),v&&l.setAttribute("color",new Q(v,3)),a&&l.setAttribute("uv",new Q(a,2)),l.setIndex(d),l.computeVertexNormals(),l}function x(p,d,v,a,l,M,S,b=!0){let z=[],L=[],C=[],D=l>1?9:1,y=28+2*D;for(let[k,R,_]of S){let j=new fe(_),E=M-k,A=a/2-M,H=l/2-M,Y=z.length/3;for(let V=0;V<4;V++){let q=[1,-1,-1,1][V],U=V<2?1:-1;for(let O=0;O<=6;O++){let T=(V+O/6)*Math.PI/2;z.push(q*A+Math.cos(T)*E,U*H+Math.sin(T)*E,R)}if(V%2)for(let O=1;O<=D;O++)z.push(q*(A+E),U*H*(1-2*O/(D+1)),R)}for(let V=0;V<y;V++){if(L.push(j.r,j.g,j.b),!Y)continue;let q=Y-y+V,U=Y-y+(V+1)%y;C.push(q,U,q+y,U,U+y,q+y)}}if(b){let k=z.length/3-y;for(let R=1;R<y-1;R++)C.push(k,k+R,k+R+1)}n(p,g(z,C,L),d,v)}function u(p,d,v){let a=[],l=[],M=[];for(let C=0;C<=14;C++){let P=(C-7)/7,D=(1-Math.pow(1-Math.abs(P),2.5))*Math.sign(P),y=Math.max(0,(Math.abs(D)-.934)/.066);for(let k=0;k<=16;k++){let R=k/16*2-1,_=.047+.026*Math.sqrt(Math.max(0,1-R*R))-.008*y*y-.01*Math.pow(R,12);if(a.push(.0475*R*(.6+.4*Math.sqrt(Math.max(0,1-y*y))),.326*D,_),l.push(R,D),C&&k){let j=C*17+k;M.push(j-16-2,j-16-1,j-1,j-16-1,j,j-1)}}}let z=g(a,M,null,l),L=new Float32Array(z.attributes.position.count*3);for(let C=0;C<z.attributes.position.count;C++)L[3*C+v+1]=1;z.setAttribute("cell",new Xe(L,3)),n(h,z,p,d)}for(let p of[-1,1]){let d=fr;x(c,p,d,.194,2.57,.063,[[.005,-.013,855832],[0,-.005,2500919],[0,.005,1579297],[.004,.012,3618628],[.008,.013,1645092],[.014,.013,921619]]),x(i,p,d,.172,2.534,.054,[[.002,.004-s,921878],[0,.012-s,4014410],[0,.015-s,5527650],[0,.018,10132643],[0,.024,7831176],[.001,.027,4737876],[.002,.033,10267330],[.005,.038,13358304],[.007,.04,10198956],[.01,.04,6580852],[.011,.039,3224896],[.014,.036,1316640],[.015,.034,1250841]]);for(let v=-1;v<=1;v++){let a=d+v*.715;x(i,p,a,.136,.695,.031,[[0,.033,1579810],[.001,.041,3355195],[.004,.045,10001573],[.008,.046,6449014],[.011,.045,2632242],[.016,.039,1321015],[.018,.037,463390]]),u(p,a,v)}for(let v of[-1,1]){let a=d+v*1.148;n(f,new kt(.027,.034,.015,24).rotateX(Math.PI/2),p,a,.039),n(w,new Bt(.038,.008,.003).rotateZ(p*.58),p,a,.047),x(i,p,d+.3575*v,.14,.014,.006,[[0,.034,1379858],[.002,.044,7436421],[.005,.045,11315373]])}n(m,new me(2.36,3.6),p,d,.078)}for(let[p,d]of r){let v=new I(Wr(d),p);v.name=p===h?"Projector lenses":p===m?"Projector glow":"Projector housing",t.add(v),d.forEach(a=>a.dispose())}return p=>{i.emissive.setRGB(5e-4*p,.006*p,.014*p),f.emissive.setRGB(.006*p,.045*p,.074*p),m.visible=p>0}}function ur(t,o){let e=qr(o),i=e.center.clone().addScaledVector(e.normal,.094),c={value:new Z},f=cr(t,o),w=new $;w.name="Side projectors",t.add(w);let h;return{mount:e,cells:c,point:i,dome:f,update(m,s=0){f.update(m,s),c.value.set(m.bottom,m.middle,m.top),w.visible=!f.enabled.value,w.visible&&(h??=_r(w,e,c),h(m.light))}}}var Hr=`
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
`,Yr=`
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
`;function dr(t,o,e,i,c){let{mount:f,cells:w,dome:h}=c,m={value:0},s={uDome:h.enabled,uTravel:h.u.travel,uDrive:h.u.power,uLens:h.u.origin,uCast:h.u.tint,uLipCenter:{value:h.mount.center},uLipUp:{value:h.mount.up},uSize:{value:h.size},...e.uniforms,uAlarm:m,uCells:w,uBulbs:{value:i.bulbs},uAxes:{value:i.axes},uSeat:{value:new K(Ne.x,Ne.y)},uCenter:{value:f.center},uAcross:{value:f.across},uUp:{value:f.up}};function r(n,g){let x=n.material;x.customProgramCacheKey=()=>"bridge-surround-"+g,x.onBeforeCompile=u=>{Object.assign(u.uniforms,s),u.fragmentShader="#define PART "+g+`
`+Hr+u.fragmentShader.replace("#include <aomap_fragment>",Yr).replace("#include <tonemapping_fragment>",`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)}}return t.children.forEach((n,g)=>r(n,g<2?g:3)),r(o.children[0],2),r(o.children[1],4),m}var Je={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},He=.72,pr=Math.sqrt(1-He*He);function _e(t,o,e){let i=ae.smoothstep(Math.abs(t),4.66,4.96);return[t*(1+(.023-.056*i)*o),-3.93+He*o+pr*e,Math.max(.31,.575-pr*o+He*e)]}function mr([t,o,e,i,c],f=0){let w=c-f,h=e/2-c,m=i/2-c,s=[];for(let r=0;r<4;r++){let n=t+(r===0||r===3?h:-h),g=o+(r<2?m:-m);for(let x=0;x<=4;x++){let u=(r+x/4)*Math.PI/2;s.push(new K(n+w*Math.cos(u),g+w*Math.sin(u)))}}return s}function hr(){let t=new $;t.name="Viewscreen indicator desk",t.userData.lamps=[];let o=new Map;function e(r,n,g){let x=new ee({roughness:n,vertexColors:!0});x.name=r,g&&(x.userData.lamp=g,x.emissive.setHex(Je[g]),x.emissiveIntensity=g==="alert"?.55:.48);let u={material:x,positions:[],colors:[],indices:[]};return o.set(r,u),u}let i=e("Warm grey enamel",.81),c=e("Bakelite",.71),f={};for(let r of Object.keys(Je))f[r]=e(r,.54,r);function w(r,n,g,x,u=_e,p=[]){let{positions:d,colors:v,indices:a}=r,l=new fe(n);function M(S,b,z){d.push(...u(S.x,S.y,b)),v.push(z*l.r,z*l.g,z*l.b)}for(let S=0;S<x.length;S++){let[b,z,L=1]=x[S],C=mr(g,z),P=C.length,D=d.length/3;for(let y=0;y<P;y++)if(M(C[y],b,L),S){let k=D+y-P,R=D+(y+1)%P-P;a.push(k,R,k+P,R,R+P,k+P)}if(!(S!==x.length-1||!p))if(p.length){let y=p.map(k=>mr(k));for(let k of y)for(let R of k)M(R,b,L);for(let[k,R,_]of zt.triangulateShape(C,y))a.push(D+k,D+R,D+_)}else{let y=d.length/3;M(new K(g[0],g[1]),b,L);for(let k=0;k<P;k++)a.push(y,D+k,D+(k+1)%P)}}}let h=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];w(i,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,n,g)=>[r,n,g]),w(i,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],_e,h);for(let r of h)w(i,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],_e,null),w(c,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function s(r,n,g,x,u,p=.012){let d=Je[u];w(c,1315349,[r,n,g+.022,x+.022,p+.01],[[-.04,0,.58],[-.033,.007,.85]]),w(f[u],d,[r,n,g,x,p],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[v,a,l]=_e(r,n,-.025);t.userData.lamps.push({x:v,y:a,z:l,w:g,h:x,lamp:u,color:d})}for(let r of[.068,-.058])s(-3.98,r,.59,.092,"power"),s(2.65,r,.298,.092,"power");s(-3.417,.073,.222,.104,"port"),s(-3.155,.073,.222,.104,"port"),s(-2.593,.073,.497,.137,"power"),s(3.536,.031,.51,.151,"starboard"),s(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])s(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:n,colors:g,indices:x,material:u}]of o){let p=new ie;if(p.setAttribute("position",new Q(n,3)),p.setAttribute("color",new Q(g,3)),u===i.material){let v=[];for(let a=0;a<n.length;a+=3){let l=n[a+2];v.push((n[a]+l*.72)*.68,(n[a+1]-l*.7)*.68)}p.setAttribute("uv",new Q(v,2))}p.setIndex(x),p.computeVertexNormals();let d=new I(p,u);d.name=r,t.add(d)}return t}function gr(t,o){let e=new je({alpha:!0,antialias:!se,powerPreference:"high-performance"}),i=e.domElement;i.style.removeProperty("display"),i.id="viewscreen",i.setAttribute("aria-hidden","true"),document.body.append(i),e.toneMapping=Pe,e.toneMappingExposure=.95;let c=new ue,f=new de(ae.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);f.position.z=18;let w=hr(),h=lr();sr(h,w);let m=new $;m.add(h,w),c.add(m);let s=Yt(m,t),r=ur(m,h),n=ir(e,r.point,o),g=Kt(n.meshes,se),x=dr(h,w,g,s,r),u=It(c,w,s),p=Ht(),d=Zt(c);c.add(...n.meshes,p.mesh),e.compileAsync(n.meshes[0],f,c).catch(()=>{}),e.compileAsync(r.dome.group,f,c).catch(()=>{});let v=-1/0,a,l,M,S=!1,b=!1,z,L,C=!1,P=!1,D=null,y=["left","right","workshop","concourse","deck","target","rear"];function k(E,A,H,Y,V,q,U){if(C||(P=!0,E>=y.length))return!1;let O=xe(H,innerWidth,innerHeight,devicePixelRatio,U),T=Me(H.frame);return n.prime(E,"bridge/"+y[E],A,H,Y,V,q,O.width*T.width,O.height*T.height),!0}function R(E){if(!se&&(E.player.berth||(P=!1),!(!o?.prepare||C||P)))try{!L&&E.player.berth&&(L=Jt(e)),L&&o.prepare(L,E)}catch(A){C=!0,L?.cancel(),L=null,console.warn("Could not preload dock cameras",A)}}function _(){L?.cancel(),L=null,b=P=!1,D=null,d.clear(),n.reset(),s.reset(),g.reset(),S=!1,i.hidden=!0,document.body.classList.remove("tv-feed-ready"),i.dataset.projection="window",v=-1/0}function j(E,A,H,Y,V,q,U,O,T,B){let{frame:F,projectionStyle:G}=V,X=T.id,J=Ce(V,O),{width:N,height:te}=xe(V,innerWidth,innerHeight,devicePixelRatio,O),he=i.hidden||b||G!==l||F!==M||X!==a||i.width!==N||i.height!==te,le=X&&V.quality==="high"?60:30;if(!he&&!T.moving&&!X.includes("/")&&H-v<1e3/le-2)return;let W=Ut(A,Y,q),Ye=!q&&s.moving,ge=F&&!Ye&&!X&&!U&&!W.alarm&&!W.fault&&!W.hit,ce=se?[A.player.id,A.player.berth?.host,W.warp,A.hail?.onScreen?2:A.hail?1:0,q].join("/"):null;if(ge&&S&&!he&&(se?z===ce:H-v<(J?400:125)))return;z=ce,S=ge,F!==M&&(s.reset(),g.reset()),b=T.moving,l=G,M=F,a=X,i.hidden=!1,v=H,(i.width!==N||i.height!==te)&&e.setSize(N,te,!1);let ne=Dt(W,Rt(A,Y,q));document.body.classList.toggle("tv-feed-ready",X.includes("/")&&T.live&&T.phase>.88&&!T.exchange?.waiting);let pe=Me(F);D=T.phase===1&&!T.exchange?.waiting&&ne.brightness>=.92&&!ne.stress&&!W.fault?pe:null;let ve=Fe(T,G,ne);n.draw(A,ne,V,H,Y,q,B,N,te,T,pe,ve),p.update(e,U,Y,F),d.update(A,Y,te,q),m.visible=F,F&&(s.update(W),r.update(ve,q?0:Y),x.value=W.redLight,g.update(e,E,H,J,T,ce)),g.uniforms.uBrightness.value=(X?.65+.35*ne.brightness**1.8:1)*(1-.26*W.redLight),i.dataset.projection!==(X||"window")&&(i.dataset.projection=X||"window"),u(W,F,U),f.position.x=W.kick*W.side*.05,f.position.y=W.kick*.028,f.rotation.z=W.kick*W.side*.0036,e.render(c,f)}return{node:i,draw:j,reset:_,prepare:R,prime:k,get cover(){return D}}}function vr(t,o){let e,i=!1,c=!1,f=ft(ar);function w(r){r!==c&&(c=r,document.body.classList.toggle("tv-capture",c))}function h(){f.reset(),t.userData.cover=null,e?.reset(),w(!1)}function m(r,n,g,x,u,p,d,v,a){if(!n||i)return h();let l=f.step(v,x,p||!we(n),g.projectionStyle),M=_t(n,u,p,0,t);if(w(!0),!g.frame&&!l.id&&!M&&!ze(n))return e&&!e.node.hidden&&e.reset(),!1;try{return e||=gr(g.quality,o),e.draw(r,n,x,u,g,p,M,d,l,a),t.userData.cover=e.cover,!l.id&&!a&&e.prepare(n),l.moving}catch(S){i=!0,h(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",S)}}function s(r,n,g,x,u,p,d){if(se||i||t.coordinateSystem!==De)return!1;try{return e||(e=gr(g.quality,o),e.node.hidden=!0),e.prime(r,n,g,x,u,p,d)}catch(v){return console.warn("Dock camera preparation skipped",v),!1}}return Object.assign(m,{reset:h,prime:s,prepare:()=>w(!i)})}var Ur=ae.degToRad,et=(...t)=>new Z(...t),xr=window.matchMedia("(prefers-reduced-motion: reduce)");async function Ir(t,o,e,i,c){if(i==="fsr2"&&navigator.gpu){let{fsrView:h}=await import("./fsr2-view-EBNCWP6N.js"),m=await h(t,o,e);return e.coordinateSystem=m.renderer.coordinateSystem,e.updateProjectionMatrix(),m}e.coordinateSystem=De,e.updateProjectionMatrix();let f=new je({canvas:t,antialias:c,alpha:!1,powerPreference:"high-performance"});t.dataset.backend="webgl";let w=jt(f);return{renderer:f,antialias:c,drive:w,draw:()=>f.render(o,e),dispose:()=>{w.dispose(),f.dispose(),f.forceContextLoss()}}}async function ia(t){let o=st(),e=pt(o),i=T=>globalThis.EpsilonDiagnostics?.graphicsFault?.(T);e&&(document.addEventListener("webglcontextlost",()=>i("context-lost"),!0),document.addEventListener("webglcontextrestored",()=>i("context-restored"),!0));let c,f,w=Xt(o),h=new ue,m=new de(50,1,.1,700),s=Nt(),r=Ee(h,m),n=vr(m,r.deckScene),g=lt(),x=Ot(),u=Et("epsilon"),p=new Oe().setFromRotationMatrix(new Ae().lookAt(et(-1,.6,-1.02),et(),et(0,1,0))).invert(),d=new Oe;h.add(u);let v=!0,a=!0,l=0,M=0,S=!1;h.userData.wake=()=>{a=!0};let b,z,L=0,C=-1/0,P=0,D,y,k=!1,R=!0,_=!1,j;function E(){let T=t.cloneNode(!1);return T.removeAttribute("title"),T.style.removeProperty("background"),delete T.dataset.backend,T}async function A(T,B=!1){k=!0,o.device(performance.now(),"starting"),D=T;let F=y||t.dataset.backend||B?E():t;try{j=await Ir(F,h,m,B?"webgl":T,T!=="webgl"),T==="fsr2"&&F.dataset.backend==="webgl"&&(i("fallback"),F.title="FSR 2 unavailable. Using WebGL.",console.warn(F.title))}catch(G){if(T==="fsr2"&&!B)return console.warn(G),A(T,!0);console.warn("Graphics unavailable",G),i("backend-failed"),!y||t.dataset.backend!=="webgl"?(y?.dispose(),y=null,o.device(performance.now(),"failed"),t.style.background="url(../client/assets/nebula.webp) center/cover"):R=!0}k=!1}function H(){let T=j.renderer.domElement;t!==T&&t.replaceWith(T),t=T,y?.dispose(),y=j,j=null,y.renderer.toneMapping=Pe,y.renderer.toneMappingExposure=1.07,x.reset(),C=-1/0,l=0,R=!0}function Y(){let T=t.getBoundingClientRect(),B=Math.max(1,T.width),F=Math.max(1,T.height);m.aspect=B/F,m.updateProjectionMatrix();let{settings:G}=b,X=t.dataset.backend==="webgpu-fsr2",J=xe(G,B,F,devicePixelRatio,x.width());m.userData.outputHeight=xe(G,B,F,devicePixelRatio,3840).height;let N=it(G,J.width,J.height,X),te=X?J:N;y.renderer.setSize(te.width,te.height,!1),o.device(performance.now(),t.dataset.backend,t.width,t.height,N,J),R=!1}window.addEventListener("resize",()=>{R=!0}),document.addEventListener("visibilitychange",()=>{o.update(performance.now(),b,document.hidden),a=!0,C=-1/0,x.reset()});let V=new Z;function q(){m.position.set(0,0,0),m.rotation.set(0,0,0);let T=xr.matches||b.settings.reduced?0:P,B=m.aspect<1,F=2*Math.tan(Ur(m.fov/2)),G=Math.max(1.94,4.03/m.aspect);V.set(B?0:.013*m.aspect*F*G,(B?.235:-.022)*F*G+.014*Math.sin(T*.51),-G),u.position.copy(V),u.quaternion.copy(p).multiply(d.setFromEuler(new Tt(.035*Math.sin(T*.13),.13*Math.sin(T*.19),.04*Math.sin(T*.28))))}function U(T){if(requestAnimationFrame(U),!b||document.hidden)return;if(Ue(b)){c||(s.stop(),n.reset(),S=!1,c=dt(o,Ge)),c(T,document.getElementById("tactical-feed"),b,devicePixelRatio),w(b,T),e?.(T,b);return}if(c&&(c=null,o.device(T,"starting"),x.reset(),C=-1/0,L=T,l=0,v=R=a=!0),w(b,T),e?.(T,b),k)return;let{game:B,settings:F,status:G}=b,X=F.antialias==="on"||F.antialias!=="off"&&F.quality!=="low"&&!_,J=F.quality==="fsr2"?"fsr2":X?"msaa":"webgl";if(D!==J){j?.dispose(),j=null,A(J);return}if(j&&H(),!y){s.stop();return}if(s.waiting(T))return;let N=ct(B,F),te=Ce(F,x.width()),he=nt(F,x.width(),B,N,S),le=xr.matches||F.reduced,W=B?G!=="running"||b.replay?.hold:le;if(!s.active&&!R&&!a&&(T<l-2||W&&T>M))return;if(a=!1,l=Math.max(l+1e3/he,T+500/he),!s.active&&at(F)&&B&&!W&&Number.isFinite(C)&&x.observe(T-C)){if(x.width()<=960&&y.antialias&&F.antialias!=="on"){_=!0,A("webgl");return}R=!0}let Ye=T-L,ge=Math.min(.1,Ye/1e3);L=T,G!=="paused"&&(P+=ge),R&&Y();let ce=B?B.time+(W?0:Math.min(.25,Math.max(0,(T-z)/1e3))):0;v&&(r.sync(B),v=!1),u.visible=!B;let ne=B?B.classic?60:F.frame?61:57:37;m.fov!==ne&&(m.fov=ne,m.updateProjectionMatrix()),B||q(),m.userData.opening=s.active,N||(m.userData.cover=null),r.draw(B,ge,ce,P,F.frame?-.05:B?.classic?0:.008,0,le,{chase:!1,still:W,low:te,hud:F.flightHud&&!N&&we(B)});try{if(s.active){if(s.advance(h,wr=>n.prime(wr,B,F,T,ce,le,x.width())))return;x.reset(),C=-1/0}let pe=T-C;y.draw(Number.isFinite(pe)?pe:1e3,B?[b.selected,B.player.id,ne].join("/"):"lobby",F),B?.classic&&!te&&!le&&y.drive?.draw(B.player,ce),C=T;let ve=g(b,ge,le);S=n(t,B,F,T,ce+ve,le,x.width(),N,W),B&&!W&&o.drawn(performance.now(),he),(S||ve>0&&ve<4)&&(M=T+130)}catch(pe){console.warn("Graphics backend failed",pe),t.dataset.backend.startsWith("webgpu")?A("fsr2",!0):(i("backend-failed"),y.dispose(),y=null,o.device(performance.now(),"failed"))}}requestAnimationFrame(U);function O(T){f=T;let B=ut(T),F=b?.settings,G=B.settings;(F?.quality!==G.quality||F?.resolution!==G.resolution||F?.antialias!==G.antialias||F?.renderScale!==G.renderScale)&&(x.restart(),_=!1,R=!0),F?.fsrPreset!==G.fsrPreset&&(R=!0),(R||F?.frameLimit!==G.frameLimit||F?.fsrSharpness!==G.fsrSharpness)&&(a=!0,l=0);let X=b?.selected!==B.selected||ke(b?.game,B.game),J=X||b?.replay?.revision!==B.replay?.revision||b?.game&&(!B.game||B.game.time<b.game.time);J&&(r.reset(),S=!1,n.reset()),y&&B.game&&!Ue(B)&&n.prepare();let N=performance.now();s.sync(B,X||!b?.game,N),o.update(N,B,document.hidden,!!J),(B.game?.time!==b?.game?.time||B.status!==b?.status)&&(z=N,M=N+500),(we(b?.game)!==we(B.game)||X||b?.status!==B.status||b?.game?.view!==B.game?.view||b?.game?.camera!==B.game?.camera||b?.settings.camera!==B.settings.camera||b?.settings.frame!==B.settings.frame||b?.settings.projectionStyle!==B.settings.projectionStyle||b?.settings.reduced!==B.settings.reduced||b?.settings.flightHud!==B.settings.flightHud||b?.replay?.revision!==B.replay?.revision||!!b?.game?.hail?.onScreen!=!!B.game?.hail?.onScreen)&&(a=!0,M=N+825,C=-1/0),b=B,v=!0}return e&&window.addEventListener("thor-compare",()=>{f&&O(f)}),O}export{ia as createView};
