import { fieldShape, fieldFinish, projectorLight } from './hologram.js'
import { projectionOptics } from './projection.js'
import { paintTactical } from '../ui/tactical.js'
import { driveDistortion } from './drive-effects.js'
import { radarView, sameHail } from '../main-screen.js'
import * as T from 'three'

// The beam scans the picture before the physical frame is lit. The phosphors
// stay fixed to the glass while a loss of sync displaces just the signal.
const fragment=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed, metering;
  uniform vec2 pixels, surface, drive, change;
  uniform float center, phase;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;
  ${projectorLight}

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

    ${fieldShape}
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
    ${fieldFinish}
  }
  void main() {
    signal();
    // Average light in linear space. A few hot lamps on a dark set
    // would otherwise disappear when the light map is blurred.
    if(metering)gl_FragColor=sRGBTransferEOTF(clamp(gl_FragColor,0.,1.));
  }
`

function texture(source) {
  const map=new T.Texture(source)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

function portrait(actor,img) {
  if (actor?.rigTexture) return actor.rigTexture
  if (actor?.drawn!=null || actor?.rigShown) return actor
  return img?.naturalWidth && img.complete ? img : null
}

export function feedReady(id) {
  if (id!=='hail') return true
  return !!portrait(document.querySelector('.channel .actor'),document.querySelector('.channel img'))
}

export function createTube(renderer,emitter) {
  const uniforms={
    optics:{value:new T.Vector3()},lift:{value:new T.Vector2()},emitter:{value:new T.Vector3(1,0,0)},lamps:{value:new T.Vector3()},
    feed:{value:null},linearFeed:{value:false},metering:{value:false},trace:{value:null},pixels:{value:new T.Vector2()},
    mode:{value:0},framed:{value:1},aspect:{value:16/9},t:{value:0},
    change:{value:new T.Vector2()},phase:{value:0},drive:{value:new T.Vector2()},surface:{value:new T.Vector2()},center:{value:.5},
    stress:{value:0},fault:{value:0},brightness:{value:1}
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    blendSrc:T.OneMinusDstColorFactor,blendDst:T.OneFactor,
    blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,
    fragmentShader:fragment
  }))
  mesh.visible=false
  mesh.frustumCulled=false
  mesh.renderOrder=-1
  let token,previous,prevTrace,chartTime
  function releaseTrace() {
    if (!prevTrace) return
    uniforms.trace.value?.dispose()
    uniforms.trace.value=null
    const trace=prevTrace
    prevTrace=null
    trace.gpuUntil=0
    trace.projectedHail=null
    trace.onProjectionEnd?.()
  }
  function reset() {
    mesh.visible=false
    if (!previous?.isTexture) uniforms.feed.value?.dispose()
    uniforms.feed.value=null
    previous=token=null
    chartTime=undefined
    releaseTrace()
  }
  function update(game,state,time,reduced,framed,w,h,projection,rect,eye,optics=projectionOptics(projection,undefined,state)) {
    const {id,phase,live}=projection
    // Keep the actual source canvas (including the rig's GPU target) for
    // exactly as long as the mask. A terminated call never paints it again.
    const current=id==='hail' && live && game.hail?.onScreen
    const departing=id==='hail' && !live && prevTrace?.projectedHail
    const hail=current || departing
    const frozen=departing && !sameHail(departing,game.hail)
    const trace=current ? document.querySelector('.channel #signal') : departing ? prevTrace : null
    const tactical=radarView(id)
    const chart=tactical && (live ? document.querySelector('#tactical-feed') : previous?.id==='tactical-feed' && previous)
    // Once the UI mounts the next plot, the outgoing canvas still belongs
    // to this tube. Advance its contacts at most once per simulation tick.
    if (chart && !live && chart.isConnected===false && game.time!==chartTime) {
      paintTactical(chart,{...game,view:id},framed)
      chart.frameChanged=true
    }
    if (chart) chartTime=game.time
    const img=hail && !frozen && document.querySelector('.channel img')
    const actor=hail && !frozen && document.querySelector('.channel .actor')
    if (actor) actor.tvRenderer=renderer
    const source=frozen ? previous : eye || chart || portrait(actor,img)
    const mode=!source?3:hail?1:tactical?2:4
    mesh.visible=!!id && phase>0
    if (eye) {
      const {warp,glitch}=driveDistortion(!reduced && game.classic ? game.player : null)
      uniforms.drive.value.set(warp,glitch)
    }
    // Screen-blend residual light on top of the new signal without adding
    // opacity. Keep the active tube's normal blend when the slots swap.
    const residue=projection.side===-1
    mesh.renderOrder=residue?-.5:-1
    mesh.material.blending=residue?T.CustomBlending:T.NormalBlending
    uniforms.change.value.set(projection.side??0,projection.exchange?.age??1)
    uniforms.phase.value=phase
    uniforms.optics.value.set(optics.kind,optics.progress,optics.settled)
    uniforms.lift.value.set(optics.spread??1,optics.exposure??1)
    uniforms.lamps.value.set(optics.bottom,optics.middle,optics.top)
    if (emitter && framed) {
      const k=18/(18-emitter.z)
      uniforms.emitter.value.set(emitter.x*k/(16*rect.width),
        (.5+emitter.y*k/9-rect.center)/rect.height,.715*k/(9*rect.height))
    }
    uniforms.surface.value.set(rect.width,rect.height)
    uniforms.center.value=rect.center
    uniforms.mode.value=mode
    uniforms.pixels.value.set(w,h)
    if (!frozen) uniforms.t.value=reduced?0:time
    uniforms.stress.value=state.stress
    uniforms.fault.value=state.fault
    uniforms.brightness.value=state.brightness
    uniforms.framed.value=Number(framed)
    if (!frozen && (source!==previous || token!==img?.currentSrc)) {
      // The character owns the lifetime of its render target.
      if (!previous?.isTexture) uniforms.feed.value?.dispose()
      uniforms.feed.value=source?.isTexture ? source : source ? texture(source) : null
      uniforms.linearFeed.value=!!source?.isTexture
      uniforms.aspect.value=actor?.width/actor?.height || img?.naturalWidth/img?.naturalHeight || 16/9
      previous=source
      token=img?.currentSrc
    }
    if ((tactical || live || (departing && !frozen)) && source?.frameChanged) {
      uniforms.feed.value.needsUpdate=true
      source.frameChanged=false
    }
    if (trace!==prevTrace) {
      releaseTrace()
      if (trace) {
        trace.voltages=new Uint8Array(1200).fill(128)
        trace.silent=true
        const wave=new T.DataTexture(trace.voltages,trace.voltages.length,1,T.RedFormat)
        wave.magFilter=wave.minFilter=T.LinearFilter
        wave.needsUpdate=true
        uniforms.trace.value=wave
      }
      prevTrace=trace
    }
    if (current && trace) {
      const {id,session,npc,name,portrait}=game.hail
      trace.projectedHail={id,session,npc,name,portrait}
    }
    if (trace) trace.gpuUntil=performance.now()+300
    if (!frozen && trace?.frameChanged) {
      uniforms.trace.value.needsUpdate=true
      trace.frameChanged=false
    }
    return source
  }
  return {mesh,update,reset}
}
