(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMQ = window.matchMedia('(max-width: 767px)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ---------- Reveal on scroll ---------- */
  const revealEls = document.querySelectorAll('[data-reveal]');
  if (reduceMotion.matches || !('IntersectionObserver' in window)) {
    revealEls.forEach(el => el.classList.add('in'));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.18, rootMargin: '0px 0px -4% 0px' });
    revealEls.forEach(el => io.observe(el));
    // Safety net: anything already on screen shows even if observer callbacks are delayed.
    setTimeout(() => {
      revealEls.forEach(el => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('in');
      });
    }, 400);
  }

  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.querySelector('#smooth-wrapper').inert = open;
    document.getElementById('fab').inert = open;
    document.documentElement.classList.toggle('menu-open', open);
    window.ScrollSmoother?.get()?.paused(open);
  };
  window.matchMedia('(max-width: 1099px)').addEventListener('change', () => setMenu(false));
  document.querySelector('.brand').addEventListener('click', () => setMenu(false));
  toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });

  /* ---------- Floating contact button ---------- */
  const fab = document.getElementById('fab');
  const fabToggle = fab.querySelector('.fab-toggle');
  const setFab = open => {
    fab.classList.toggle('open', open);
    fabToggle.setAttribute('aria-expanded', String(open));
  };
  fabToggle.addEventListener('click', () => {
    const open = !fab.classList.contains('open');
    setFab(open);
    if (open) fab.querySelector('.fab-item').focus({ preventScroll: true });
  });
  fab.addEventListener('click', e => { if (e.target.closest('.fab-item')) setFab(false); });
  document.addEventListener('click', e => { if (!fab.contains(e.target)) setFab(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && fab.classList.contains('open')) {
      setFab(false);
      fabToggle.focus();
    }
  });

  /* ---------- Partner map: pins drop in; cards and pins highlight each other ---------- */
  const pmap = document.querySelector('.pmap');
  if (pmap) {
    const pins = [...pmap.querySelectorAll('.pin')];
    const cards = [...document.querySelectorAll('.pcard')];
    const drop = () => pmap.classList.add('dropped');
    if (reduceMotion.matches || !('IntersectionObserver' in window)) drop();
    else {
      const mio = new IntersectionObserver(es => {
        if (es.some(e => e.isIntersecting)) { drop(); mio.disconnect(); }
      }, { threshold: 0.3 });
      mio.observe(pmap);
    }
    const setActive = id => {
      pins.forEach(p => {
        const on = p.dataset.place === id;
        if (on && !p.classList.contains('active')) {
          p.classList.remove('ping');
          void p.offsetWidth;
          p.classList.add('ping');
        }
        p.classList.toggle('active', on);
      });
      cards.forEach(c => c.classList.toggle('active', c.dataset.place === id));
    };
    cards.forEach(c => {
      c.addEventListener('mouseenter', () => setActive(c.dataset.place));
      c.addEventListener('focus', () => setActive(c.dataset.place));
      c.addEventListener('click', () => {
        setActive(c.dataset.place);
        // On phones the map scrolls away above the list; bring it back into view.
        if (mobileMQ.matches) pmap.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      });
      c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.click(); } });
    });
    document.querySelector('.plist').addEventListener('mouseleave', () => setActive(null));
    pins.forEach(p => {
      p.addEventListener('click', () => {
        setActive(p.dataset.place);
        const card = cards.find(c => c.dataset.place === p.dataset.place);
        if (card && mobileMQ.matches) card.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      });
      p.addEventListener('mouseenter', () => setActive(p.dataset.place));
    });
  }

  /* ---------- Flavors: category chips filter the list ---------- */
  const flvGroups = document.querySelector('.flv-groups');
  if (flvGroups) {
    const chips = [...document.querySelectorAll('.flv-chip')];
    const groups = [...flvGroups.querySelectorAll('.flv-group')];
    const showCat = cat => {
      chips.forEach(c => c.setAttribute('aria-pressed', String(c.dataset.cat === cat)));
      groups.forEach(g => { g.hidden = cat !== 'all' && g.dataset.cat !== cat; });
      flvGroups.classList.remove('swap');
      void flvGroups.offsetWidth;
      flvGroups.classList.add('swap');
      window.ScrollTrigger?.refresh();
    };
    chips.forEach(c => c.addEventListener('click', () => {
      showCat(c.dataset.cat);
      c.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest', inline: 'center' });
    }));
    // A best-seller photo links to its card; make sure that card's category is showing.
    document.querySelectorAll('.fb-link').forEach(a => a.addEventListener('click', () => {
      const card = document.querySelector(a.getAttribute('href'));
      const group = card && card.closest('.flv-group');
      if (group && group.hidden) showCat('all');
    }));
  }

  /* ---------- Active section in menu ---------- */
  const navLinks = [...nav.querySelectorAll('a[href^="#"]')];
  const sections = navLinks.map(a => document.querySelector(a.getAttribute('href')));
  const markActive = () => {
    const line = window.innerHeight * 0.35;
    let current = null;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= line) current = i; });
    navLinks.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  };

  /* ---------- Lightbox ---------- */
  const lb = document.getElementById('lightbox');
  const lbImg = lb.querySelector('.lb-img');
  let lastTrigger = null;
  document.querySelectorAll('.zoom').forEach(btn => {
    btn.addEventListener('click', () => {
      const img = btn.querySelector('img');
      lastTrigger = btn;
      lbImg.src = btn.dataset.full;
      lbImg.width = btn.dataset.w;
      lbImg.height = btn.dataset.h;
      lbImg.alt = img ? img.alt : '';
      document.body.classList.add('lb-open');
      lb.showModal();
    });
  });
  const stage = lb.querySelector('.lb-stage');
  const ZOOM = 2.5;
  const unzoom = () => {
    stage.classList.remove('zoomed');
    lbImg.style.width = '';
  };
  // Tap/click the image to zoom in at that spot; tap again to fit the screen.
  let down = null;
  let drag = null;
  stage.addEventListener('pointerdown', e => {
    down = [e.clientX, e.clientY];
    if (e.pointerType === 'mouse' && stage.classList.contains('zoomed')) {
      drag = [e.clientX, e.clientY, stage.scrollLeft, stage.scrollTop];
      stage.setPointerCapture(e.pointerId);
    }
  });
  stage.addEventListener('pointermove', e => {
    if (!drag) return;
    stage.scrollLeft = drag[2] - (e.clientX - drag[0]);
    stage.scrollTop = drag[3] - (e.clientY - drag[1]);
  });
  stage.addEventListener('pointerup', () => { drag = null; });
  stage.addEventListener('click', e => {
    const moved = down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8;
    if (moved) return;
    if (e.target !== lbImg) {
      if (!stage.classList.contains('zoomed')) lb.close();
      else unzoom();
      return;
    }
    if (stage.classList.contains('zoomed')) {
      unzoom();
      return;
    }
    const r = lbImg.getBoundingClientRect();
    const fx = (e.clientX - r.left) / r.width;
    const fy = (e.clientY - r.top) / r.height;
    const w = r.width * ZOOM;
    stage.classList.add('zoomed');
    lbImg.style.width = w + 'px';
    const h = r.height * ZOOM;
    stage.scrollLeft = fx * w - stage.clientWidth / 2;
    stage.scrollTop = fy * h - stage.clientHeight / 2;
  });
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('close', () => {
    document.body.classList.remove('lb-open');
    unzoom();
    lbImg.removeAttribute('src');
    if (lastTrigger) lastTrigger.focus();
  });

  /* ---------- Package card tilt ---------- */
  document.querySelectorAll('.pkg-card').forEach(card => {
    const tilt = card.querySelector('.tilt');
    card.addEventListener('pointermove', e => {
      if (!finePointer.matches || reduceMotion.matches || e.pointerType !== 'mouse') return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.classList.add('tilting');
      tilt.style.setProperty('--ry', (x * 10).toFixed(2) + 'deg');
      tilt.style.setProperty('--rx', (-y * 8).toFixed(2) + 'deg');
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      tilt.style.setProperty('--ry', '0deg');
      tilt.style.setProperty('--rx', '0deg');
    });
  });

  window.addEventListener('scroll', markActive, { passive: true });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(markActive, { rootMargin: '-34% 0px -60% 0px' });
    sections.forEach(section => observer.observe(section));
  }
  markActive();
})();
