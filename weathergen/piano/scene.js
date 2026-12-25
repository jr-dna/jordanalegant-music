// The landscape and the piano, drawn on the graphics chip. scene.draw(state) paints one frame; scene.ok is false where WebGL 2 is missing.
const scene = (() => {
const cv = document.getElementById('land'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
if (!gl) return { ok: false };
const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
const LIB = `#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform float t; uniform vec2 res;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}
float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*n2(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
`;
// Everything above the water line. uv.y 0 is the horizon, 1 the top of the page
const SKY = LIB + `
uniform float warm,asp,alt,cover,fog,wet,snow,wind,flash,relief,trees,phase,pulse,seed; uniform vec2 sun,moon; uniform vec3 tint,glowA,glowB;
uniform vec4 pads[8]; uniform vec4 dip;
float ridge(float x,float f,float s){float a=.5,r=0.;x=x*f+s;for(int i=0;i<6;i++){r+=a*(1.-abs(2.*n1(x)-1.));x=x*2.03+7.7;a*=.47;}return r;}
vec3 heaven(vec2 q){
  float day=smoothstep(-.05,.28,alt),dusk=exp(-pow((alt+.02)/.13,2.)),night=1.-smoothstep(-.2,-.02,alt);
  float y=clamp(q.y,0.,1.);
  vec3 top=mix(vec3(.035,.06,.15),vec3(.012,.018,.052),night);top=mix(top,vec3(.1,.25,.52),day);
  vec3 low=mix(vec3(.17,.2,.34),vec3(.055,.085,.17),night);low=mix(low,vec3(.5,.66,.78),day);
  low+=dusk*(1.-cover*.88)*mix(vec3(.62,.27,.14),vec3(.42,.2,.24),.5+.5*sin(q.x*2.+seed))*exp(-abs(q.x-sun.x)*1.4);
  vec3 c=mix(low,top,pow(y,.55));
  float l=dot(c,vec3(.3,.5,.2));vec3 tn=tint/max(dot(tint,vec3(.34)),.05);c=mix(c,l*tn*vec3(.86,1.,1.24),.25+.45*cover);c*=1.-.62*cover*(.45+.4*day);
  return c;
}
float light(float x){float s=0.;for(int i=0;i<8;i++){float d=(x-pads[i].x)/pads[i].z;s+=pads[i].y*exp(-d*d);}return s;}
float cut(float x){float d=(x-dip.x)/dip.y;return exp(-dip.z*exp(-d*d));}
void main(){
  vec2 q=uv;float X=q.x*asp;
  vec3 c=heaven(q);
  float day=smoothstep(-.05,.28,alt),night=1.-smoothstep(-.16,0.,alt),clear=1.-cover;
  // stars
  vec2 sp=vec2(X,q.y)*vec2(res.y/1.5);vec2 id=floor(sp/9.);float st=h2(id+seed);vec2 off=vec2(h2(id+7.),h2(id+13.))*.7+.15;
  float tw=.65+.35*sin(t*(1.+3.*h2(id+3.))+st*40.);
  c+=step(.88,st)*smoothstep(.15,.03,length(fract(sp/9.)-off)*(1.6-h2(id+5.)))*tw*night*(clear*.95+.05)*(.35+.65*pow(h2(id+21.),3.)*2.)*smoothstep(.0,.35,q.y)*vec3(.85,.92,1.);
  // the sun and the moon, where they really are now
  vec2 a=vec2((q.x-sun.x)*asp,q.y-sun.y);float r=length(a);
  float up=smoothstep(-.1,.02,alt);vec3 sc=mix(vec3(1.,.48,.2),vec3(1.,.93,.78),smoothstep(0.,.35,alt));
  c+=up*sc*(clear*(smoothstep(.042,.036,r)*1.4+.35*exp(-r*9.))+.22*exp(-r*2.6)*(1.-.5*cover));
  vec2 m=vec2((q.x-moon.x)*asp,q.y-moon.y);float mr=length(m)/.043;
  if(moon.y>-.05){
    float vis=(1.-day*.75)*(1.-smoothstep(.2,.9,cover)*.93);
    if(mr<1.05){float z=sqrt(max(0.,1.-mr*mr));vec3 N=vec3(m/.043,z);float ph=phase*6.28318;float li=smoothstep(-.08,.12,dot(N,vec3(sin(ph),0.,-cos(ph))));
      float cr=.72+.35*fbm(m*46.+4.)-.22*smoothstep(.45,.62,fbm(m*24.+9.));c=mix(c,vec3(1.02,.99,.9)*cr*(.05+li),vis*smoothstep(1.05,.96,mr));}
    c+=vis*vec3(.42,.5,.66)*(.32*exp(-mr*.42)+.12*exp(-mr*.12))*(.25+.75*(.5-.5*cos(phase*6.28318)));
  }
  // cloud, seen from below, lit from where the light is
  float pz=1./(q.y*.9+.16);vec2 cp=vec2((q.x-.5)*asp*pz*.9,pz*1.25)+vec2(t*(.006+wind*.035),t*.004)+seed;
  float cl=fbm(cp*1.25),cl2=fbm(cp*1.25+vec2(.16,.12));float d=smoothstep(.72-cover*.52,.98-cover*.3,cl+.12*fbm(cp*4.));
  float edge=clamp((cl-cl2)*2.6+.45,0.,1.);
  vec3 lit=mix(vec3(.12,.15,.23),vec3(.34,.38,.44),day)+up*sc*.35*exp(-r*2.)+vec3(.24,.28,.36)*night*exp(-mr*.13)*step(-.05,moon.y);
  vec3 dark=c*.5;vec3 cc=mix(dark,lit*(.5+.6*tint),edge*(.55+.25*clear));cc+=flash*vec3(.8,.78,1.)*(.25+.9*smoothstep(.4,.8,cl));
  c=mix(c,cc,d*(.35+.5*cover)*smoothstep(.02,.2,q.y));
  c+=flash*vec3(.16,.15,.24);
  // the pad: a curtain of light. Left to right is pitch, over the same keys; Prism's dip parts it, and splits its colour at the edges
  float w1=fbm(vec2(q.x*3.2+seed,t*.035)),w2=n1(q.x*9.+t*.12);float xw=q.x+(w1-.5)*.1;
  float base=.2+.13*(w1-.4)+.03*sin(q.x*7.+t*.09);float yy=q.y-base;
  float rays=.55+.6*n2(vec2(xw*46.+t*.16,t*.07))*n2(vec2(xw*17.-t*.05,3.))*1.7;
  float bodyL=smoothstep(-.035,.03,yy)*exp(-max(yy,0.)*(2.7-1.1*w2));
  float I=light(q.x)*rays*bodyL*(1.-.35*day);
  vec3 cutc=vec3(cut(q.x-dip.w*.55),cut(q.x),cut(q.x+dip.w*.55));
  vec3 col=mix(glowA,glowB,smoothstep(.0,.42,yy+.06*w2));
  c=c*(1.-.35*min(I,1.))+I*col*cutc*1.25*(1.-.2*cover);
  float rim=clamp((cutc.r+cutc.g+cutc.b)/3.,0.,1.);c+=I*(1.-rim)*rim*vec3(.55,.35,.8)*.7*normalize(abs(cutc-rim)+.02);
  // the land, far to near
  vec3 air=heaven(vec2(q.x,.03));
  for(int i=0;i<3;i++){
    float fi=float(i),f=1.3+fi*.55;float hgt=(.055+.2*relief)*(1.-fi*.27);
    float xx=X+fi*3.7+seed*5.;float R=ridge(xx,f,fi*11.),h=hgt*(R*1.25-.18)+.012;
    if(q.y<h+1.5/res.y){
      float dep=(h-q.y)/max(hgt,.001);
      float rock=fbm(vec2(xx*15.,q.y*30.+fi*5.));float xs=xx+dep*.05+(rock-.5)*.05;
      float slope=clamp((ridge(xs,f,fi*11.)-ridge(xs+.02,f,fi*11.))*17.+.5,0.,1.);
      float lee=smoothstep(.25,.8,slope*.75+(rock-.5)*.7+.1);
      float white=max(snow,(1.-warm)*smoothstep(.55,.95,relief)*smoothstep(.75,.2,dep));float pat=white*smoothstep(.2,.5,rock+.35-dep*.18*(1.-snow));
      vec3 am=air*.55+vec3(.02,.026,.04);vec3 key=mix(vec3(.3,.36,.48)*night*.55,sc*.55,up)*(1.-.6*cover);
      vec3 ground=mix(mix(tint*.05+.018,vec3(.07,.12,.055)*(.6+.8*rock),warm),vec3(.78,.84,.93),pat);
      vec3 L=ground*(am*(.55+1.25*lee)+key*lee*1.3);L+=ground*light(q.x)*cut(q.x)*glowA*.33*(1.-dep*.35);
      L+=flash*ground*.7;
      float haze=(.5-fi*.2)+fog*.22+.2*smoothstep(.05,0.,q.y);c=mix(c,mix(L,air*(1.+.1*fog),clamp(haze,0.,.95)),clamp((h-q.y)*res.y+.5,0.,1.));
    }
  }
  // firs along the shore
  if(trees>.01){for(int i=0;i<2;i++){float fi=float(i),k=mix(46.,25.,fi);float cx=X*k+fi*9.;float idx=floor(cx);
    for(int j=-1;j<=1;j++){float n=idx+float(j);float hh=h1(n+fi*31.+seed);float g=n1(n*.21+fi*4.+seed)*.65+n1(n*.057+fi*9.+seed)*.55;if(hh*.75+g<1.42-trees*.8)continue;
      float th=(.02+.075*hh*hh+.02*h1(n+3.))*(.75+.65*fi)*(.55+.6*g);float px=cx-(n+.5+(h1(n+5.)-.5)*.95);float v=q.y/th;if(v>1.||v<0.)continue;
      float jag=n1(v*31.+n*7.)*.5+n1(v*70.+px*9.+n)*.3;float tier=fract(v*9.+n1(n+px*5.)*.35);float wd=(1.-v)*.42*(.72+.5*jag-.26*tier)+.012;
      float inT=smoothstep(wd,wd-.05,abs(px));if(inT<=0.)continue;
      vec3 tc=mix(vec3(.006,.013,.017),air*.35,.3-fi*.18);float sn=snow*smoothstep(.5,.05,tier)*smoothstep(.35,.75,n2(vec2(px*16.+n,v*26.)));
      tc=mix(tc,(air*.7+vec3(.03,.04,.06)+light(q.x)*glowA*.1),sn*.5);c=mix(c,mix(tc,air,fog*.4*(1.-fi*.5)),inT);}
  }}
  float mist=fog*(.35+.55*fbm(vec2(X*1.6+t*.02,q.y*7.-t*.01)))*smoothstep(.55,.0,q.y);c=mix(c,air*1.25+I*glowA*.2,clamp(mist*(1.-.45*snow),0.,.9));
  c+=pulse*tint*.012;
  o=vec4(sqrt(max(c,0.)),1.);
}`;
// The water, the lacquer and the keys, at full sharpness. Reads the sky above for every reflection
const FRONT = LIB + `
uniform sampler2D sky,keys; uniform float hor,shore,ledge,bed,foot,wind,snow,wet,cap,lit,dpr,cold; uniform vec3 tint; uniform vec2 N; uniform vec4 drops[6];
vec3 S(vec2 p,float l){vec3 c=textureLod(sky,vec2(clamp(p.x,.002,.998),clamp(p.y,.003,.997)),l).rgb;return c*c;}
void main(){
  float W=res.x,px=uv.x*W,y=(1.-uv.y)*res.y;vec3 c;   // y runs down the page, in CSS pixels
  if(y<hor){c=S(vec2(uv.x,1.-y/hor),0.);}
  else if(y<shore){
    float d=(y-hor)/(shore-hor);float z=1./(d*1.0+.07);
    float k=(1.-cold)*(.35+wind);vec2 wp=vec2((uv.x-.5)*W/90.*z*.5,z*3.2);
    float rp=(n2(wp*vec2(1.,3.)+vec2(t*.35,t*.8))-.5)+.5*(n2(wp*vec2(2.7,8.)-vec2(t*.5,-t*1.1))-.5);
    vec2 rip=vec2(rp*.012,rp*.09)*k*(.25+d);
    for(int i=0;i<6;i++){vec2 e=vec2((uv.x-drops[i].x)*W,(y-drops[i].y)*3.4);float r=length(e),R=drops[i].z*150.;rip+=drops[i].w*.05*sin((r-R)*.22)*exp(-abs(r-R)*.06)*(1.-cold*.6);}
    float my=d*.62;vec3 r0=S(vec2(uv.x+rip.x,my+rip.y),.6+d*(1.2+cold*2.));
    vec3 near=S(vec2(uv.x,.45),6.);c=r0*mix(.82,.6,d)+near*.02;
    float ice=cold*smoothstep(.36,.72,fbm(vec2((uv.x-.5)*W/150.*z*.42,z*1.7)+4.));
    vec3 snowc=(near*.9+S(vec2(uv.x,.2),5.)*.55)*vec3(.92,.97,1.08);c=mix(c,snowc,ice*(.42+.25*d));
    c+=S(vec2(uv.x,.06),4.)*.25*exp(-d*16.);c*=1.-.35*smoothstep(.75,1.,d);
  } else if(y<ledge){
    // black lacquer: the sky again, softened, over a brown so dark it only shows at the edge
    float d=(y-shore)/(ledge-shore);vec3 r=S(vec2(uv.x,.05+d*.55),2.4);vec3 r2=S(vec2(uv.x,.35),6.);
    c=vec3(.011,.009,.010)+r*(.36-.16*d)+r2*.02;
    c+=vec3(.5,.55,.6)*.10*smoothstep(3.,0.,y-shore)*(.4+lit);
    float felt=smoothstep(4.5,3.5,ledge-y);c=mix(c,vec3(.30,.028,.05)*(.25+.75*lit)+r2*vec3(.5,.1,.12),felt);
  } else if(y<ledge+bed){
    float ky=y-ledge,H=bed;float u=uv.x*N.x;float wi=floor(u),f=fract(u);float w=W/N.x;
    float b=floor(u+.5);float dg=mod(b,7.);bool has=(dg==1.||dg==2.||dg==4.||dg==5.||dg==6.)&&b>0.&&b<N.x;
    int wd=int(mod(wi,7.));int semi=int(wi/7.)*12+(wd<3?wd*2:wd*2-1);vec4 K=texelFetch(keys,ivec2(clamp(semi,0,63),0),0);
    vec3 amb=S(vec2(uv.x,.3),6.)*1.5+S(vec2(.5,.5),9.)*.7+vec3(.055,.052,.05);amb*=.45+.75*lit;amb=mix(amb,vec3(dot(amb,vec3(.3,.5,.2)))*vec3(1.06,1.,.93),.45);amb=amb*.72/(1.+.55*amb);
    vec3 aur=S(vec2(uv.x,.33),5.);
    // a white key: ivory with a rolled front edge that drops when it is down
    float dn=K.r,lip=H*mix(.085,.028,dn),face=H-lip;float ex=min(f,1.-f)*w;
    vec3 iv=vec3(.93,.90,.835);float sh=mix(.62,1.,smoothstep(0.,.32,ky/H));      // the lacquer's shadow over the far end
    float grain=.985+.03*n2(vec2(u*9.,ky*.05));
    vec3 wc=iv*sh*grain*amb*(1.-.26*dn*smoothstep(1.,.0,ky/H))*1.55;
    wc+=aur*.16*smoothstep(.95,.2,abs(ky/H-.72)*1.6)*smoothstep(.0,.3,ex/w);       // gloss
    wc*=mix(.42,1.,smoothstep(0.,1.6,ex));
    float side=smoothstep(w*.22,0.,f*w)*dn;wc*=1.-.5*side;                          // its neighbour's shadow, when it is down
    if(ky>face){float l=(ky-face)/lip;wc=iv*vec3(.62,.58,.52)*amb*(1.05-.7*l)*smoothstep(0.,1.6,ex);wc+=.10*amb*smoothstep(.16,.0,l);}
    c=wc;c+=K.g*tint*(.10+.62*exp(-pow((ky/H-.8)*2.6,2.)))*smoothstep(0.,.16,ex/w);
    // neighbours catch a little of it
    if(has){
      float bw=w*.31,dx=(u-b)*w,bh=H*.635;int sb=int(b/7.)*12+(dg==1.?1:dg==2.?3:dg==4.?6:dg==5.?8:10);vec4 B=texelFetch(keys,ivec2(clamp(sb,0,63),0),0);
      float down=B.r;float bl=bh+down*2.;
      float shade=smoothstep(bw+w*.17,bw-.5,abs(dx-w*.05))*smoothstep(bl+H*.05,bl-1.,ky);c*=1.-.62*shade*(1.-.45*down);
      if(abs(dx)<bw&&ky<bl){
        float e=abs(dx)/bw,tp=bl-H*mix(.075,.03,down);vec3 k0=vec3(.012,.011,.013)+amb*.022;
        float top=smoothstep(.80,.70,e)*smoothstep(tp+1.,tp-1.,ky);
        vec3 tc=k0*1.6+S(vec2(uv.x+dx*.0004,.15+.5*(1.-ky/bl)),4.2)*(.30-.15*down)*(.5+.5*lit);
        tc+=amb*.17*smoothstep(.45,.75,dx/bw)*smoothstep(.0,.2,ky/bl)*(1.-down*.6);
        vec3 fr=k0+amb*.09*smoothstep(tp,bl,ky)*step(tp,ky)*(1.-smoothstep(bl-3.,bl,ky));
        c=mix(fr,tc,top);c+=B.g*tint*(.14+.5*exp(-pow((ky/bl-.78)*3.,2.)))*(.35+.65*top);
      }
    }
    c*=mix(.35,1.,smoothstep(0.,H*.05,ky));
  } else {
    float d=(y-ledge-bed)/max(1.,res.y-ledge-bed);vec3 r=S(vec2(uv.x,.25),6.);
    c=vec3(.010,.009,.011)+r*.075*(1.-d)+vec3(.5,.52,.56)*.16*(.3+lit)*smoothstep(2.2,.4,abs(y-ledge-bed-2.));
  }
  // snow lying along the top of the piano
  float sx=px*.02;float top=shore-cap*(5.+9.*n1(sx*.9)+4.*n1(sx*3.1+4.));
  if(cap>.02&&y>top&&y<shore+cap*(1.+3.*n1(px*.045+9.))){float v=(y-top)/(shore-top+1.);vec3 r=S(vec2(uv.x,.3),6.)*1.7+S(vec2(uv.x,.33),4.)*.5+.045;c=mix(c,vec3(.86,.92,1.)*r*mix(1.2,.62,v),smoothstep(0.,1.5,y-top));}
  c+=(h2(uv*res*dpr+fract(t))-.5)/255.*1.6;
  c=c/(1.+.22*c);o=vec4(sqrt(max(c,0.)),1.);
}`;
function prog(fs) {
  const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); }
  gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const a = gl.getActiveUniform(p, i), n = a.name.replace('[0]', ''); u[n] = [gl.getUniformLocation(p, a.name), a.type]; }
  return { p, set(o) { for (const k in o) { const q = u[k]; if (!q) continue; const v = o[k]; if (typeof v === 'number') (q[1] === gl.SAMPLER_2D ? gl.uniform1i(q[0], v) : gl.uniform1f(q[0], v)); else if (q[1] === gl.FLOAT_VEC2) gl.uniform2fv(q[0], v); else if (q[1] === gl.FLOAT_VEC3) gl.uniform3fv(q[0], v); else gl.uniform4fv(q[0], v); } } };
}
let A, B, tex, fbo, keyTex, sw = 0, sh = 0, scale = +new URLSearchParams(location.search).get('soft') || 1, W = 0, H = 0, D = 1, L = null, lost = false;
function build() {
  A = prog(SKY); B = prog(FRONT);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  tex = gl.createTexture(); fbo = gl.createFramebuffer(); keyTex = gl.createTexture(); sw = 0;
  gl.bindTexture(gl.TEXTURE_2D, keyTex); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
}
try { build(); } catch (e) { console.error('scene', e); return { ok: false }; }
cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; }); cv.addEventListener('webglcontextrestored', () => { build(); fit(); lost = false; });
function fit() {
  if (!L) return; const w = Math.max(64, Math.round(W * Math.min(D, 1.5) * scale)), h = Math.max(64, Math.round(L.hor * Math.min(D, 1.5) * scale)); if (w === sw && h === sh) return; sw = w; sh = h;
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
}
let slow = 0, lastT = 0; const keyBytes = new Uint8Array(256);
return { ok: true,
  size(w, h, d, layout) { W = w; H = h; D = Math.min(d, 2); L = layout; cv.width = Math.round(w * D); cv.height = Math.round(h * D); fit(); },
  draw(s, down, heat) {
    if (lost || !L) return;
    const gap = s.t - lastT; lastT = s.t; slow = gap > 0.04 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 45 && scale > 0.6) { scale *= 0.78; slow = 0; fit(); }   // a slower computer gets a softer sky, not a stutter
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, sw, sh); gl.useProgram(A.p); A.set({ ...s, res: [sw, sh], asp: W / L.hor }); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.generateMipmap(gl.TEXTURE_2D);
    for (let i = 0; i < 64; i++) { keyBytes[i * 4] = 255 * Math.min(1, down[i] || 0); keyBytes[i * 4 + 1] = 255 * Math.min(1, heat[i] || 0); }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, keyTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 64, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, keyBytes);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height); gl.useProgram(B.p);
    B.set({ ...s, ...L, res: [W, H], dpr: D, sky: 0, keys: 1 }); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.activeTexture(gl.TEXTURE0);
  } };
})();
