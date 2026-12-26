(() => {
  'use strict';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const mobileMQ = window.matchMedia('(max-width: 959px)');
  /* ---------- Mobile menu ---------- */
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('site-nav');
  const setMenu = open => {
    toggle.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
    document.querySelector('#smooth-wrapper').inert = open;
    document.getElementById('fab').inert = open;
    document.documentElement.classList.toggle('menu-open', open);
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

  const contact = document.getElementById('contact');
  if (contact) {
    const posters = document.querySelector(".posters");
    const syncFab = () => {
      const atEnd = contact.getBoundingClientRect().top <= 90;
      if (atEnd && fab.classList.contains('open')) setFab(false);
      fab.hidden = atEnd;
      const bounds = posters?.getBoundingClientRect();
      fab.classList.toggle("beside-posters", !!bounds && bounds.top < innerHeight && bounds.bottom > innerHeight - 90);
    };
    window.addEventListener('scroll', syncFab, { passive: true });
    window.addEventListener('resize', syncFab);
    syncFab();
  }

  /* ---------- Partner map ---------- */
  const pmap = document.querySelector('.pmap');
  if (pmap) {
    const pins = [...pmap.querySelectorAll('.pin')];
    const cards = [...document.querySelectorAll('.pcard')];
    const setActive = id => {
      pins.forEach(p => {
        const on = p.dataset.place === id;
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

    pins.forEach(p => {
      p.addEventListener('click', () => {
        setActive(p.dataset.place);
        const card = cards.find(c => c.dataset.place === p.dataset.place);
        if (card && mobileMQ.matches) card.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center' });
      });
      p.addEventListener('focus', () => setActive(p.dataset.place));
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

      window.ScrollTrigger?.refresh();
    };
    chips.forEach(c => c.addEventListener('click', () => {
      showCat(c.dataset.cat);
      const bar = c.parentElement;
      bar.scrollLeft += c.getBoundingClientRect().left - innerWidth / 2 + c.offsetWidth / 2;
      document.getElementById('catalog').scrollIntoView();
    }));
    function revealFlavor(hash) {
      const card = document.getElementById(hash.slice(1));
      if (!card?.classList.contains('fl-card')) return;
      if (card.closest('.flv-group').hidden) showCat('all');
      card.scrollIntoView({ block: 'start' });
    }
    document.querySelectorAll('.reel a').forEach(link => {
      link.addEventListener('click', () => revealFlavor(link.hash));
    });
    window.addEventListener('hashchange', () => revealFlavor(location.hash));
    window.addEventListener('load', () => revealFlavor(location.hash), { once: true });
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

  window.addEventListener('scroll', markActive, { passive: true });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(markActive, { rootMargin: '-34% 0px -60% 0px' });
    sections.forEach(section => observer.observe(section));
  }
  markActive();
})();
