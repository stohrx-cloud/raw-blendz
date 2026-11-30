(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- Open now (Toronto time) ---------- */
  const HOURS = { 0: [10, 14], 1: [10, 17], 2: [10, 17], 3: [10, 17], 4: [10, 17], 5: [10, 19], 6: [10, 19] };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const fmt = h => (h === 12 ? '12 pm' : h > 12 ? `${h - 12} pm` : `${h} am`);
  function torontoNow() {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Toronto', weekday: 'short', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
    const get = t => p.find(x => x.type === t)?.value;
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday').slice(0, 3));
    return { day, h: +get('hour') + +get('minute') / 60 };
  }
  function status() {
    const { day, h } = torontoNow();
    const [o, c] = HOURS[day];
    if (h >= o && h < c) return `<b>Open now</b> until ${fmt(c)}`;
    if (h < o) return `<b>Closed</b> · opens today at ${fmt(o)}`;
    const nd = (day + 1) % 7;
    return `<b>Closed</b> · opens ${nd === (day + 1) % 7 ? 'tomorrow' : DAYS[nd]} at ${fmt(HOURS[nd][0])}`;
  }
  function paintStatus() {
    $$('[data-status]').forEach(el => (el.innerHTML = status()));
    const { day } = torontoNow();
    $$('.hours tr').forEach(tr => tr.classList.toggle('today', tr.dataset.days.split(',').includes(String(day))));
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* ---------- Entrances ---------- */
  const groups = new Map();
  $$('[data-rise]').forEach(el => {
    const sec = el.closest('section, footer') || document.body;
    if (!groups.has(sec)) groups.set(sec, []);
    groups.get(sec).push(el);
  });
  groups.forEach(list => list.forEach((el, i) => (el.style.transitionDelay = `${Math.min(i, 6) * 80}ms`)));
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { rootMargin: '0px 0px -8% 0px' });
    $$('[data-rise]').forEach(el => io.observe(el));
  } else {
    $$('[data-rise]').forEach(el => el.classList.add('in'));
  }

  /* ---------- Hero: line-up on an arc ---------- */
  const arc = $('.arc');
  const hero = $('.hero');
  const dishes = $$('.dish', arc);
  const nameEl = $('.arc-name'), factEl = $('.arc-fact');
  let current = -1, raf = 0;
  function centreOf(i) { const d = dishes[i]; return d.offsetLeft + d.offsetWidth / 2 - arc.clientWidth / 2; }
  function paintArc() {
    raf = 0;
    const mid = arc.scrollLeft + arc.clientWidth / 2;
    const slot = dishes[0].offsetWidth;
    const phone = innerWidth <= 640;
    const k = phone ? 0.6 : 0.7;
    let best = 0, bestD = Infinity;
    dishes.forEach((d, i) => {
      const dist = (d.offsetLeft + slot / 2 - mid) / slot;
      const a = Math.abs(dist);
      if (a < bestD) { bestD = a; best = i; }
      const s = Math.pow(k, a);
      const lift = a < 0.5 ? 0 : (Math.round(a) % 2 ? -18 : 14) * Math.min(a, 1);
      const img = d.firstElementChild;
      img.style.transform = `translateY(${lift}px) scale(${s.toFixed(3)})`;
      img.style.filter = `brightness(${Math.max(0.35, 1 - 0.25 * a).toFixed(2)})`;
      d.style.zIndex = String(100 - Math.round(a * 10));
    });
    if (best !== current) {
      current = best;
      const d = dishes[best];
      dishes.forEach((x, i) => x.setAttribute('aria-selected', String(i === best)));
      hero.style.setProperty('--hero-tint', d.dataset.tint);
      nameEl.textContent = d.dataset.name;
      factEl.textContent = d.dataset.fact;
    }
  }
  const queue = () => { if (!raf) raf = requestAnimationFrame(paintArc); };
  arc.addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', () => { arc.scrollLeft = centreOf(current < 0 ? 2 : current); queue(); });
  dishes.forEach((d, i) => d.addEventListener('click', () => arc.scrollTo({ left: centreOf(i), behavior: reduce ? 'auto' : 'smooth' })));
  arc.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    const n = Math.max(0, Math.min(dishes.length - 1, current + (e.key === 'ArrowRight' ? 1 : -1)));
    arc.scrollTo({ left: centreOf(n), behavior: reduce ? 'auto' : 'smooth' });
  });
  arc.scrollLeft = centreOf(2);
  paintArc();
  // a small hint that the row moves: nudge once when the page opens
  if (!reduce) setTimeout(() => { arc.scrollBy({ left: 60, behavior: 'smooth' }); setTimeout(() => arc.scrollTo({ left: centreOf(2), behavior: 'smooth' }), 420); }, 900);

  /* ---------- Menu: sticky photo, active list ---------- */
  const cats = $$('.cat');
  const photos = $$('.menu-photo img');
  function activate(cat) {
    cats.forEach(c => c.classList.toggle('is-active', c === cat));
    photos.forEach(p => p.classList.toggle('on', p.dataset.for === cat.dataset.cat));
  }
  cats.forEach(cat => {
    const btn = $('h3 button', cat), body = $('.cat-body', cat);
    if (btn.getAttribute('aria-expanded') === 'true') body.classList.add('open');
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      body.classList.toggle('open', open);
      activate(cat);
    });
    $('.cat-row', cat).addEventListener('mouseenter', () => activate(cat));
    btn.addEventListener('focus', () => activate(cat));
  });
  if ('IntersectionObserver' in window) {
    const band = () => (innerWidth <= 640 ? '-45% 0px -45% 0px' : '-45% 0px -50% 0px');
    const mo = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) activate(e.target); }), { rootMargin: band() });
    cats.forEach(c => mo.observe(c));
  }

  /* ---------- Build a bowl ---------- */
  const form = $('#builder');
  const order = []; // toppings in the order picked
  const money = n => `$${n.toFixed(2)}`;
  function build() {
    const f = new FormData(form);
    const half = f.get('size') === 'half';
    let total = half ? 10 : 14.5;
    const lines = [[`${half ? 'Half' : 'Full'} bowl, ${f.get('base').toLowerCase()}`, money(total)]];
    let inc = 0, prem = 0;
    order.forEach(t => {
      const isPrem = t.hasAttribute('data-premium');
      if (inc < 5 && (!isPrem || prem < 2)) { inc++; if (isPrem) prem++; lines.push([t.value, 'included']); }
      else { const c = isPrem ? 3 : 2; total += c; lines.push([`${t.value} (extra)`, `+${money(c)}`]); }
    });
    const dr = f.get('dressing');
    if (dr !== 'No dressing') lines.push([`${dr} dressing`, 'included']);
    if (f.get('extraDressing')) { total += 2; lines.push(['Extra dressing', '+$2.00']); }
    const pr = f.get('protein');
    if (pr) lines.push([pr, 'at the counter']);
    if (f.get('wrap')) lines.push(['Made as a wrap', '']);
    $('[data-sum]').innerHTML = lines.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join('');
    $('[data-total]').textContent = money(total);
    $('[data-plus]').textContent = pr ? 'plus protein, priced at the counter' : (order.length < 5 ? `${5 - order.length} more topping${5 - order.length === 1 ? '' : 's'} included` : 'before tax');
    $('[data-count]').textContent = `${Math.min(order.length, 5)} of 5 picked.`;
    const pick = (k, t) => { const el = $(`[data-pick="${k}"]`); if (el) el.textContent = t; };
    pick('base', `${f.get('base')}, ${half ? 'half' : 'full'}`);
    pick('top', order.length ? `${order.length} picked` : 'None yet');
    pick('dress', dr + (f.get('extraDressing') ? ' + extra' : ''));
    pick('prot', [pr || 'No protein', f.get('wrap') ? 'wrap' : ''].filter(Boolean).join(', '));
    form.dataset.text = `Hi RawBlendz, I'd like to order: ${lines.map(l => l[0]).join(', ')}. Total ${money(total)}${pr ? ' plus protein' : ''}.`;
  }
  form.addEventListener('change', e => {
    const t = e.target;
    if (t.name === 'top') {
      const i = order.indexOf(t);
      if (t.checked && i < 0) order.push(t); else if (!t.checked && i >= 0) order.splice(i, 1);
    }
    build();
  });
  $('[data-copy]').addEventListener('click', async () => {
    const msg = $('[data-copied]');
    try { await navigator.clipboard.writeText(form.dataset.text); msg.textContent = 'Copied. Read it out when you call.'; }
    catch { msg.textContent = form.dataset.text; }
  });
  build();

  // Phones: one step open at a time; each closed step shows what was picked
  const stepEls = $$('.step:not(.s-sum)', form);
  const phone = matchMedia('(max-width: 640px)');
  function openStep(target) {
    stepEls.forEach(st => {
      const on = st === target;
      st.classList.toggle('open', on);
      $('.step-toggle', st).setAttribute('aria-expanded', String(on || !phone.matches));
    });
  }
  stepEls.forEach((st, i) => {
    $('.step-toggle', st).addEventListener('click', () => {
      if (!phone.matches) return;
      openStep(st.classList.contains('open') ? null : st);
    });
    $('[data-next]', st).addEventListener('click', () => {
      const next = stepEls[i + 1];
      openStep(next || null);
      const goal = next || $('.s-sum', form);
      requestAnimationFrame(() => goal.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' }));
    });
  });
  const syncPhone = () => openStep(phone.matches ? stepEls[0] : null);
  phone.addEventListener('change', syncPhone);
  syncPhone();

  /* ---------- Fit the phone number and the footer name to the measure ---------- */
  function fit(el, box = el.parentElement) {
    if (!el) return;
    el.style.fontSize = '100px';
    const cs = getComputedStyle(box);
    const avail = box.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    el.style.fontSize = `${Math.floor(100 * avail / el.scrollWidth * 0.995)}px`;
  }
  const fitAll = () => { fit($('.wordmark')); if (innerWidth <= 640) fit($('.phone'), $('.visit')); else $('.phone').style.fontSize = ''; };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitAll);
  addEventListener('resize', fitAll);

})();
