(() => {
  'use strict';

  const root = document.documentElement;
  const hero = document.querySelector('#hero');
  const flavors = document.querySelector('#flavors');
  const showcase = flavors.querySelector('.showcase');
  const reel = flavors.querySelector('.reel');
  const slides = [...reel.children];
  const dots = [...flavors.querySelectorAll('.dots a')];
  const header = document.querySelector('.site-header');
  const sun = hero.querySelector('.sun');
  const cups = hero.querySelector('.cups');
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const { gsap, ScrollTrigger } = window;
  const finalDot = dots[dots.length - 1];
  const finalName = finalDot.getAttribute('aria-label');
  const skip = flavors.querySelector('.skip');
  let current = 0;
  let driving = false;
  let roll;
  const images = slides.map(slide => slide.querySelector('img'));
  const labelParts = reel.querySelectorAll('span');

  function clearRoll() {
    roll?.kill();
    gsap.set(slides, { clearProps: 'visibility' });
    gsap.set([...images, ...labelParts], { clearProps: 'transform,opacity' });
  }

  function select(index, animate = false) {
    const old = slides[current];
    const next = slides[index];
    const direction = index > current ? 1 : -1;
    current = index;
    finalDot.setAttribute('aria-label', index === slides.length - 1 ? skip.getAttribute('aria-label') : finalName);
    showcase.style.setProperty('--sky', next.style.getPropertyValue('--sky'));
    showcase.style.setProperty('--text', next.style.getPropertyValue('--text'));
    slides.forEach((slide, i) => {
      slide.classList.toggle('active', i === index);
      slide.inert = driving && i !== index;
      if (i === index) dots[i].setAttribute('aria-current', 'true');
      else dots[i].removeAttribute('aria-current');
    });
    if (!animate || old === next) return;

    // Never let a fast scroll leave a third scoop on the stage.
    clearRoll();
    const out = old.querySelector('img');
    const incoming = next.querySelector('img');
    roll = gsap.timeline({ defaults: { duration: .7, ease: 'power2.inOut' } })
      .set(old, { visibility: 'visible' })
      .set(old.querySelectorAll('span'), { opacity: 0 })
      .to(out, { x: -direction * innerWidth, rotation: -direction * 100 }, 0)
      .from(incoming, { x: direction * innerWidth, rotation: direction * 100 }, 0)
      .from(next.querySelectorAll('span'), { opacity: 0, y: 24, duration: .45 }, .15)
      .set(old, { clearProps: 'visibility' })
      .set([out, incoming, ...old.querySelectorAll('span')], { clearProps: 'transform,opacity' });
  }

  function goTo(index) {
    if (driving) {
      const range = flavors.offsetHeight - showcase.offsetHeight;
      const position = index === 0 ? 0 : (index + .5) / slides.length;
      window.scrollTo(0, flavors.offsetTop + range * position);
      select(index, true);
    } else {
      reel.scrollTo({ left: index * reel.clientWidth, behavior: motion.matches ? 'smooth' : 'instant' });
    }
  }

  dots.forEach((dot, index) => {
    dot.addEventListener('click', event => {
      event.preventDefault();
      if (index === current && index === slides.length - 1) {
        skip.click();
        return;
      }
      goTo(index);
    });
    dot.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      let target = index + (event.key === 'ArrowRight' ? 1 : -1);
      if (event.key === 'Home') target = 0;
      if (event.key === 'End') target = dots.length - 1;
      target = Math.max(0, Math.min(target, dots.length - 1));
      dots[target].focus({ preventScroll: true });
      goTo(target);
    });
  });
  reel.addEventListener('scroll', () => {
    if (driving) return;
    if (!reel.clientWidth) return;
    const fraction = Math.min(slides.length - 1, Math.max(0, reel.scrollLeft / reel.clientWidth));
    const index = Math.round(fraction);
    if (index !== current) select(index);
    if (motion.matches) {
      images.forEach((image, i) => {
        if (Math.abs(i - fraction) < 1.1) image.style.rotate = (i - fraction) * 60 + 'deg';
      });
    }
  }, { passive: true });

  function updateHeader() {
    header.classList.toggle('solid', window.scrollY > 20);
  }
  window.addEventListener('scroll', updateHeader, { passive: true });
  updateHeader();
  select(0);

  if (!gsap || !ScrollTrigger) {
    sun.disabled = true;
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  const media = gsap.matchMedia();
  // Defer the renderer and geometry until the original photo has painted.
  media.add('(prefers-reduced-motion: no-preference)', () => {
    const controller = new AbortController();
    async function enhance() {
      if (controller.signal.aborted || navigator.connection?.saveData || !window.WebGL2RenderingContext) return;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
      if (!context) return;
      try {
        const { mountSorbet } = await import('./sorbet.js');
        if (!controller.signal.aborted) await mountSorbet(sun, canvas, context, controller.signal);
      } catch (error) {
        if (!controller.signal.aborted) console.warn('Orange sorbet: using the original photo.', error);
      }
    }
    const start = () => requestAnimationFrame(() => requestAnimationFrame(enhance));
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true, signal: controller.signal });
    return () => controller.abort();
  });

  const title = hero.querySelector('h1');
  const original = title.textContent;
  const words = original.trim().split(' ').map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  title.replaceChildren(words[0], ' ', words[1], original.slice(original.trimEnd().length));

  media.add('(prefers-reduced-motion: no-preference) and (min-height: 650px)', () => {
    root.classList.add('cinema');
    const intro = gsap.from(sun.querySelector('.solar-body'), {
      y: innerHeight, duration: 1.4, ease: 'power3.out'
    });
    const exposure = hero.querySelector('.exposure');
    const message = hero.querySelector('.message');
    const controls = [message, sun, hero.querySelector('.next')];
    cups.inert = true;
    const shot = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: hero, start: 'top top', end: 'bottom bottom', scrub: .6,
        onUpdate: self => { if (self.progress > .02) intro.progress(1); }
      },
      onUpdate() {
        const turn = Math.min(1, this.progress() / .54);
        if (Number(sun.dataset.turn) !== turn) {
          sun.dataset.turn = turn;
          sun.dispatchEvent(new Event('sorbetturn'));
        }
        const zoomed = this.progress() > .16;
        controls.forEach(el => { el.inert = zoomed; });
        cups.inert = this.progress() < .78;
        exposure.style.pointerEvents = cups.inert ? 'none' : 'auto';
      }
    });
    shot.to(words, { x: i => (i ? 1 : -1) * innerWidth, duration: .44 }, .05)
      .to([message, '.next'], { opacity: 0, y: -24, duration: .12 }, .04)
      .to(sun, { scale: 4.5, duration: .38 }, .16)
      .to(exposure, { autoAlpha: 1, duration: .14 }, .44)
      .fromTo('.passion', { scale: 3 }, { scale: 1, duration: .2 }, .47)
      .fromTo(cups, { autoAlpha: 0, scale: 1.18 }, { autoAlpha: 1, scale: 1, duration: .22 }, .65)
      .to('.sky', { background: 'linear-gradient(#fff8ee,#fff8ee)', duration: .2 }, .8);
    gsap.to('.solar-track i', {
      y: () => innerHeight * .74, ease: 'none',
      scrollTrigger: { start: 0, end: 'max', scrub: .6, invalidateOnRefresh: true }
    });
    return () => {
      root.classList.remove('cinema');
      controls.forEach(el => { el.inert = false; });
      cups.inert = false;
      exposure.style.pointerEvents = '';
    };
  });

  motion.addEventListener('change', () => {
    images.forEach(image => { image.style.rotate = ''; });
    sun.disabled = !motion.matches;
  });
  sun.disabled = !motion.matches;
  sun.addEventListener('click', () => {
    if (!motion.matches) return;
    gsap.to(sun.querySelector('.solar-body'), {
      scaleX: 1.08, scaleY: .87, transformOrigin: '50% 100%', duration: .38,
      yoyo: true, repeat: 1, ease: 'power2.inOut', overwrite: 'auto'
    });
  });

  media.add('(min-width: 1024px) and (min-height: 650px) and (pointer: fine) and (prefers-reduced-motion: no-preference)', () => {
    driving = true;
    root.classList.add('scrolling');
    reel.scrollLeft = 0;
    slides.forEach(slide => { slide.querySelector('img').style.rotate = ''; });
    select(current);
    ScrollTrigger.create({
      trigger: flavors, start: 'top top', end: 'bottom bottom',
      onUpdate: self => {
        const next = Math.min(slides.length - 1, Math.floor(self.progress * slides.length));
        if (next !== current) select(next, true);
      }
    });
    return () => {
      driving = false;
      clearRoll();
      root.classList.remove('scrolling');
      select(current);
      reel.scrollLeft = current * reel.clientWidth;
    };
  });
  ScrollTrigger.refresh();
  // Restore deep links after sticky scene heights have been established.
  if (location.hash) {
    document.fonts.ready.then(() => {
      const target = document.getElementById(location.hash.slice(1));
      if (target && !target.closest('.reel')) target.scrollIntoView();
    });
  }
})();
