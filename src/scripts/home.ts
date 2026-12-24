// The homepage: what the particles show, and how sections arrive.
import { initConstellation, pulse } from './constellation';

const clamp = (v: number) => Math.min(1, Math.max(0, v));

export function initHome() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  initConstellation();

  // ── hero: tap the card, get an approval ─────────────────
  const tap = document.querySelector<HTMLButtonElement>('[data-tap]');
  const card = document.querySelector<HTMLElement>('[data-tap-card]');
  const say = document.querySelector<HTMLElement>('[data-tap-say]');
  if (tap && card) {
    const rest = say?.textContent || '';
    let busy = false;
    const run = () => {
      if (busy) return;
      busy = true;
      pulse(card);
      if (say) say.textContent = 'Reading card';
      window.setTimeout(() => {
        card.dataset.stars = 'check';
        tap.classList.add('is-ok');
        if (say) say.textContent = 'Approved';
      }, 620);
      window.setTimeout(() => {
        card.dataset.stars = 'card';
        tap.classList.remove('is-ok');
        if (say) say.textContent = rest;
      }, 3500);
      window.setTimeout(() => (busy = false), 4700);
    };
    tap.addEventListener('click', run);
  }

  // ── products: the sky shows the mark of the open tab ────
  const mark = document.querySelector<HTMLElement>('[data-suite-mark]');
  const tabs = Array.from(document.querySelectorAll<HTMLElement>('#suite [role="tab"]'));
  if (mark && tabs.length) {
    const sync = () => {
      const src = tabs.find((t) => t.getAttribute('aria-selected') === 'true')?.querySelector('img')?.getAttribute('src');
      if (src && mark.dataset.stars !== `mark:${src}`) mark.dataset.stars = `mark:${src}`;
    };
    tabs.forEach((t) => new MutationObserver(sync).observe(t, { attributes: true, attributeFilter: ['aria-selected'] }));
    sync();
  }

  // ── agents: a name in the stars ─────────────────────────
  const sky = document.querySelector<HTMLElement>('[data-name-sky]');
  const field = document.querySelector<HTMLInputElement>('[data-name-input]');
  if (sky && field) {
    const names = (sky.dataset.names || '').split('|').filter(Boolean);
    let turn = 0;
    let mine = false;
    let near = false;
    let timer = 0;
    const show = (name: string) => {
      sky.dataset.stars = `text:${name}`;
    };
    const next = () => {
      window.clearTimeout(timer);
      if (mine || !near || reduced || names.length < 2) return;
      timer = window.setTimeout(() => {
        turn = (turn + 1) % names.length;
        show(names[turn]);
        next();
      }, 4600);
    };
    new IntersectionObserver(([e]) => {
      near = e.isIntersecting;
      next();
    }, { threshold: 0.4 }).observe(sky);
    field.addEventListener('input', () => {
      window.clearTimeout(timer);
      const typed = field.value.trim();
      mine = !!typed;
      timer = window.setTimeout(() => {
        show(typed || names[turn]);
        if (!typed) next();
      }, 160);
    });
    field.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        pulse(sky);
      }
    });
  }

  if (reduced) return;

  // ── how sections arrive and leave ───────────────────────
  const depart = Array.from(document.querySelectorAll<HTMLElement>('[data-depart]'));
  const stand = Array.from(document.querySelectorAll<HTMLElement>('[data-stand]'));
  const sheet = Array.from(document.querySelectorAll<HTMLElement>('[data-sheet]'));
  let queued = false;
  const place = () => {
    queued = false;
    const vh = window.innerHeight;
    // hero copy lifts away faster than the page
    // (on narrow screens the hero is a column, so its parts leave with the page)
    const column = window.innerWidth <= 980;
    depart.forEach((el) => {
      const p = column ? 0 : clamp((window.scrollY / (vh * 0.75)) * parseFloat(el.dataset.depart || '1'));
      el.style.transform = p ? `translate3d(0,${(-p * vh * 0.12).toFixed(1)}px,0)` : '';
      el.style.opacity = p ? String(1 - p * p) : '';
      el.style.visibility = p === 1 ? 'hidden' : '';
    });
    // the product screen stands up as it comes in
    stand.forEach((el) => {
      const r = (el.parentElement || el).getBoundingClientRect();
      if (r.top > vh * 1.2 || r.bottom < 0) return;
      const p = 1 - clamp((vh - r.top) / (vh * 0.62));
      const e = p * p;
      el.style.transform = e > 0.001 ? `perspective(1500px) rotateX(${(e * 38).toFixed(2)}deg) scale(${(1 - e * 0.1).toFixed(4)})` : '';
    });
    // the paper sheet opens out to full width
    sheet.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < 0) return;
      const p = 1 - clamp((vh - r.top) / (vh * 0.8));
      el.style.clipPath = p > 0.001 && r.top < vh * 1.1 ? `inset(0 ${(p * 9).toFixed(2)}% round ${(24 + p * 40).toFixed(0)}px)` : '';
    });
  };
  const ask = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(place);
  };
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  place();
}
