(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => n.toLocaleString('cs-CZ').replace(/ |,/g, ' ');
  const kc = s => parseInt(s.replace(/\D/g, ''), 10) || 0;

  /* ---------- noc: objednávky přibývají ---------- */
  const night = document.querySelector('.night');
  if (night) {
    const clock = night.querySelector('.night__clock');
    const items = [...night.querySelectorAll('.night__list li')];
    const count = night.querySelector('.night__count');
    const sum = night.querySelector('.night__sum');
    const START = 20 * 60 + 58, END = 24 * 60 + 6 * 60, DUR = 7200, HOLD = 3600;
    const word = n => n === 1 ? 'objednávka' : (n > 1 && n < 5 ? 'objednávky' : 'objednávek');
    const paint = min => {
      const m = Math.round(min) % 1440;
      clock.textContent = Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0');
      let n = 0, total = 0;
      items.forEach(li => {
        const on = min >= +li.dataset.at;
        li.classList.toggle('is-in', on);
        if (on) { n++; total += kc(li.querySelector('b').textContent); }
      });
      count.textContent = n + ' ' + word(n);
      sum.textContent = fmt(total) + ' Kč';
    };
    if (reduce) paint(END);
    else {
      let t0 = null, running = false;
      const tick = now => {
        if (!running) return;
        if (t0 === null) t0 = now;
        const e = now - t0;
        if (e < DUR) {
          const k = e / DUR;
          paint(START + (END - START) * (k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2));
        } else {
          paint(END);
          if (e > DUR + HOLD) t0 = now;
        }
        requestAnimationFrame(tick);
      };
      paint(START);
      new IntersectionObserver(([en]) => {
        const was = running; running = en.isIntersecting;
        if (running && !was) requestAnimationFrame(tick);
      }, { threshold: .2 }).observe(night);
    }
  }

  /* ---------- proměna: chaos → portál → Pohoda ---------- */
  const flip = document.querySelector('.flip');
  if (flip) {
    const stage = flip.querySelector('.stage');
    const bits = [...stage.querySelectorAll('.bit')];
    const order = stage.querySelector('.order');
    const lines = [...order.querySelectorAll('.order__lines li')];
    const pohoda = stage.querySelector('.pohoda');
    const steps = [...flip.querySelectorAll('.step')];
    const bar = flip.querySelector('.flip__bar');
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const seg = (p, a, b) => clamp((p - a) / (b - a));
    const ease = t => 1 - Math.pow(1 - t, 3);
    let W = 0, H = 0, last = -1;

    const measure = () => {
      W = stage.clientWidth; H = stage.clientHeight;
      stage.style.setProperty('--s', clamp(W / 600, .52, 1.22).toFixed(3));
      bits.forEach(b => { b._mx = Math.max(0, (W - b.offsetWidth) / 2 - 4); b._my = Math.max(0, (H - b.offsetHeight) / 2 - 4); });
      last = -1;
    };

    const render = p => {
      // 1) chaos se stáhne do středu a zmizí
      bits.forEach(b => {
        const d = +b.dataset.d;
        const k = ease(seg(p, .12 + d * .5, .34 + d * .5));
        const x = clamp(+b.dataset.x * W, -b._mx, b._mx) * (1 - k), y = clamp(+b.dataset.y * H, -b._my, b._my) * (1 - k);
        const r = +b.dataset.r * (1 - k);
        b.style.transform = `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg) scale(${(1 - .55 * k).toFixed(3)})`;
        b.style.opacity = (1 - seg(p, .22 + d * .5, .4 + d * .5)).toFixed(3);
      });
      // 2) vynoří se objednávka v portálu
      const o = ease(seg(p, .3, .46));
      const lift = ease(seg(p, .7, .86));
      order.style.opacity = o.toFixed(3);
      order.style.transform = `translate(-50%,-50%) translateY(${(-lift * H * .07).toFixed(1)}px) scale(${(.9 + .1 * o - .04 * lift).toFixed(3)})`;
      lines.forEach((li, i) => li.classList.toggle('is-in', p >= .42 + i * .045));
      order.classList.toggle('is-sent', p >= .64);
      // 3) a spadne do Pohody
      const q = ease(seg(p, .72, .86));
      pohoda.style.opacity = q.toFixed(3);
      pohoda.style.transform = `translate(-50%,${((1 - q) * 30).toFixed(1)}px)`;
      // text
      const idx = p < .3 ? 0 : p < .66 ? 1 : 2;
      steps.forEach((s, i) => s.classList.toggle('is-on', i === idx));
      if (bar) [[0, .3], [.3, .66], [.66, 1]].forEach(([a, b], i) => {
        const s = bar.children[i]; if (!s) return;
        s.style.setProperty('--f', seg(p, a, b).toFixed(3));
        s.classList.toggle('is-on', i === idx);
      });
    };

    const update = () => {
      const r = flip.getBoundingClientRect();
      const span = flip.offsetHeight - innerHeight;
      const p = reduce ? 1 : clamp(-r.top / (span || 1));
      if (Math.abs(p - last) < .0005) return;
      last = p; render(p);
    };

    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };
    measure(); update();
    addEventListener('scroll', onScroll, { passive: true });
    addEventListener('resize', () => { measure(); update(); });
    if (document.fonts) document.fonts.ready.then(() => { measure(); update(); });
  }

  /* ---------- živý čas: kontakt + ciferník ---------- */
  const times = [...document.querySelectorAll('.live__time, .dial__now')];
  const hand = document.querySelector('.dial__hand');
  if (times.length || hand) {
    const now = () => {
      const d = new Date(), h = d.getHours(), m = d.getMinutes();
      const t = h + ':' + String(m).padStart(2, '0');
      times.forEach(el => { el.textContent = t; });
      if (hand) hand.style.setProperty('--a', ((h * 60 + m) / 1440 * 360).toFixed(1) + 'deg');
    };
    now(); setInterval(now, 30000);
  }

  /* ---------- formulář ---------- */
  const form = document.querySelector('.form');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [...form.querySelectorAll('[required]')].find(i => !i.value.trim() || (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(i.value)));
    if (bad) { bad.focus(); bad.reportValidity && bad.setCustomValidity(''); return; }
    form.querySelector('button').hidden = true;
    form.querySelector('.form__ok').hidden = false;
  });
})();
