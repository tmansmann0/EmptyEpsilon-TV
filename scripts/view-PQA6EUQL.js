import{g as xe,h as kt,i as ye,j as Re,k as Ct,l as Rt,m as Wt,s as qt}from"./chunk-HH5QK2N6.js";import{g as Je,h as Me,i as et,j as me,k as tt}from"./chunk-BWK2GV2V.js";import{A as jt,B as Et,C as Gt,a as St,b as Bt,c as Te,e as Ft,f as De,g as Lt,i as Pt,k as Dt,l as At,y as _e,z as Vt}from"./chunk-JJD3BWJK.js";import"./chunk-RGR5APJI.js";import"./chunk-ND6HJO46.js";import"./chunk-SJLNN5ID.js";import"./chunk-4TQ3AY22.js";import"./chunk-PONVWW4V.js";import"./chunk-5PE5BTNR.js";import"./chunk-Q2OJQYAP.js";import"./chunk-YVNRED3M.js";import{G as Mt}from"./chunk-FDHPPMCY.js";import"./chunk-WKMUSFQ4.js";import{e as Ke,f as $e,g as Qe}from"./chunk-RTJSFF3T.js";import{p as rt,r as ot}from"./chunk-BHY7OMMU.js";import"./chunk-3JHZUK2M.js";import{a as zt}from"./chunk-X73J7WAZ.js";import"./chunk-334V2RCV.js";import{a as Pe,b as Tt}from"./chunk-PDGKLSRR.js";import{a as bt,b as yt}from"./chunk-U7D36GPU.js";import"./chunk-BKVWBOGD.js";import"./chunk-6EJOQEYK.js";import"./chunk-VRLI6RZ3.js";import"./chunk-YIHZB6VM.js";import"./chunk-LITGGMFQ.js";import{a as wt}from"./chunk-PTRW2GGY.js";import"./chunk-HGFFOFAF.js";import{A as it,Ad as ze,B as Ge,Bd as ft,De as dt,Ed as X,Gd as oe,Ie as pt,J as st,Jd as ae,Le as mt,Nd as qe,Qc as Ce,Sa as ke,Wd as N,Yd as re,ac as ge,af as ht,ca as Be,cf as gt,eg as xt,fg as ne,ge as _,hf as le,if as vt,jd as ee,je as Fe,kd as O,kh as Le,ld as We,md as U,n as Se,na as lt,ne as ut,p as at,q as we,rf as Q,sd as ct,t as nt,tf as K,va as be,vd as ve,ya as he}from"./chunk-J4BJVSHH.js";import"./chunk-JDNPVIEK.js";var dr=["road-fleet","yard-robots","tram","road-console","landing-shoe","transfer-bridge","pier-intake","transfer-port-lod","meal-kit","spill-kit","inspector","taxi-far","shop-craft-far","freight-tug-far","cargo-launch-far","liner-far","transfer-far","racers","cargo-launch","taxi","ferry-far","salvager-far"];function pr(){return import("./reception-I3RFJ4NR.js").catch(()=>{}),import("./apron-detail-CHQ2SPVL.js").catch(()=>{}),Mt(dr)}function mr(){let t=new WeakSet,a=0;function e(){a--}function i(s){!s?.then||t.has(s)||(t.add(s),a++,s.then(e,e))}return{get pending(){return a},inspect(s){let c=!1;return i(s.userData.skyReady),s.traverse(v=>{i(v.userData.ready),v.userData.buildingCrew&&(c=!0)}),a?"models":c?"crew":null}}}function hr(){let t=document.createElement("div");t.className="berth-assembly",t.setAttribute("role","status");let a=document.createElement("strong"),e=document.createElement("span");return a.textContent="Preparing flight deck",t.append(a,e),document.body.append(t),{update(i){i!==e.textContent&&(e.textContent=i)},remove(){t.remove()}}}function _t(t=pr,a=hr){let e,i,s,c,v,h;function w(){i=null,s?.remove(),s=null,e?.(),e=null}function n(m,x,u){let{game:f,selected:d}=m,p=f?.player?.berth?.phase==="parked"&&f.player.hull!==0;x&&p?(i=mr(),c=u+2e4,v=h=0,s??=a(),s.update("Docking bay")):p||((i||f||d!=="docked")&&w(),!f&&d==="docked"&&(e??=t()))}function o(m){return i?m>=c?(w(),!1):i.pending?(v||s.update("Loading models \xB7 "+i.pending+" remaining"),!0):!1:!1}function l(m,x){if(!i)return!1;let u=i.inspect(m);return u?(!v&&u==="crew"&&s.update("Ground crews"),!0):x(v)?((!i.inspect(m)||++h>=5)&&(v++,h=0),s.update("Calibrating cameras"),!0):(w(),!1)}return{sync:n,waiting:o,advance:l,stop:w,get active(){return!!i}}}var gr=`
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
}`;function Ht(t){let a=new X;a.visible=!1,t.add(a);let e;function i(){for(let c of a.children)c.geometry.dispose(),c.material.dispose();a.clear(),a.visible=!1,e=void 0}function s(c,v,h,w){if(!Pe(c)){a.visible&&i();return}let n=c.shipLoss,o=n.seed??n.id;if(e!==o){i(),e=o;let l=e%2?1:-1;for(let[m,x,u,f]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let d={run:{value:0},edge:{value:0},thickness:{value:1}},p=new Q({uniforms:d,defines:{FRACTURE:1},vertexShader:Pt,fragmentShader:gr,toneMapped:!1,transparent:!0,depthWrite:!1,side:Se}),r=new _(Lt(Math.imul(e,f)),p);r.position.set(m*l,x,-.14),r.scale.setScalar(u),a.add(r)}}a.visible=!0;for(let[l,m]of a.children.entries()){let x=w?5:Math.max(0,v-n.at-l*.15),u=m.material.uniforms;u.thickness.value=Math.max(.95,h/910),u.edge.value=1.39*(1-Math.exp(-x*9))}}return{update:s,clear:i}}function vr(){let t=document.createElement("canvas");t.width=64,t.height=36;let a=t.getContext("2d",{alpha:!1}),e=new dt(t);e.colorSpace=ge;let i,s=-1/0;function c(v,h,w){i===v&&h>=s&&h-s<(w?300:110)||(a.drawImage(v,0,0,t.width,t.height),e.needsUpdate=!0,i=v,s=h)}return{texture:e,sample:c,reset(){i=null}}}function Yt(t){let a=vr(),e=new ve(256,144,{depthBuffer:!1,generateMipmaps:!0,minFilter:he}),i=new ae,s=new xt,c=t.map(n=>{let o=new _(n.geometry,n.material);return o.frustumCulled=!1,i.add(o),o}),v={uWindow:{value:a.texture},uProjection:{value:e.texture},uProjecting:{value:!1},uFull:{value:!1},uBrightness:{value:1}};function h(){a.reset(),v.uProjecting.value=v.uFull.value=!1}function w(n,o,l,m,x){let u=!!x.id&&x.phase>0,f=u&&x.phase===1;if(v.uProjecting.value=u,v.uFull.value=f,f?a.reset():a.sample(o,l,m),!u)return;for(let p=0;p<t.length;p++)c[p].visible=t[p].visible,c[p].renderOrder=t[p].renderOrder,c[p].material.uniforms.metering.value=!0;let d=n.getRenderTarget();try{n.setRenderTarget(e),n.render(i,s)}finally{for(let p of c)p.material.uniforms.metering.value=!1;n.setRenderTarget(d)}}return{uniforms:v,update:w,reset:h}}var Ut=["map","emissiveMap","normalMap","bumpMap","roughnessMap","metalnessMap","specularMap","alphaMap","aoMap"],It=["deck","concourse","workshop","deck","concourse","workshop","deck","concourse","deck","concourse"];function Ot(t){let a=new ne(59,1.7777777777777777,.002,700),e=new ut,i=new ze,s=new ve(1,1,{colorSpace:ge}),c,v=new WeakSet,h=0,w=0,n=[],o=[],l=new Set,m,x=()=>{for(let r of n)r.removeEventListener("dispose",u);n.length=o.length=0,l.clear(),v=new WeakSet,h=w=0,c=void 0,s.dispose()};function u({target:r}){r.removeEventListener("dispose",u);let g=n.indexOf(r);g>=0&&n.splice(g,1)}function f(r){!r?.isTexture||v.has(r)||!r.version||r.isRenderTargetTexture||(r.isCubeTexture?!r.images?.[5]?.width:!r.image?.width)||(v.add(r),r.addEventListener("dispose",u),n.push(r))}function d(r){let g=r.material;if(!(r.isMesh||r.isPoints||r.isSprite)||!g||Array.isArray(g)||!g.visible||r.frustumCulled&&!r.isSkinnedMesh&&!(r.isSprite?e.intersectsSprite(r):e.intersectsObject(r)))return;for(let T of Ut)f(g[T]);g.isShaderMaterial&&(f(g.uniforms.globalSky?.value),f(g.uniforms.localSky?.value));let M=[m,r.type,g.type,g.vertexColors,g.side,g.transparent,g.flatShading,g.toneMapped,r.isSkinnedMesh,r.isInstancedMesh,!!r.instanceColor,r.geometry.attributes.color?.itemSize,r.geometry.morphAttributes?.position?.length,!!r.geometry.attributes.tangent,g.vertexShader,g.fragmentShader,g.customProgramCacheKey(),...Ut.map(T=>!!g[T])].join("/");l.has(M)||(l.add(M),o.push(r))}function p(r,g,M,T){if(!g||!M||!["enter","parked"].includes(M.phase)){c&&x();return}let k=[M.host,M.bay,M.lane,M.crew?.seed].join("/");if(c!==k&&(c&&x(),c=k,h=T+1.6),w<It.length&&T>=h){let z={...M,phase:"parked",at:T},C={x:g.position.x,y:-g.position.z,hangar:M.style,heading:-ee.radToDeg(g.rotation.y)},P=ot(z,T),L=rt(C,P.x,P.depth);L.heading=C.heading+P.yaw,Ft(a,L,{berth:z},T,!0,It[w],M.style),e.setFromProjectionMatrix(i.multiplyMatrices(a.projectionMatrix,a.matrixWorldInverse));let R={remaining:1,more:!1};if(g.userData.selectView(a,R),R.more)return;if(g.updateMatrixWorld(),m="",r.traverseVisible(S=>{S.isLight&&(m+=S.type)}),r.traverseVisible(d),o.length){let S=t.getRenderTarget(),F=new X;F.children=o;try{t.setRenderTarget(s),t.compile(F,a,r)}finally{t.setRenderTarget(S),o.length=0}}w++,h=T+1.23;return}if(n.length){let z=n.shift();z.removeEventListener("dispose",u),wt(t,z)}}return{prepare:p,cancel:x}}var Xt=`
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
`,Nt=`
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
`,Zt=`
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
`;var xr=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed, metering;
  uniform vec2 pixels, surface, drive, change;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${Xt}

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

    ${Nt}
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
    ${Zt}
  }
  void main() {
    signal();
    // Average light in linear space. A few hot lamps on a dark set
    // would otherwise disappear when the light map is blurred.
    if(metering)gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
  }
`;function wr(t){let a=new ct(t);return a.generateMipmaps=!1,a.minFilter=be,a.needsUpdate=!0,a}function Kt(t,a){return t?.rigTexture?t.rigTexture:t?.drawn!=null||t?.rigShown?t:a?.naturalWidth&&a.complete?a:null}function $t(t){return t!=="hail"?!0:!!Kt(document.querySelector(".channel .actor"),document.querySelector(".channel img"))}function Qt(t,a){let e={optics:{value:new U},lift:{value:new O},emitter:{value:new U(1,0,0)},lamps:{value:new U},feed:{value:null},linearFeed:{value:!1},metering:{value:!1},trace:{value:null},pixels:{value:new O},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},change:{value:new O},phase:{value:0},drive:{value:new O},surface:{value:new O},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},i=new _(new le(2,2),new Q({uniforms:e,depthWrite:!1,transparent:!0,blendSrc:st,blendDst:Ge,blendSrcAlpha:it,blendDstAlpha:Ge,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:xr}));i.visible=!1,i.frustumCulled=!1,i.renderOrder=-1;let s,c,v,h;function w(){if(!v)return;e.trace.value?.dispose(),e.trace.value=null;let l=v;v=null,l.gpuUntil=0,l.projectedHail=null,l.onProjectionEnd?.()}function n(){i.visible=!1,c?.isTexture||e.feed.value?.dispose(),e.feed.value=null,c=s=null,h=void 0,w()}function o(l,m,x,u,f,d,p,r,g,M,T=Re(r,void 0,m)){let{id:k,phase:z,live:C}=r,P=k==="hail"&&C&&l.hail?.onScreen,L=k==="hail"&&!C&&v?.projectedHail,R=P||L,S=L&&!Ke(L,l.hail),F=P?document.querySelector(".channel #signal"):L?v:null,A=$e(k),q=A&&(C?document.querySelector("#tactical-feed"):c?.id==="tactical-feed"&&c);q&&!C&&q.isConnected===!1&&l.time!==h&&(Rt(q,{...l,view:k},f),q.frameChanged=!0),q&&(h=l.time);let D=R&&!S&&document.querySelector(".channel img"),G=R&&!S&&document.querySelector(".channel .actor");G&&(G.tvRenderer=t);let E=S?c:M||q||Kt(G,D),W=E?R?1:A?2:4:3;if(i.visible=!!k&&z>0,M){let{warp:y,glitch:B}=St(!u&&l.classic?l.player:null);e.drive.value.set(y,B)}let b=r.side===-1;if(i.renderOrder=b?-.5:-1,i.material.blending=b?nt:at,e.change.value.set(r.side??0,r.exchange?.age??1),e.phase.value=z,e.optics.value.set(T.kind,T.progress,T.settled),e.lift.value.set(T.spread??1,T.exposure??1),e.lamps.value.set(T.bottom,T.middle,T.top),a&&f){let y=18/(18-a.z);e.emitter.value.set(a.x*y/(16*g.width),(.5+a.y*y/9-g.center)/g.height,.715*y/(9*g.height))}if(e.surface.value.set(g.width,g.height),e.center.value=g.center,e.mode.value=W,e.pixels.value.set(d,p),S||(e.t.value=u?0:x),e.stress.value=m.stress,e.fault.value=m.fault,e.brightness.value=m.brightness,e.framed.value=Number(f),!S&&(E!==c||s!==D?.currentSrc)&&(c?.isTexture||e.feed.value?.dispose(),e.feed.value=E?.isTexture?E:E?wr(E):null,e.linearFeed.value=!!E?.isTexture,e.aspect.value=G?.width/G?.height||D?.naturalWidth/D?.naturalHeight||16/9,c=E,s=D?.currentSrc),(A||C||L&&!S)&&E?.frameChanged&&(e.feed.value.needsUpdate=!0,E.frameChanged=!1),F!==v){if(w(),F){F.voltages=new Uint8Array(1200).fill(128),F.silent=!0;let y=new Fe(F.voltages,F.voltages.length,1,ke);y.magFilter=y.minFilter=be,y.needsUpdate=!0,e.trace.value=y}v=F}if(P&&F){let{id:y,session:B,npc:j,name:V,portrait:H}=l.hail;F.projectedHail={id:y,session:B,npc:j,name:V,portrait:H}}return F&&(F.gpuUntil=performance.now()+300),!S&&F?.frameChanged&&(e.trace.value.needsUpdate=!0,F.frameChanged=!1),E}return{mesh:i,update:o,reset:n}}function He(t,a){let e=new ne(59,1.7777777777777777,.1,700),i=e.clone(),s=new ae;s.userData.linearSky=!0;let c=[];function v(d,p){let r=a?.borrow?.(e,d,p);return r?(c.push(r),!0):!1}let h,w,n,o,l,m,x;function u(d=!1){h?.reset(),n=l=x=void 0,d||(w?.dispose(),w=null)}function f(d,p,r,g,M,T,k,z,C,P=!1){let L=l==null?0:Math.min(.1,Math.max(0,(g-l)/1e3)),[R,S]=d.split("/");(!n||Te(n,p)||M<o-.5||g-l>1500)&&(n&&(p.player.berth?.phase!=="parked"||Te(n,p)||M<o-.5)&&h?.reset(),n=null,m=g);let F=p.view===S?p:{...p,view:S},A=r.quality==="low"||r.quality==="auto"&&z<=740,q=r.quality==="fsr2"?1:(r.renderScale??100)/100,D=Math.max(1,Math.round(z*q)),G=Math.max(1,Math.round(C*q));i.aspect!==D/G&&(i.aspect=D/G,i.updateProjectionMatrix()),e.userData.opening=i.userData.opening=P,e.userData.outputHeight=i.userData.outputHeight=C;let E=Qe.includes(S)&&a?.(i,p,S,T),W=E?i:e;E||(h??=De(s,e,{borrowHangar:v}),(p!==n||d!==x)&&h.sync(F)),n=p,x=d,o=M,l=g,w||(w=new ve(D,G,{colorSpace:ge,generateMipmaps:!0,minFilter:he})),(w.width!==D||w.height!==G)&&w.setSize(D,G),W.aspect!==D/G&&(W.aspect=D/G,W.updateProjectionMatrix()),c.length=0,E||h.draw(F,L,M,(g-m)/1e3,0,void 0,T,{chase:R==="chase",still:k,low:A,hud:r.flightHud});let b=t.getRenderTarget(),y=t.toneMappingExposure,B=s.children.length;try{for(let j of c)s.children.push(j);t.toneMappingExposure=1.07,t.setRenderTarget(w),t.render(E||s,W)}finally{s.children.length=B,c.length=0,t.setRenderTarget(b),t.toneMappingExposure=y}return w.texture}return{reset:u,render:f}}function Jt(t,a,e){function i(){let n=Qt(t,a),o="",l,m=!1;function x(d=!1){!o&&(!m||d)||(o&&n.reset(),(!d||o.includes("/"))&&l?.reset(d),m=!!l&&d,o="")}function u(d,p,r,g,M,T,k,z){l||=He(t,e),m=!0,l.render(d,p,r,g,M,T,!0,k,z,!0)}function f(d,p,r,g,M,T,k,z,C,P,L,R){if((o!==P.id||!P.id)&&x(!!P.id||d.player?.berth?.phase==="parked"),o=P.id,!o)return null;let S;return o.includes("/")&&(l||=He(t,e),S=l.render(o,d,r,g,M,T,k,z*L.width,C*L.height)),n.update(d,p,M,T,r.frame,z,C,P,L,S,R)}return{get id(){return o},mesh:n.mesh,show:f,clear:x,prime:u}}let s=i(),c=i(),v=[s.mesh,c.mesh];function h(n,o,l,m,x,u,f,d,p,r,g,M){let{id:T,exchange:k}=r;if(T&&(T===c.id||s.id===k?.from)){let L=s;s=c,c=L}let z;if(k){let L={...r,id:k.from,side:k.waiting?0:-1,live:!1};z=c.show(n,o,l,m,x,u,f,d,p,L,g,M)}else c.clear(!!T||n.player?.berth?.phase==="parked");let C=k&&!k.waiting?{...r,side:1}:r,P=s.show(n,o,l,m,x,u,f,d,p,C,g,M);return k?.waiting&&(s.mesh.visible=!1),{source:P,outgoing:z}}function w(n,...o){(n%2?c:s).prime(...o)}return{meshes:v,draw:h,prime:w,reset(){s.clear(),c.clear()}}}function Ae(){let t=new ht;t.moveTo(0,4.02),t.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),t.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),t.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),t.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),t.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let a=t.getPoints(24);return a.concat(a.slice(1,-1).reverse().map(e=>new O(-e.x,e.y)))}var br=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],yr=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ye(t,a,e){let i=[],s=[],c=[],v=[],h=t.length,w=new oe(e);for(let o=0;o<a.length;o++){let[l,m,x]=a[o];for(let u=0;u<h;u++){let f=t[(u+1)%h].clone().sub(t[(u+h-1)%h]).normalize(),d=t[u].x-l*f.y,p=t[u].y+l*f.x,r=Math.max(0,Math.abs(d)-4.63),g=p<0?Math.exp(-r*5-Math.max(0,p+3.78)*9):0,M=x*(1-.74*g);if(i.push(d,p,m),s.push(w.r*M,w.g*M,w.b*M),c.push((d+m*.72)*.68,(p-m*.7)*.68),!o)continue;let T=(o-1)*h+u,k=(o-1)*h+(u+1)%h;v.push(T,k,T+h,k,k+h,T+h)}}let n=new re;return n.setAttribute("position",new N(i,3)),n.setAttribute("color",new N(s,3)),n.setAttribute("uv",new N(c,2)),n.setIndex(v),n.computeVertexNormals(),n}function Tr(){let t=245,a=new Uint8Array(256*256);for(let i=0;i<a.length;i++)t=Math.imul(t,1664525)+1013904223>>>0,a[i]=t>>>24;let e=new Fe(a,256,256,ke);return e.wrapS=e.wrapT=lt,e.generateMipmaps=!0,e.minFilter=he,e.magFilter=be,e.needsUpdate=!0,e}function er(t,a){let e=Ae();function i(v,h,w,n,o){let l=new _(Ye(e,w,h),new K({vertexColors:!0,roughness:n,metalness:o}));l.name=v,t.add(l)}i("Ferrule",9936296,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66),i("Pinstripe",8029068,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58);let s=t.children[1].material,c=a.children[0].material;s.color.setHex(8949402),s.roughness=.47,s.metalness=.38,s.bumpScale=.0019,c.color.copy(s.color).multiplyScalar(1.18),c.bumpMap=s.bumpMap,c.bumpScale=.00112,c.roughness=.47,c.metalness=.247,a.children[1].material.roughness=.43,t.children[0].material.roughness=.29}function tr(){let t=new X;t.name="Viewscreen recess";let a=Ae();return t.add(new _(Ye(a,br,3420982),new K({vertexColors:!0,roughness:.46}))),t.add(new _(Ye(a,yr,11908017),new K({vertexColors:!0,roughness:.8,bumpMap:Tr(),bumpScale:.0032}))),t}function Mr(t){let a=t.children[1].geometry.attributes.position,e=[];for(let n=0;n<a.count;n++)Math.abs(a.getX(n))<2e-4&&a.getY(n)<-3.4&&e.push(new U().fromBufferAttribute(a,n));let i=n=>e.reduce((o,l)=>Math.abs(l.y-n)<Math.abs(o.y-n)?l:o),s=i(-3.475),c=i(-3.584),v=c.clone().lerp(s,.453),h=s.clone().sub(c).normalize(),w=new U(0,-h.z,h.y);return{center:v,up:h,normal:w}}function Sr(t){let a=[],e=[],i=[];function w(m,x,u,f,d){let p=a.length/3;for(let[g,M,T]of f){let k=a.length/3,z=new oe(T);for(let C=0;C<u;C++){let[P,L]=d(C,g);if(a.push(m+P,L,x+M),e.push(z.r,z.g,z.b),k===p)continue;let R=k+C,S=k+(C+1)%u;i.push(R-u,S-u,R,S-u,S,R)}}let r=a.length/3-u;for(let g=1;g<u-1;g++)i.push(r,r+g,r+g+1)}function n(m,x,u,f,d,p){w(m,x,20,p,(r,g)=>{let M=Math.floor(r/5),T=(M+r%5/4)*Math.PI/2,k=Math.max(1e-4,d-g);return[(M===0||M===3?1:-1)*(u*.5-d)+k*Math.cos(T),(M<2?1:-1)*(f*.5-d)+k*Math.sin(T)]})}function o(m,x,u,f,d){w(m,x,u,d,(p,r)=>{let g=f+p*2*Math.PI/u;return[r*Math.cos(g),r*Math.sin(g)]})}n(0,0,t.x*2,t.y*2,t.z,[[0,-.012,593428],[.002,.003,2435122],[.006,.008,10267325],[.01,.008,13949921],[.015,.007,6779260],[.019,.004,3621970],[.021,.002,593685],[.024,-.012,1580328],[.027,-.039,527637],[.034,-.048,1119514],[.04,-.052,527120]]);for(let m of[-1,1]){n(m*(t.x-.099),-.051,.109,.121,.033,[[0,0,593428],[.004,.011,3423305],[.009,.012,4870239],[.011,.013,1713715]]);let x=m*(t.x-.096),u=.026;o(x,-.031,20,0,[[u*1.3,0,1053981],[u*1.22,.003,593428],[u,.003,10267325],[u*.85,.007,13949921],[u*.7,.008,3423305],[u*.56,.007,3422538]]),o(x,-.024,6,.34*x,[[u*.52,.001,1053981],[u*.45,.002,66825]]),n(m*(t.x-.17),-.044,.019,.089,.009,[[0,0,2106410],[.002,.004,9661001],[.004,.005,13148523],[.006,.006,4536617]])}n(0,-.049,.666,.145,.071,[[0,0,593428],[.003,.015,1053981],[.006,.023,10267325],[.011,.024,2107704],[.016,.023,13145943],[.021,.021,1251876]]);let l=new re;return l.setIndex(i),l.setAttribute("position",new N(a,3)),l.setAttribute("color",new N(e,3)),l.computeVertexNormals(),l}function Br(){let t=new vt(0,1,80,16),{position:a,normal:e,uv:i}=t.attributes,s=.307,c=.059,v=.036,h=new U;for(let w=0;w<a.count;w++){let n=a.getX(w),o=a.getY(w),l=Math.sqrt(Math.max(0,1-n*n-o*o));a.setXYZ(w,n*s,o*c,l*v),i.setXY(w,n,o),h.set(n/s,o/c,l/v).normalize(),e.setXYZ(w,h.x,h.y,h.z)}return t}function kr(t){let a=new K({vertexColors:!0,roughness:.38,metalness:.56});return a.onBeforeCompile=e=>{e.uniforms.lensPower=t.power,e.uniforms.lensColor=t.tint,e.fragmentShader=`uniform vec3 lensColor;uniform float lensPower;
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
    `)},a}var Ue=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`;function Cr(t){return new Q({uniforms:t,vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:Ue+`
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
      }`})}function zr(t){return new Q({uniforms:t,depthWrite:!1,transparent:!0,blending:we,vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:Ue+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})}function Fr(t){let a=new Q({uniforms:t,depthWrite:!1,transparent:!0,blending:we,side:Se,vertexShader:`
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
      }`,fragmentShader:Ue+`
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
      }`});a.forceSinglePass=!0;let e=new _(new le(1,1,46,30),a);return e.name="Dome beam",e.renderOrder=-3,e.frustumCulled=!1,e}function rr(t,a){let e=Mr(a),{center:i,up:s,normal:c}=e,v=new U(.5185,.1015,.083),h=i.clone().addScaledVector(c,.011),w=ye(!0),n={origin:{value:h},target:{value:new O(8*w.width,9*(w.center-.5-w.height/2))},tint:{value:new U(.237,.758,1)},power:{value:0},clock:{value:0},spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0}},o=new X,l=new X;o.name="Recessed projector",l.position.copy(i),l.rotation.x=Math.atan2(s.z,s.y);let m=new _(Br(),Cr(n));m.name="Dome lens",m.position.z=-.025,l.add(new _(Sr(v),kr(n)),m);let x=Fr(n),u=new _(new le(3.61,1.88),zr(n));u.renderOrder=4,u.position.set(0,h.y*(18-h.z-.13)/(18-h.z),h.z+.13),o.add(l,u,x),t.add(o);let f={value:!1};return{mount:e,size:v,enabled:f,u:n,group:o,update(d,p){o.visible=f.value=d.kind===3,n.power.value=o.visible?d.light:0,x.visible=u.visible=n.power.value>0,o.visible&&(n.clock.value=x.visible?p:0,n.spread.value=d.spread,n.deploy.value=ee.smoothstep(d.spread,0,.75),n.flash.value=d.flash,n.travel.value=d.progress)}}}var or=.36,Ve=Ae(),Lr=Ve.length,Ie=(t,a)=>new U().fromBufferAttribute(t,a);function Pr(t){let a=t.children[1].geometry.attributes.position,e=[];for(let o=0;o<a.count;o+=Lr){let l=Ie(a,o);e.push({i:o,d:Math.hypot(l.x-Ve[0].x,l.y-Ve[0].y)})}function i(o){let l=e.findIndex(d=>d.d>=o),m=e[l-1],x=e[l],u=Ve.map((d,p)=>Ie(a,m.i+p).lerp(Ie(a,x.i+p),(o-m.d)/(x.d-m.d))),f=u.slice(1).map((d,p)=>[u[p],d]).filter(([d,p])=>d.x>6.9&&d.y>p.y);return d=>{let[p,r]=f.find(([g,M])=>g.y>=d&&M.y<=d);return p.clone().lerp(r,(p.y-d)/(p.y-r.y))}}let s=i(.162),c=i(.31),v=o=>s(o).lerp(c(o),.5),h=new Map;function w(o){if(h.has(o))return h.get(o);let l=v(o),m=v(o+.105).sub(v(o-.105)).normalize(),x=c(o).sub(s(o)).cross(m).normalize(),u=m.clone().cross(x).normalize(),f={center:l,across:u,up:m,normal:x};return h.set(o,f),f}function n(o,l,m,x){let u=o.attributes.position,f=o.attributes.normal,d=new U,p=new U;for(let r=0;r<u.count;r++){let{center:g,across:M,up:T,normal:k}=w(m+u.getY(r));d.copy(g).addScaledVector(M,l*u.getX(r)).addScaledVector(k,x+u.getZ(r)),u.setXYZ(r,l*d.x,d.y,d.z),p.copy(k).multiplyScalar(f.getZ(r)).addScaledVector(M,l*f.getX(r)).addScaledVector(T,f.getY(r)).normalize(),f.setXYZ(r,p.x*l,p.y,p.z)}}return{fit:n,...w(or)}}function Rr(t){let a=new re,e=[],i=0;for(let s of t){for(let c of s.index.array)e.push(c+i);i+=s.attributes.position.count}for(let[s,{itemSize:c}]of Object.entries(t[0].attributes)){let v=new Float32Array(i*c),h=0;for(let w of t){let n=w.attributes[s].array;v.set(n,h),h+=n.length}a.setAttribute(s,new qe(v,c))}return a.setIndex(e),a}function Dr(t,a,e){let i=new K({vertexColors:!0,metalness:.44,roughness:.39}),s=new K({vertexColors:!0,metalness:.13,roughness:.54}),c=new K({color:12435911,metalness:.27,roughness:.32}),v=new K({color:1316122,metalness:.16,roughness:.56});i.onBeforeCompile=f=>{f.uniforms.sideLight=e,f.fragmentShader=`uniform vec3 sideLight;
`+f.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)};let h=new Q({uniforms:{signal:e},vertexShader:`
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
     }`}),w=new Q({transparent:!0,blending:we,depthWrite:!1,uniforms:{signal:e},vertexShader:"varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`}),n=.021,o=new Map;function l(f,d,p,r,g=0){o.has(f)||o.set(f,[]),a.fit(d,p,r,g+(f===s?0:n)),o.get(f).push(d)}function m(f,d,p,r){let g=new re;return g.setAttribute("position",new N(f,3)),p&&g.setAttribute("color",new N(p,3)),r&&g.setAttribute("uv",new N(r,2)),g.setIndex(d),g.computeVertexNormals(),g}function x(f,d,p,r,g,M,T,k=!0){let z=[],C=[],P=[],R=g>1?9:1,S=28+2*R;for(let[F,A,q]of T){let D=new oe(q),G=M-F,E=r/2-M,W=g/2-M,b=z.length/3;for(let y=0;y<4;y++){let B=[1,-1,-1,1][y],j=y<2?1:-1;for(let V=0;V<=6;V++){let H=(y+V/6)*Math.PI/2;z.push(B*E+Math.cos(H)*G,j*W+Math.sin(H)*G,A)}if(y%2)for(let V=1;V<=R;V++)z.push(B*(E+G),j*W*(1-2*V/(R+1)),A)}for(let y=0;y<S;y++){if(C.push(D.r,D.g,D.b),!b)continue;let B=b-S+y,j=b-S+(y+1)%S;P.push(B,j,B+S,j,j+S,B+S)}}if(k){let F=z.length/3-S;for(let A=1;A<S-1;A++)P.push(F,F+A,F+A+1)}l(f,m(z,P,C),d,p)}function u(f,d,p){let r=[],g=[],M=[];for(let P=0;P<=14;P++){let L=(P-7)/7,R=(1-Math.pow(1-Math.abs(L),2.5))*Math.sign(L),S=Math.max(0,(Math.abs(R)-.934)/.066);for(let F=0;F<=16;F++){let A=F/16*2-1,q=.047+.026*Math.sqrt(Math.max(0,1-A*A))-.008*S*S-.01*Math.pow(A,12);if(r.push(.0475*A*(.6+.4*Math.sqrt(Math.max(0,1-S*S))),.326*R,q),g.push(A,R),P&&F){let D=P*17+F;M.push(D-16-2,D-16-1,D-1,D-16-1,D,D-1)}}}let z=m(r,M,null,g),C=new Float32Array(z.attributes.position.count*3);for(let P=0;P<z.attributes.position.count;P++)C[3*P+p+1]=1;z.setAttribute("cell",new qe(C,3)),l(h,z,f,d)}for(let f of[-1,1]){let d=or;x(s,f,d,.194,2.57,.063,[[.005,-.013,855832],[0,-.005,2500919],[0,.005,1579297],[.004,.012,3618628],[.008,.013,1645092],[.014,.013,921619]]),x(i,f,d,.172,2.534,.054,[[.002,.004-n,921878],[0,.012-n,4014410],[0,.015-n,5527650],[0,.018,10132643],[0,.024,7831176],[.001,.027,4737876],[.002,.033,10267330],[.005,.038,13358304],[.007,.04,10198956],[.01,.04,6580852],[.011,.039,3224896],[.014,.036,1316640],[.015,.034,1250841]]);for(let p=-1;p<=1;p++){let r=d+p*.715;x(i,f,r,.136,.695,.031,[[0,.033,1579810],[.001,.041,3355195],[.004,.045,10001573],[.008,.046,6449014],[.011,.045,2632242],[.016,.039,1321015],[.018,.037,463390]]),u(f,r,p)}for(let p of[-1,1]){let r=d+p*1.148;l(c,new mt(.027,.034,.015,24).rotateX(Math.PI/2),f,r,.039),l(v,new pt(.038,.008,.003).rotateZ(f*.58),f,r,.047),x(i,f,d+.3575*p,.14,.014,.006,[[0,.034,1379858],[.002,.044,7436421],[.005,.045,11315373]])}l(w,new le(2.36,3.6),f,d,.078)}for(let[f,d]of o){let p=new _(Rr(d),f);p.name=f===h?"Projector lenses":f===w?"Projector glow":"Projector housing",t.add(p),d.forEach(r=>r.dispose())}return f=>{i.emissive.setRGB(5e-4*f,.006*f,.014*f),c.emissive.setRGB(.006*f,.045*f,.074*f),w.visible=f>0}}function ar(t,a){let e=Pr(a),i=e.center.clone().addScaledVector(e.normal,.094),s={value:new U},c=rr(t,a),v=new X;v.name="Side projectors",t.add(v);let h;return{mount:e,cells:s,point:i,dome:c,update(w,n=0){c.update(w,n),s.value.set(w.bottom,w.middle,w.top),v.visible=!c.enabled.value,v.visible&&(h??=Dr(v,e,s),h(w.light))}}}var Ar=`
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
`,Vr=`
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
`;function nr(t,a,e,i,s){let{mount:c,cells:v,dome:h}=s,w={value:0},n={uDome:h.enabled,uTravel:h.u.travel,uDrive:h.u.power,uLens:h.u.origin,uCast:h.u.tint,uLipCenter:{value:h.mount.center},uLipUp:{value:h.mount.up},uSize:{value:h.size},...e.uniforms,uAlarm:w,uCells:v,uBulbs:{value:i.bulbs},uAxes:{value:i.axes},uSeat:{value:new O(_e.x,_e.y)},uCenter:{value:c.center},uAcross:{value:c.across},uUp:{value:c.up}};function o(l,m){let x=l.material;x.customProgramCacheKey=()=>"bridge-surround-"+m,x.onBeforeCompile=u=>{Object.assign(u.uniforms,n),u.fragmentShader="#define PART "+m+`
`+Ar+u.fragmentShader.replace("#include <aomap_fragment>",Vr).replace("#include <tonemapping_fragment>",`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)}}return t.children.forEach((l,m)=>o(l,m<2?m:3)),o(a.children[0],2),o(a.children[1],4),w}var Oe={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},Ee=.72,ir=Math.sqrt(1-Ee*Ee);function je(t,a,e){let i=ee.smoothstep(Math.abs(t),4.66,4.96);return[t*(1+(.023-.056*i)*a),-3.93+Ee*a+ir*e,Math.max(.31,.575-ir*a+Ee*e)]}function sr([t,a,e,i,s],c=0){let v=s-c,h=e/2-s,w=i/2-s,n=[];for(let o=0;o<4;o++){let l=t+(o===0||o===3?h:-h),m=a+(o<2?w:-w);for(let x=0;x<=4;x++){let u=(o+x/4)*Math.PI/2;n.push(new O(l+v*Math.cos(u),m+v*Math.sin(u)))}}return n}function lr(){let t=new X;t.name="Viewscreen indicator desk",t.userData.lamps=[];let a=new Map;function e(o,l,m){let x=new K({roughness:l,vertexColors:!0});x.name=o,m&&(x.userData.lamp=m,x.emissive.setHex(Oe[m]),x.emissiveIntensity=m==="alert"?.55:.48);let u={material:x,positions:[],colors:[],indices:[]};return a.set(o,u),u}let i=e("Warm grey enamel",.81),s=e("Bakelite",.71),c={};for(let o of Object.keys(Oe))c[o]=e(o,.54,o);function v(o,l,m,x,u=je,f=[]){let{positions:d,colors:p,indices:r}=o,g=new oe(l);function M(T,k,z){d.push(...u(T.x,T.y,k)),p.push(z*g.r,z*g.g,z*g.b)}for(let T=0;T<x.length;T++){let[k,z,C=1]=x[T],P=sr(m,z),L=P.length,R=d.length/3;for(let S=0;S<L;S++)if(M(P[S],k,C),T){let F=R+S-L,A=R+(S+1)%L-L;r.push(F,A,F+L,A,A+L,F+L)}if(!(T!==x.length-1||!f))if(f.length){let S=f.map(F=>sr(F));for(let F of S)for(let A of F)M(A,k,C);for(let[F,A,q]of gt.triangulateShape(P,S))r.push(R+F,R+A,R+q)}else{let S=d.length/3;M(new O(m[0],m[1]),k,C);for(let F=0;F<L;F++)r.push(S,R+F,R+(F+1)%L)}}}let h=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];v(i,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(o,l,m)=>[o,l,m]),v(i,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],je,h);for(let o of h)v(i,11576728,o,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],je,null),v(s,2565159,o,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function n(o,l,m,x,u,f=.012){let d=Oe[u];v(s,1315349,[o,l,m+.022,x+.022,f+.01],[[-.04,0,.58],[-.033,.007,.85]]),v(c[u],d,[o,l,m,x,f],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[p,r,g]=je(o,l,-.025);t.userData.lamps.push({x:p,y:r,z:g,w:m,h:x,lamp:u,color:d})}for(let o of[.068,-.058])n(-3.98,o,.59,.092,"power"),n(2.65,o,.298,.092,"power");n(-3.417,.073,.222,.104,"port"),n(-3.155,.073,.222,.104,"port"),n(-2.593,.073,.497,.137,"power"),n(3.536,.031,.51,.151,"starboard"),n(4.052,.031,.368,.151,"power");for(let o of[-.61,0,.61])n(o,-.034,.202,.09,o?"alert":"radio",.032);for(let[o,{positions:l,colors:m,indices:x,material:u}]of a){let f=new re;if(f.setAttribute("position",new N(l,3)),f.setAttribute("color",new N(m,3)),u===i.material){let p=[];for(let r=0;r<l.length;r+=3){let g=l[r+2];p.push((l[r]+g*.72)*.68,(l[r+1]-g*.7)*.68)}f.setAttribute("uv",new N(p,2))}f.setIndex(x),f.computeVertexNormals();let d=new _(f,u);d.name=o,t.add(d)}return t}function cr(t,a){let e=new Le({alpha:!0,antialias:!0,powerPreference:"high-performance"}),i=e.domElement;i.style.removeProperty("display"),i.id="viewscreen",i.setAttribute("aria-hidden","true"),document.body.append(i),e.toneMapping=Be,e.toneMappingExposure=.95;let s=new ae,c=new ne(ee.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);c.position.z=18;let v=lr(),h=tr();er(h,v);let w=new X;w.add(h,v),s.add(w);let n=Vt(w,t),o=ar(w,h),l=Jt(e,o.point,a),m=Yt(l.meshes),x=nr(h,v,m,n,o),u=Et(s,v,n),f=At(),d=Ht(s);s.add(...l.meshes,f.mesh),e.compileAsync(l.meshes[0],c,s).catch(()=>{}),e.compileAsync(o.dome.group,c,s).catch(()=>{});let p=-1/0,r,g,M,T=!1,k=!1,z,C=!1,P=!1,L=null,R=["left","right","workshop","concourse","deck","target","rear"];function S(D,G,E,W,b,y,B){if(C||(P=!0,D>=R.length))return!1;let j=me(E,innerWidth,innerHeight,devicePixelRatio,B),V=ye(E.frame);return l.prime(D,"bridge/"+R[D],G,E,W,b,y,j.width*V.width,j.height*V.height),!0}function F(D){if(D.player.berth||(P=!1),!(!a?.prepare||C||P))try{!z&&D.player.berth&&(z=Ot(e)),z&&a.prepare(z,D)}catch(G){C=!0,z?.cancel(),z=null,console.warn("Could not preload dock cameras",G)}}function A(){z?.cancel(),z=null,k=P=!1,L=null,d.clear(),l.reset(),n.reset(),m.reset(),T=!1,i.hidden=!0,document.body.classList.remove("tv-feed-ready"),i.dataset.projection="window",p=-1/0}function q(D,G,E,W,b,y,B,j,V,H){let{frame:I,projectionStyle:ce}=b,Z=V.id,te=Me(b,j),{width:$,height:ie}=me(b,innerWidth,innerHeight,devicePixelRatio,j),fe=i.hidden||k||ce!==g||I!==M||Z!==r||i.width!==$||i.height!==ie,ue=Z&&b.quality==="high"?60:30;if(!fe&&!V.moving&&!Z.includes("/")&&E-p<1e3/ue-2)return;let Y=jt(G,W,y),de=!y&&n.moving,pe=I&&!de&&!Z&&!B&&!Y.alarm&&!Y.fault&&!Y.hit;if(pe&&T&&!fe&&E-p<(te?400:125))return;T=pe,I!==M&&(n.reset(),m.reset()),k=V.moving,g=ce,M=I,r=Z,i.hidden=!1,p=E,(i.width!==$||i.height!==ie)&&e.setSize($,ie,!1);let se=yt(Y,bt(G,W,y));document.body.classList.toggle("tv-feed-ready",Z.includes("/")&&V.live&&V.phase>.88&&!V.exchange?.waiting);let Ne=ye(I);L=V.phase===1&&!V.exchange?.waiting&&se.brightness>=.92&&!se.stress&&!Y.fault?Ne:null;let Ze=Re(V,ce,se);l.draw(G,se,b,E,W,y,H,$,ie,V,Ne,Ze),f.update(e,B,W,I),d.update(G,W,ie,y),w.visible=I,I&&(n.update(Y),o.update(Ze,y?0:W),x.value=Y.redLight,m.update(e,D,E,te,V)),m.uniforms.uBrightness.value=(Z?.65+.35*se.brightness**1.8:1)*(1-.26*Y.redLight),i.dataset.projection!==(Z||"window")&&(i.dataset.projection=Z||"window"),u(Y,I,B),c.position.x=Y.kick*Y.side*.05,c.position.y=Y.kick*.028,c.rotation.z=Y.kick*Y.side*.0036,e.render(s,c)}return{node:i,draw:q,reset:A,prepare:F,prime:S,get cover(){return L}}}function fr(t,a){let e,i=!1,s=!1,c=Ct($t);function v(o){o!==s&&(s=o,document.body.classList.toggle("tv-capture",s))}function h(){c.reset(),t.userData.cover=null,e?.reset(),v(!1)}function w(o,l,m,x,u,f,d,p,r){if(!l||i)return h();let g=c.step(p,x,f||!xe(l),m.projectionStyle),M=Dt(l,u,f,0,t);if(v(!0),!m.frame&&!g.id&&!M&&!Pe(l))return e&&!e.node.hidden&&e.reset(),!1;try{return e||=cr(m.quality,a),e.draw(o,l,x,u,m,f,M,d,g,r),t.userData.cover=e.cover,!g.id&&!r&&e.prepare(l),g.moving}catch(T){i=!0,h(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",T)}}function n(o,l,m,x,u,f,d){if(i||t.coordinateSystem!==Ce)return!1;try{return e||(e=cr(m.quality,a),e.node.hidden=!0),e.prime(o,l,m,x,u,f,d)}catch(p){return console.warn("Dock camera preparation skipped",p),!1}}return Object.assign(w,{reset:h,prime:n,prepare:()=>v(!i)})}var jr=ee.degToRad,Xe=(...t)=>new U(...t),ur=window.matchMedia("(prefers-reduced-motion: reduce)");async function Er(t,a,e,i,s){if(i==="fsr2"&&navigator.gpu){let{fsrView:h}=await import("./fsr2-view-UTDAIHBC.js"),w=await h(t,a,e);return e.coordinateSystem=w.renderer.coordinateSystem,e.updateProjectionMatrix(),w}e.coordinateSystem=Ce,e.updateProjectionMatrix();let c=new Le({canvas:t,antialias:s,alpha:!1,powerPreference:"high-performance"});t.dataset.backend="webgl";let v=Bt(c);return{renderer:c,antialias:s,drive:v,draw:()=>c.render(a,e),dispose:()=>{v.dispose(),c.dispose(),c.forceContextLoss()}}}async function No(t){let a=Wt(),e=qt(a),i=new ae,s=new ne(50,1,.1,700),c=_t(),v=De(i,s),h=fr(s,v.deckScene),w=Tt(),n=Gt(),o=zt("epsilon"),l=new We().setFromRotationMatrix(new ze().lookAt(Xe(-1,.6,-1.02),Xe(),Xe(0,1,0))).invert(),m=new We;i.add(o);let x=!0,u=!0,f=0,d=0,p=!1;i.userData.wake=()=>{u=!0};let r,g,M=0,T=-1/0,k=0,z,C,P=!1,L=!0,R=!1,S;function F(){let b=t.cloneNode(!1);return b.removeAttribute("title"),b.style.removeProperty("background"),delete b.dataset.backend,b}async function A(b,y=!1){P=!0,a.device(performance.now(),"starting"),z=b;let B=C||t.dataset.backend||y?F():t;try{S=await Er(B,i,s,y?"webgl":b,b!=="webgl"),b==="fsr2"&&B.dataset.backend==="webgl"&&(B.title="FSR 2 unavailable. Using WebGL.",console.warn(B.title))}catch(j){if(b==="fsr2"&&!y)return console.warn(j),A(b,!0);console.warn("Graphics unavailable",j),!C||t.dataset.backend!=="webgl"?(C?.dispose(),C=null,a.device(performance.now(),"failed"),t.style.background="url(../client/assets/nebula.webp) center/cover"):L=!0}P=!1}function q(){let b=S.renderer.domElement;t!==b&&t.replaceWith(b),t=b,C?.dispose(),C=S,S=null,C.renderer.toneMapping=Be,C.renderer.toneMappingExposure=1.07,n.reset(),T=-1/0,f=0,L=!0}function D(){let b=Math.max(1,t.clientWidth),y=Math.max(1,t.clientHeight);s.aspect=b/y,s.updateProjectionMatrix();let{settings:B}=r,j=t.dataset.backend==="webgpu-fsr2",V=me(B,b,y,devicePixelRatio,n.width());s.userData.outputHeight=me(B,b,y,devicePixelRatio,3840).height;let H=tt(B,V.width,V.height,j),I=j?V:H;C.renderer.setSize(I.width,I.height,!1),a.device(performance.now(),t.dataset.backend,t.width,t.height,H,V),L=!1}window.addEventListener("resize",()=>{L=!0}),document.addEventListener("visibilitychange",()=>{a.update(performance.now(),r,document.hidden),u=!0,T=-1/0,n.reset()});let G=new U;function E(){s.position.set(0,0,0),s.rotation.set(0,0,0);let b=ur.matches||r.settings.reduced?0:k,y=s.aspect<1,B=2*Math.tan(jr(s.fov/2)),j=Math.max(1.94,4.03/s.aspect);G.set(y?0:.013*s.aspect*B*j,(y?.235:-.022)*B*j+.014*Math.sin(b*.51),-j),o.position.copy(G),o.quaternion.copy(l).multiply(m.setFromEuler(new ft(.035*Math.sin(b*.13),.13*Math.sin(b*.19),.04*Math.sin(b*.28))))}function W(b){if(requestAnimationFrame(W),!r||document.hidden||(e(r,b),P))return;let{game:y,settings:B,status:j}=r,V=B.antialias==="on"||B.antialias!=="off"&&B.quality!=="low"&&!R,H=B.quality==="fsr2"?"fsr2":V?"msaa":"webgl";if(z!==H){S?.dispose(),S=null,A(H);return}if(S&&q(),!C){c.stop();return}if(c.waiting(b))return;let I=kt(y,B),ce=Me(B,n.width()),Z=et(B,n.width(),y,I,p),te=ur.matches||B.reduced,$=y?j!=="running"||r.replay?.hold:te;if(!c.active&&!L&&!u&&(b<f-2||$&&b>d))return;if(u=!1,f=Math.max(f+1e3/Z,b+500/Z),!c.active&&Je(B)&&y&&!$&&Number.isFinite(T)&&n.observe(b-T)){if(n.width()<=960&&C.antialias&&B.antialias!=="on"){R=!0,A("webgl");return}L=!0}let ie=b-M,fe=Math.min(.1,ie/1e3);M=b,j!=="paused"&&(k+=fe),L&&D();let ue=y?y.time+($?0:Math.min(.25,Math.max(0,(b-g)/1e3))):0;x&&(v.sync(y),x=!1),o.visible=!y;let Y=y?y.classic?60:B.frame?61:57:37;s.fov!==Y&&(s.fov=Y,s.updateProjectionMatrix()),y||E(),s.userData.opening=c.active,I||(s.userData.cover=null),v.draw(y,fe,ue,k,B.frame?-.05:y?.classic?0:.008,0,te,{chase:!1,still:$,low:ce,hud:B.flightHud&&!I&&xe(y)});try{if(c.active){if(c.advance(i,se=>h.prime(se,y,B,b,ue,te,n.width())))return;n.reset(),T=-1/0}let de=b-T;C.draw(Number.isFinite(de)?de:1e3,y?[r.selected,y.player.id,Y].join("/"):"lobby",B),y?.classic&&!ce&&!te&&C.drive?.draw(y.player,ue),T=b;let pe=w(r,fe,te);p=h(t,y,B,b,ue+pe,te,n.width(),I,$),y&&!$&&a.drawn(performance.now(),Z),(p||pe>0&&pe<4)&&(d=b+130)}catch(de){console.warn("Graphics backend failed",de),t.dataset.backend.startsWith("webgpu")?A("fsr2",!0):(C.dispose(),C=null,a.device(performance.now(),"failed"))}}return requestAnimationFrame(W),b=>{let y=r?.settings,B=b.settings;(y?.quality!==B.quality||y?.resolution!==B.resolution||y?.antialias!==B.antialias||y?.renderScale!==B.renderScale)&&(n.restart(),R=!1,L=!0),y?.fsrPreset!==B.fsrPreset&&(L=!0),(L||y?.frameLimit!==B.frameLimit||y?.fsrSharpness!==B.fsrSharpness)&&(u=!0,f=0);let j=r?.selected!==b.selected||Te(r?.game,b.game),V=j||r?.replay?.revision!==b.replay?.revision||r?.game&&(!b.game||b.game.time<r.game.time);V&&(v.reset(),p=!1,h.reset()),C&&b.game&&h.prepare();let H=performance.now();c.sync(b,j||!r?.game,H),a.update(H,b,document.hidden,!!V),(b.game?.time!==r?.game?.time||b.status!==r?.status)&&(g=H,d=H+500),(xe(r?.game)!==xe(b.game)||j||r?.status!==b.status||r?.game?.view!==b.game?.view||r?.game?.camera!==b.game?.camera||r?.settings.camera!==b.settings.camera||r?.settings.frame!==b.settings.frame||r?.settings.projectionStyle!==b.settings.projectionStyle||r?.settings.reduced!==b.settings.reduced||r?.settings.flightHud!==b.settings.flightHud||r?.replay?.revision!==b.replay?.revision||!!r?.game?.hail?.onScreen!=!!b.game?.hail?.onScreen)&&(u=!0,d=H+825,T=-1/0),r=b,x=!0}}export{No as createView};
