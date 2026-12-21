import { radarView } from '../main-screen.js'
import * as T from 'three'

// The beam scans the picture before the physical frame is lit. The phosphors
// stay fixed to the glass while a loss of sync displaces just the signal.
const fragment=`
  varying vec2 screen;
  uniform sampler2D feed, trace;
  uniform bool linearFeed;
  uniform vec2 pixels;
  uniform float t, stress, fault, brightness, framed, aspect;
  uniform int mode;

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
  float rows() { return min(mode==2?218.:176.,floor(pixels.y/3.)); }
  vec3 phosphors(vec2 st, float light) {
    float line=st.y*rows();
    float distanceToBeam=abs(fract(line)-.5);
    // Bright beams spread into the gaps. Shadows retain pronounced dark lines.
    float width=.11+.165*smoothstep(.08,.96,light);
    float gap=smoothstep(width,.51,distanceToBeam);
    float depth=mode==2?.42:.65;
    float beam=1.+depth*(.35-gap);
    float roll=fract(st.y+t*.173);
    float hum=.98+.16*stripe(roll-.71,.081)-.092*stripe(roll-.798,.047);
    float slot=floor(gl_FragCoord.x+.5*mod(floor(line),2.));
    vec3 mask=cos(slot*2.094395+vec3(0.,2.094395,4.18879));
    return beam*hum*(vec3(1.)+.12*mask);
  }
  void main() {
    vec2 st=screen;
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

    // A normal forward/aft view is optically clear. Only draw interference
    // over it during a fault. Leave the placeholder visible until the feed loads.
    if (mode==0 || mode==3) {
      float signal=mode==3?phosphors(st,.38).r*.84:1.;
      float shade=clamp(1.-brightness*signal+stress*(.11+dropout*.35),0.,.94);
      float noise=clamp((snow+.38)*(snowGain-.047+stress*tear),0.,.67);
      float alpha=clamp(shade+noise,0.,1.);
      gl_FragColor=vec4(vec3(.73,.83,.87)*noise/max(alpha,.001),alpha);
      return;
    }

    // Deflection toward the corners bends the raster on the face of
    // the tube. The picture can lose sync independently of the glass.
    vec2 offset=st-vec2(.5,.5+.04*framed);
    float radius=dot(offset,offset);
    st+=offset*(radius-.18)*(mode==1?.165:.096);
    vec2 raster=st;
    float row=st.y*rows();
    float run=hash(vec2(floor(row),field))-.5;
    float drift=.00039*sin(st.y*24.+t*3.2)+.00082*run;
    st.x+=jitter+drift*(mode==1?1.:.34);
    st.y+=(.5-fract(row))*(mode==1?.46:.1)/rows();
    float syncY=stress*.019*sin(field*1.9)+stress*.007*sin(st.y*56.+field);
    st.y+=syncY;
    vec2 picture=st;
    float bottom=mix(.067,.177,framed);
    float top=mix(1.,.956,framed);
    if (mode==1) {
      float width=mix(1.,.92,framed);
      picture.x=(st.x-.5)/width+.5;
      picture.y=(st.y-bottom)/(top-bottom);
      float fit=pixels.x*width/(pixels.y*(top-bottom)*aspect);
      picture.x=(picture.x-.5)*min(1.,fit)+.5;
      picture.y=(picture.y-.96)*min(1.,1./fit)+.96;
    }

    // The luminance channel is sharper than the chroma. Each electron
    // gun converges best near the center. Warm highlights bleed right.
    float shift=(.00092+radius*.0037+fault*.0011+stress*.0038)*(mode==1?1.:.50);
    vec2 split=vec2(shift,offset.y*shift*.58);
    vec3 color=texture2D(feed,picture).rgb;
    vec3 left=texture2D(feed,picture-split).rgb;
    vec3 right=texture2D(feed,picture+split).rgb;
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
      float traceY=(raster.y+syncY-bottom)/mix(.067,.058,framed)+1.;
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
    gl_FragColor=vec4(max(glass,vec3(0.)),1.);
  }
`

function texture(source) {
  const map=new T.Texture(source)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  map.needsUpdate=true
  return map
}

export function createTube(renderer) {
  const uniforms={
    feed:{value:null},linearFeed:{value:false},trace:{value:null},pixels:{value:new T.Vector2()},
    mode:{value:0},framed:{value:1},aspect:{value:16/9},t:{value:0},
    stress:{value:0},fault:{value:0},brightness:{value:1}
  }
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms,depthWrite:false,transparent:true,
    vertexShader:`varying vec2 screen;
      void main() {
        screen=uv;
        gl_Position=vec4(position.xy,.987,1.);
      }`,
    fragmentShader:fragment
  }))
  mesh.frustumCulled=false
  mesh.renderOrder=-1
  let token,previous,prevTrace
  function update(game,state,time,reduced,framed,w,h) {
    const hail=game.hail?.onScreen
    const tactical=!hail && radarView(game.view)
    const img=hail && document.querySelector('.channel img')
    const actor=hail && document.querySelector('.channel .actor')
    if (actor) actor.tvRenderer=renderer
    const source=actor?.rigTexture || (actor?.drawn!=null || actor?.rigShown ? actor :
      img?.naturalWidth && img.complete ? img : tactical ? document.querySelector('#tactical-feed') : null)
    const trace=hail && document.querySelector('.channel #signal')
    const mode=hail && !source?3:hail?1:tactical&&source?2:0
    mesh.visible=mode!==0 || state.fault>0 || state.stress>.002
    uniforms.mode.value=mode
    uniforms.pixels.value.set(w,h)
    uniforms.t.value=reduced?0:time
    // A clean deflection leaves the exterior camera mostly stable. Keep
    // blackouts from weak sensors and the full breakup on the crew's feeds.
    uniforms.stress.value=mode===0 && state.shield ? state.stress*.037 : state.stress
    uniforms.fault.value=state.fault
    uniforms.brightness.value=state.brightness
    uniforms.framed.value=Number(framed)
    if (source!==previous || token!==img?.currentSrc) {
      // The character owns the lifetime of its render target.
      if (!previous?.isTexture) uniforms.feed.value?.dispose()
      uniforms.feed.value=source?.isTexture ? source : source ? texture(source) : null
      uniforms.linearFeed.value=!!source?.isTexture
      uniforms.aspect.value=actor?.width/actor?.height || img?.naturalWidth/img?.naturalHeight || 16/9
      previous=source
      token=img?.currentSrc
    }
    if (source?.frameChanged) {
      uniforms.feed.value.needsUpdate=true
      source.frameChanged=false
    }
    if (trace!==prevTrace) {
      uniforms.trace.value?.dispose()
      uniforms.trace.value=null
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
    if (trace) trace.gpuUntil=performance.now()+300
    if (trace?.frameChanged) {
      uniforms.trace.value.needsUpdate=true
      trace.frameChanged=false
    }
    return source
  }
  return {mesh,update}
}
