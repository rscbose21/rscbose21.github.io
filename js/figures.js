/* Figures for the device section and the research page. */
const FIG = {};

/* A film generator: ten pairs of legs in series on a plastic sheet that bends.
   opt.dT() gives the temperature difference that sets the colours and the drift speed. */
FIG.film = (cv, opt = {}) => {
  const pairs = 10, N = pairs*2, dots = Array.from({length:N*3}, (_,i) => ({ leg:i%N, ph:((i*.618)%1), w:(((i*7)%5)-2)*.13 }));
  let run = 0;
  return (ctx,W,H,t,dt,C,still) => {
    const dT = opt.dT ? opt.dT() : 25, k = dT/25; run += dt*(.05+.42*k)*(k>0?1:0);
    const L=100, D=34, kap=(still ? .5 : .5+.5*Math.sin(t*.55-.6))*.021+.0006, yaw=-.24, tilt=.86, s=Math.min(W/118, H/68), cx=W/2, cy=H*.5;
    const P=(u,v,lift=0)=>{ const a=(u-.5)*L*kap; let x=Math.sin(a)/kap, z=(Math.cos(a)-1)/kap*-1, nx=-Math.sin(a), nz=Math.cos(a); x+=nx*lift; z+=nz*lift; z-= (1-Math.cos(.5*L*kap))/kap*.5; z=-z; const y=(v-.5)*D;
      const X=x*Math.cos(yaw)+y*Math.sin(yaw), Y=-x*Math.sin(yaw)+y*Math.cos(yaw); return [cx+X*s, cy+(Y*Math.sin(tilt)-z*Math.cos(tilt))*s]; };
    const strip=(u0,u1,v0,v1,fill,lift=0,n=4)=>{ ctx.beginPath(); for (let i=0;i<=n;i++) ctx.lineTo(...P(lerp(u0,u1,i/n),v0,lift)); for (let i=n;i>=0;i--) ctx.lineTo(...P(lerp(u0,u1,i/n),v1,lift)); ctx.closePath(); ctx.fillStyle=fill; ctx.fill(); };
    ctx.lineJoin='round';
    strip(-.035,1.035,-.10,1.10,opt.sheet||(W2W.isDark()?'#2b3a38':'#e6efec'),0,40); ctx.strokeStyle=opt.edge||C.line; ctx.lineWidth=1.2; ctx.stroke();
    const warm=.12+.88*k, hot=mix(opt.off||'#8f9a96',C.hot,warm), cold=mix(opt.off||'#8f9a96',C.cold,warm);
    strip(-.035,1.035,-.10,-.005,hot,0,40); strip(-.035,1.035,1.005,1.10,cold,0,40);
    const g=1/N, w=g*.72;
    for (let i=0;i<N;i++){ const u=(i+.5)*g; strip(u-w/2,u+w/2,.04,.96,i%2?C.p:C.n,0,3); }
    for (let i=0;i<N-1;i++){ const u=(i+.5)*g, top=i%2===0; strip(u-w/2,u+g+w/2,top?.02:.90,top?.10:.98,C.metal,0,4); }
    strip(g*.5-w/2,g*.5+w/2,.90,1.02,C.metal); strip(1-g*.5-w/2,1-g*.5+w/2,.90,1.02,C.metal);
    if (k>0) dots.forEach(d=>{ const f=(run+d.ph)%1, [x,y]=P((d.leg+.5)*g+d.w*w,lerp(.12,.88,f)); ctx.globalAlpha=Math.min(1,f*8,(1-f)*8); carrier(ctx,x,y,Math.max(2.6,s*1.02),d.leg%2?1:-1,C); });
    ctx.globalAlpha=1; const fs=clamp(s*3.4,12,16); ctx.font=FONT(fs,600); ctx.textBaseline='middle'; ctx.fillStyle=opt.text||C.ink;
    ctx.textAlign='center'; let q=P(.5,-.10); ctx.fillText('Hot edge',q[0],q[1]-fs*1.1); q=P(.5,1.10); ctx.fillText('Cold edge',q[0],q[1]+fs*1.2);
  };
};

/* Alloys: heat waves scatter at point defects, charge carriers go past them. */
FIG.alloy = () => {
  const r=seeded(3), nx=26, ny=9, A=[]; for (let i=0;i<nx;i++) for (let j=0;j<ny;j++) A.push({i,j,ph:r()*6.28,def:i>10&&i<17&&r()<.34});
  const car=Array.from({length:7},(_,i)=>({ y:1+((i*3)%7)+.5, ph:i/7 }));
  return (ctx,W,H,t,dt,C,still)=>{
    const s=Math.min(W/(nx+1),H/(ny+3)), ox=(W-(nx-1)*s)/2, oy=(H-(ny-1)*s)/2+s*.35;
    for (const a of A){ const past=clamp((a.i-10)/7), amp=lerp(.30,.055,past), x=a.i;
      const w=Math.sin(x*.85-t*4.2)*.65+Math.sin(x*.42-t*2.6+1)*.35, noise=Math.sin(t*6+a.ph)*.22*past;
      const d=(still?Math.sin(x*.85)*amp:(w*amp+noise*.3)), k=clamp(Math.abs(d)/.26);
      ctx.beginPath(); ctx.arc(ox+a.i*s, oy+(a.j+d)*s, s*(a.def?.36:.25),0,7); ctx.fillStyle=a.def?C.bi:mix(C.te,C.hot,k*.9); ctx.fill(); if(a.def){ctx.strokeStyle=C.ink;ctx.lineWidth=1.4;ctx.stroke();} }
    car.forEach(c=>{ const f=((still?.35:t*.13)+c.ph)%1; ctx.globalAlpha=Math.min(1,f*12,(1-f)*12); carrier(ctx, ox-s*.5+f*nx*s, oy+c.y*s, Math.max(4,s*.27), -1, C); }); ctx.globalAlpha=1;
    const fs=clamp(W/34,12,15); ctx.font=FONT(fs,550); ctx.fillStyle=C.ink; ctx.textBaseline='middle'; const y=oy-s*1.25;
    ctx.textAlign='left'; ctx.fillText('heat wave in',ox-s*.25,y); ctx.textAlign='center'; ctx.fillText('defects',ox+13.5*s,y); ctx.textAlign='right'; ctx.fillText('little gets through',ox+(nx-.75)*s,y);
  };
};

/* Extraction: settle, shake, settle. Drops of the extracting liquid carry metal up. */
FIG.extract = () => {
  const r=seeded(11), M=Array.from({length:64},()=>({x:r(),y:r(),ph:r()*6.28,k:r()<.45,d:r(),stay:r()<.08})), I=Array.from({length:46},()=>({x:r(),y:r(),ph:r()*6.28})), D=Array.from({length:44},()=>({x:r(),y:r(),r:.4+r()*.9,d:r()}));
  return (ctx,W,H,t,dt,C,still)=>{
    const u=Math.min(W/100,H/70), w=74, h=56, X=x=>W/2+(x-w/2)*u, Y=y=>H/2+(y-h/2)*u, mid=26, c=still?11:t%15;
    const shake=ease((c-1.6)/.9)*(1-ease((c-4.8)/4.2)), up=ease((c-2.2)/6), out=c>13.4?1-ease((c-13.4)/1.4):c<.6?ease(c/.6):1, sway=still?0:Math.sin(t*9)*shake*1.5;
    ctx.save(); ctx.translate(sway*u,0); rr(ctx,X(0),Y(-6),w*u,(h+6)*u,5*u); ctx.save(); ctx.clip();
    ctx.fillStyle=mix(C.org,C.aq,shake*.45); ctx.fillRect(X(0),Y(0),w*u,(mid+1)*u);
    ctx.fillStyle=mix(C.aq,C.org,shake*.35); ctx.beginPath(); ctx.moveTo(X(0),Y(h)); for(let x=0;x<=w;x+=2) ctx.lineTo(X(x),Y(mid+Math.sin(x*.2+t*3)*(.4+shake*3.4))); ctx.lineTo(X(w),Y(h)); ctx.fill();
    D.forEach(d=>{ const a=clamp(shake*1.5-d.d*.4); if(a<=0) return; const y=lerp(mid+3+d.y*24, mid-2, 1-clamp(a*1.2)); ctx.globalAlpha=a; ctx.beginPath(); ctx.arc(X(3+d.x*68+Math.sin(t*2+d.x*30)*1.5),Y(y+Math.sin(t*3+d.y*20)*2*shake),d.r*2.6*u,0,7); ctx.fillStyle=C.org; ctx.fill(); ctx.lineWidth=1; ctx.strokeStyle=C.line; ctx.stroke(); }); ctx.globalAlpha=1;
    const j=(p,a)=>still?0:Math.sin(t*(1+a)+p)*(1+shake*3);
    I.forEach(m=>{ ctx.beginPath(); ctx.arc(X(3+m.x*68+j(m.ph,.2)),Y(mid+3+m.y*24+j(m.ph*2,.4)),1.05*u,0,7); ctx.fillStyle=C.other; ctx.fill(); });
    M.forEach(m=>{ const f=m.stay?0:ease((up-m.d*.45)/.5), y=lerp(mid+3+m.y*24, 2.5+m.y*20, f); ctx.globalAlpha=out; ctx.beginPath(); ctx.arc(X(3+m.x*68+j(m.ph,.3)),Y(y+j(m.ph*1.6,.1)),1.5*u,0,7); ctx.fillStyle=m.k?C.bi:C.te; ctx.fill(); ctx.lineWidth=1; ctx.strokeStyle='rgba(22,18,10,.7)'; ctx.stroke(); }); ctx.globalAlpha=1; ctx.restore();
    ctx.strokeStyle=C.ink; ctx.lineWidth=Math.max(1.6,u*.5); ctx.beginPath(); ctx.moveTo(X(0),Y(-7)); ctx.lineTo(X(0),Y(h-5)); ctx.arcTo(X(0),Y(h),X(5),Y(h),5*u); ctx.lineTo(X(w-5),Y(h)); ctx.arcTo(X(w),Y(h),X(w),Y(h-5),5*u); ctx.lineTo(X(w),Y(-7)); ctx.stroke(); ctx.restore();
  };
};

/* Raman: heating moves the peaks to lower wavenumber and broadens them. */
FIG.raman = () => (ctx,W,H,t,dt,C,still)=>{
  const fs=clamp(W/36,12,15), l=fs*2.6, b=fs*3.9, tp=fs*1.4, rt=fs*.9, w=W-l-rt, h=H-tp-b, x=v=>l+(v-40)/(160-40)*w, T=still?.85:.5-.5*Math.cos(t*.8);
  const pk=[[62,3.2,.92],[102,4.2,1],[134,4.6,.62]], I=(v,T)=>.07+pk.reduce((s,[c,g,a])=>{const cc=c-T*c*.045,gg=g*(1+.55*T);return s+a*(1-.28*T)*gg*gg/((v-cc)**2+gg*gg);},0), y=v=>tp+h-v/1.22*h*.97;
  const curve=T=>{ctx.beginPath();for(let v=40;v<=160;v+=.5)ctx.lineTo(x(v),y(I(v,T)));};
  ctx.save(); ctx.beginPath(); ctx.rect(l,tp,w,h); ctx.clip();
  curve(0); ctx.setLineDash([5,4]); ctx.lineWidth=1.6; ctx.strokeStyle=C.cold; ctx.stroke(); ctx.setLineDash([]);
  curve(T); const col=mix(C.cold,C.hot,T); ctx.lineWidth=2.6; ctx.strokeStyle=col; ctx.lineJoin='round'; ctx.stroke(); ctx.lineTo(x(160),y(0)); ctx.lineTo(x(40),y(0)); ctx.globalAlpha=.13; ctx.fillStyle=col; ctx.fill(); ctx.globalAlpha=1; ctx.restore();
  ctx.strokeStyle=C.ink; ctx.fillStyle=C.ink; ctx.lineWidth=1.4; ctx.strokeRect(l,tp,w,h); ctx.font=FONT(fs,500); ctx.textAlign='center'; ctx.textBaseline='top';
  for(let v=40;v<=160;v+=20){ctx.beginPath();ctx.moveTo(x(v),tp+h);ctx.lineTo(x(v),tp+h-7);ctx.moveTo(x(v),tp);ctx.lineTo(x(v),tp+7);ctx.stroke();ctx.fillText(v,x(v),tp+h+6);}
  ctx.fillText('Raman shift (cm⁻¹)',l+w/2,tp+h+8+fs*1.35); ctx.save(); ctx.translate(fs*.55,tp+h/2); ctx.rotate(-Math.PI/2); ctx.fillText('Intensity',0,0); ctx.restore();
  ctx.textAlign='right'; ctx.font=FONT(fs,600); ctx.fillStyle=C.cold; ctx.fillText('cool (dashed)',l+w-10,tp+10); ctx.fillStyle=C.hot; ctx.fillText('heated by the laser',l+w-10,tp+12+fs*1.3);
};

/* Data: results from one paper are never split between training and testing. */
FIG.data = () => {
  const r=seeded(23), G=Array.from({length:18},(_,g)=>{ const test=g%5===2, n=4+Math.floor(r()*7); return { test, n, x:r(), y:r(), pts:Array.from({length:n},()=>[r()*6.28,Math.sqrt(r())]) }; });
  let a=0,b=0; G.forEach(g=>{ if(g.test){ g.i=b++; } else g.i=a++; });
  return (ctx,W,H,t,dt,C,still)=>{
    const c=still?7:t%13.6, u=Math.min(W/100,H/62), X=x=>W/2+(x-50)*u, Y=y=>H/2+(y-31)*u, fs=clamp(W/36,12,15);
    const f0=c<9?ease((c-1.3)/3.4):1-ease((c-9.6)/3.6);
    ctx.globalAlpha=clamp(f0*1.4-.3); ctx.lineWidth=1.4; ctx.strokeStyle=C.ink; ctx.setLineDash([]); rr(ctx,X(4),Y(4),60*u,48*u,1.4*u); ctx.stroke(); rr(ctx,X(70),Y(4),26*u,48*u,1.4*u); ctx.stroke();
    ctx.font=FONT(fs,600); ctx.fillStyle=C.ink; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('Used to train',X(34),Y(57)); ctx.fillText('Kept for the test',X(83),Y(57)); ctx.globalAlpha=1;
    G.forEach((g,k)=>{ const tx=g.test?77+(g.i%2)*12:12+(g.i%5)*11, ty=g.test?14+Math.floor(g.i/2)*16+ (g.i%2)*4:13+Math.floor(g.i/5)*15, f=ease((f0-(k%6)*.05)/.7), x=lerp(8+g.x*84,tx,f), y=lerp(8+g.y*42,ty,f)+(still?0:Math.sin(t*1.2+k)*.5), R=2+Math.sqrt(g.n)*1.05;
      ctx.beginPath(); ctx.arc(X(x),Y(y),R*u,0,7); ctx.fillStyle=g.test?C.bi:C.te; ctx.globalAlpha=.2; ctx.fill(); ctx.globalAlpha=1; ctx.lineWidth=1.2; ctx.strokeStyle=C.soft; ctx.stroke();
      g.pts.forEach(([an,q])=>{ ctx.beginPath(); ctx.arc(X(x+Math.cos(an)*q*(R-1.3)),Y(y+Math.sin(an)*q*(R-1.3)),Math.max(1.8,.72*u),0,7); ctx.fillStyle=g.test?C.bi:C.te; ctx.fill(); ctx.lineWidth=.8; ctx.strokeStyle=C.ink; ctx.stroke(); }); });
  };
};

document.querySelectorAll('canvas[data-fig]').forEach(cv => { const f = FIG[cv.dataset.fig]; if (f) cv._m = W2W.mount(cv, f(cv), { t0: 1 }); });

/* Device section: the slider scales the one measured point of the published device. */
{
const cv = document.getElementById('device-canvas'), sl = document.getElementById('dt');
if (cv && sl) {
  const P = { ink:'#f3efe0', soft:'#c9d6cf', line:'#7fa19c', paper:'#0a3d40', bi:'#f5cf1b', te:'#49b8b2', sb:'#c678bb', other:'#9db3ad', hot:'#ff6a56', cold:'#6fb0f2', n:'#4db7ae', p:'#c06fb4', metal:'#e0ad77', org:'#4d4316', aq:'#173c44' };
  const m = W2W.mount(cv, FIG.film(cv, { dT: () => +sl.value, sheet:'#12555a', edge:'#4f8a88', off:'#3f6d6c', text:'#f3efe0' }), { colours: () => P });
  const $ = id => document.getElementById(id);
  function show(){ const d = +sl.value, v = 61*d/25, p = 446*(d/25)**2;
    $('out-dt').textContent = d; $('out-v').textContent = v.toFixed(d && v<10 ? 1 : 0); $('out-p').textContent = p.toFixed(p && p<10 ? 1 : 0);
    sl.setAttribute('aria-valuetext', `${d} °C, about ${v.toFixed(0)} millivolts and ${p.toFixed(0)} nanowatts`); sl.style.setProperty('--f', d/25);
    for (const [id,y] of [['mark-v',v/80],['mark-p',p/600]]) { const g = $(id); if (g) g.setAttribute('transform', `translate(${46+d/30*230} ${16+(1-y)*150})`); } m.paint(); }
  sl.addEventListener('input', show); show();
}
}
