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
    const title = SplitText.create('.stage h1', { type: 'words,chars', charsClass: 'letter' });
    const about = SplitText.create('#about .sec-title', { type: 'words' });
    gsap.timeline()
      .from('.cover', { scale: .86, rotation: -7, duration: .8, ease: 'power3.out' })
      .from('.orbit', { yPercent: -95, scale: .6, opacity: 0, stagger: .18, ease: 'back.out(1.6)' }, .15)
      .from(title.chars, { yPercent: 70, rotation: -22, scale: .5, opacity: 0, stagger: .04, duration: .68, ease: 'back.out(2.6)' }, .1)
      .from('.ink path,.portrait .smile path', { drawSVG: 0, duration: .85 }, .45);

    const hero = document.querySelector('.stage');
    const pulse = gsap.to('.halo path', {
      morphSVG: 'M50 0 C65 -6 73 6 83 9 S105 26 101 46 S105 78 82 85 S67 103 46 100 S15 102 9 78 S-6 50 1 32 S22 3 50 0Z',
      duration: 3, repeat: -1, yoyo: true, ease: 'sine.inOut'
    });
    ScrollTrigger.create({
      trigger: hero, start: 'top bottom', end: 'bottom top',
      onToggle: self => {
        pulse.paused(!self.isActive);
        hero.classList.toggle('resting', !self.isActive);
      }
    });
    gsap.from('.pitch p,.cta', { y: 32, opacity: 0, delay: .45, stagger: .12, ease: 'back.out(2)' });

    // Animate the inner artwork independently of each section's reveal.
    function enter(trigger, selector, vars) {
      gsap.from(selector, {
        duration: .9, stagger: .12, ease: 'back.out(1.6)', ...vars,
        scrollTrigger: { trigger, start: 'top 88%', toggleActions: 'play none none reset' }
      });
    }
    enter('#intro', '.frame-hero', { rotation: 18, scale: .65 });
    enter('.about-media', '.about-media img', { scale: 1.4, rotation: -8 });
    enter('.wholesale-media', '.wholesale-media img', { scale: 1.55, rotation: 18 });
    enter('.pkg-cards', '.pkg-name', { scale: .5, rotation: -10 });
    enter('.pmap-card', '.pmap', { clipPath: 'circle(5% at 50% 45%)', ease: 'power2.out' });
    enter('#catering .col-media', '#catering .col-media img', { yPercent: 45, scale: 1.35, rotation: 6 });
    enter('.flavors-title', '.flavors-title span', { y: 55, rotation: -5, scale: .72 });
    enter('.contact-links', '.clink svg', { rotation: -150, scale: .25 });
    gsap.utils.toArray('.sec-num').forEach(number => enter(number, number, { scale: .25, rotation: -40 }));
    gsap.fromTo('.fb-photo', { rotation: -20 }, {
      rotation: 25, ease: 'none', scrollTrigger: { trigger: rail, start: 'top bottom', end: 'bottom top', scrub: true }
    });

    const events = new AbortController();
    hero.addEventListener('pointerover', event => {
      if (!event.target.matches('.letter')) return;
      gsap.fromTo(event.target, { yPercent: -15, rotation: 9 },
        { yPercent: 0, rotation: 0, duration: .75, ease: 'elastic.out(1,.35)', overwrite: 'auto' });
    }, { signal: events.signal });

    // A short, bounded burst around the selected action.
    document.addEventListener('click', event => {
      if (!event.detail || !event.target.closest('.flv-chip,.fab-toggle,.cta,.pcard,.nav-toggle')) return;
      const colors = ['var(--orange)', 'var(--cream)', 'var(--orange-deep)', 'var(--white)'];
      for (let i = 0; i < 12; i++) {
        const piece = document.createElement('i');
        piece.className = 'sugar';
        piece.setAttribute('aria-hidden', 'true');
        piece.style.backgroundColor = colors[i % colors.length];
        document.body.appendChild(piece);
        const angle = i * Math.PI / 6;
        const radius = 42 + (i % 3) * 18;
        gsap.fromTo(piece, { x: event.clientX, y: event.clientY }, {
          x: event.clientX + radius * Math.cos(angle), y: event.clientY + radius * Math.sin(angle),
          rotation: 300 + i * 23, scale: 0, duration: .65, ease: 'power2.out',
          onComplete: () => piece.remove()
        });
      }
    }, { signal: events.signal });

    gsap.utils.toArray('.wave path').forEach((path, i) => {
      gsap.to(path, {
        morphSVG: i % 2
          ? 'M0 70 Q125 0 250 35 T500 32 T750 40 T1000 24 V100 H0Z'
          : 'M0 12 Q125 48 250 67 T500 45 T750 56 T1000 20 V100 H0Z',
        ease: 'none',
        scrollTrigger: { trigger: path.parentNode, start: 'top bottom', end: 'bottom top', scrub: true }
      });
    });
    gsap.from('#contact .smile path', {
      drawSVG: 0, duration: 1, scrollTrigger: { trigger: '#contact', start: 'top 75%' }
    });
    gsap.from(about.words, {
      scrollTrigger: { trigger: '#about', start: 'top 75%' },
      y: 30, opacity: 0, stagger: .12
    });
    gsap.from('.pm-th', {
      scrollTrigger: { trigger: '.pmap', start: 'top 85%' },
      drawSVG: 0, stroke: getComputedStyle(document.documentElement).getPropertyValue('--orange-deep').trim(), duration: 1.8
    });
    gsap.to('.melt path', {
      scrollTrigger: { trigger: '#contact', start: 'top bottom', end: 'top 35%', scrub: true },
      morphSVG: 'M0 0 H100 V7 Q90 27 80 7 Q70 -4 60 7 Q50 28 40 7 Q30 -4 20 7 Q10 27 0 7 Z'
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
      events.abort();
      hero.classList.remove('resting');
      title.revert();
      about.revert();
    };
  });

  media.add('(min-width: 1100px) and (min-height: 700px) and (prefers-reduced-motion: no-preference)', () => {
    const smoother = ScrollSmoother.create({ smooth: .85, smoothTouch: 0 });
    gsap.timeline({ scrollTrigger: {
      trigger: '.stage', pin: true, start: 'top top', end: '+=38%', scrub: true
    } })
      .to('.left', { motionPath: [{ x: '5vw', y: '5vh' }, { x: '24vw', y: '4vh' }], rotation: -65 }, 0)
      .to('.right', { motionPath: [{ x: '-8vw', y: '-7vh' }, { x: '-26vw', y: '-2vh' }], rotation: 60 }, 0)
      .to('.portrait', { rotation: 7, scale: .88 }, 0)
      .to('.pitch', { yPercent: -9 }, 0)
      .to('.tide path', { morphSVG: 'M0 32 C280 -35 715 185 1000 18 L1000 150 H0 Z' }, 0);

    gsap.fromTo('.about-media', { y: 50 }, {
      y: -50, scrollTrigger: { trigger: '#about', scrub: true }
    });
    gsap.from('#wholesale .col-media,#wholesale .col-text', {
      xPercent: i => i ? 30 : -30, opacity: 0,
      scrollTrigger: { trigger: '#wholesale', start: 'top 85%', end: 'top 35%', scrub: true }
    });
    gsap.from('.pkg-card .poster', {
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
