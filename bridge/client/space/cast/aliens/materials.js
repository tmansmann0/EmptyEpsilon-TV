// Surface detail lives in the actor's local space. Each part keeps its own
// grain during speech, a head turn or a change of posture.
export const surfaceNoise = `
  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  float cloud(vec2 p) {
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
      mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
  }
  float stroke(float x, float r) {
    float aa=max(.38,fwidth(x)*.6);
    return 1.-smoothstep(max(0.,r-aa),r+aa,abs(x));
  }
  float rim(vec3 n) { return 1.-min(1.,abs(n.z)); }
`

const cloth = `
  vec3 surface(vec3 local, vec3 n, vec3 dye, vec2 seam) {
    vec2 p=vec2(local.x,-local.y)+local.z*vec2(-.29,.11);
    float skin=1.-step(0.,seam.y);
    float cloth=1.-skin;
    float edge=rim(n);
    float diffuse=.72+.25*n.y+.21*n.z-.15*n.x;
    float fiber=hash(floor(p))-.5;
    float nap=cloud(p*vec2(.087,.26))-.5;
    // A broken twill. Drop fine threads as the mesh shrinks on screen.
    float thread=dot(p,vec2(1.45,1.87))+.47*nap;
    float weave=sin(thread)*cos(.69*p.y-.53*p.x)*(1.-smoothstep(3.,5.,fwidth(thread)));
    // Pleats fan out below the collar, with a soft shadow under each fold.
    float x=abs(local.x);
    float across=x-.40*local.y+8.*cloud(p*.016);
    float fold=sin(.062*across+1.2*cloud(p*.024))+.38*sin(.14*across);
    float chest=smoothstep(312.,432.,-local.y);
    float chin=1.-smoothstep(32.,178.,length(vec2(x,(local.y+262.)*1.24)));
    float variation=.17*weave+.19*nap+.26*fiber+.33*(cloud(p*.034)-.5)+chest*.14*fold;
    vec3 c=dye*diffuse*(1.+cloth*variation+skin*.14*fiber)*(1.-.39*chin);
    c*=1.-.28*chest;
    vec3 bounce= mix(vec3(.15,.04,.021),vec3(.034,.07,.17),smoothstep(-.3,.3,n.x));
    c+=bounce*edge*edge*(.82+.26*nap);
    c+=sqrt(dye)*(.021+.08*max(0.,n.y))*(.76+nap+.45*fiber);
    // These distances follow the turnaround of the collar and the webbing.
    float u=seam.x, d=seam.y;
    float welt=stroke(d-9.,.86)+stroke(d-63.,.8);
    float hem=stroke(d-13.,.72)+stroke(d-60.,.6);
    float stitch=1.-smoothstep(.23,.46,abs(fract(u/6.)-.5));
    float shoulder=1.-step(.001,abs(u));
    float braid=stroke(d-.17,.014)*shoulder;
    c*=1.-.27*welt-.105*hem-.24*braid;
    c+=(sqrt(dye)+vec3(.18,.10,.11))*(.094*stitch*hem+.105*stroke(d-7.,.63)+.1*braid);
    return c+vec3(.004,.003,.007);
  }
`

// Interlocking crystal planes, two different scales of internal cleavage
// and small inclusions. A hot edge follows the actual bevel of each vane.
const crystal = `
  vec2 planes(vec2 p) {
    vec2 f=fract(p);
    float a=step(f.y,f.x);
    float value=hash(floor(p)+a*vec2(17.4,13.6));
    float line=min(abs(f.x-f.y),min(min(f.x,f.y),1.-max(f.x,f.y)));
    return vec2(value,1.-smoothstep(.005,.038,line));
  }
  vec3 surface(vec3 local, vec3 n, vec3 tint, vec2 part) {
    vec2 p=vec2(local.x,-local.y)+local.z*vec2(.35,-.27);
    vec2 axis=mat2(.84,.54,-.54,.84)*vec2(abs(p.x),p.y);
    float mist=cloud(p*.034);
    vec2 q=axis*vec2(.033,.014)+.16*mist;
    vec2 cut=planes(vec2(q.x+.52*q.y,q.y-.17*q.x));
    vec2 chip=planes(mat2(1.41,.67,-.83,2.6)*q+.25*cloud(p*.09));
    float layer=.58*cut.x+.22*chip.x+.2*mist;
    float fissure=cut.y*smoothstep(.44,.91,cut.x)+.56*chip.y*smoothstep(.69,.93,chip.x);
    float edge=stroke(part.y-.11,.018)+.26*stroke(part.y-.18,.007);
    float light=pow(max(0.,dot(n,vec3(-.24,.49,.838))),9.);
    float sparkle=step(.986,hash(floor(1.2*p)))*(.24+.87*chip.x);
    float internal=pow(max(0.,layer),3.);
    vec3 c=tint*(.39+.45*n.z+.13*n.y-.14*n.x)*(.52+.69*layer+.12*mist);
    c*=mix(vec3(1.,.55,.41),vec3(.98,1.05,1.19),layer);
    vec3 transmitted=mix(tint,vec3(1.,.72,.44),.21);
    c+=transmitted*(.49*internal+.15*fissure+.12*light+.30*edge+.42*sparkle);
    c+=vec3(.14,.073,.16)*rim(n)*(.23+.75*layer);
    c+=vec3(.096,.12,.22)*smoothstep(.82,1.,chip.x)*(.19+light);
    return c+vec3(.004,.002,.006);
  }
`

const chitin = `
  vec3 surface(vec3 local, vec3 n, vec3 shell, vec2 part) {
    vec2 p=vec2(local.x,-local.y)+vec2(.31,-.52)*local.z;
    float edge=rim(n);
    float mottling=cloud(p*.037);
    float scales=cloud(p*.18+.74*mottling);
    float grit=hash(floor(p));
    // Irregular pits with a tiny bright lip on the side facing the key.
    vec2 cell=p/6.2;
    float seed=hash(floor(cell));
    vec2 spot=fract(cell)-.28-.44*vec2(seed,hash(floor(cell)+3.));
    float radius=length(spot*vec2(1.23,.93));
    float pits=step(.69,seed)*(1.-smoothstep(.05,.22,radius));
    float bead=step(.69,seed)*(1.-smoothstep(.025,.15,length(spot-vec2(.03,.16))));
    float dent=1.-smoothstep(.035,.12,abs(fract(part.x+.5)-.5));
    float plate=step(0.,part.y);
    float joint=mix(dent,1.-smoothstep(.0,.16,part.y),plate);
    float ridge=plate*stroke(part.y-.11,.016);
    float flecks=smoothstep(.66,.89,.36*mottling+.64*scales);
    float wear=(.09+.91*joint)*smoothstep(.62,.92,.53*grit+.47*scales);
    float key=.66+.27*n.y+.24*n.z-.14*n.x;
    float gloss=pow(max(0.,dot(n,vec3(-.39,.43,.814))),14.);
    float textureMix=.63-.26*plate;
    float grain=.29*(mottling-.5)+.21*(scales-.5)+.15*(grit-.5);
    vec3 c=shell*key*(.97+textureMix*grain);
    c*=1.-.31*joint-.34*pits*textureMix;
    c+=sqrt(shell)*vec3(1.,.81,.49)*(textureMix*(.11*flecks+.09*bead+.36*wear)+.13*ridge);
    c+=vec3(.044,.052,.058)*gloss*(.43+.29*scales);
    c+=mix(vec3(.14,.048,.012),vec3(.027,.074,.105),step(.0,n.x))*edge*edge*(.49+.45*mottling);
    return c+vec3(.003,.003,.006);
  }
`

export const finishes = { cloth, crystal, chitin }
