/* Shared: theme, motion switch, menu, and a small canvas helper used by every figure. */
const W2W = (() => {
  const root = document.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), night = matchMedia('(prefers-color-scheme: dark)');
  const store = { get(k){ try { return localStorage.getItem(k); } catch { return null; } }, set(k,v){ try { v==null ? localStorage.removeItem(k) : localStorage.setItem(k,v); } catch {} } };
  const saved = store.get('w2w-motion');
  let on = saved ? saved === 'on' : !calm.matches;
  const mounts = new Set();
  const isDark = () => root.dataset.theme === 'dark' || (root.dataset.theme !== 'light' && night.matches);
  const LIGHT = { ink:'#16120a', soft:'#5d5646', line:'#b9b09b', paper:'#ffffff', wash:'#f6f3ea', bi:'#f5cf1b', te:'#2a8f8c', sb:'#93478b', se:'#e2742b', other:'#b3aa98',
                  hot:'#d93a2b', cold:'#2f78c4', n:'#2a8f8c', p:'#93478b', metal:'#c98a4b', org:'#fbe9a0', aq:'#cfe6ea', board:'#1f6f5c', chip:'#2b2721' };
  const DARK  = { ink:'#f4eedd', soft:'#b7ad97', line:'#6d6552', paper:'#14120d', wash:'#1f1c14', bi:'#f5cf1b', te:'#49b8b2', sb:'#c678bb', se:'#f0904c', other:'#8d8573',
                  hot:'#ff6a56', cold:'#6fb0f2', n:'#49b8b2', p:'#c678bb', metal:'#d9a066', org:'#4d4316', aq:'#173c44', board:'#1f6f5c', chip:'#3a352b' };
  const colours = () => isDark() ? DARK : LIGHT;

  /* mount(canvas, frame): frame(ctx, w, h, t, dt, colours, still) in CSS pixels.
     It runs only while the canvas is on screen and motion is on. */
  function mount(cv, frame, opt = {}){
    const ctx = cv.getContext('2d'); if (!ctx) return null;
    let seen = false, raf = 0, last = 0, t = opt.t0 || 0;
    const paint = dt => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
      const d = Math.min(devicePixelRatio || 1, 2), W = Math.round(w*d), H = Math.round(h*d);
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      ctx.setTransform(d,0,0,d,0,0); ctx.clearRect(0,0,w,h);
      frame(ctx, w, h, t, dt, opt.colours ? opt.colours() : colours(), !on);
    };
    const loop = now => { raf = 0; const dt = Math.min(.05, (now-last)/1000 || .016); last = now; if (on) t += dt; paint(dt); if (seen && on && !document.hidden) raf = requestAnimationFrame(loop); };
    const m = { cv, paint: () => paint(0), kick(){ if (seen && on && !raf && !document.hidden) { last = performance.now(); raf = requestAnimationFrame(loop); } else if (!on) paint(0); },
                at(x){ t = x; paint(0); }, get t(){ return t; }, set t(x){ t = x; } };
    new IntersectionObserver(es => { seen = es[0].isIntersecting; m.kick(); }, { rootMargin: '80px' }).observe(cv);
    new ResizeObserver(() => paint(0)).observe(cv);
    mounts.add(m); paint(0); return m;
  }
  const listeners = new Set();
  const refresh = () => { mounts.forEach(m => { m.paint(); m.kick(); }); listeners.forEach(f => f()); };
  function setMotion(v, keep){ on = v; if (keep) store.set('w2w-motion', v ? 'on' : 'off'); root.dataset.motion = v ? 'on' : 'off';
    document.querySelectorAll('[data-motion-toggle]').forEach(b => { b.setAttribute('aria-pressed', String(!v)); b.querySelector('span').textContent = v ? 'Pause motion' : 'Play motion'; }); refresh(); }
  function setTheme(v){ if (v) root.dataset.theme = v; else delete root.dataset.theme; label(); refresh(); }
  function label(){ document.querySelectorAll('[data-theme-toggle] span').forEach(s => s.textContent = isDark() ? 'Light page' : 'Dark page'); }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-motion-toggle],[data-theme-toggle],[data-menu],[data-copy]'); if (!b) return;
    if (b.matches('[data-motion-toggle]')) setMotion(!on, true);
    else if (b.matches('[data-theme-toggle]')) { const v = isDark() ? 'light' : 'dark'; store.set('w2w-theme', v); setTheme(v); }
    else if (b.matches('[data-menu]')) { const open = b.getAttribute('aria-expanded') !== 'true'; menu(open); }
    else if (b.matches('[data-copy]')) copy(b);
  });
  function menu(open){ const b = document.querySelector('[data-menu]'); if (!b) return; b.setAttribute('aria-expanded', String(open)); document.body.classList.toggle('menu-open', open); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { const b = document.querySelector('[data-menu][aria-expanded=true]'); if (b) { menu(false); b.focus(); } } });
  async function copy(b){
    const text = b.dataset.copy, was = b.innerHTML; let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {}
    if (!ok) { const x = document.createElement('textarea'); x.value = text; x.readOnly = true; x.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(x); x.select(); try { ok = document.execCommand('copy'); } catch {} x.remove(); b.focus(); }
    if (!ok) { const box = b.parentElement.querySelector('.copy-box') || document.createElement('textarea'); box.className = 'copy-box'; box.readOnly = true; box.rows = 3; box.value = text; box.setAttribute('aria-label', 'Text to copy'); b.parentElement.append(box); box.select(); }
    b.textContent = ok ? 'Copied' : 'Ready to copy'; setTimeout(() => { b.innerHTML = was; }, 2200);
  }
  calm.addEventListener('change', () => { if (!store.get('w2w-motion')) setMotion(!calm.matches); });
  night.addEventListener('change', () => { label(); refresh(); });
  new MutationObserver(() => { label(); refresh(); }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const t0 = store.get('w2w-theme'); if (t0 && !root.dataset.theme) root.dataset.theme = t0;
  setMotion(on); label();
  return { mount, colours, isDark, menu, setMotion, get motion(){ return on; }, onchange: f => listeners.add(f), mounts };
})();
/* small drawing helpers */
const clamp = (x,a=0,b=1) => Math.max(a, Math.min(b, x)), ease = x => { x = clamp(x); return x*x*x*(x*(x*6-15)+10); }, lerp = (a,b,f) => a+(b-a)*f;
const mix = (a,b,f) => { const p = c => [1,3,5].map(i => parseInt(c.slice(i,i+2),16)), A = p(a), B = p(b); return `rgb(${A.map((v,i)=>Math.round(lerp(v,B[i],f))).join(',')})`; };
const seeded = seed => () => { seed|=0; seed=seed+0x6D2B79F5|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return((t^t>>>14)>>>0)/4294967296; };
const FONT = (px, w=500) => `${w} ${px}px "Anek Latin", system-ui, sans-serif`;
function carrier(ctx, x, y, r, sign, C){           /* electrons are filled, holes are open: readable without colour */
  ctx.beginPath(); ctx.arc(x,y,r,0,7); ctx.lineWidth = Math.max(1.1, r*.28); ctx.strokeStyle = C.ink;
  ctx.fillStyle = sign < 0 ? C.ink : C.paper; ctx.fill(); ctx.stroke();
  ctx.beginPath(); const a = r*.5; ctx.moveTo(x-a,y); ctx.lineTo(x+a,y); if (sign > 0) { ctx.moveTo(x,y-a); ctx.lineTo(x,y+a); }
  ctx.strokeStyle = sign < 0 ? C.paper : C.ink; ctx.stroke();
}
function rr(ctx,x,y,w,h,r){ ctx.beginPath(); ctx.roundRect(x,y,w,h,r); }
