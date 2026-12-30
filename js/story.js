/* The four-step story. The same 180 atoms (72 Bi, 108 Te) are followed from scrap,
   through a two-layer extraction, into the Bi2Te3 lattice, and into the two legs of a generator. */
{
const cv = document.getElementById('story-canvas');
if (cv) {
  const r = seeded(7), steps = [...document.querySelectorAll('.step')], key = document.getElementById('story-key');
  const BI=0, TE=1, OT=2;
  /* lattice targets: 3 quintuple layers of Te-Bi-Te-Bi-Te, 12 atoms wide */
  const atoms = [], colW = 5.7, rowH = 3.75, gap = 8.2, qlH = 4*rowH, top0 = -(3*qlH + 2*gap)/2 - 1;
  for (let q=0;q<3;q++) for (let k=0;k<5;k++) for (let c=0;c<12;c++) {
    const row = q*5+k; atoms.push({ kind: k%2 ? BI : TE, q, k, c, lx: (c-5.5)*colW + ((row%3)-1)*colW/3, ly: top0 + q*(qlH+gap) + k*rowH });
  }
  /* leg targets: columns 0 to 5 go to the n leg, 6 to 11 to the p leg */
  for (const side of [0,1]) {
    const leg = atoms.filter(a => (a.c>5) === !!side).sort((a,b) => a.ly-b.ly || a.lx-b.lx);
    leg.forEach((a,i) => { const row = Math.floor(i/9), col = i%9; a.side = side; a.gx = (side?1:-1)*18 + (col-4)*2.15 + (row%2?.5:-.5); a.gy = -17.5 + row*3.75; });
    let sb = 0, se = 0; leg.forEach(a => { a.to = side ? (a.kind===BI && (sb++%4) ? 'sb' : null) : (a.kind===TE && !(se++%10) ? 'se' : null); });
  }
  for (let i=0;i<72;i++) atoms.push({ kind: OT, lx:0, ly:0, gx:0, gy:0 });
  /* scrap: a board offcut, a chip and a heap of residue */
  const inBoard = () => [ -36 + r()*40, -30 + r()*26 ], inChip = () => [ 15 + r()*20, -25 + r()*17 ],
        inHeap = () => { const u = r()*2-1, h = 25*Math.pow(1-u*u,.8); return [ u*32 + 2, 31 - r()*h ]; };
  atoms.forEach((a,i) => {
    const w = r(); [a.sx,a.sy] = w<.42 ? inBoard() : w<.6 ? inChip() : inHeap(); if (w<.42) { const A=-.12, x=a.sx+16, y=a.sy+17; a.sx = -16 + x*Math.cos(A)-y*Math.sin(A); a.sy = -17 + x*Math.sin(A)+y*Math.cos(A); }
    a.ax = (r()*2-1)*27; a.ay = 5 + r()*25;                       /* dissolved, lower layer */
    a.ox = (r()*2-1)*27; a.oy = -26 + r()*22;                     /* taken up, upper layer */
    a.d = r()*.34; a.ph = r()*6.28; a.w = .5 + r()*.8;
  });
  const extra = Array.from({length:10}, (_,i) => ({ x:(r()*2-1)*24, ph:i/10, k:i%2 }));

  let p = 0, target = 0, keyFor = -1;
  /* scroll position to step: each step holds still for a while, then the atoms travel to the next */
  function aim(){
    const phone = innerWidth < 900, line = phone ? cv.parentElement.getBoundingClientRect().bottom + 56 : innerHeight*.5;
    const at = b => { const r = b.getBoundingClientRect(); return phone ? r.top + 24 : r.top + r.height*.5; };
    let q = 0; for (let i=0;i<steps.length;i++) { const y = at(steps[i]); if (y > line) break; q = i; if (steps[i+1]) { const n = at(steps[i+1]); if (n > line) { q = i + ease(((line-y)/(n-y) - .3)/.58); break; } } }
    target = q;
  }
  const seg = (f,d) => ease((f-d)/(1-.34));
  const where = (a,t,s) => {
    const j = s ? 0 : 1, wob = .25*j;
    const S0 = [a.sx + Math.sin(t*1.1+a.ph)*wob, a.sy + Math.cos(t*1.3+a.ph)*wob];
    const S1a = [a.ax + Math.sin(t*.5*a.w+a.ph)*2.4*j, a.ay + Math.cos(t*.6*a.w+a.ph*2)*1.6*j];
    if (a.kind===OT) { if (p<1) { const f=seg(clamp(p*1.7),a.d); return [lerp(S0[0],S1a[0],f), lerp(S0[1],S1a[1],f), 1]; }
      const f=seg(clamp((p-1)*1.6),a.d); return [S1a[0], S1a[1]+f*34, 1-f]; }
    const S1 = [a.ox + Math.sin(t*.45*a.w+a.ph)*2.4*j, a.oy + Math.cos(t*.55*a.w+a.ph)*1.5*j];
    if (p<=.5) { const f=seg(p*2,a.d); return [lerp(S0[0],S1a[0],f), lerp(S0[1],S1a[1],f), 1]; }
    if (p<=1) { const f=seg(p*2-1,a.d); return [lerp(S1a[0],S1[0],f), lerp(S1a[1],S1[1],f), 1]; }
    /* heat enters at the top; each weak gap passes on less of the shaking */
    const amp = [.62,.30,.13][a.q]*j, S2 = [a.lx + Math.sin(t*9+a.ph)*amp, a.ly + Math.cos(t*10.5+a.ph*1.7)*amp];
    if (p<=2) { const f=seg(p-1,a.d); return [lerp(S1[0],S2[0],f), lerp(S1[1],S2[1],f), 1]; }
    const am = lerp(.5,.1,(a.gy+17.5)/34)*j, S3 = [a.gx + Math.sin(t*9+a.ph)*am, a.gy + Math.cos(t*10.5+a.ph)*am];
    const f=seg(p-2,a.d); return [lerp(S2[0],S3[0],f), lerp(S2[1],S3[1],f), 1];
  };
  const near = (x,w=.5) => clamp(1-Math.abs(p-x)/w);

  function frame(ctx,W,H,t,dt,C,still){
    aim(); if (still || !dt) p = still ? Math.round(target) : p; else p += (target-p)*Math.min(1,dt*7);
    if (Math.abs(target-p)<.0005) p = target;
    const u = Math.min(W/84, H/92), X = x => W/2 + x*u, Y = y => H/2 + (y-1)*u, fs = clamp(u*2.5, 12, 16);
    ctx.lineJoin = ctx.lineCap = 'round';
    const a0 = clamp(1.12-p*2.6), a1 = clamp(Math.min((p-.2)/.35, (1.55-p)/.42)), a2 = near(2,.55), a3 = clamp((p-2.4)*2.2);
    const text = (s,x,y,al='center',w=500,c=C.ink) => { ctx.font = FONT(fs,w); ctx.textAlign = al; ctx.textBaseline = 'middle'; ctx.fillStyle = c; ctx.fillText(s,x,y); };

    if (a0>0) {                                                    /* scrap */
      ctx.globalAlpha = a0;
      ctx.save(); ctx.translate(X(-16),Y(-17)); ctx.rotate(-.12); ctx.fillStyle = C.board;
      ctx.beginPath(); ctx.moveTo(-22*u,-14*u); ctx.lineTo(20*u,-15*u); ctx.lineTo(23*u,-4*u); ctx.lineTo(18*u,2*u); ctx.lineTo(22*u,12*u); ctx.lineTo(4*u,14*u); ctx.lineTo(-1*u,11*u); ctx.lineTo(-20*u,14*u); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = Math.max(1,u*.35);
      for (const l of [[-18,-10,-6,-10,-2,-6,16,-6],[-18,-7,-8,-7,-3,-2,12,-2],[-18,4,-10,4,-6,8,2,8],[8,3,14,8]]) { ctx.beginPath(); for (let i=0;i<l.length;i+=2) ctx.lineTo(l[i]*u,l[i+1]*u); ctx.stroke(); }
      ctx.fillStyle = C.chip; rr(ctx,-15*u,-4.5*u,9*u,7*u,.6*u); ctx.fill(); rr(ctx,3*u,1*u,6*u,8*u,.6*u); ctx.fill(); ctx.restore();
      ctx.fillStyle = C.chip; for (let i=0;i<6;i++) { ctx.fillRect(X(16+i*3.2),Y(-29),1.4*u,3*u); ctx.fillRect(X(16+i*3.2),Y(-8),1.4*u,3*u); } rr(ctx,X(14),Y(-27),21.5*u,20.5*u,1*u); ctx.fill();
      ctx.fillStyle = mix('#8a8172', W2W.isDark()?'#3a352b':'#d8d0bf', .35); ctx.beginPath(); ctx.moveTo(X(-33),Y(33)); for (let i=0;i<=24;i++) { const v=i/12-1; ctx.lineTo(X(v*34+2), Y(33-27*Math.pow(Math.max(0,1-v*v),.8)-(i%3)*.7)); } ctx.lineTo(X(37),Y(33)); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
    if (a1>0) {                                                    /* two liquids that do not mix */
      const wave = x => Math.sin(x*.16+t*1.2)*.7*(still?0:1), L=-31, R=31, T=-31, B=34;
      ctx.globalAlpha = a1; ctx.save(); rr(ctx,X(L),Y(T-6),(R-L)*u,(B-T+6)*u,5*u); ctx.clip();
      ctx.fillStyle = C.org; ctx.beginPath(); ctx.moveTo(X(L),Y(T)); for (let x=L;x<=R;x+=2) ctx.lineTo(X(x),Y(1+wave(x))); ctx.lineTo(X(R),Y(T)); ctx.fill();
      ctx.fillStyle = C.aq; ctx.beginPath(); ctx.moveTo(X(L),Y(B)); for (let x=L;x<=R;x+=2) ctx.lineTo(X(x),Y(1+wave(x))); ctx.lineTo(X(R),Y(B)); ctx.fill(); ctx.restore();
      ctx.strokeStyle = C.ink; ctx.lineWidth = Math.max(1.5,u*.45); ctx.beginPath(); ctx.moveTo(X(L),Y(T-8)); ctx.lineTo(X(L),Y(B-5)); ctx.arcTo(X(L),Y(B),X(L+5),Y(B),5*u); ctx.lineTo(X(R-5),Y(B)); ctx.arcTo(X(R),Y(B),X(R),Y(B-5),5*u); ctx.lineTo(X(R),Y(T-8)); ctx.stroke();
      ctx.beginPath(); for (let x=L;x<=R;x+=2) ctx.lineTo(X(x),Y(1+wave(x))); ctx.lineWidth = 1.2; ctx.stroke();
      if (!still) extra.forEach(e => { const f=(t*.11+e.ph)%1, y=lerp(24,-20,ease(f)), al=Math.min(1,f*6,(1-f)*6); ctx.globalAlpha=a1*al*.9; dot(ctx,X(e.x+Math.sin(t+e.ph*9)*1.2),Y(y),1.25*u,e.k?C.te:C.bi,C); });
      ctx.globalAlpha = 1;
    }
    if (a2>0) {                                                    /* bonds inside each five-atom sheet */
      ctx.globalAlpha = a2*.55; ctx.strokeStyle = C.line; ctx.lineWidth = Math.max(1,u*.4); ctx.beginPath();
      for (let i=0;i<180;i++) { const a=atoms[i]; if (a.k===4) continue; for (const o of [0,1]) { const b=atoms[i+12+(((a.q*5+a.k)%3)===2? (o?1:0):(o?-1:0))]; if (!b||b.kind===OT||b.k!==a.k+1||Math.abs(b.lx-a.lx)>colW) continue; ctx.moveTo(X(a.lx),Y(a.ly)); ctx.lineTo(X(b.lx),Y(b.ly)); } }
      ctx.stroke(); ctx.globalAlpha = 1;
    }
    if (a3>0) generator(ctx,X,Y,u,t,C,a3,still,text);

    /* atoms; in the first step a slow scan shows where the metal is hiding */
    const scan = still ? null : ((t*.16)%1.3)*92-56, big = lerp(1.28, 1.62, clamp(p-1)) * (p>2 ? lerp(1,.62,clamp(p-2)) : 1);
    if (a0>0 && scan!=null) { const g=ctx.createLinearGradient(X(scan-13),0,X(scan+2),0); g.addColorStop(0,'rgba(245,207,27,0)'); g.addColorStop(1,'rgba(245,207,27,.42)'); ctx.globalAlpha=a0; ctx.fillStyle=g; ctx.fillRect(X(scan-13),Y(-36),15*u,72*u); ctx.fillStyle=C.ink; ctx.fillRect(X(scan+2),Y(-36),1.5,72*u); ctx.globalAlpha=1; }
    for (const a of atoms) {
      const [x,y,al] = where(a,t,still); if (al<=0) continue;
      let o = al, k = 1;
      if (a0>0) { const near0 = scan==null ? 1 : clamp(1-Math.abs(x-scan+3)/11); const vis = a.kind===OT ? .30+.25*near0 : .34+.66*near0; o *= lerp(1,vis,a0); k = 1+.35*near0*a0*(a.kind===OT?0:1); }
      let col = a.kind===BI ? C.bi : a.kind===TE ? C.te : C.other;
      if (a.to && p>2.2) col = mix(col, C[a.to], ease((p-2.2-a.d*.6)/.5));
      ctx.globalAlpha = o; dot(ctx,X(x),Y(y),(a.kind===BI?1.12:a.kind===TE?1:.8)*big*k*u,col,C);
    }
    ctx.globalAlpha = 1;
    if (a3>0) carriers(ctx,X,Y,u,t,C,a3,still);
    if (a1>.3) { ctx.globalAlpha=clamp((a1-.3)*2); tag(ctx,'Extracting liquid',X(0),Y(-34.5),fs,C); tag(ctx,'Acid with the dissolved scrap',X(0),Y(38),fs,C); ctx.globalAlpha=1; }
    if (a2>.3) { ctx.globalAlpha=clamp((a2-.3)*2); const gy=Y(top0+qlH+gap/2); tag(ctx,'weak bonds between sheets',X(0),gy,fs,C,1.15); ctx.globalAlpha=1;
      if (!still) { ctx.globalAlpha=a2; for (let i=0;i<3;i++) { const f=(t*.13+i/3)%1, x=lerp(-40,40,f); ctx.globalAlpha=a2*Math.min(1,f*9,(1-f)*9); carrier(ctx,X(x),Y(top0+(qlH+gap)*2+rowH*2+(i-1)*rowH*.9),1.25*u,-1,C); } ctx.globalAlpha=1; }
      ctx.globalAlpha=clamp((a2-.3)*2); text('one sheet: Te, Bi, Te, Bi, Te',X(0),Y(top0-6.5)); ctx.globalAlpha=1; }
    const step = Math.round(p); if (step!==keyFor && key) { keyFor=step; key.dataset.step=step; }
  }
  function dot(ctx,x,y,r,c,C){ ctx.beginPath(); ctx.arc(x,y,Math.max(1.2,r),0,7); ctx.fillStyle=c; ctx.fill(); if (r>2.6) { ctx.lineWidth=Math.max(.8,r*.16); ctx.strokeStyle=W2W.isDark()?'rgba(0,0,0,.55)':'rgba(22,18,10,.75)'; ctx.stroke(); } }
  function tag(ctx,s,x,y,fs,C,k=1.7){ ctx.font=FONT(fs,550); ctx.textAlign='center'; ctx.textBaseline='middle'; const w=ctx.measureText(s).width+fs*1.1; ctx.fillStyle=C.paper; rr(ctx,x-w/2,y-fs*k/2,w,fs*k,fs*.35); ctx.fill(); ctx.fillStyle=C.ink; ctx.fillText(s,x,y+1); }

  /* generator: hot plate above, cold plate below, n leg left, p leg right */
  const nX=-18, pX=18;
  function generator(ctx,X,Y,u,t,C,al,still,text){
    ctx.globalAlpha = al;
    const hot=ctx.createLinearGradient(0,Y(-34),0,Y(-26)); hot.addColorStop(0,C.hot); hot.addColorStop(1,mix(C.hot,'#ffffff',.18));
    ctx.fillStyle=hot; rr(ctx,X(-33),Y(-32.5),66*u,7*u,1*u); ctx.fill();
    ctx.fillStyle=C.metal; ctx.fillRect(X(-29.5),Y(-25.4),59*u,3.6*u); ctx.fillRect(X(-29.5),Y(20.6),23*u,3.6*u); ctx.fillRect(X(6.5),Y(20.6),23*u,3.6*u);
    ctx.fillStyle=C.cold; rr(ctx,X(-33),Y(24.4),66*u,6*u,1*u); ctx.fill();
    for (const [x,c] of [[nX,C.n],[pX,C.p]]) { ctx.fillStyle=c; ctx.globalAlpha=al*.13; ctx.fillRect(X(x-11.2),Y(-21.8),22.4*u,42.4*u); ctx.globalAlpha=al; }
    ctx.strokeStyle=C.metal; ctx.lineWidth=Math.max(1.6,u*.6); wire(ctx,X,Y,1); wire(ctx,X,Y,-1);
    /* lamp */
    const lx=X(0), ly=Y(38.5), R=4*u, on=still?1:.86+.14*Math.sin(t*5)*Math.sin(t*1.7);
    const g=ctx.createRadialGradient(lx,ly,R*.4,lx,ly,R*3.4); g.addColorStop(0,`rgba(245,207,27,${.75*on})`); g.addColorStop(1,'rgba(245,207,27,0)'); ctx.fillStyle=g; ctx.beginPath(); ctx.arc(lx,ly,R*3.4,0,7); ctx.fill();
    ctx.beginPath(); ctx.arc(lx,ly,R,0,7); ctx.fillStyle='#f5cf1b'; ctx.fill(); ctx.lineWidth=Math.max(1.4,u*.42); ctx.strokeStyle=C.ink; ctx.stroke(); const q=R*.7; ctx.strokeStyle='#16120a'; ctx.beginPath(); ctx.moveTo(lx-q,ly-q); ctx.lineTo(lx+q,ly+q); ctx.moveTo(lx+q,ly-q); ctx.lineTo(lx-q,ly+q); ctx.stroke();
    /* heat waves falling on the hot plate */
    if (!still) { ctx.strokeStyle=C.hot; ctx.lineWidth=Math.max(1.4,u*.5); for (let i=0;i<5;i++) { const x=-26+i*13; ctx.beginPath(); for (let k=0;k<=14;k++) { const f=k/14, y=-43.5+f*8; ctx.lineTo(X(x+Math.sin(f*8-t*6+i)*1.1),Y(y)); } ctx.stroke(); } }
    ctx.font=FONT(clamp(u*2.7,12,17),650); ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=W2W.isDark()?'#16120a':'#fff'; ctx.fillText('Hot side',X(0),Y(-28.9)); ctx.fillText('Cold side',X(0),Y(27.5));
    ctx.fillStyle=C.ink; ctx.font=FONT(Math.max(20,u*7),700); ctx.fillText('n',X(-3.4),Y(0)); ctx.fillText('p',X(3.6),Y(0)); ctx.globalAlpha=1;
  }
  const loopL=[[-31,22.4],[-37,22.4],[-37,38.5],[-4,38.5]], loopR=[[4,38.5],[37,38.5],[37,22.4],[31,22.4]];
  function wire(ctx,X,Y,s){ ctx.beginPath(); (s<0?loopL:loopR).forEach(([x,y])=>ctx.lineTo(X(x),Y(y))); ctx.stroke(); }
  function along(path,f){ let L=0; const s=[]; for (let i=1;i<path.length;i++){ const l=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]); s.push(l); L+=l; } let d=f*L; for (let i=0;i<s.length;i++){ if (d<=s[i]) { const k=d/s[i]; return [lerp(path[i][0],path[i+1][0],k),lerp(path[i][1],path[i+1][1],k)]; } d-=s[i]; } return path[path.length-1]; }
  const lanes=Array.from({length:12},(_,i)=>({ x:((i*5)%12-5.5)*1.6, ph:(i*.618)%1 }));
  function carriers(ctx,X,Y,u,t,C,al,still){
    const time=still?.3:t, rad=Math.max(4,1.35*u);
    for (const [cx,sign] of [[nX,-1],[pX,1]]) lanes.forEach(l=>{ const f=(time*.17+l.ph)%1, y=lerp(-20.5,19.5,f), o=Math.min(1,f*9,(1-f)*9); ctx.globalAlpha=al*o; carrier(ctx,X(cx+l.x+Math.sin(f*19+l.ph*20)*.8),Y(y),rad,sign,C); });
    /* electrons in the metal: from n round the lamp to p, and from p to n across the hot strap */
    for (let i=0;i<5;i++) { const f=(time*.17+i/5)%1; for (const pth of [loopL,loopR]) { const [x,y]=along(pth,f); ctx.globalAlpha=al*Math.min(1,f*12,(1-f)*12); carrier(ctx,X(x),Y(y),rad*.86,-1,C); } }
    for (let i=0;i<3;i++) { const f=(time*.17+i/3)%1; ctx.globalAlpha=al*Math.min(1,f*9,(1-f)*9); carrier(ctx,X(lerp(17,-17,f)),Y(-23.6),rad*.86,-1,C); }
    ctx.globalAlpha=1;
  }
  const m = W2W.mount(cv, frame);
  addEventListener('scroll', () => { if (!W2W.motion) m.paint(); }, { passive:true });
  addEventListener('resize', () => m && m.paint());
  window.__story = { set(v,t){ target=p=v; aim=()=>{ target=v; }; m.at(t??2); }, m };
}
}
