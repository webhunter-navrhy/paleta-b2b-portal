(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* nav */
  const nav = $('.nav');
  const onScroll = () => nav.classList.toggle('is-scrolled', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('.burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', open);
  });
  $$('.nav__drop a').forEach(a => a.addEventListener('click', () => {
    nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
  }));

  /* ceníky podle odběratele */
  const CUST = {
    novak: { name: 'Stavebniny Novák', tier: 'Ceník B · sleva 12 %', k: 0.88, last: 41290 },
    hobby: { name: 'Hobby Market', tier: 'Ceník C · sleva 5 %', k: 0.95, last: 18740 },
    novy:  { name: 'Nový odběratel', tier: 'Základní ceník', k: 1, last: 0 }
  };
  const fmt = n => n.toLocaleString('cs-CZ').replace(/ /g, ' ') + ' Kč';
  const prices = $$('.pr');
  const setCust = (key, flash) => {
    const c = CUST[key];
    $$('.js-cname').forEach(el => el.textContent = c.name);
    $('.js-tier').textContent = c.tier;
    $('.js-last').textContent = c.last ? fmt(c.last) : '–';
    $('.js-again').disabled = !c.last;
    $('.js-again').style.opacity = c.last ? '' : '.45';
    prices.forEach(el => {
      el.textContent = fmt(Math.round(+el.dataset.base * c.k));
      if (flash) {
        el.classList.add('flash');
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('flash')));
      }
    });
    $$('.switch button').forEach(b => b.classList.toggle('is-on', b.dataset.cust === key));
  };
  $$('.switch button').forEach(b => b.addEventListener('click', () => setCust(b.dataset.cust, true)));
  setCust('novak', false);

  /* objednat znovu */
  const toast = $('.js-toast');
  let t;
  $('.js-again').addEventListener('click', () => {
    const cart = $('.js-cart');
    cart.textContent = '38';
    toast.classList.add('on');
    clearTimeout(t);
    t = setTimeout(() => { toast.classList.remove('on'); cart.textContent = '3'; }, 2200);
  });

  /* formulář (v návrhu zatím bez odesílání) */
  const form = $('.form');
  form.addEventListener('submit', e => {
    e.preventDefault();
    let ok = true;
    $$('[required]', form).forEach(el => {
      const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
      el.classList.toggle('is-bad', bad);
      if (bad && ok) { el.focus(); ok = false; }
    });
    if (!ok) return;
    $('.form__ok', form).hidden = false;
    $('button[type=submit]', form).disabled = true;
  });

  $('.js-year').textContent = new Date().getFullYear();
})();
