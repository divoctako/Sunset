document.fonts.ready.then(() => {
  const { gsap, ScrollTrigger, ScrollSmoother, SplitText, MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin } = window;
  const plugins = [ScrollTrigger, ScrollSmoother, SplitText, MorphSVGPlugin, DrawSVGPlugin, MotionPathPlugin];
  if (!gsap || !plugins.every(Boolean)) return;
  gsap.registerPlugin(...plugins);

  const media = gsap.matchMedia();
  const rail = document.querySelector('.flv-best');
  const menu = document.querySelector('.site-nav');
  const toggle = document.querySelector('.nav-toggle');

  media.add('(prefers-reduced-motion: no-preference)', () => {
    const title = SplitText.create('.stage h1', { type: 'words,chars' });
    const about = SplitText.create('#about .sec-title', { type: 'words' });
    gsap.timeline()
      .from('.wafer', { yPercent: 45, opacity: 0, duration: .45 })
      .from('.sundae img', { yPercent: -95, scale: .6, opacity: 0, stagger: .18, ease: 'back.out(1.6)' }, .15)
      .from(title.chars, { yPercent: 35, opacity: 0, stagger: .035, ease: 'back.out(2)' }, .1)
      .from('.ink path,.smile path', { drawSVG: 0, duration: .85 }, .45);

    gsap.from(about.words, {
      scrollTrigger: { trigger: '#about', start: 'top 75%' },
      y: 30, opacity: 0, stagger: .12
    });
    gsap.from('.pm-th', {
      scrollTrigger: { trigger: '.pmap', start: 'top 85%' },
      drawSVG: 0, stroke: '#a94700', duration: 1.8
    });
    gsap.to('.melt path', {
      scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'top 35%', scrub: true },
      morphSVG: 'M0 0H100V8 Q90 26 80 8 T60 10 T40 9 T20 11 T0 9Z'
    });
    gsap.to('.progress', {
      scaleX: 1, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true }
    });
    const onToggle = () => {
      if (menu.classList.contains('open')) {
        gsap.fromTo(menu.querySelectorAll('li'), { y: 24, opacity: 0 },
          { y: 0, opacity: 1, stagger: .045, duration: .32, overwrite: true, clearProps: 'all' });
      }
    };
    toggle.addEventListener('click', onToggle);
    return () => {
      toggle.removeEventListener('click', onToggle);
      title.revert();
      about.revert();
    };
  });

  media.add('(min-width: 1100px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)', () => {
    const smoother = ScrollSmoother.create({ smooth: .85, smoothTouch: 0 });
    gsap.timeline({ scrollTrigger: {
      trigger: '.stage', pin: true, start: 'top top', end: '+=65%', scrub: true
    } })
      .to('.left', { motionPath: [{ x: '-8vw', y: '-7vh' }, { x: '-38vw', y: '12vh' }], rotation: -65 }, 0)
      .to('.right', { motionPath: [{ x: '9vw', y: '6vh' }, { x: '38vw', y: '-16vh' }], rotation: 60 }, 0)
      .to('.sundae', { rotation: -18, yPercent: -25, scale: .75 }, 0)
      .to('.stage h1,.ink', { yPercent: -75, opacity: 0 }, 0)
      .to('.tide path', { morphSVG: 'M0 32 C280 -35 715 185 1000 18 L1000 150 H0 Z' }, 0);

    gsap.fromTo('.about-media', { y: 50 }, {
      y: -50, scrollTrigger: { trigger: '#about', scrub: true }
    });
    gsap.from('#wholesale .col-media,#wholesale .col-text', {
      xPercent: i => i ? 30 : -30, opacity: 0,
      scrollTrigger: { trigger: '#wholesale', start: 'top 85%', end: 'top 35%', scrub: true }
    });
    gsap.from('.pkg-card', {
      xPercent: i => i ? -53 : 53, rotation: i => i ? 7 : -7,
      scrollTrigger: { trigger: '.pkg-cards', start: 'top bottom', end: 'top 35%', scrub: true }
    });
    gsap.from('.event-photo', {
      clipPath: 'inset(16% 22% round 40px)',
      scrollTrigger: { trigger: '.event-photo', start: 'top 90%', end: 'top top', scrub: true }
    });

    const distance = () => rail.scrollWidth - rail.clientWidth;
    gsap.set(rail, { scrollSnapType: 'none' });
    gsap.fromTo(rail, { scrollLeft: 0 }, {
      scrollLeft: distance, ease: 'none',
      scrollTrigger: {
        trigger: rail, pin: true,
        start: 'center center', end: () => '+=' + distance(), scrub: true, invalidateOnRefresh: true
      }
    });

    const jump = () => {
      const target = document.getElementById(location.hash.slice(1));
      if (target) smoother.scrollTo(target, false, 'top 92px');
    };
    window.addEventListener('hashchange', jump);
    if (location.hash) requestAnimationFrame(jump);

    const dot = document.querySelector('.pointer');
    const moveX = gsap.quickTo(dot, 'x', { duration: .18 });
    const moveY = gsap.quickTo(dot, 'y', { duration: .18 });
    function follow(event) {
      if (event.pointerType !== 'mouse') return;
      moveX(event.clientX);
      moveY(event.clientY);
      dot.style.opacity = event.target.closest('a,button') ? 0 : 1;
    }
    function attract(event) {
      const button = event.currentTarget;
      const box = button.getBoundingClientRect();
      gsap.to(button, {
        x: (event.clientX - box.left - box.width / 2) * .12,
        y: (event.clientY - box.top - box.height / 2) * .2,
        duration: .2, overwrite: true
      });
    }
    const release = event => gsap.to(event.currentTarget, { x: 0, y: 0, overwrite: true });
    const buttons = document.querySelectorAll('.cta,.site-nav li:last-child a');
    buttons.forEach(button => {
      button.addEventListener('pointermove', attract);
      button.addEventListener('pointerleave', release);
    });
    window.addEventListener('pointermove', follow);
    return () => {
      window.removeEventListener('pointermove', follow);
      dot.style.opacity = 0;
      buttons.forEach(button => {
        button.removeEventListener('pointermove', attract);
        button.removeEventListener('pointerleave', release);
        gsap.set(button, { clearProps: 'transform' });
      });
      window.removeEventListener('hashchange', jump);
      smoother.kill();
    };
  });
});
