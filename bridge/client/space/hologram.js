// Positions are in units of the finished picture. The live source never
// changes size during a transition. Only illumination and coverage change.
export const projectorLight=`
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
`

export const fieldShape=`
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
`

export const fieldFinish=`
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
`
