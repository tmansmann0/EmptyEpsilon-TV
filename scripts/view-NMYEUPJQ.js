import{a as ne,b as st,c as be,d as ye,e as lt,f as xt}from"./chunk-TV3FQJSL.js";import{A as vt,a as it,b as nt,c as Te,d as Me,e as ft,g as ut,i as dt,j as pt,w as je,x as mt,y as ht,z as gt}from"./chunk-XAUHO7XQ.js";import"./chunk-C6NAPTEM.js";import{e as _e,f as ue}from"./chunk-JLBBKKHF.js";import{a as ct}from"./chunk-4IX5UCYD.js";import{a as we,b as at}from"./chunk-NWUP45J6.js";import{a as ot,b as rt}from"./chunk-U7D36GPU.js";import"./chunk-YI2U2IUK.js";import"./chunk-6EJOQEYK.js";import"./chunk-KJNFGJAV.js";import"./chunk-DOQ3LEAC.js";import"./chunk-HGFFOFAF.js";import{Ad as Ne,Bd as Ze,De as Ke,Ed as O,Gd as ee,Ie as $e,Jd as ae,Le as Qe,Nd as Ae,Qc as Ie,Sa as he,Wd as H,Yd as $,ac as ge,af as Je,ca as pe,cf as et,fg as ie,ge as _,hf as oe,if as tt,jd as J,je as ve,kd as I,kh as xe,ld as Pe,md as U,n as de,na as He,q as ce,rf as N,sd as Oe,tf as X,va as fe,vd as Xe,ya as me}from"./chunk-GNCIVZER.js";import"./chunk-JDNPVIEK.js";var Gt=`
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
}`;function wt(o){let t=new O;t.visible=!1,o.add(t);let e;function n(){for(let f of t.children)f.geometry.dispose(),f.material.dispose();t.clear(),t.visible=!1,e=void 0}function d(f,x,l,p){if(!we(f)){t.visible&&n();return}let i=f.shipLoss,r=i.seed??i.id;if(e!==r){n(),e=r;let u=e%2?1:-1;for(let[m,h,c,s]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let a={run:{value:0},edge:{value:0},thickness:{value:1}},w=new N({uniforms:a,defines:{FRACTURE:1},vertexShader:ut,fragmentShader:Gt,toneMapped:!1,transparent:!0,depthWrite:!1,side:de}),g=new _(ft(Math.imul(e,s)),w);g.position.set(m*u,h,-.14),g.scale.setScalar(c),t.add(g)}}t.visible=!0;for(let[u,m]of t.children.entries()){let h=p?5:Math.max(0,x-i.at-u*.15),c=m.material.uniforms;c.thickness.value=Math.max(.95,l/910),c.edge.value=1.39*(1-Math.exp(-h*9))}}return{update:d,clear:n}}function bt(o){let t=new ie(59,1.7777777777777777,.1,700),e=new ae;e.userData.linearSky=!0;let n=Me(e,t),d,f,x,l,p,i;function r(){f&&n.reset(),f=l=i=void 0,d?.dispose(),d=null}function u(m,h,c,s,a,w,g,b,B){let k=l==null?0:Math.min(.1,Math.max(0,(s-l)/1e3)),[M,F]=m.split("/");(!f||Te(f,h)||a<x-.5||s-l>1500)&&(f&&n.reset(),f=null,p=s);let A=h.view===F?h:{...h,view:F};(h!==f||m!==i)&&n.sync(A),f=h,i=m,x=a,l=s;let L=c.quality==="low"||c.quality==="auto"&&b<=740,z=Math.max(1,Math.round(b)),S=Math.max(1,Math.round(B));d||(d=new Xe(z,S,{colorSpace:ge,generateMipmaps:!0,minFilter:me})),(d.width!==z||d.height!==S)&&d.setSize(z,S),t.aspect!==z/S&&(t.aspect=z/S,t.updateProjectionMatrix()),n.draw(A,k,a,(s-p)/1e3,0,void 0,w,{chase:M==="chase",still:g,low:L,hud:c.flightHud});let T=o.getRenderTarget(),C=o.toneMappingExposure;try{o.toneMappingExposure=1.07,o.setRenderTarget(d),o.render(e,t)}finally{o.setRenderTarget(T),o.toneMappingExposure=C}return d.texture}return{reset:r,render:u}}var yt=`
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
`,Tt=`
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
    if((d>.058 && beamCast<.001) || phase<=.001)discard;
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
`,Mt=`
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
`;var Wt=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed;
  uniform vec2 pixels, surface, drive;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${yt}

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
  void main() {
    // Measure the light in units of image height, so the phosphor line
    // and its spill keep their weight from a 720p wall to a 4K TV.
    vec2 delta=screen-vec2(.5,center);
    vec2 extent=pixels*surface;
    vec2 st=delta/surface+.5;
    vec2 p=abs(delta*pixels)/extent.y;
    float aspectRatio=extent.x/extent.y;
    ${Tt}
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
      float wave=.5+.5*cos(relY*rows()*6.283);
      vec3 residue=vec3(.053,.116,.149)*(.84+snow*.96)+rim*(glow+.12*wave+.15*excite);
      gl_FragColor=vec4(residue,transmission*min(1.,max(glow*.82,shape*feedGain*(.29+.19*phase))));
      return;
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
    ${Mt}
  }
`;function qt(o){let t=new Oe(o);return t.generateMipmaps=!1,t.minFilter=fe,t.needsUpdate=!0,t}function Bt(o,t){let e={optics:{value:new U},lift:{value:new I},emitter:{value:new U(1,0,0)},lamps:{value:new U},feed:{value:null},linearFeed:{value:!1},trace:{value:null},pixels:{value:new I},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},phase:{value:0},drive:{value:new I},surface:{value:new I},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},n=new _(new oe(2,2),new N({uniforms:e,depthWrite:!1,transparent:!0,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:Wt}));n.frustumCulled=!1,n.renderOrder=-1;let d,f,x;function l(){if(!x)return;e.trace.value?.dispose(),e.trace.value=null;let r=x;x=null,r.gpuUntil=0,r.projectedHail=null,r.onProjectionEnd?.()}function p(){n.visible=!1,f?.isTexture||e.feed.value?.dispose(),e.feed.value=null,f=d=null,l()}function i(r,u,m,h,c,s,a,w,g,b,B=ye(w,void 0,u)){let{id:k,phase:M,live:F}=w,A=k==="hail"&&F&&r.hail?.onScreen,L=k==="hail"&&!F&&x?.projectedHail,z=A||L,S=L&&!_e(L,r.hail),T=A?document.querySelector(".channel #signal"):L?x:null,C=ue(k),R=C&&(F?document.querySelector("#tactical-feed"):f?.id==="tactical-feed"&&f),G=z&&!S&&document.querySelector(".channel img"),v=z&&!S&&document.querySelector(".channel .actor");v&&(v.tvRenderer=o);let y=S?f:b||R||v?.rigTexture||(v?.drawn!=null||v?.rigShown?v:G?.naturalWidth&&G.complete?G:null),j=y?z?1:C?2:4:3;if(n.visible=!!k&&M>0,b){let{warp:P,glitch:D}=it(!h&&r.classic?r.player:null);e.drive.value.set(P,D)}if(e.phase.value=M,e.optics.value.set(B.kind,B.progress,B.settled),e.lift.value.set(B.spread??1,B.exposure??1),e.lamps.value.set(B.bottom,B.middle,B.top),t&&c){let P=18/(18-t.z);e.emitter.value.set(t.x*P/(16*g.width),(.5+t.y*P/9-g.center)/g.height,.715*P/(9*g.height))}if(e.surface.value.set(g.width,g.height),e.center.value=g.center,e.mode.value=j,e.pixels.value.set(s,a),S||(e.t.value=h?0:m),e.stress.value=u.stress,e.fault.value=u.fault,e.brightness.value=u.brightness,e.framed.value=Number(c),!S&&(y!==f||d!==G?.currentSrc)&&(f?.isTexture||e.feed.value?.dispose(),e.feed.value=y?.isTexture?y:y?qt(y):null,e.linearFeed.value=!!y?.isTexture,e.aspect.value=v?.width/v?.height||G?.naturalWidth/G?.naturalHeight||16/9,f=y,d=G?.currentSrc),(F||L&&!S)&&y?.frameChanged&&(e.feed.value.needsUpdate=!0,y.frameChanged=!1),T!==x){if(l(),T){T.voltages=new Uint8Array(1200).fill(128),T.silent=!0;let P=new ve(T.voltages,T.voltages.length,1,he);P.magFilter=P.minFilter=fe,P.needsUpdate=!0,e.trace.value=P}x=T}if(A&&T){let{id:P,session:D,npc:E,name:V,portrait:W}=r.hail;T.projectedHail={id:P,session:D,npc:E,name:V,portrait:W}}return T&&(T.gpuUntil=performance.now()+300),!S&&T?.frameChanged&&(e.trace.value.needsUpdate=!0,T.frameChanged=!1),y}return{mesh:n,update:i,reset:p}}function Be(){let o=new Je;o.moveTo(0,4.02),o.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),o.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),o.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),o.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),o.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let t=o.getPoints(24);return t.concat(t.slice(1,-1).reverse().map(e=>new I(-e.x,e.y)))}var Ut=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],Yt=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ve(o,t,e){let n=[],d=[],f=[],x=[],l=o.length,p=new ee(e);for(let r=0;r<t.length;r++){let[u,m,h]=t[r];for(let c=0;c<l;c++){let s=o[(c+1)%l].clone().sub(o[(c+l-1)%l]).normalize(),a=o[c].x-u*s.y,w=o[c].y+u*s.x,g=Math.max(0,Math.abs(a)-4.63),b=w<0?Math.exp(-g*5-Math.max(0,w+3.78)*9):0,B=h*(1-.74*b);if(n.push(a,w,m),d.push(p.r*B,p.g*B,p.b*B),f.push((a+m*.72)*.68,(w-m*.7)*.68),!r)continue;let k=(r-1)*l+c,M=(r-1)*l+(c+1)%l;x.push(k,M,k+l,M,M+l,k+l)}}let i=new $;return i.setAttribute("position",new H(n,3)),i.setAttribute("color",new H(d,3)),i.setAttribute("uv",new H(f,2)),i.setIndex(x),i.computeVertexNormals(),i}function _t(){let o=245,t=new Uint8Array(256*256);for(let n=0;n<t.length;n++)o=Math.imul(o,1664525)+1013904223>>>0,t[n]=o>>>24;let e=new ve(t,256,256,he);return e.wrapS=e.wrapT=He,e.generateMipmaps=!0,e.minFilter=me,e.magFilter=fe,e.needsUpdate=!0,e}function St(o,t){let e=Be();function n(x,l,p,i,r){let u=new _(Ve(e,p,l),new X({vertexColors:!0,roughness:i,metalness:r}));u.name=x,o.add(u)}n("Ferrule",9936296,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66),n("Pinstripe",8029068,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58);let d=o.children[1].material,f=t.children[0].material;d.color.setHex(8949402),d.roughness=.47,d.metalness=.38,d.bumpScale=.0019,f.color.copy(d.color).multiplyScalar(1.18),f.bumpMap=d.bumpMap,f.bumpScale=.00112,f.roughness=.47,f.metalness=.247,t.children[1].material.roughness=.43,o.children[0].material.roughness=.29}function kt(){let o=new O;o.name="Viewscreen recess";let t=Be();return o.add(new _(Ve(t,Ut,3420982),new X({vertexColors:!0,roughness:.46}))),o.add(new _(Ve(t,Yt,11908017),new X({vertexColors:!0,roughness:.8,bumpMap:_t(),bumpScale:.0032}))),o}function Ht(o){let t=o.children[1].geometry.attributes.position,e=[];for(let i=0;i<t.count;i++)Math.abs(t.getX(i))<2e-4&&t.getY(i)<-3.4&&e.push(new U().fromBufferAttribute(t,i));let n=i=>e.reduce((r,u)=>Math.abs(u.y-i)<Math.abs(r.y-i)?u:r),d=n(-3.475),f=n(-3.584),x=f.clone().lerp(d,.453),l=d.clone().sub(f).normalize(),p=new U(0,-l.z,l.y);return{center:x,up:l,normal:p}}function It(o){let t=[],e=[],n=[];function p(m,h,c,s,a){let w=t.length/3;for(let[b,B,k]of s){let M=t.length/3,F=new ee(k);for(let A=0;A<c;A++){let[L,z]=a(A,b);if(t.push(m+L,z,h+B),e.push(F.r,F.g,F.b),M===w)continue;let S=M+A,T=M+(A+1)%c;n.push(S-c,T-c,S,T-c,T,S)}}let g=t.length/3-c;for(let b=1;b<c-1;b++)n.push(g,g+b,g+b+1)}function i(m,h,c,s,a,w){p(m,h,20,w,(g,b)=>{let B=Math.floor(g/5),k=(B+g%5/4)*Math.PI/2,M=Math.max(1e-4,a-b);return[(B===0||B===3?1:-1)*(c*.5-a)+M*Math.cos(k),(B<2?1:-1)*(s*.5-a)+M*Math.sin(k)]})}function r(m,h,c,s,a){p(m,h,c,a,(w,g)=>{let b=s+w*2*Math.PI/c;return[g*Math.cos(b),g*Math.sin(b)]})}i(0,0,o.x*2,o.y*2,o.z,[[0,-.012,593428],[.002,.003,2435122],[.006,.008,10267325],[.01,.008,13949921],[.015,.007,6779260],[.019,.004,3621970],[.021,.002,593685],[.024,-.012,1580328],[.027,-.039,527637],[.034,-.048,1119514],[.04,-.052,527120]]);for(let m of[-1,1]){i(m*(o.x-.099),-.051,.109,.121,.033,[[0,0,593428],[.004,.011,3423305],[.009,.012,4870239],[.011,.013,1713715]]);let h=m*(o.x-.096),c=.026;r(h,-.031,20,0,[[c*1.3,0,1053981],[c*1.22,.003,593428],[c,.003,10267325],[c*.85,.007,13949921],[c*.7,.008,3423305],[c*.56,.007,3422538]]),r(h,-.024,6,.34*h,[[c*.52,.001,1053981],[c*.45,.002,66825]]),i(m*(o.x-.17),-.044,.019,.089,.009,[[0,0,2106410],[.002,.004,9661001],[.004,.005,13148523],[.006,.006,4536617]])}i(0,-.049,.666,.145,.071,[[0,0,593428],[.003,.015,1053981],[.006,.023,10267325],[.011,.024,2107704],[.016,.023,13145943],[.021,.021,1251876]]);let u=new $;return u.setIndex(n),u.setAttribute("position",new H(t,3)),u.setAttribute("color",new H(e,3)),u.computeVertexNormals(),u}function Ot(){let o=new tt(0,1,80,16),{position:t,normal:e,uv:n}=o.attributes,d=.307,f=.059,x=.036,l=new U;for(let p=0;p<t.count;p++){let i=t.getX(p),r=t.getY(p),u=Math.sqrt(Math.max(0,1-i*i-r*r));t.setXYZ(p,i*d,r*f,u*x),n.setXY(p,i,r),l.set(i/d,r/f,u/x).normalize(),e.setXYZ(p,l.x,l.y,l.z)}return o}function Xt(o){let t=new X({vertexColors:!0,roughness:.38,metalness:.56});return t.onBeforeCompile=e=>{e.uniforms.lensPower=o.power,e.uniforms.lensColor=o.tint,e.fragmentShader=`uniform vec3 lensColor;uniform float lensPower;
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
    `)},t}var De=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`;function Nt(o){return new N({uniforms:o,vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:De+`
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
      }`})}function Zt(o){return new N({uniforms:o,depthWrite:!1,transparent:!0,blending:ce,vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:De+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})}function Kt(o){let t=new N({uniforms:o,depthWrite:!1,transparent:!0,blending:ce,side:de,vertexShader:`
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
      }`,fragmentShader:De+`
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
      }`});t.forceSinglePass=!0;let e=new _(new oe(1,1,46,30),t);return e.name="Dome beam",e.renderOrder=-3,e.frustumCulled=!1,e}function Ct(o,t){let e=Ht(t),{center:n,up:d,normal:f}=e,x=new U(.5185,.1015,.083),l=n.clone().addScaledVector(f,.011),p=be(!0),i={origin:{value:l},target:{value:new I(8*p.width,9*(p.center-.5-p.height/2))},tint:{value:new U(.237,.758,1)},power:{value:0},clock:{value:0},spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0}},r=new O,u=new O;r.name="Recessed projector",u.position.copy(n),u.rotation.x=Math.atan2(d.z,d.y);let m=new _(Ot(),Nt(i));m.name="Dome lens",m.position.z=-.025,u.add(new _(It(x),Xt(i)),m);let h=Kt(i),c=new _(new oe(3.61,1.88),Zt(i));c.renderOrder=4,c.position.set(0,l.y*(18-l.z-.13)/(18-l.z),l.z+.13),r.add(u,c,h),o.add(r);let s={value:!1};return{mount:e,size:x,enabled:s,u:i,update(a,w){r.visible=s.value=a.kind===3,i.power.value=r.visible?a.light:0,h.visible=c.visible=i.power.value>0,r.visible&&(i.clock.value=h.visible?w:0,i.spread.value=a.spread,i.deploy.value=J.smoothstep(a.spread,0,.75),i.flash.value=a.flash,i.travel.value=a.progress)}}}var zt=.36,Se=Be(),$t=Se.length,Ee=(o,t)=>new U().fromBufferAttribute(o,t);function Qt(o){let t=o.children[1].geometry.attributes.position,e=[];for(let r=0;r<t.count;r+=$t){let u=Ee(t,r);e.push({i:r,d:Math.hypot(u.x-Se[0].x,u.y-Se[0].y)})}function n(r){let u=e.findIndex(a=>a.d>=r),m=e[u-1],h=e[u],c=Se.map((a,w)=>Ee(t,m.i+w).lerp(Ee(t,h.i+w),(r-m.d)/(h.d-m.d))),s=c.slice(1).map((a,w)=>[c[w],a]).filter(([a,w])=>a.x>6.9&&a.y>w.y);return a=>{let[w,g]=s.find(([b,B])=>b.y>=a&&B.y<=a);return w.clone().lerp(g,(w.y-a)/(w.y-g.y))}}let d=n(.162),f=n(.31),x=r=>d(r).lerp(f(r),.5),l=new Map;function p(r){if(l.has(r))return l.get(r);let u=x(r),m=x(r+.105).sub(x(r-.105)).normalize(),h=f(r).sub(d(r)).cross(m).normalize(),c=m.clone().cross(h).normalize(),s={center:u,across:c,up:m,normal:h};return l.set(r,s),s}function i(r,u,m,h){let c=r.attributes.position,s=r.attributes.normal,a=new U,w=new U;for(let g=0;g<c.count;g++){let{center:b,across:B,up:k,normal:M}=p(m+c.getY(g));a.copy(b).addScaledVector(B,u*c.getX(g)).addScaledVector(M,h+c.getZ(g)),c.setXYZ(g,u*a.x,a.y,a.z),w.copy(M).multiplyScalar(s.getZ(g)).addScaledVector(B,u*s.getX(g)).addScaledVector(k,s.getY(g)).normalize(),s.setXYZ(g,w.x*u,w.y,w.z)}}return{fit:i,...p(zt)}}function Jt(o){let t=new $,e=[],n=0;for(let d of o){for(let f of d.index.array)e.push(f+n);n+=d.attributes.position.count}for(let[d,{itemSize:f}]of Object.entries(o[0].attributes)){let x=new Float32Array(n*f),l=0;for(let p of o){let i=p.attributes[d].array;x.set(i,l),l+=i.length}t.setAttribute(d,new Ae(x,f))}return t.setIndex(e),t}function eo(o,t,e){let n=new X({vertexColors:!0,metalness:.44,roughness:.39}),d=new X({vertexColors:!0,metalness:.13,roughness:.54}),f=new X({color:12435911,metalness:.27,roughness:.32}),x=new X({color:1316122,metalness:.16,roughness:.56});n.onBeforeCompile=s=>{s.uniforms.sideLight=e,s.fragmentShader=`uniform vec3 sideLight;
`+s.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)};let l=new N({uniforms:{signal:e},vertexShader:`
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
     }`}),p=new N({transparent:!0,blending:ce,depthWrite:!1,uniforms:{signal:e},vertexShader:"varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`}),i=.021,r=new Map;function u(s,a,w,g,b=0){r.has(s)||r.set(s,[]),t.fit(a,w,g,b+(s===d?0:i)),r.get(s).push(a)}function m(s,a,w,g){let b=new $;return b.setAttribute("position",new H(s,3)),w&&b.setAttribute("color",new H(w,3)),g&&b.setAttribute("uv",new H(g,2)),b.setIndex(a),b.computeVertexNormals(),b}function h(s,a,w,g,b,B,k,M=!0){let F=[],A=[],L=[],S=b>1?9:1,T=28+2*S;for(let[C,R,G]of k){let v=new ee(G),y=B-C,j=g/2-B,P=b/2-B,D=F.length/3;for(let E=0;E<4;E++){let V=[1,-1,-1,1][E],W=E<2?1:-1;for(let Y=0;Y<=6;Y++){let te=(E+Y/6)*Math.PI/2;F.push(V*j+Math.cos(te)*y,W*P+Math.sin(te)*y,R)}if(E%2)for(let Y=1;Y<=S;Y++)F.push(V*(j+y),W*P*(1-2*Y/(S+1)),R)}for(let E=0;E<T;E++){if(A.push(v.r,v.g,v.b),!D)continue;let V=D-T+E,W=D-T+(E+1)%T;L.push(V,W,V+T,W,W+T,V+T)}}if(M){let C=F.length/3-T;for(let R=1;R<T-1;R++)L.push(C,C+R,C+R+1)}u(s,m(F,L,A),a,w)}function c(s,a,w){let g=[],b=[],B=[];for(let L=0;L<=14;L++){let z=(L-7)/7,S=(1-Math.pow(1-Math.abs(z),2.5))*Math.sign(z),T=Math.max(0,(Math.abs(S)-.934)/.066);for(let C=0;C<=16;C++){let R=C/16*2-1,G=.047+.026*Math.sqrt(Math.max(0,1-R*R))-.008*T*T-.01*Math.pow(R,12);if(g.push(.0475*R*(.6+.4*Math.sqrt(Math.max(0,1-T*T))),.326*S,G),b.push(R,S),L&&C){let v=L*17+C;B.push(v-16-2,v-16-1,v-1,v-16-1,v,v-1)}}}let F=m(g,B,null,b),A=new Float32Array(F.attributes.position.count*3);for(let L=0;L<F.attributes.position.count;L++)A[3*L+w+1]=1;F.setAttribute("cell",new Ae(A,3)),u(l,F,s,a)}for(let s of[-1,1]){let a=zt;h(d,s,a,.194,2.57,.063,[[.005,-.013,855832],[0,-.005,2500919],[0,.005,1579297],[.004,.012,3618628],[.008,.013,1645092],[.014,.013,921619]]),h(n,s,a,.172,2.534,.054,[[.002,.004-i,921878],[0,.012-i,4014410],[0,.015-i,5527650],[0,.018,10132643],[0,.024,7831176],[.001,.027,4737876],[.002,.033,10267330],[.005,.038,13358304],[.007,.04,10198956],[.01,.04,6580852],[.011,.039,3224896],[.014,.036,1316640],[.015,.034,1250841]]);for(let w=-1;w<=1;w++){let g=a+w*.715;h(n,s,g,.136,.695,.031,[[0,.033,1579810],[.001,.041,3355195],[.004,.045,10001573],[.008,.046,6449014],[.011,.045,2632242],[.016,.039,1321015],[.018,.037,463390]]),c(s,g,w)}for(let w of[-1,1]){let g=a+w*1.148;u(f,new Qe(.027,.034,.015,24).rotateX(Math.PI/2),s,g,.039),u(x,new $e(.038,.008,.003).rotateZ(s*.58),s,g,.047),h(n,s,a+.3575*w,.14,.014,.006,[[0,.034,1379858],[.002,.044,7436421],[.005,.045,11315373]])}u(p,new oe(2.36,3.6),s,a,.078)}for(let[s,a]of r){let w=new _(Jt(a),s);w.name=s===l?"Projector lenses":s===p?"Projector glow":"Projector housing",o.add(w),a.forEach(g=>g.dispose())}return s=>{n.emissive.setRGB(5e-4*s,.006*s,.014*s),f.emissive.setRGB(.006*s,.045*s,.074*s),p.visible=s>0}}function Ft(o,t){let e=Qt(t),n=e.center.clone().addScaledVector(e.normal,.094),d={value:new U},f=Ct(o,t),x=new O;x.name="Side projectors",o.add(x);let l;return{mount:e,cells:d,point:n,dome:f,update(p,i=0){f.update(p,i),d.value.set(p.bottom,p.middle,p.top),x.visible=!f.enabled.value,x.visible&&(l??=eo(x,e,d),l(p.light))}}}var to=`
  uniform sampler2D uFeed,uWindow;
  uniform bool uDome;
  uniform float uTravel,uDrive,uCoverage;
  uniform vec3 uLens,uLipCenter,uLipUp,uSize,uCast;
  uniform float uBrightness, uMipOffset, uAlarm;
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
`,oo=`
  #include <aomap_fragment>
  vec2 st=vec2(.5,.46)-vViewPosition.xy/vec2(16.,9.);
  vec3 edge=textureLod(uFeed,mix(st,vec2(.5),.175),2.4+uMipOffset).rgb;
  vec3 room=textureLod(uFeed,mix(st,vec2(.5),.44),4.+uMipOffset).rgb;
  float incidence=max(dot(normal.xy,normalize(vec2(.5)-st)),0.);
  #ifdef USE_BUMPMAP
    float grain=texture2D(bumpMap,vBumpMapUv*.68).r-.5;
    float paint=texture2D(bumpMap,vBumpMapUv*.073).r-.5;
    float mottling=1.+.62*(.31*grain+.092*paint);
    reflectedLight.directDiffuse*=mottling;
    reflectedLight.indirectDiffuse*=mottling;
  #endif
  vec3 screenLight=edge*.68+room*.32;
  if(uCoverage<1.){
    vec3 skyEdge=textureLod(uWindow,mix(st,vec2(.5),.175),2.4).rgb;
    vec3 skyRoom=textureLod(uWindow,mix(st,vec2(.5),.44),4.).rgb;
    screenLight=mix(skyEdge*.68+skyRoom*.32,screenLight,uCoverage);
  }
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
`;function Lt(o,t,e,n,d){let{mount:f,cells:x,dome:l}=d,p={value:0},i={uDome:l.enabled,uTravel:l.u.travel,uDrive:l.u.power,uLens:l.u.origin,uCast:l.u.tint,uLipCenter:{value:l.mount.center},uLipUp:{value:l.mount.up},uSize:{value:l.size},uWindow:e.sky.picture,uCoverage:e.coverage,uAlarm:p,uCells:x,uBulbs:{value:n.bulbs},uAxes:{value:n.axes},uSeat:{value:new I(je.x,je.y)},uCenter:{value:f.center},uAcross:{value:f.across},uUp:{value:f.up},uFeed:e.picture,uBrightness:e.brightness,uMipOffset:e.mipOffset};function r(u,m){let h=u.material;h.customProgramCacheKey=()=>"bridge-surround-"+m,h.onBeforeCompile=c=>{Object.assign(c.uniforms,i),c.fragmentShader="#define PART "+m+`
`+to+c.fragmentShader.replace("#include <aomap_fragment>",oo).replace("#include <tonemapping_fragment>",`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)}}return o.children.forEach((u,m)=>r(u,m<2?m:3)),r(t.children[0],2),r(t.children[1],4),p}var Ge={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},Ce=.72,Rt=Math.sqrt(1-Ce*Ce);function ke(o,t,e){let n=J.smoothstep(Math.abs(o),4.66,4.96);return[o*(1+(.023-.056*n)*t),-3.93+Ce*t+Rt*e,Math.max(.31,.575-Rt*t+Ce*e)]}function Pt([o,t,e,n,d],f=0){let x=d-f,l=e/2-d,p=n/2-d,i=[];for(let r=0;r<4;r++){let u=o+(r===0||r===3?l:-l),m=t+(r<2?p:-p);for(let h=0;h<=4;h++){let c=(r+h/4)*Math.PI/2;i.push(new I(u+x*Math.cos(c),m+x*Math.sin(c)))}}return i}function At(){let o=new O;o.name="Viewscreen indicator desk",o.userData.lamps=[];let t=new Map;function e(r,u,m){let h=new X({roughness:u,vertexColors:!0});h.name=r,m&&(h.userData.lamp=m,h.emissive.setHex(Ge[m]),h.emissiveIntensity=m==="alert"?.55:.48);let c={material:h,positions:[],colors:[],indices:[]};return t.set(r,c),c}let n=e("Warm grey enamel",.81),d=e("Bakelite",.71),f={};for(let r of Object.keys(Ge))f[r]=e(r,.54,r);function x(r,u,m,h,c=ke,s=[]){let{positions:a,colors:w,indices:g}=r,b=new ee(u);function B(k,M,F){a.push(...c(k.x,k.y,M)),w.push(F*b.r,F*b.g,F*b.b)}for(let k=0;k<h.length;k++){let[M,F,A=1]=h[k],L=Pt(m,F),z=L.length,S=a.length/3;for(let T=0;T<z;T++)if(B(L[T],M,A),k){let C=S+T-z,R=S+(T+1)%z-z;g.push(C,R,C+z,R,R+z,C+z)}if(!(k!==h.length-1||!s))if(s.length){let T=s.map(C=>Pt(C));for(let C of T)for(let R of C)B(R,M,A);for(let[C,R,G]of et.triangulateShape(L,T))g.push(S+C,S+R,S+G)}else{let T=a.length/3;B(new I(m[0],m[1]),M,A);for(let C=0;C<z;C++)g.push(T,S+C,S+(C+1)%z)}}}let l=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];x(n,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,u,m)=>[r,u,m]),x(n,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],ke,l);for(let r of l)x(n,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],ke,null),x(d,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function i(r,u,m,h,c,s=.012){let a=Ge[c];x(d,1315349,[r,u,m+.022,h+.022,s+.01],[[-.04,0,.58],[-.033,.007,.85]]),x(f[c],a,[r,u,m,h,s],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[w,g,b]=ke(r,u,-.025);o.userData.lamps.push({x:w,y:g,z:b,w:m,h,lamp:c,color:a})}for(let r of[.068,-.058])i(-3.98,r,.59,.092,"power"),i(2.65,r,.298,.092,"power");i(-3.417,.073,.222,.104,"port"),i(-3.155,.073,.222,.104,"port"),i(-2.593,.073,.497,.137,"power"),i(3.536,.031,.51,.151,"starboard"),i(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])i(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:u,colors:m,indices:h,material:c}]of t){let s=new $;if(s.setAttribute("position",new H(u,3)),s.setAttribute("color",new H(m,3)),c===n.material){let w=[];for(let g=0;g<u.length;g+=3){let b=u[g+2];w.push((u[g]+b*.72)*.68,(u[g+1]-b*.7)*.68)}s.setAttribute("uv",new H(w,2))}s.setIndex(h),s.computeVertexNormals();let a=new _(s,c);a.name=r,o.add(a)}return o}function jt(){let o=document.createElement("canvas");o.width=64,o.height=36;let t=o.getContext("2d",{alpha:!1}),e=new Ke(o);e.colorSpace=ge;let n={value:e},d={value:1},f={value:0},x,l=-1/0;function p(i,r,u,m){if(i?.isTexture){n.value=i,f.value=Math.log2((i.image?.width||832)/64),x=i;return}n.value=e,f.value=0,!(i===x&&u-l<(m?300:110))&&(i?.tagName==="IMG"&&!i.naturalWidth||(t.globalAlpha=i===x?.46:1,i?t.drawImage(i,0,0,o.width,o.height):(t.fillStyle=r.hail?.onScreen?"#285346":"#173959",t.fillRect(0,0,o.width,o.height)),x=i,l=u,e.needsUpdate=!0))}return{sample:p,picture:n,brightness:d,mipOffset:f,reset(){x=null,n.value=e,l=-1/0}}}function ro(o){let t=new xe({alpha:!0,antialias:!0,powerPreference:"high-performance"}),e=t.domElement;e.style.removeProperty("display"),e.id="viewscreen",e.setAttribute("aria-hidden","true"),document.body.append(e),t.toneMapping=pe,t.toneMappingExposure=.95;let n=new ae,d=new ie(J.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);d.position.z=18;let f=At(),x=kt();St(x,f);let l=new O;l.add(x,f),n.add(l);let p=jt();p.sky=jt(),p.coverage={value:1};let i=mt(l,o),r=Ft(l,x),u=Lt(x,f,p,i,r),m=gt(n,f,i),h=Bt(t,r.point),c=pt(),s=wt(n);n.add(h.mesh,c.mesh),t.compileAsync(h.mesh,d,n).catch(()=>{});let a=-1/0,w,g,b,B=!1,k,M=!1;function F(){M&&k.reset(),M=!1,s.clear(),h.reset(),i.reset(),p.reset(),p.sky.reset(),B=!1,e.hidden=!0,document.body.classList.remove("tv-feed-ready"),e.dataset.projection="window",a=-1/0}function A(L,z,S,T,C,R,G,v,y,j){let{quality:P,frame:D,projectionStyle:E}=C,V=y.id,W=P==="low"||P==="auto"&&v<=960,Y=P==="low"?960:P==="high"?3840:P==="auto"?v:1920,te=Math.min(devicePixelRatio,Y/innerWidth,Y*.75/innerHeight),K=Math.round(innerWidth*te),Z=Math.round(innerHeight*te),re=e.hidden||E!==g||D!==b||V!==w||e.width!==K||e.height!==Z;if(!re&&!y.moving&&(W||!V.includes("/"))&&S-a<1e3/30-2)return;let q=ht(z,T,R),se=!R&&i.moving,qe=D&&!se&&!V&&!G&&!q.alarm&&!q.fault&&!q.hit;if(qe&&B&&!re&&S-a<(W?400:125))return;B=qe,D!==b&&(i.reset(),p.reset(),p.sky.reset()),g=E,b=D,w=V,e.hidden=!1,a=S,(e.width!==K||e.height!==Z)&&t.setSize(K,Z,!1);let ze=rt(q,ot(z,T,R));document.body.classList.toggle("tv-feed-ready",V.includes("/")&&y.live&&y.phase>.88);let Fe=be(D),Ue;V&&V!=="hail"&&!ue(V)?(k||=bt(t),M=!0,Ue=k.render(V,z,C,S,T,R,j,K*Fe.width,Z*Fe.height)):M&&(k.reset(),M=!1);let le=ye(y,E,ze),Ye=h.update(z,ze,T,R,D,K,Z,y,Fe,Ue,le);if(c.update(t,G,T,D),s.update(z,T,Z,R),l.visible=D,D){i.update(q),r.update(le,R?0:T),u.value=q.redLight;let Le=le.kind===3?le.progress*le.exposure:+(y.phase>.42),Re=Ye&&Le>0;p.coverage.value=Re?Le:1,Re&&Le<1&&p.sky.sample(L,z,S,W),p.sample(Re?Ye:L,z,S,W)}p.brightness.value=(V?.65+.35*ze.brightness**1.8:1)*(1-.26*q.redLight),e.dataset.projection!==(V||"window")&&(e.dataset.projection=V||"window"),m(q,D,G),d.position.x=q.kick*q.side*.05,d.position.y=q.kick*.028,d.rotation.z=q.kick*q.side*.0036,t.render(n,d)}return{node:e,draw:A,reset:F}}function Vt(o){let t,e=!1,n=!1,d=lt();function f(p){p!==n&&(n=p,document.body.classList.toggle("tv-capture",n))}function x(){d.reset(),t?.reset(),f(!1)}function l(p,i,r,u,m,h,c,s,a){if(!i||e)return x();let w=d.step(s,u,h||!ne(i),r.projectionStyle),g=dt(i,m,h,0,o);if(f(!0),!r.frame&&!w.id&&!g&&!we(i))return t&&!t.node.hidden&&t.reset(),!1;try{return t||=ro(r.quality),t.draw(p,i,u,m,r,h,g,c,w,a),w.moving}catch(b){e=!0,x(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",b)}}return Object.assign(l,{reset:x,prepare:()=>f(!e)})}var ao=J.degToRad,We=(...o)=>new U(...o),Dt=window.matchMedia("(prefers-reduced-motion: reduce)");async function Et(o,t,e,n,d){if(n==="fsr2"&&navigator.gpu){let{fsrView:l}=await import("./fsr2-view-FQEBONOI.js"),p=await l(o,t,e);return e.coordinateSystem=p.renderer.coordinateSystem,e.updateProjectionMatrix(),p}e.coordinateSystem=Ie,e.updateProjectionMatrix();let f=new xe({canvas:o,antialias:d,alpha:!1,powerPreference:"high-performance"});o.dataset.backend="webgl";let x=nt(f);return{renderer:f,antialias:d,drive:x,draw:()=>f.render(t,e),dispose:()=>{x.dispose(),f.dispose()}}}async function Jo(o){let t=xt(),e=new ae,n=new ie(50,1,.1,700),d=Me(e,n),f=Vt(n),x=at(),l=vt(),p=ct("epsilon"),i=new Pe().setFromRotationMatrix(new Ne().lookAt(We(-1,.6,-1.02),We(),We(0,1,0))).invert(),r=new Pe;e.add(p);let u=!0,m=!0,h=0,c=0,s=!1;e.userData.wake=()=>{m=!0};let a,w,g=0,b=-1/0,B=0,k,M,F=!1,A=!0,L=v=>{console.warn(v),o.title=v};function z(){let v=o.cloneNode(!1);o.replaceWith(v),o=v}async function S(v){F=!0,t.device(performance.now(),"starting"),k=v,M&&(M.dispose(),M=null,z());try{M=await Et(o,e,n,v,v!=="low"&&(v!=="auto"||l.width()>960)),v==="fsr2"&&o.dataset.backend==="webgl"&&L("WebGPU unavailable. Using WebGL.")}catch(y){if(v!=="fsr2"){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",y),o.style.background="url(../client/assets/nebula.webp) center/cover";return}console.warn(y),L("FSR 2 unavailable. Using WebGL."),z();try{M=await Et(o,e,n,"auto",!0)}catch(j){t.device(performance.now(),"failed"),console.warn("Graphics unavailable",j);return}}M.renderer.toneMapping=pe,M.renderer.toneMappingExposure=1.07,l.reset(),b=-1/0,A=!0,F=!1}function T(){let v=Math.max(1,o.clientWidth),y=Math.max(1,o.clientHeight);n.aspect=v/y,n.updateProjectionMatrix();let j=k==="low"?960:k==="high"?3840:k==="auto"?l.width():1920;M.renderer.setPixelRatio(Math.min(devicePixelRatio,j/v,j*.75/y)),M.renderer.setSize(v,y,!1),t.device(performance.now(),o.dataset.backend,o.width,o.height),A=!1}window.addEventListener("resize",()=>{A=!0}),document.addEventListener("visibilitychange",()=>{t.update(performance.now(),a,document.hidden),m=!0,b=-1/0,l.reset()});let C=new U;function R(){n.position.set(0,0,0),n.rotation.set(0,0,0);let v=Dt.matches||a.settings.reduced?0:B,y=n.aspect<1,j=2*Math.tan(ao(n.fov/2)),P=Math.max(1.94,4.03/n.aspect);C.set(y?0:.013*n.aspect*j*P,(y?.235:-.022)*j*P+.014*Math.sin(v*.51),-P),p.position.copy(C),p.quaternion.copy(i).multiply(r.setFromEuler(new Ze(.035*Math.sin(v*.13),.13*Math.sin(v*.19),.04*Math.sin(v*.28))))}function G(v){if(requestAnimationFrame(G),!a||document.hidden||F)return;let{game:y,settings:j,status:P}=a;if(k!==j.quality){S(j.quality);return}if(!M)return;let D=st(y,j),E=j.quality==="low"||j.quality==="auto"&&l.width()<=960,V=!y||E||!s&&D&&!D.includes("/")?30:60,W=Dt.matches||j.reduced,Y=y?P!=="running"||a.replay?.hold:W;if(!A&&!m&&(v<h-2||Y&&v>c))return;if(m=!1,h=Math.max(h+1e3/V,v+500/V),j.quality==="auto"&&y&&!Y&&Number.isFinite(b)&&l.observe(v-b)){if(l.width()<=960&&M.antialias){S("auto");return}A=!0}let te=v-g,K=Math.min(.1,te/1e3);g=v,P!=="paused"&&(B+=K),A&&T();let Z=y?y.time+(Y?0:Math.min(.25,Math.max(0,(v-w)/1e3))):0;u&&(d.sync(y),u=!1),p.visible=!y;let re=y?y.classic?60:j.frame?61:57:37;n.fov!==re&&(n.fov=re,n.updateProjectionMatrix()),y||R(),d.draw(y,K,Z,B,j.frame?-.05:y?.classic?0:.008,0,W,{chase:!1,still:Y,low:E,hud:j.flightHud&&!D&&ne(y)});try{let q=v-b;M.draw(Number.isFinite(q)?q:1e3,y?[a.selected,y.player.id,re].join("/"):"lobby"),y?.classic&&!E&&!W&&M.drive?.draw(y.player,Z),y&&!Y&&t.drawn(performance.now()),b=v;let se=x(a,K,W);s=f(o,y,j,v,Z+se,W,l.width(),D,Y),(s||se>0&&se<4)&&(c=v+130)}catch(q){console.warn("Graphics backend failed",q),o.dataset.backend.startsWith("webgpu")?S("auto").then(()=>{k=j.quality}):(F=!0,t.device(performance.now(),"failed"))}}return requestAnimationFrame(G),v=>{let y=a?.selected!==v.selected||Te(a?.game,v.game),j=y||a?.replay?.revision!==v.replay?.revision||a?.game&&(!v.game||v.game.time<a.game.time);j&&(d.reset(),s=!1,f.reset()),M&&v.game&&f.prepare();let P=performance.now();t.update(P,v,document.hidden,!!j),(v.game?.time!==a?.game?.time||v.status!==a?.status)&&(w=P,c=P+500),(ne(a?.game)!==ne(v.game)||y||a?.status!==v.status||a?.game?.view!==v.game?.view||a?.game?.camera!==v.game?.camera||a?.settings.camera!==v.settings.camera||a?.settings.frame!==v.settings.frame||a?.settings.projectionStyle!==v.settings.projectionStyle||a?.settings.reduced!==v.settings.reduced||a?.settings.flightHud!==v.settings.flightHud||a?.replay?.revision!==v.replay?.revision||!!a?.game?.hail?.onScreen!=!!v.game?.hail?.onScreen)&&(m=!0,c=P+825,b=-1/0),a=v,u=!0}}export{Jo as createView};
