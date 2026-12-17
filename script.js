const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

/* ---------- Hero: o D se abre até virar a sala inteira ---------- */
{
  const hero = $('.hero');
  const stage = $('.hero__stage');
  const door = $('.hero__door');
  const copy = $('.hero__copy');
  const caption = $('.hero__caption');
  const photo = $('.hero__photo');
  const nav = $('.nav');
  const float = $('.float');
  const foot = $('.foot');
  let max = 20;
  let ticking = false;

  // Escala necessária para a haste do D cobrir a tela toda, medida na tela real.
  const measure = () => {
    door.style.transform = '';
    const d = door.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    const ox = d.left - s.left + d.width * 0.253;
    const oy = d.top - s.top + d.height * 0.5;
    const halfW = d.width * 0.125;
    const halfH = d.height * 0.36;
    max = Math.max(Math.max(ox, s.width - ox) / halfW, Math.max(oy, s.height - oy) / halfH) * 1.08;
  };

  const paint = () => {
    ticking = false;
    const r = hero.getBoundingClientRect();
    const past = r.bottom < 80;
    nav.classList.toggle('is-solid', past);
    float.classList.toggle('is-on', past && foot.getBoundingClientRect().top > innerHeight);
    if (reduce.matches) return;
    if (r.bottom < 0) return;

    const p = clamp(-r.top / (r.height - innerHeight));
    const open = clamp(p / 0.78);
    // Exponencial: o zoom parece constante em vez de disparar no final.
    door.style.transform = `scale(${Math.pow(max, open * open * (3 - 2 * open))})`;
    door.style.visibility = open >= 1 ? 'hidden' : 'visible';
    photo.style.transform = `scale(${1.1 - 0.1 * open})`;

    const out = clamp(p / 0.22);
    copy.style.opacity = 1 - out;
    copy.style.transform = `translateY(${-40 * out}px)`;
    copy.style.visibility = out >= 1 ? 'hidden' : 'visible';

    const cap = clamp((p - 0.72) / 0.16);
    caption.style.opacity = cap;
    caption.style.transform = `translateY(${24 * (1 - cap)}px)`;
  };

  const request = () => {
    if (!ticking) { ticking = true; requestAnimationFrame(paint); }
  };
  const reset = () => {
    if (reduce.matches) [door, photo, copy, caption].forEach((el) => el.removeAttribute('style'));
    else measure();
    request();
  };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', reset);
  reduce.addEventListener('change', reset);
  reset();
}

/* ---------- Entradas ---------- */
{
  const seen = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      seen.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });
  // Um elemento com clip-path fechado não conta como visível: observa o pai.
  $$('.reveal, .score').forEach((el) => seen.observe(el));
  const veil = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      $$(':scope > .unveil', e.target).forEach((el) => el.classList.add('is-in'));
      veil.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -15% 0px' });
  // Pelo mesmo motivo o lazy nativo só baixaria a foto com a cortina já abrindo: antecipa.
  const near = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      $$(':scope > .unveil', e.target).forEach((el) => { el.loading = 'eager'; });
      near.unobserve(e.target);
    });
  }, { rootMargin: '900px 0px' });
  new Set($$('.unveil').map((el) => el.parentElement)).forEach((el) => { veil.observe(el); near.observe(el); });
}

/* ---------- Ampliação ---------- */
const box = $('.box');
const openBox = (() => {
  const img = $('.box__img');
  const text = $('.box__text');
  let list = [];
  let at = 0;
  const show = (i) => {
    at = (i + list.length) % list.length;
    img.src = list[at].src;
    img.alt = list[at].alt;
    text.textContent = list[at].text;
  };
  const step = (n) => show(at + n);
  $('[data-prev]', box).onclick = () => step(-1);
  $('[data-next]', box).onclick = () => step(1);
  $('[data-close]', box).onclick = () => box.close();
  box.addEventListener('click', (e) => { if (e.target === box || e.target === img) box.close(); });
  box.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
  return (items, i) => { list = items; show(i); box.showModal(); };
})();

/* ---------- Projeto em destaque ---------- */
{
  const viewer = $('.viewer');
  const thumbs = $$('.thumbs button');
  const items = thumbs.map((b) => ({ src: b.dataset.src, alt: $('img', b).alt, text: b.dataset.text }));
  let at = 0;

  const select = async (i) => {
    if (i === at) return;
    const from = at;
    at = i;
    thumbs.forEach((b, n) => b.setAttribute('aria-pressed', n === i));
    const next = new Image();
    next.src = items[i].src;
    next.alt = items[i].alt;
    try { await next.decode(); } catch { /* mostra assim que carregar */ }
    if (at !== i) return;
    viewer.append(next);
    const tidy = () => { while (viewer.children.length > 1 && viewer.lastElementChild === next) viewer.firstElementChild.remove(); };
    const side = i > from ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
    const frames = reduce.matches ? [{ opacity: 0 }, { opacity: 1 }] : [{ clipPath: side }, { clipPath: 'inset(0)' }];
    next.animate(frames, { duration: reduce.matches ? 200 : 620, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' }).finished.then(tidy, () => {});
  };
  thumbs.forEach((b, i) => { b.onclick = () => select(i); });
  viewer.onclick = () => openBox(items, at);
}

/* ---------- Trilho de projetos ---------- */
{
  const rail = $('.rail');
  const cards = $$('button', rail);
  const items = cards.map((b) => ({ src: $('img', b).getAttribute('src'), alt: $('img', b).alt, text: `${$('strong', b).textContent}. ${$('.credit', b).textContent}` }));
  const prev = $('[data-rail="-1"]');
  const next = $('[data-rail="1"]');
  let dragged = false;

  const sync = () => {
    prev.disabled = rail.scrollLeft < 8;
    next.disabled = rail.scrollLeft > rail.scrollWidth - rail.clientWidth - 8;
  };
  [prev, next].forEach((b) => {
    b.onclick = () => rail.scrollBy({ left: Number(b.dataset.rail) * rail.clientWidth * 0.6, behavior: reduce.matches ? 'auto' : 'smooth' });
  });
  rail.addEventListener('scroll', sync, { passive: true });
  addEventListener('resize', sync);
  addEventListener('load', sync);
  sync();

  // Arrastar com o mouse; no toque o scroll nativo já resolve.
  rail.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const x = e.clientX;
    const left = rail.scrollLeft;
    dragged = false;
    const move = (m) => {
      if (Math.abs(m.clientX - x) > 5) { dragged = true; rail.classList.add('is-drag'); }
      if (dragged) rail.scrollLeft = left - (m.clientX - x);
    };
    const up = () => {
      rail.classList.remove('is-drag');
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  rail.addEventListener('dragstart', (e) => e.preventDefault());
  cards.forEach((b, i) => {
    b.onclick = (e) => {
      if (dragged && e.detail) { dragged = false; return; }
      openBox(items, i);
    };
  });
}

/* ---------- Dois caminhos ---------- */
{
  const paths = $('.paths');
  const tabs = $$('.switch button');
  const cta = $('.paths .btn');
  const set = (tab) => {
    paths.dataset.path = tab.dataset.to;
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute('aria-pressed', on);
      $(`#passos-${t.dataset.to}`).hidden = !on;
    });
    cta.href = `https://wa.me/5544999047897?text=${encodeURIComponent(tab.dataset.msg)}`;
    $('span', cta).textContent = tab.dataset.cta;
  };
  tabs.forEach((t) => { t.onclick = () => set(t); });
}

/* ---------- Aberto agora (horário de Palotina) ---------- */
{
  const el = $('.open');
  const update = () => {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((p) => [p.type, p.value]));
    const t = Number(parts.hour) * 60 + Number(parts.minute);
    const morning = t >= 480 && t < 720;
    const open = parts.weekday === 'Sun' ? false : parts.weekday === 'Sat' ? morning : morning || (t >= 810 && t < 1080);
    el.textContent = open ? 'Aberta agora' : 'Fechada agora';
    el.classList.toggle('is-open', open);
    el.hidden = false;
  };
  update();
  setInterval(update, 60000);
}
