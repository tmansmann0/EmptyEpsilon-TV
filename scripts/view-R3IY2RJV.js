import{g as ne,h as ht,i as Te,j as Be,k as gt,l as bt,m as Ct,s as zt}from"./chunk-YLILII2C.js";import{g as Ie,h as de,i as Oe,j as pe,k as Xe}from"./chunk-PCRBMU6D.js";import{A as kt,a as pt,b as mt,c as Me,d as Se,e as xt,g as wt,i as yt,j as Tt,w as Ee,x as Bt,y as Mt,z as St}from"./chunk-2TSNCLML.js";import"./chunk-C6NAPTEM.js";import{e as Ue,f as He}from"./chunk-JLBBKKHF.js";import{a as vt}from"./chunk-4IX5UCYD.js";import{a as ye,b as dt}from"./chunk-NWUP45J6.js";import{a as ft,b as ut}from"./chunk-U7D36GPU.js";import"./chunk-YI2U2IUK.js";import"./chunk-6EJOQEYK.js";import"./chunk-KJNFGJAV.js";import"./chunk-DOQ3LEAC.js";import"./chunk-HGFFOFAF.js";import{A as Ke,Ad as tt,B as De,Bd as ot,De as rt,Ed as O,Gd as ee,Ie as at,J as $e,Jd as te,Le as it,Nd as Ve,Qc as Je,Sa as ge,Wd as H,Yd as $,ac as ve,af as nt,ca as he,cf as st,eg as ct,fg as ie,ge as W,hf as oe,if as lt,jd as J,je as we,kd as U,kh as be,ld as je,md as _,n as me,na as Qe,p as Ne,q as se,rf as N,sd as et,t as Ze,tf as X,va as le,vd as xe,ya as ae}from"./chunk-GNCIVZER.js";import"./chunk-JDNPVIEK.js";var Kt=`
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
}`;function Ft(t){let o=new O;o.visible=!1,t.add(o);let e;function f(){for(let p of o.children)p.geometry.dispose(),p.material.dispose();o.clear(),o.visible=!1,e=void 0}function n(p,v,m,u){if(!ye(p)){o.visible&&f();return}let i=p.shipLoss,r=i.seed??i.id;if(e!==r){f(),e=r;let c=e%2?1:-1;for(let[g,h,s,l]of[[5.45,2.35,3.44,17],[-5,-1.88,2.73,29]]){let d={run:{value:0},edge:{value:0},thickness:{value:1}},a=new N({uniforms:d,defines:{FRACTURE:1},vertexShader:wt,fragmentShader:Kt,toneMapped:!1,transparent:!0,depthWrite:!1,side:me}),x=new W(xt(Math.imul(e,l)),a);x.position.set(g*c,h,-.14),x.scale.setScalar(s),o.add(x)}}o.visible=!0;for(let[c,g]of o.children.entries()){let h=u?5:Math.max(0,v-i.at-c*.15),s=g.material.uniforms;s.thickness.value=Math.max(.95,m/910),s.edge.value=1.39*(1-Math.exp(-h*9))}}return{update:n,clear:f}}function $t(){let t=document.createElement("canvas");t.width=64,t.height=36;let o=t.getContext("2d",{alpha:!1}),e=new rt(t);e.colorSpace=ve;let f,n=-1/0;function p(v,m,u){f===v&&m>=n&&m-n<(u?300:110)||(o.drawImage(v,0,0,t.width,t.height),e.needsUpdate=!0,f=v,n=m)}return{texture:e,sample:p,reset(){f=null}}}function Lt(t){let o=$t(),e=new xe(256,144,{depthBuffer:!1,generateMipmaps:!0,minFilter:ae}),f=new te,n=new ct,p=t.map(i=>{let r=new W(i.geometry,i.material);return r.frustumCulled=!1,f.add(r),r}),v={uWindow:{value:o.texture},uProjection:{value:e.texture},uProjecting:{value:!1},uFull:{value:!1},uBrightness:{value:1}};function m(){o.reset(),v.uProjecting.value=v.uFull.value=!1}function u(i,r,c,g,h){let s=!!h.id&&h.phase>0,l=s&&h.phase===1;if(v.uProjecting.value=s,v.uFull.value=l,l?o.reset():o.sample(r,c,g),!s)return;for(let a=0;a<t.length;a++)p[a].visible=t[a].visible,p[a].renderOrder=t[a].renderOrder,p[a].material.uniforms.metering.value=!0;let d=i.getRenderTarget();try{i.setRenderTarget(e),i.render(f,n)}finally{for(let a of p)a.material.uniforms.metering.value=!1;i.setRenderTarget(d)}}return{uniforms:v,update:u,reset:m}}var Pt=`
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
`,Rt=`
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
`,At=`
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
`;var Qt=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed, metering;
  uniform vec2 pixels, surface, drive, change;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${Pt}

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

    ${Rt}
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
    ${At}
  }
  void main() {
    signal();
    // Average light in linear space. A few hot lamps on a dark set
    // would otherwise disappear when the light map is blurred.
    if(metering)gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
  }
`;function Jt(t){let o=new et(t);return o.generateMipmaps=!1,o.minFilter=le,o.needsUpdate=!0,o}function Dt(t,o){return t?.rigTexture?t.rigTexture:t?.drawn!=null||t?.rigShown?t:o?.naturalWidth&&o.complete?o:null}function jt(t){return t!=="hail"?!0:!!Dt(document.querySelector(".channel .actor"),document.querySelector(".channel img"))}function Vt(t,o){let e={optics:{value:new _},lift:{value:new U},emitter:{value:new _(1,0,0)},lamps:{value:new _},feed:{value:null},linearFeed:{value:!1},metering:{value:!1},trace:{value:null},pixels:{value:new U},mode:{value:0},framed:{value:1},aspect:{value:1.7777777777777777},t:{value:0},change:{value:new U},phase:{value:0},drive:{value:new U},surface:{value:new U},center:{value:.5},stress:{value:0},fault:{value:0},brightness:{value:1}},f=new W(new oe(2,2),new N({uniforms:e,depthWrite:!1,transparent:!0,blendSrc:$e,blendDst:De,blendSrcAlpha:Ke,blendDstAlpha:De,vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,fragmentShader:Qt}));f.visible=!1,f.frustumCulled=!1,f.renderOrder=-1;let n,p,v,m;function u(){if(!v)return;e.trace.value?.dispose(),e.trace.value=null;let c=v;v=null,c.gpuUntil=0,c.projectedHail=null,c.onProjectionEnd?.()}function i(){f.visible=!1,p?.isTexture||e.feed.value?.dispose(),e.feed.value=null,p=n=null,m=void 0,u()}function r(c,g,h,s,l,d,a,x,b,T,C=Be(x,void 0,g)){let{id:F,phase:k,live:P}=x,L=F==="hail"&&P&&c.hail?.onScreen,R=F==="hail"&&!P&&v?.projectedHail,z=L||R,S=R&&!Ue(R,c.hail),B=L?document.querySelector(".channel #signal"):R?v:null,A=He(F),Y=A&&(P?document.querySelector("#tactical-feed"):p?.id==="tactical-feed"&&p);Y&&!P&&Y.isConnected===!1&&c.time!==m&&(bt(Y,{...c,view:F},l),Y.frameChanged=!0),Y&&(m=c.time);let j=z&&!S&&document.querySelector(".channel img"),I=z&&!S&&document.querySelector(".channel .actor");I&&(I.tvRenderer=t);let V=S?p:T||Y||Dt(I,j),w=V?z?1:A?2:4:3;if(f.visible=!!F&&k>0,T){let{warp:y,glitch:D}=pt(!s&&c.classic?c.player:null);e.drive.value.set(y,D)}let M=x.side===-1;if(f.renderOrder=M?-.5:-1,f.material.blending=M?Ze:Ne,e.change.value.set(x.side??0,x.exchange?.age??1),e.phase.value=k,e.optics.value.set(C.kind,C.progress,C.settled),e.lift.value.set(C.spread??1,C.exposure??1),e.lamps.value.set(C.bottom,C.middle,C.top),o&&l){let y=18/(18-o.z);e.emitter.value.set(o.x*y/(16*b.width),(.5+o.y*y/9-b.center)/b.height,.715*y/(9*b.height))}if(e.surface.value.set(b.width,b.height),e.center.value=b.center,e.mode.value=w,e.pixels.value.set(d,a),S||(e.t.value=s?0:h),e.stress.value=g.stress,e.fault.value=g.fault,e.brightness.value=g.brightness,e.framed.value=Number(l),!S&&(V!==p||n!==j?.currentSrc)&&(p?.isTexture||e.feed.value?.dispose(),e.feed.value=V?.isTexture?V:V?Jt(V):null,e.linearFeed.value=!!V?.isTexture,e.aspect.value=I?.width/I?.height||j?.naturalWidth/j?.naturalHeight||16/9,p=V,n=j?.currentSrc),(A||P||R&&!S)&&V?.frameChanged&&(e.feed.value.needsUpdate=!0,V.frameChanged=!1),B!==v){if(u(),B){B.voltages=new Uint8Array(1200).fill(128),B.silent=!0;let y=new we(B.voltages,B.voltages.length,1,ge);y.magFilter=y.minFilter=le,y.needsUpdate=!0,e.trace.value=y}v=B}if(L&&B){let{id:y,session:D,npc:G,name:q,portrait:E}=c.hail;B.projectedHail={id:y,session:D,npc:G,name:q,portrait:E}}return B&&(B.gpuUntil=performance.now()+300),!S&&B?.frameChanged&&(e.trace.value.needsUpdate=!0,B.frameChanged=!1),V}return{mesh:f,update:r,reset:i}}function Et(t){let o=new ie(59,1.7777777777777777,.1,700),e=new te;e.userData.linearSky=!0;let f=Se(e,o),n,p,v,m,u,i;function r(){p&&f.reset(),p=m=i=void 0,n?.dispose(),n=null}function c(g,h,s,l,d,a,x,b,T){let C=m==null?0:Math.min(.1,Math.max(0,(l-m)/1e3)),[F,k]=g.split("/");(!p||Me(p,h)||d<v-.5||l-m>1500)&&(p&&f.reset(),p=null,u=l);let P=h.view===k?h:{...h,view:k};(h!==p||g!==i)&&f.sync(P),p=h,i=g,v=d,m=l;let L=s.quality==="low"||s.quality==="auto"&&b<=740,R=s.quality==="fsr2"?1:(s.renderScale??100)/100,z=Math.max(1,Math.round(b*R)),S=Math.max(1,Math.round(T*R));n||(n=new xe(z,S,{colorSpace:ve,generateMipmaps:!0,minFilter:ae})),(n.width!==z||n.height!==S)&&n.setSize(z,S),o.aspect!==z/S&&(o.aspect=z/S,o.updateProjectionMatrix()),f.draw(P,C,d,(l-u)/1e3,0,void 0,a,{chase:F==="chase",still:x,low:L,hud:s.flightHud});let B=t.getRenderTarget(),A=t.toneMappingExposure;try{t.toneMappingExposure=1.07,t.setRenderTarget(n),t.render(e,o)}finally{t.setRenderTarget(B),t.toneMappingExposure=A}return n.texture}return{reset:r,render:c}}function Gt(t,o){function e(){let m=Vt(t,o),u="",i;function r(){u&&(m.reset(),u.includes("/")&&i?.reset(),u="")}function c(g,h,s,l,d,a,x,b,T,C,F,k){if(u!==C.id&&r(),u=C.id,!u)return null;let P;return u.includes("/")&&(i||=Et(t),P=i.render(u,g,s,l,d,a,x,b*F.width,T*F.height)),m.update(g,h,d,a,s.frame,b,T,C,F,P,k)}return{get id(){return u},mesh:m.mesh,show:c,clear:r}}let f=e(),n=e(),p=[f.mesh,n.mesh];function v(m,u,i,r,c,g,h,s,l,d,a,x){let{id:b,exchange:T}=d;if(b&&(b===n.id||f.id===T?.from)){let P=f;f=n,n=P}let C;if(T){let P={...d,id:T.from,side:T.waiting?0:-1,live:!1};C=n.show(m,u,i,r,c,g,h,s,l,P,a,x)}else n.clear();let F=T&&!T.waiting?{...d,side:1}:d,k=f.show(m,u,i,r,c,g,h,s,l,F,a,x);return T?.waiting&&(f.mesh.visible=!1),{source:k,outgoing:C}}return{meshes:p,draw:v,reset(){f.clear(),n.clear()}}}function ke(){let t=new nt;t.moveTo(0,4.02),t.bezierCurveTo(2.2,4.02,5.15,3.87,6.31,3.65),t.bezierCurveTo(6.94,3.53,7.25,3.23,7.25,2.75),t.bezierCurveTo(7.25,.87,7.19,-1.49,7.16,-2.54),t.bezierCurveTo(7.145,-3.065,6.935,-3.36,6.39,-3.36),t.bezierCurveTo(4.71,-3.36,2.14,-3.3,0,-3.3);let o=t.getPoints(24);return o.concat(o.slice(1,-1).reverse().map(e=>new U(-e.x,e.y)))}var eo=[[0,-.022,.27],[0,.022,.6],[.009,.042,.8],[.016,.05,1],[.027,.05,.8],[.031,.046,.39],[.037,.044,.61],[.044,.046,1],[.051,.039,.25]],to=[[.051,.039,.16],[.061,.074,.36],[.072,.096,.58],[.107,.13,.68],[.175,.178,.78],[.23,.218,.91],[.284,.267,.97],[.317,.307,1],[.331,.32,1],[.343,.327,1],[.352,.33,1],[.385,.33,1],[.45,.33,1],[.56,.33,1],[.7,.33,1],[.93,.33,1],[1.3,.33,1],[2.5,.33,1]];function Ge(t,o,e){let f=[],n=[],p=[],v=[],m=t.length,u=new ee(e);for(let r=0;r<o.length;r++){let[c,g,h]=o[r];for(let s=0;s<m;s++){let l=t[(s+1)%m].clone().sub(t[(s+m-1)%m]).normalize(),d=t[s].x-c*l.y,a=t[s].y+c*l.x,x=Math.max(0,Math.abs(d)-4.63),b=a<0?Math.exp(-x*5-Math.max(0,a+3.78)*9):0,T=h*(1-.74*b);if(f.push(d,a,g),n.push(u.r*T,u.g*T,u.b*T),p.push((d+g*.72)*.68,(a-g*.7)*.68),!r)continue;let C=(r-1)*m+s,F=(r-1)*m+(s+1)%m;v.push(C,F,C+m,F,F+m,C+m)}}let i=new $;return i.setAttribute("position",new H(f,3)),i.setAttribute("color",new H(n,3)),i.setAttribute("uv",new H(p,2)),i.setIndex(v),i.computeVertexNormals(),i}function oo(){let t=245,o=new Uint8Array(256*256);for(let f=0;f<o.length;f++)t=Math.imul(t,1664525)+1013904223>>>0,o[f]=t>>>24;let e=new we(o,256,256,ge);return e.wrapS=e.wrapT=Qe,e.generateMipmaps=!0,e.minFilter=ae,e.magFilter=le,e.needsUpdate=!0,e}function qt(t,o){let e=ke();function f(v,m,u,i,r){let c=new W(Ge(e,u,m),new X({vertexColors:!0,roughness:i,metalness:r}));c.name=v,t.add(c)}f("Ferrule",9936296,[[.055,.063,.24],[.064,.102,.64],[.079,.118,.96],[.092,.13,.65],[.099,.131,.24],[.117,.147,.27],[.129,.156,.88],[.14,.157,.4]],.3,.66),f("Pinstripe",8029068,[[.324,.32,.38],[.337,.332,.13],[.348,.336,.16],[.353,.343,1],[.37,.342,.86],[.388,.335,.16],[.41,.334,.21],[.423,.332,.54]],.28,.58);let n=t.children[1].material,p=o.children[0].material;n.color.setHex(8949402),n.roughness=.47,n.metalness=.38,n.bumpScale=.0019,p.color.copy(n.color).multiplyScalar(1.18),p.bumpMap=n.bumpMap,p.bumpScale=.00112,p.roughness=.47,p.metalness=.247,o.children[1].material.roughness=.43,t.children[0].material.roughness=.29}function Wt(){let t=new O;t.name="Viewscreen recess";let o=ke();return t.add(new W(Ge(o,eo,3420982),new X({vertexColors:!0,roughness:.46}))),t.add(new W(Ge(o,to,11908017),new X({vertexColors:!0,roughness:.8,bumpMap:oo(),bumpScale:.0032}))),t}function ro(t){let o=t.children[1].geometry.attributes.position,e=[];for(let i=0;i<o.count;i++)Math.abs(o.getX(i))<2e-4&&o.getY(i)<-3.4&&e.push(new _().fromBufferAttribute(o,i));let f=i=>e.reduce((r,c)=>Math.abs(c.y-i)<Math.abs(r.y-i)?c:r),n=f(-3.475),p=f(-3.584),v=p.clone().lerp(n,.453),m=n.clone().sub(p).normalize(),u=new _(0,-m.z,m.y);return{center:v,up:m,normal:u}}function ao(t){let o=[],e=[],f=[];function u(g,h,s,l,d){let a=o.length/3;for(let[b,T,C]of l){let F=o.length/3,k=new ee(C);for(let P=0;P<s;P++){let[L,R]=d(P,b);if(o.push(g+L,R,h+T),e.push(k.r,k.g,k.b),F===a)continue;let z=F+P,S=F+(P+1)%s;f.push(z-s,S-s,z,S-s,S,z)}}let x=o.length/3-s;for(let b=1;b<s-1;b++)f.push(x,x+b,x+b+1)}function i(g,h,s,l,d,a){u(g,h,20,a,(x,b)=>{let T=Math.floor(x/5),C=(T+x%5/4)*Math.PI/2,F=Math.max(1e-4,d-b);return[(T===0||T===3?1:-1)*(s*.5-d)+F*Math.cos(C),(T<2?1:-1)*(l*.5-d)+F*Math.sin(C)]})}function r(g,h,s,l,d){u(g,h,s,d,(a,x)=>{let b=l+a*2*Math.PI/s;return[x*Math.cos(b),x*Math.sin(b)]})}i(0,0,t.x*2,t.y*2,t.z,[[0,-.012,593428],[.002,.003,2435122],[.006,.008,10267325],[.01,.008,13949921],[.015,.007,6779260],[.019,.004,3621970],[.021,.002,593685],[.024,-.012,1580328],[.027,-.039,527637],[.034,-.048,1119514],[.04,-.052,527120]]);for(let g of[-1,1]){i(g*(t.x-.099),-.051,.109,.121,.033,[[0,0,593428],[.004,.011,3423305],[.009,.012,4870239],[.011,.013,1713715]]);let h=g*(t.x-.096),s=.026;r(h,-.031,20,0,[[s*1.3,0,1053981],[s*1.22,.003,593428],[s,.003,10267325],[s*.85,.007,13949921],[s*.7,.008,3423305],[s*.56,.007,3422538]]),r(h,-.024,6,.34*h,[[s*.52,.001,1053981],[s*.45,.002,66825]]),i(g*(t.x-.17),-.044,.019,.089,.009,[[0,0,2106410],[.002,.004,9661001],[.004,.005,13148523],[.006,.006,4536617]])}i(0,-.049,.666,.145,.071,[[0,0,593428],[.003,.015,1053981],[.006,.023,10267325],[.011,.024,2107704],[.016,.023,13145943],[.021,.021,1251876]]);let c=new $;return c.setIndex(f),c.setAttribute("position",new H(o,3)),c.setAttribute("color",new H(e,3)),c.computeVertexNormals(),c}function io(){let t=new lt(0,1,80,16),{position:o,normal:e,uv:f}=t.attributes,n=.307,p=.059,v=.036,m=new _;for(let u=0;u<o.count;u++){let i=o.getX(u),r=o.getY(u),c=Math.sqrt(Math.max(0,1-i*i-r*r));o.setXYZ(u,i*n,r*p,c*v),f.setXY(u,i,r),m.set(i/n,r/p,c/v).normalize(),e.setXYZ(u,m.x,m.y,m.z)}return t}function no(t){let o=new X({vertexColors:!0,roughness:.38,metalness:.56});return o.onBeforeCompile=e=>{e.uniforms.lensPower=t.power,e.uniforms.lensColor=t.tint,e.fragmentShader=`uniform vec3 lensColor;uniform float lensPower;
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
    `)},o}var qe=`
  uniform float power,clock;
  uniform vec3 tint;
  float g(float x){return exp(-x*x);}
  varying vec2 st;
`;function so(t){return new N({uniforms:t,vertexShader:`
      varying vec2 st;
      varying vec3 toward,axis;
      void main(){
        st=uv;
        vec4 pos=modelViewMatrix*vec4(position,1.);
        toward=-pos.xyz;
        axis=normalMatrix*normal;
        gl_Position=projectionMatrix*pos;
      }`,fragmentShader:qe+`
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
      }`})}function lo(t){return new N({uniforms:t,depthWrite:!1,transparent:!0,blending:se,vertexShader:"varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:qe+`
      void main(){
        vec2 p=(st-.5)*vec2(3.61,1.88);
        float r=length(vec2(max(abs(p.x)-.137,0.),p.y*2.12));
        float k=.21*g(r/.178)+.091*g(length(p)/.32)+.016*g(length(p)/.64);
        float gleam=.24*g(p.y/.022)*g(p.x/.85)+.27*g(r/.116)+.09*g((p.y+p.x*.031)/.042)*g(p.x/.93);
        float stop=1.-smoothstep(.87,1.,max(abs(st.x-.5),abs(st.y-.5))*2.);
        vec3 lit=tint*k+mix(tint,vec3(1.),.47)*gleam;
        float strength=max(.00001,max(lit.r,max(lit.g,lit.b)));
        gl_FragColor=vec4(lit/strength,power*stop*strength);
      }`})}function co(t){let o=new N({uniforms:t,depthWrite:!1,transparent:!0,blending:se,side:me,vertexShader:`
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
      }`,fragmentShader:qe+`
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
      }`});o.forceSinglePass=!0;let e=new W(new oe(1,1,46,30),o);return e.name="Dome beam",e.renderOrder=-3,e.frustumCulled=!1,e}function _t(t,o){let e=ro(o),{center:f,up:n,normal:p}=e,v=new _(.5185,.1015,.083),m=f.clone().addScaledVector(p,.011),u=Te(!0),i={origin:{value:m},target:{value:new U(8*u.width,9*(u.center-.5-u.height/2))},tint:{value:new _(.237,.758,1)},power:{value:0},clock:{value:0},spread:{value:0},deploy:{value:0},flash:{value:0},travel:{value:0}},r=new O,c=new O;r.name="Recessed projector",c.position.copy(f),c.rotation.x=Math.atan2(n.z,n.y);let g=new W(io(),so(i));g.name="Dome lens",g.position.z=-.025,c.add(new W(ao(v),no(i)),g);let h=co(i),s=new W(new oe(3.61,1.88),lo(i));s.renderOrder=4,s.position.set(0,m.y*(18-m.z-.13)/(18-m.z),m.z+.13),r.add(c,s,h),t.add(r);let l={value:!1};return{mount:e,size:v,enabled:l,u:i,update(d,a){r.visible=l.value=d.kind===3,i.power.value=r.visible?d.light:0,h.visible=s.visible=i.power.value>0,r.visible&&(i.clock.value=h.visible?a:0,i.spread.value=d.spread,i.deploy.value=J.smoothstep(d.spread,0,.75),i.flash.value=d.flash,i.travel.value=d.progress)}}}var Yt=.36,Ce=ke(),fo=Ce.length,We=(t,o)=>new _().fromBufferAttribute(t,o);function uo(t){let o=t.children[1].geometry.attributes.position,e=[];for(let r=0;r<o.count;r+=fo){let c=We(o,r);e.push({i:r,d:Math.hypot(c.x-Ce[0].x,c.y-Ce[0].y)})}function f(r){let c=e.findIndex(d=>d.d>=r),g=e[c-1],h=e[c],s=Ce.map((d,a)=>We(o,g.i+a).lerp(We(o,h.i+a),(r-g.d)/(h.d-g.d))),l=s.slice(1).map((d,a)=>[s[a],d]).filter(([d,a])=>d.x>6.9&&d.y>a.y);return d=>{let[a,x]=l.find(([b,T])=>b.y>=d&&T.y<=d);return a.clone().lerp(x,(a.y-d)/(a.y-x.y))}}let n=f(.162),p=f(.31),v=r=>n(r).lerp(p(r),.5),m=new Map;function u(r){if(m.has(r))return m.get(r);let c=v(r),g=v(r+.105).sub(v(r-.105)).normalize(),h=p(r).sub(n(r)).cross(g).normalize(),s=g.clone().cross(h).normalize(),l={center:c,across:s,up:g,normal:h};return m.set(r,l),l}function i(r,c,g,h){let s=r.attributes.position,l=r.attributes.normal,d=new _,a=new _;for(let x=0;x<s.count;x++){let{center:b,across:T,up:C,normal:F}=u(g+s.getY(x));d.copy(b).addScaledVector(T,c*s.getX(x)).addScaledVector(F,h+s.getZ(x)),s.setXYZ(x,c*d.x,d.y,d.z),a.copy(F).multiplyScalar(l.getZ(x)).addScaledVector(T,c*l.getX(x)).addScaledVector(C,l.getY(x)).normalize(),l.setXYZ(x,a.x*c,a.y,a.z)}}return{fit:i,...u(Yt)}}function po(t){let o=new $,e=[],f=0;for(let n of t){for(let p of n.index.array)e.push(p+f);f+=n.attributes.position.count}for(let[n,{itemSize:p}]of Object.entries(t[0].attributes)){let v=new Float32Array(f*p),m=0;for(let u of t){let i=u.attributes[n].array;v.set(i,m),m+=i.length}o.setAttribute(n,new Ve(v,p))}return o.setIndex(e),o}function mo(t,o,e){let f=new X({vertexColors:!0,metalness:.44,roughness:.39}),n=new X({vertexColors:!0,metalness:.13,roughness:.54}),p=new X({color:12435911,metalness:.27,roughness:.32}),v=new X({color:1316122,metalness:.16,roughness:.56});f.onBeforeCompile=l=>{l.uniforms.sideLight=e,l.fragmentShader=`uniform vec3 sideLight;
`+l.fragmentShader.replace("#include <aomap_fragment>",`
      #include <aomap_fragment>
      float towardWall=normal.x*sign(-vViewPosition.x);
      float grazed=smoothstep(.14,.58,towardWall);
      float incidence=max(0.,dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,3.);
      vec3 ambient=vec3(.16,.195,.25)*(1.-sideLight.x*.38);
      vec3 signal=vec3(.05,.185,.275)*sideLight.y;
      reflectedLight.indirectSpecular+=(ambient+signal)*grazed*(.48+2.4*edge)*diffuseColor.rgb;
    `)};let m=new N({uniforms:{signal:e},vertexShader:`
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
     }`}),u=new N({transparent:!0,blending:se,depthWrite:!1,uniforms:{signal:e},vertexShader:"varying vec2 vcoord;void main(){vcoord=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",fragmentShader:`varying vec2 vcoord;uniform vec3 signal;
    void main(){
     float x=vcoord.x*1.18;
     float outside=max(abs(vcoord.y)*1.8-1.05,0.);
     float r=x*x+outside*outside;
     float g=.275*exp(-113.*r)+.08*exp(-16.*r);
     float band=clamp(vcoord.y*2.52,-1.,1.);
     float level=mix(signal.y,band<0.?signal.x:signal.z,abs(band));
     gl_FragColor=vec4(.11,.76,1.,g*level);
    }`}),i=.021,r=new Map;function c(l,d,a,x,b=0){r.has(l)||r.set(l,[]),o.fit(d,a,x,b+(l===n?0:i)),r.get(l).push(d)}function g(l,d,a,x){let b=new $;return b.setAttribute("position",new H(l,3)),a&&b.setAttribute("color",new H(a,3)),x&&b.setAttribute("uv",new H(x,2)),b.setIndex(d),b.computeVertexNormals(),b}function h(l,d,a,x,b,T,C,F=!0){let k=[],P=[],L=[],z=b>1?9:1,S=28+2*z;for(let[B,A,Y]of C){let j=new ee(Y),I=T-B,V=x/2-T,w=b/2-T,M=k.length/3;for(let y=0;y<4;y++){let D=[1,-1,-1,1][y],G=y<2?1:-1;for(let q=0;q<=6;q++){let E=(y+q/6)*Math.PI/2;k.push(D*V+Math.cos(E)*I,G*w+Math.sin(E)*I,A)}if(y%2)for(let q=1;q<=z;q++)k.push(D*(V+I),G*w*(1-2*q/(z+1)),A)}for(let y=0;y<S;y++){if(P.push(j.r,j.g,j.b),!M)continue;let D=M-S+y,G=M-S+(y+1)%S;L.push(D,G,D+S,G,G+S,D+S)}}if(F){let B=k.length/3-S;for(let A=1;A<S-1;A++)L.push(B,B+A,B+A+1)}c(l,g(k,L,P),d,a)}function s(l,d,a){let x=[],b=[],T=[];for(let L=0;L<=14;L++){let R=(L-7)/7,z=(1-Math.pow(1-Math.abs(R),2.5))*Math.sign(R),S=Math.max(0,(Math.abs(z)-.934)/.066);for(let B=0;B<=16;B++){let A=B/16*2-1,Y=.047+.026*Math.sqrt(Math.max(0,1-A*A))-.008*S*S-.01*Math.pow(A,12);if(x.push(.0475*A*(.6+.4*Math.sqrt(Math.max(0,1-S*S))),.326*z,Y),b.push(A,z),L&&B){let j=L*17+B;T.push(j-16-2,j-16-1,j-1,j-16-1,j,j-1)}}}let k=g(x,T,null,b),P=new Float32Array(k.attributes.position.count*3);for(let L=0;L<k.attributes.position.count;L++)P[3*L+a+1]=1;k.setAttribute("cell",new Ve(P,3)),c(m,k,l,d)}for(let l of[-1,1]){let d=Yt;h(n,l,d,.194,2.57,.063,[[.005,-.013,855832],[0,-.005,2500919],[0,.005,1579297],[.004,.012,3618628],[.008,.013,1645092],[.014,.013,921619]]),h(f,l,d,.172,2.534,.054,[[.002,.004-i,921878],[0,.012-i,4014410],[0,.015-i,5527650],[0,.018,10132643],[0,.024,7831176],[.001,.027,4737876],[.002,.033,10267330],[.005,.038,13358304],[.007,.04,10198956],[.01,.04,6580852],[.011,.039,3224896],[.014,.036,1316640],[.015,.034,1250841]]);for(let a=-1;a<=1;a++){let x=d+a*.715;h(f,l,x,.136,.695,.031,[[0,.033,1579810],[.001,.041,3355195],[.004,.045,10001573],[.008,.046,6449014],[.011,.045,2632242],[.016,.039,1321015],[.018,.037,463390]]),s(l,x,a)}for(let a of[-1,1]){let x=d+a*1.148;c(p,new it(.027,.034,.015,24).rotateX(Math.PI/2),l,x,.039),c(v,new at(.038,.008,.003).rotateZ(l*.58),l,x,.047),h(f,l,d+.3575*a,.14,.014,.006,[[0,.034,1379858],[.002,.044,7436421],[.005,.045,11315373]])}c(u,new oe(2.36,3.6),l,d,.078)}for(let[l,d]of r){let a=new W(po(d),l);a.name=l===m?"Projector lenses":l===u?"Projector glow":"Projector housing",t.add(a),d.forEach(x=>x.dispose())}return l=>{f.emissive.setRGB(5e-4*l,.006*l,.014*l),p.emissive.setRGB(.006*l,.045*l,.074*l),u.visible=l>0}}function Ut(t,o){let e=uo(o),f=e.center.clone().addScaledVector(e.normal,.094),n={value:new _},p=_t(t,o),v=new O;v.name="Side projectors",t.add(v);let m;return{mount:e,cells:n,point:f,dome:p,update(u,i=0){p.update(u,i),n.value.set(u.bottom,u.middle,u.top),v.visible=!p.enabled.value,v.visible&&(m??=mo(v,e,n),m(u.light))}}}var ho=`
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
`,go=`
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
`;function Ht(t,o,e,f,n){let{mount:p,cells:v,dome:m}=n,u={value:0},i={uDome:m.enabled,uTravel:m.u.travel,uDrive:m.u.power,uLens:m.u.origin,uCast:m.u.tint,uLipCenter:{value:m.mount.center},uLipUp:{value:m.mount.up},uSize:{value:m.size},...e.uniforms,uAlarm:u,uCells:v,uBulbs:{value:f.bulbs},uAxes:{value:f.axes},uSeat:{value:new U(Ee.x,Ee.y)},uCenter:{value:p.center},uAcross:{value:p.across},uUp:{value:p.up}};function r(c,g){let h=c.material;h.customProgramCacheKey=()=>"bridge-surround-"+g,h.onBeforeCompile=s=>{Object.assign(s.uniforms,i),s.fragmentShader="#define PART "+g+`
`+ho+s.fragmentShader.replace("#include <aomap_fragment>",go).replace("#include <tonemapping_fragment>",`
          #include <tonemapping_fragment>
          float dominance=smoothstep(.07,.52,gl_FragColor.r-max(gl_FragColor.g,gl_FragColor.b));
          gl_FragColor.gb*=vec2(1.)-vec2(.70,.80)*dominance*min(1.,2.8*uAlarm);
        `)}}return t.children.forEach((c,g)=>r(c,g<2?g:3)),r(o.children[0],2),r(o.children[1],4),u}var _e={port:12691163,starboard:12691163,power:16767626,radio:4441794,alert:16748587},Fe=.72,It=Math.sqrt(1-Fe*Fe);function ze(t,o,e){let f=J.smoothstep(Math.abs(t),4.66,4.96);return[t*(1+(.023-.056*f)*o),-3.93+Fe*o+It*e,Math.max(.31,.575-It*o+Fe*e)]}function Ot([t,o,e,f,n],p=0){let v=n-p,m=e/2-n,u=f/2-n,i=[];for(let r=0;r<4;r++){let c=t+(r===0||r===3?m:-m),g=o+(r<2?u:-u);for(let h=0;h<=4;h++){let s=(r+h/4)*Math.PI/2;i.push(new U(c+v*Math.cos(s),g+v*Math.sin(s)))}}return i}function Xt(){let t=new O;t.name="Viewscreen indicator desk",t.userData.lamps=[];let o=new Map;function e(r,c,g){let h=new X({roughness:c,vertexColors:!0});h.name=r,g&&(h.userData.lamp=g,h.emissive.setHex(_e[g]),h.emissiveIntensity=g==="alert"?.55:.48);let s={material:h,positions:[],colors:[],indices:[]};return o.set(r,s),s}let f=e("Warm grey enamel",.81),n=e("Bakelite",.71),p={};for(let r of Object.keys(_e))p[r]=e(r,.54,r);function v(r,c,g,h,s=ze,l=[]){let{positions:d,colors:a,indices:x}=r,b=new ee(c);function T(C,F,k){d.push(...s(C.x,C.y,F)),a.push(k*b.r,k*b.g,k*b.b)}for(let C=0;C<h.length;C++){let[F,k,P=1]=h[C],L=Ot(g,k),R=L.length,z=d.length/3;for(let S=0;S<R;S++)if(T(L[S],F,P),C){let B=z+S-R,A=z+(S+1)%R-R;x.push(B,A,B+R,A,A+R,B+R)}if(!(C!==h.length-1||!l))if(l.length){let S=l.map(B=>Ot(B));for(let B of S)for(let A of B)T(A,F,P);for(let[B,A,Y]of st.triangulateShape(L,S))x.push(z+B,z+A,z+Y)}else{let S=d.length/3;T(new U(g[0],g[1]),F,P);for(let B=0;B<R;B++)x.push(S,z+B,z+(B+1)%R)}}}let m=[[-3.335,.012,2.595,.52,.084],[0,.022,3.14,.558,.085],[3.335,.012,2.595,.52,.084]];v(f,9866370,[0,-4.433,10.15,.562,.132],[[.31,.069,.44],[.56,0,.58],[.707,.01,.71],[.741,.042,.8]],(r,c,g)=>[r,c,g]),v(f,11576728,[0,0,10.29,.766,.167],[[-.128,.069,.45],[-.119,.031,.54],[-.091,.008,.7],[-.066,0,.83],[-.032,.003,.93],[-.011,.016,1.03],[0,.039]],ze,m);for(let r of m)v(f,11576728,r,[[0,0],[-.002,.009,1.09],[-.008,.015,.96],[-.017,.018,.68]],ze,null),v(n,2565159,r,[[-.017,.018,.3],[-.025,.02,.36],[-.035,.026,.48],[-.04,.049,.82],[-.04,.075]]);function i(r,c,g,h,s,l=.012){let d=_e[s];v(n,1315349,[r,c,g+.022,h+.022,l+.01],[[-.04,0,.58],[-.033,.007,.85]]),v(p[s],d,[r,c,g,h,l],[[-.034,0,.06],[-.027,.003,.13],[-.025,.008,.17]]);let[a,x,b]=ze(r,c,-.025);t.userData.lamps.push({x:a,y:x,z:b,w:g,h,lamp:s,color:d})}for(let r of[.068,-.058])i(-3.98,r,.59,.092,"power"),i(2.65,r,.298,.092,"power");i(-3.417,.073,.222,.104,"port"),i(-3.155,.073,.222,.104,"port"),i(-2.593,.073,.497,.137,"power"),i(3.536,.031,.51,.151,"starboard"),i(4.052,.031,.368,.151,"power");for(let r of[-.61,0,.61])i(r,-.034,.202,.09,r?"alert":"radio",.032);for(let[r,{positions:c,colors:g,indices:h,material:s}]of o){let l=new $;if(l.setAttribute("position",new H(c,3)),l.setAttribute("color",new H(g,3)),s===f.material){let a=[];for(let x=0;x<c.length;x+=3){let b=c[x+2];a.push((c[x]+b*.72)*.68,(c[x+1]-b*.7)*.68)}l.setAttribute("uv",new H(a,2))}l.setIndex(h),l.computeVertexNormals();let d=new W(l,s);d.name=r,t.add(d)}return t}function vo(t){let o=new be({alpha:!0,antialias:!0,powerPreference:"high-performance"}),e=o.domElement;e.style.removeProperty("display"),e.id="viewscreen",e.setAttribute("aria-hidden","true"),document.body.append(e),o.toneMapping=he,o.toneMappingExposure=.95;let f=new te,n=new ie(J.radToDeg(2*Math.atan(4.5/18)),16/9,1,30);n.position.z=18;let p=Xt(),v=Wt();qt(v,p);let m=new O;m.add(v,p),f.add(m);let u=Bt(m,t),i=Ut(m,v),r=Gt(o,i.point),c=Lt(r.meshes),g=Ht(v,p,c,u,i),h=St(f,p,u),s=Tt(),l=Ft(f);f.add(...r.meshes,s.mesh),o.compileAsync(r.meshes[0],n,f).catch(()=>{});let d=-1/0,a,x,b,T=!1,C=!1;function F(){C=!1,l.clear(),r.reset(),u.reset(),c.reset(),T=!1,e.hidden=!0,document.body.classList.remove("tv-feed-ready"),e.dataset.projection="window",d=-1/0}function k(P,L,R,z,S,B,A,Y,j,I){let{frame:V,projectionStyle:w}=S,M=j.id,y=de(S,Y),{width:D,height:G}=pe(S,innerWidth,innerHeight,devicePixelRatio,Y),q=e.hidden||C||w!==x||V!==b||M!==a||e.width!==D||e.height!==G;if(!q&&!j.moving&&!M.includes("/")&&R-d<1e3/30-2)return;let E=Mt(L,z,B),ce=!B&&u.moving,re=V&&!ce&&!M&&!A&&!E.alarm&&!E.fault&&!E.hit;if(re&&T&&!q&&R-d<(y?400:125))return;T=re,V!==b&&(u.reset(),c.reset()),C=j.moving,x=w,b=V,a=M,e.hidden=!1,d=R,(e.width!==D||e.height!==G)&&o.setSize(D,G,!1);let K=ut(E,ft(L,z,B));document.body.classList.toggle("tv-feed-ready",M.includes("/")&&j.live&&j.phase>.88&&!j.exchange?.waiting);let Q=Te(V),fe=Be(j,w,K);r.draw(L,K,S,R,z,B,I,D,G,j,Q,fe),s.update(o,A,z,V),l.update(L,z,G,B),m.visible=V,V&&(u.update(E),i.update(fe,B?0:z),g.value=E.redLight,c.update(o,P,R,y,j)),c.uniforms.uBrightness.value=(M?.65+.35*K.brightness**1.8:1)*(1-.26*E.redLight),e.dataset.projection!==(M||"window")&&(e.dataset.projection=M||"window"),h(E,V,A),n.position.x=E.kick*E.side*.05,n.position.y=E.kick*.028,n.rotation.z=E.kick*E.side*.0036,o.render(f,n)}return{node:e,draw:k,reset:F}}function Nt(t){let o,e=!1,f=!1,n=gt(jt);function p(u){u!==f&&(f=u,document.body.classList.toggle("tv-capture",f))}function v(){n.reset(),o?.reset(),p(!1)}function m(u,i,r,c,g,h,s,l,d){if(!i||e)return v();let a=n.step(l,c,h||!ne(i),r.projectionStyle),x=yt(i,g,h,0,t);if(p(!0),!r.frame&&!a.id&&!x&&!ye(i))return o&&!o.node.hidden&&o.reset(),!1;try{return o||=vo(r.quality),o.draw(u,i,c,g,r,h,x,s,a,d),a.moving}catch(b){e=!0,v(),document.querySelector("#viewscreen")?.remove(),console.warn("Bridge surround unavailable",b)}}return Object.assign(m,{reset:v,prepare:()=>p(!e)})}var xo=J.degToRad,Ye=(...t)=>new _(...t),Zt=window.matchMedia("(prefers-reduced-motion: reduce)");async function wo(t,o,e,f,n){if(f==="fsr2"&&navigator.gpu){let{fsrView:m}=await import("./fsr2-view-F34VVMBH.js"),u=await m(t,o,e);return e.coordinateSystem=u.renderer.coordinateSystem,e.updateProjectionMatrix(),u}e.coordinateSystem=Je,e.updateProjectionMatrix();let p=new be({canvas:t,antialias:n,alpha:!1,powerPreference:"high-performance"});t.dataset.backend="webgl";let v=mt(p);return{renderer:p,antialias:n,drive:v,draw:()=>p.render(o,e),dispose:()=>{v.dispose(),p.dispose(),p.forceContextLoss()}}}async function br(t){let o=Ct(),e=zt(o),f=new te,n=new ie(50,1,.1,700),p=Se(f,n),v=Nt(n),m=dt(),u=kt(),i=vt("epsilon"),r=new je().setFromRotationMatrix(new tt().lookAt(Ye(-1,.6,-1.02),Ye(),Ye(0,1,0))).invert(),c=new je;f.add(i);let g=!0,h=!0,s=0,l=0,d=!1;f.userData.wake=()=>{h=!0};let a,x,b=0,T=-1/0,C=0,F,k,P=!1,L=!0,R=!1,z;function S(){let w=t.cloneNode(!1);return w.removeAttribute("title"),w.style.removeProperty("background"),delete w.dataset.backend,w}async function B(w,M=!1){P=!0,o.device(performance.now(),"starting"),F=w;let y=k||t.dataset.backend||M?S():t;try{z=await wo(y,f,n,M?"webgl":w,w!=="webgl"),w==="fsr2"&&y.dataset.backend==="webgl"&&(y.title="FSR 2 unavailable. Using WebGL.",console.warn(y.title))}catch(D){if(w==="fsr2"&&!M)return console.warn(D),B(w,!0);console.warn("Graphics unavailable",D),!k||t.dataset.backend!=="webgl"?(k?.dispose(),k=null,o.device(performance.now(),"failed"),t.style.background="url(../client/assets/nebula.webp) center/cover"):L=!0}P=!1}function A(){let w=z.renderer.domElement;t!==w&&t.replaceWith(w),t=w,k?.dispose(),k=z,z=null,k.renderer.toneMapping=he,k.renderer.toneMappingExposure=1.07,u.reset(),T=-1/0,s=0,L=!0}function Y(){let w=Math.max(1,t.clientWidth),M=Math.max(1,t.clientHeight);n.aspect=w/M,n.updateProjectionMatrix();let{settings:y}=a,D=t.dataset.backend==="webgpu-fsr2",G=pe(y,w,M,devicePixelRatio,u.width()),q=Xe(y,G.width,G.height,D),E=D?G:q;k.renderer.setSize(E.width,E.height,!1),o.device(performance.now(),t.dataset.backend,t.width,t.height,q,G),L=!1}window.addEventListener("resize",()=>{L=!0}),document.addEventListener("visibilitychange",()=>{o.update(performance.now(),a,document.hidden),h=!0,T=-1/0,u.reset()});let j=new _;function I(){n.position.set(0,0,0),n.rotation.set(0,0,0);let w=Zt.matches||a.settings.reduced?0:C,M=n.aspect<1,y=2*Math.tan(xo(n.fov/2)),D=Math.max(1.94,4.03/n.aspect);j.set(M?0:.013*n.aspect*y*D,(M?.235:-.022)*y*D+.014*Math.sin(w*.51),-D),i.position.copy(j),i.quaternion.copy(r).multiply(c.setFromEuler(new ot(.035*Math.sin(w*.13),.13*Math.sin(w*.19),.04*Math.sin(w*.28))))}function V(w){if(requestAnimationFrame(V),!a||document.hidden||(e(a,w),P))return;let{game:M,settings:y,status:D}=a,G=y.antialias==="on"||y.antialias!=="off"&&y.quality!=="low"&&!R,q=y.quality==="fsr2"?"fsr2":G?"msaa":"webgl";if(F!==q){z?.dispose(),z=null,B(q);return}if(z&&A(),!k)return;let E=ht(M,y),ce=de(y,u.width()),re=Oe(y,u.width(),M,E,d),K=Zt.matches||y.reduced,Q=M?D!=="running"||a.replay?.hold:K;if(!L&&!h&&(w<s-2||Q&&w>l))return;if(h=!1,s=Math.max(s+1e3/re,w+500/re),Ie(y)&&M&&!Q&&Number.isFinite(T)&&u.observe(w-T)){if(u.width()<=960&&k.antialias&&y.antialias!=="on"){R=!0,B("webgl");return}L=!0}let fe=w-b,Le=Math.min(.1,fe/1e3);b=w,D!=="paused"&&(C+=Le),L&&Y();let Pe=M?M.time+(Q?0:Math.min(.25,Math.max(0,(w-x)/1e3))):0;g&&(p.sync(M),g=!1),i.visible=!M;let Re=M?M.classic?60:y.frame?61:57:37;n.fov!==Re&&(n.fov=Re,n.updateProjectionMatrix()),M||I(),p.draw(M,Le,Pe,C,y.frame?-.05:M?.classic?0:.008,0,K,{chase:!1,still:Q,low:ce,hud:y.flightHud&&!E&&ne(M)});try{let ue=w-T;k.draw(Number.isFinite(ue)?ue:1e3,M?[a.selected,M.player.id,Re].join("/"):"lobby",y),M?.classic&&!ce&&!K&&k.drive?.draw(M.player,Pe),T=w;let Ae=m(a,Le,K);d=v(t,M,y,w,Pe+Ae,K,u.width(),E,Q),M&&!Q&&o.drawn(performance.now(),re),(d||Ae>0&&Ae<4)&&(l=w+130)}catch(ue){console.warn("Graphics backend failed",ue),t.dataset.backend.startsWith("webgpu")?B("fsr2",!0):(k.dispose(),k=null,o.device(performance.now(),"failed"))}}return requestAnimationFrame(V),w=>{let M=a?.settings,y=w.settings;(M?.quality!==y.quality||M?.resolution!==y.resolution||M?.antialias!==y.antialias||M?.renderScale!==y.renderScale)&&(u.restart(),R=!1,L=!0),M?.fsrPreset!==y.fsrPreset&&(L=!0),(L||M?.frameLimit!==y.frameLimit||M?.fsrSharpness!==y.fsrSharpness)&&(h=!0,s=0);let D=a?.selected!==w.selected||Me(a?.game,w.game),G=D||a?.replay?.revision!==w.replay?.revision||a?.game&&(!w.game||w.game.time<a.game.time);G&&(p.reset(),d=!1,v.reset()),k&&w.game&&v.prepare();let q=performance.now();o.update(q,w,document.hidden,!!G),(w.game?.time!==a?.game?.time||w.status!==a?.status)&&(x=q,l=q+500),(ne(a?.game)!==ne(w.game)||D||a?.status!==w.status||a?.game?.view!==w.game?.view||a?.game?.camera!==w.game?.camera||a?.settings.camera!==w.settings.camera||a?.settings.frame!==w.settings.frame||a?.settings.projectionStyle!==w.settings.projectionStyle||a?.settings.reduced!==w.settings.reduced||a?.settings.flightHud!==w.settings.flightHud||a?.replay?.revision!==w.replay?.revision||!!a?.game?.hail?.onScreen!=!!w.game?.hail?.onScreen)&&(h=!0,l=q+825,T=-1/0),a=w,g=!0}}export{br as createView};
