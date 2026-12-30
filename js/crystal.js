/* Opening animation: a bismuth hopper crystal grown box by box (WebGL2).
   The colours are not painted on. They are computed from thin-film
   interference in a bismuth oxide layer on bismuth metal, for a layer that
   thickens from 0 to about 60 nm while you watch. */
{
const VS = `#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
layout(location=2) in vec3 iC;   layout(location=3) in vec3 iS;
layout(location=4) in vec4 iG;   /* birth, duration, growth axis, face normal axis */
layout(location=5) in vec4 iM;   /* oxide, shade, outward travel, 1 for the solid core */
layout(location=6) in vec2 iH;   /* start and span of the parent crystal */
uniform mat4 uVP; uniform mat3 uR; uniform float uT;
out vec3 vN; out vec3 vW; out vec3 vL; out vec2 vM; out vec3 vS; out vec3 vO; flat out float vB;
void main(){
  float g = clamp((uT - iG.x) / iG.y, 0., 1.); g = g*g*(3.-2.*g);
  float K = clamp((uT - iH.x) / iH.y, 0., 1.); K = 1. - pow(1.-K, 1.6);
  vec3 s = iS; vec3 c = iC;
  if(iM.w > .5){ s = max(s*K, vec3(.002)); g = 1.; }
  else {
    int ax = int(abs(iG.z)) - 1; float dir = sign(iG.z); float full = s[ax];
    s[ax] = full * g; c[ax] -= dir * (full - s[ax]);
    int nx = int(abs(iG.w)) - 1; c[nx] -= sign(iG.w) * iM.z * (1.-K);
  }
  vec3 p = c + aPos * s * step(.001, g) * step(iH.x, uT + .001);
  vN = uR * aNor; vec3 w = uR * p; vW = w; vL = aPos; vM = iM.xy; vS = s; vO = p; vB = iG.x + iG.y*.6 + iM.w*50.;
  gl_Position = uVP * vec4(w, 1.);
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vN; in vec3 vW; in vec3 vL; in vec2 vM; in vec3 vS; in vec3 vO; flat in float vB;
uniform sampler2D uFilm; uniform vec3 uEye; uniform float uOx; uniform float uDark; uniform float uT;
out vec4 o;
float box(vec2 p, vec2 c, vec2 h, float s){ vec2 d = abs(p-c)-h; return smoothstep(s, -s, max(d.x,d.y)); }
vec3 env(vec3 r){
  /* a small photo studio: dim room, one large window, two strip lights */
  float up = r.y*.5+.5;
  vec3 c = mix(vec3(.10,.09,.11), vec3(.70,.72,.78), smoothstep(.15,.95,up));
  c += vec3(1.05,1.02,.98) * box(r.xy/(abs(r.z)+.35), vec2(-.75,.95), vec2(.6,.5), .3) * step(0.,r.z);
  c += vec3(.62,.66,.74) * box(vec2(r.z,r.y), vec2(.15,.25), vec2(.2,.75), .2) * step(0.,r.x);
  c += vec3(.45,.42,.40) * box(vec2(r.x,r.z), vec2(.3,.2), vec2(.7,.14), .25) * step(0.,r.y);
  return c;
}
void main(){
  vec3 n = normalize(vN), v = normalize(uEye - vW), r = reflect(-v, n);
  float ct = clamp(dot(n,v), 0.05, 1.);
  /* oxide thickness: varies from terrace to terrace and along each edge */
  float along = dot(vO, vec3(.30,.42,-.26));
  float d = uOx * clamp(vM.x + .22*along + .035*sin(vO.x*5.+vO.y*7.+vO.z*4.), .0, 1.);
  vec3 film = texture(uFilm, vec2(d, ct)).rgb; film *= film;
  float ao = vM.y;
  vec3 e = (1. - abs(vL)) * vS;                    /* distance from the edges of the block */
  float m1 = min(max(e.x,e.y), min(max(e.y,e.z), max(e.x,e.z)));
  float bev = smoothstep(.014, .003, m1);
  vec3 key = normalize(vec3(-.45,.8,.55));
  float dif = max(dot(n,key),0.);
  vec3 col = film * (env(r)*1.12 + .55*dif + .16);
  col *= ao;
  col += (film*.75+.12) * bev * (.22 + .5*dif) * ao;
  col += pow(max(dot(r,key),0.), 60.) * .5 * ao;
  float hot = (1.-smoothstep(.0,.5, uT - vB)) * step(vB, uT);   /* new blocks are still warm from the melt */
  col = mix(col, vec3(1.,.70,.50)*(.55+.6*dif), hot*.6);
  col = mix(col, col*1.08, uDark);
  o = vec4(pow(clamp(col,0.,1.), vec3(1./2.2)), 1.);
}`;

/* ---------- thin film colours ---------- */
/* air / Bi2O3 / Bi, normal optics with complex Fresnel coefficients */
function filmTable(W, H){
  const lam = []; for (let l = 390; l <= 700; l += 10) lam.push(l);
  const g = (x,m,a,b) => { const t = (x-m)/(x<m?a:b); return Math.exp(-.5*t*t); };
  const cmf = lam.map(l => [
    1.056*g(l,599.8,37.9,31)+.362*g(l,442,16,26.7)-.065*g(l,501.1,20.4,26.2),
    .821*g(l,568.8,46.9,40.5)+.286*g(l,530.9,16.3,31.1),
    1.217*g(l,437,11.8,36)+.681*g(l,459,26,13.8)]);
  const white = [0,1,2].map(i => cmf.reduce((s,c) => s+c[i], 0));
  const cM=(a,b)=>[a[0]*b[0]-a[1]*b[1], a[0]*b[1]+a[1]*b[0]], cA=(a,b)=>[a[0]+b[0],a[1]+b[1]],
        cS=(a,b)=>[a[0]-b[0],a[1]-b[1]], cD=(a,b)=>{const q=b[0]*b[0]+b[1]*b[1];return[(a[0]*b[0]+a[1]*b[1])/q,(a[1]*b[0]-a[0]*b[1])/q]},
        cR=a=>{const m=Math.hypot(a[0],a[1]);return[Math.sqrt((m+a[0])/2),Math.sign(a[1]||1)*Math.sqrt((m-a[0])/2)]};
  const out = new Uint8Array(W*H*4), D65=[.9505,1,1.089];
  for (let y=0;y<H;y++){ const c0=Math.max(.06,(y+.5)/H), s2=1-c0*c0;
    for (let x=0;x<W;x++){ const d=(x/(W-1))*68; const X=[0,0,0];
      lam.forEach((l,i)=>{
        const n1=2.42+.052e6/(l*l)*1.0, N1=[n1,0];
        const N2=[1.45+(l-400)*.0042, 2.75+(l-400)*.0052];   /* bismuth, rising n and k toward red */
        const c1=[Math.sqrt(1-s2/(n1*n1)),0];
        const t=cD([s2,0],cM(N2,N2)); const c2=cR([1-t[0],-t[1]]);
        const b=2*Math.PI*n1*d*c1[0]/l, ph=[Math.cos(2*b),Math.sin(2*b)];
        let R=0;
        for(const pol of [0,1]){
          const f=(Na,ca,Nb,cb)=>pol?cD(cS(cM(Nb,ca),cM(Na,cb)),cA(cM(Nb,ca),cM(Na,cb))):cD(cS(cM(Na,ca),cM(Nb,cb)),cA(cM(Na,ca),cM(Nb,cb)));
          const r01=f([1,0],[c0,0],N1,c1), r12=f(N1,c1,N2,c2), e=cM(r12,ph);
          const r=cD(cA(r01,e),cA([1,0],cM(r01,e))); R+=.5*(r[0]*r[0]+r[1]*r[1]);
        }
        for(let k=0;k<3;k++) X[k]+=R*cmf[i][k];
      });
      const xyz=X.map((v,k)=>v/white[k]*D65[k]);
      let rgb=[3.2406*xyz[0]-1.5372*xyz[1]-.4986*xyz[2], -.9689*xyz[0]+1.8758*xyz[1]+.0415*xyz[2], .0557*xyz[0]-.204*xyz[1]+1.057*xyz[2]];
      const L=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]; rgb=rgb.map(v=>L+(v-L)*1.5);
      const o=(y*W+x)*4; for(let k=0;k<3;k++) out[o+k]=Math.round(255*Math.sqrt(Math.min(1,Math.max(0,rgb[k])))); out[o+3]=255;
    } }
  return out;
}

/* ---------- geometry of a hopper crystal ---------- */
function rng(seed){ return () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; }; }
function hopper(out, rand, C, D, K, start, span, ox, ratio){
  /* A square staircase on each of the six faces. Every ring is a spiral of four
     bars; the rings are laid from the centre outwards, and the edges stay ahead
     of the faces, which is why the faces end up hollow. */
  const step=1/K, rise=step*(ratio||.42), inv=f=>1-Math.pow(1-Math.min(1,f),1/1.6);
  const faces=[[0,1,2,1],[0,1,2,-1],[1,2,0,1],[1,2,0,-1],[2,0,1,1],[2,0,1,-1]];
  faces.forEach(([u,v,w,sg],fi)=>{
    const ou=(rand()-.5)*step*1.3, ov=(rand()-.5)*step*1.3, turn=Math.floor(rand()*4), fo=(rand()-.5)*.14;
    for(let k=0;k<K;k++){
      const a=step*(k+1), f=(k+1)/K, t0=start+span*inv(k/K), t1=start+span*inv((k+1)/K), dt=(t1-t0)*.5;
      const sh=1-f, ju=ou*sh*(K>5?1:.4), jv=ov*sh*(K>5?1:.4);
      for(let q=0;q<4;q++){
        const b=(q+turn)%4, c=[0,0,0], s=[0,0,0], alongU=b%2===0, side=b<2?1:-1, half=step*.5;
        const z=1-(K-1-k)*rise+(q-1.5)*rise*.25+(rand()-.5)*rise*.16-(k===K-1?0:rise*.1), depth=(k===K-1?step*.95:rise*2.2);
        s[w]=depth*.5; c[w]=sg*(z-depth*.5);
        if(alongU){ s[u]=a; s[v]=half; c[u]=ju; c[v]=jv+side*(a-half); }
        else      { s[v]=Math.max(a-2*half,.002); s[u]=half; c[v]=jv; c[u]=ju-side*(a-half); }
        const ax=(alongU?u:v)+1, dir=(b===0||b===3)?-1:1;
        out.push(C[0]+c[0]*D[0],C[1]+c[1]*D[1],C[2]+c[2]*D[2], s[0]*D[0],s[1]*D[1],s[2]*D[2],
          t0+dt*q*.5, dt, dir*ax, sg*(w+1),
          ox[0]+(ox[1]-ox[0])*(1-f)+fo+.05*(q-1.5)+(rand()-.5)*.09, .50+.50*Math.pow(f,1.1), (1-rise/step)*D[w], 0, start, span);
      }
    }
  });
  const q=1-(K-1)*rise-rise*.4;
  out.push(C[0],C[1],C[2],q*D[0],q*D[1],q*D[2],start,span,1,1,ox[1],.45,0,1,start,span);
}
function build(){
  const r=rng(29), o=[], H=(c,d,k,t,s,x,q)=>hopper(o,r,c,typeof d==='number'?[d,d,d]:d,k,t,s,x,q);
  H([0,0,0],[1.08,1.0,1.08],9, 0,4.8,[.34,.88],.40);
  H([1.20,-.62,.62],[.60,.52,.60],7, 2.2,3.2,[.62,.95],.42);
  H([-1.06,-.70,.74],[.52,.46,.52],6, 2.7,3.0,[.80,.36],.42);
  H([.52,1.06,-.52],[.56,.50,.56],7, 2.5,3.2,[.50,.98],.42);
  H([-.80,1.06,-.10],[.36,.40,.36],5, 3.5,2.5,[.88,.50],.42);
  H([.98,.98,.30],[.27,.30,.27],5, 4.2,2.1,[.32,.70],.42);
  H([.30,-.96,1.02],[.40,.34,.40],6, 3.3,2.7,[.44,.84],.42);
  H([-.30,-1.02,-.70],[.60,.46,.56],6, 3.0,2.7,[.60,.90],.42);
  H([1.10,.30,-.94],[.42,.46,.42],6, 3.2,2.7,[.40,.86],.42);
  H([-1.12,.20,-.86],[.44,.52,.40],6, 3.4,2.6,[.74,.42],.42);
  H([1.74,-.30,1.02],[.24,.26,.24],5, 4.8,1.9,[.46,.86],.42);
  H([-1.50,-.42,1.12],[.22,.24,.22],4, 5.0,1.8,[.36,.76],.42);
  H([1.62,-1.02,.40],[.28,.24,.28],5, 4.6,1.9,[.84,.50],.42);
  H([.62,1.60,-.40],[.24,.22,.24],4, 5.0,1.8,[.70,.40],.42);
  return new Float32Array(o);
}

function start(cv){
  const gl=cv.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:false,powerPreference:'low-power'});
  if(!gl) return false;
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(x));return x;};
  const pr=gl.createProgram(); gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS)); gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS)); gl.linkProgram(pr);
  if(!gl.getProgramParameter(pr,gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  gl.useProgram(pr);
  const U=n=>gl.getUniformLocation(pr,n), u={VP:U('uVP'),R:U('uR'),T:U('uT'),E:U('uEye'),O:U('uOx'),D:U('uDark'),F:U('uFilm')};
  const V=[]; for(const [n,a,b] of [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){
    const P=(i,j)=>[0,1,2].map(k=>n[k]+a[k]*i+b[k]*j); for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]) V.push(...P(i,j),...n); }
  gl.bindVertexArray(gl.createVertexArray());
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,3,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,3,gl.FLOAT,false,24,12);
  const inst=build(), ST=16; const count=inst.length/ST;
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER,inst,gl.STATIC_DRAW);
  [[2,3,0],[3,3,12],[4,4,24],[5,4,40],[6,2,56]].forEach(([l,n,off])=>{gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,n,gl.FLOAT,false,ST*4,off);gl.vertexAttribDivisor(l,1);});
  const W=128,H=16; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,filmTable(W,H));
  for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D,k,v);
  gl.uniform1i(u.F,0); gl.enable(gl.DEPTH_TEST);

  const END=7.2; let paused=!W2W.motion, t=paused?END:.5, yaw=.72, pitch=.50, vy=0, vp=0, drag=null, seen=true, raf=0, last=0, first=true, once=false, melt=false;
  const again=document.getElementById('crystal-again');
  function size(){ const d=Math.min(devicePixelRatio||1, innerWidth<700?1.75:2), w=Math.round(cv.clientWidth*d), h=Math.round(cv.clientHeight*d); if(w&&h&&(cv.width!==w||cv.height!==h)){cv.width=w;cv.height=h;} }
  function draw(){
    size(); const w=cv.width,h=cv.height; if(!w||!h) return;
    gl.viewport(0,0,w,h); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const grow=Math.min(1,t/END), z=7.4-.5*grow, asp=w/h, f=2.75*Math.min(1,asp*1.02), n=.5, fr=30;
    const P=[f/asp,0,0,0, 0,f,0,0, 0,0,(fr+n)/(n-fr),-1, 0,0,2*fr*n/(n-fr),0];
    const T=[1,0,0,0, 0,1,0,0, 0,0,1,0, -.12,.02,-z,1]; const M=new Float32Array(16);
    for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=P[k*4+r]*T[c*4+k];M[c*4+r]=s;}
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    gl.uniformMatrix4fv(u.VP,false,M);
    gl.uniformMatrix3fv(u.R,false,[cy,sy*sp,-sy*cp, 0,cp,sp, sy,-cy*sp,cy*cp]);
    gl.uniform1f(u.T,t); gl.uniform3f(u.E,.12,-.02,z);
    const ox=Math.max(0,Math.min(1,(t-1.6)/(END-1.6))); gl.uniform1f(u.O,ox*ox*(3-2*ox));
    gl.uniform1f(u.D,W2W.isDark()?1:0);
    gl.drawArraysInstanced(gl.TRIANGLES,0,36,count);
    if(first){first=false;fig.classList.add('live');}
  }
  function loop(now){ raf=0; const gap=Math.min(.25,(now-last)/1000||.016), dt=Math.min(.05,gap); last=now;
    if(melt){ t=Math.max(0,t-gap*END/.9); if(t<=0) melt=false; } else if((!paused||once)&&t<END){ t=Math.min(END,t+dt); if(t>=END) once=false; } if(!paused&&!drag) yaw+=dt*.16;
    if(!drag){ yaw+=vy; pitch+=vp; vy*=.94; vp*=.94; pitch+=(.50-pitch)*.012; }
    pitch=Math.max(-.5,Math.min(1.25,pitch)); draw(); want(); }
  function want(){ const moving=!paused||once||drag||Math.abs(vy)+Math.abs(vp)>.0004; if(seen&&!document.hidden&&moving&&!raf) raf=requestAnimationFrame(loop); }
  cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY};cv.setPointerCapture(e.pointerId);last=performance.now();want();});
  cv.addEventListener('pointermove',e=>{if(!drag)return;vy=(e.clientX-drag.x)*.007;vp=e.pointerType==='touch'?0:(e.clientY-drag.y)*.005;yaw+=vy;pitch+=vp;drag={x:e.clientX,y:e.clientY};});
  const up=()=>{drag=null;want();}; cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',up);
  cv.addEventListener('keydown',e=>{const k={ArrowLeft:[-.18,0],ArrowRight:[.18,0],ArrowUp:[0,-.14],ArrowDown:[0,.14]}[e.key];if(!k)return;e.preventDefault();yaw+=k[0];pitch=Math.max(-.5,Math.min(1.25,pitch+k[1]));draw();});
  if(again) again.onclick=()=>{melt=true;once=true;last=performance.now();want();};
  W2W.onchange(()=>{paused=!W2W.motion;last=performance.now();draw();want();});
  new IntersectionObserver(es=>{seen=es[0].isIntersecting;last=performance.now();want();}).observe(cv);
  document.addEventListener('visibilitychange',()=>{last=performance.now();want();});
  new ResizeObserver(()=>{size();draw();}).observe(cv);
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();still();});
  draw(); want();
  window.__crystal={set:(a,b,c)=>{t=a;if(b!=null)yaw=b;if(c!=null)pitch=c;paused=true;draw();},get:()=>({t,yaw,pitch,paused})};
  return true;
}
const cv=document.getElementById('crystal');
const fig=cv&&cv.closest('.crystal'), still=()=>{ fig.classList.add('still'); fig.classList.remove('live'); cv.tabIndex=-1; cv.setAttribute('aria-label','A bismuth crystal with stepped square faces, coloured gold, violet and blue by its thin oxide layer.'); };
if(cv){ try{ if(!start(cv)) still(); }catch(e){ still(); console.warn('Crystal view unavailable:', e.message); } }
}
