(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  const media = gsap.matchMedia();
  const desktop = '(min-width: 960px) and (min-height: 650px) and (pointer: fine)';
  const animate = '(prefers-reduced-motion: no-preference)';
  const scene = trigger => gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger, start: 'top top', end: 'bottom bottom', scrub: .6 }
  }).to({}, { duration: 1 }, 0);

  media.add(desktop + ' and ' + animate, () => {
    const strip = document.querySelector('.photo-strip');
    gsap.set(strip, { scrollSnapType: 'none' });
    gsap.to(strip, {
      scrollLeft: () => strip.scrollWidth - strip.clientWidth, ease: 'none',
      scrollTrigger: { trigger: strip, start: 'top 95%', end: 'bottom 10%', scrub: .6, invalidateOnRefresh: true }
    });

    const chapters = document.querySelectorAll('#about, #wholesale, #partners, #catering');
    chapters.forEach(section => {
      section.classList.add('pinned');
      if (section.querySelector('.spread').offsetHeight > innerHeight + 1) {
        section.classList.remove('pinned');
        if (section.id !== 'partners') return;
      }
      if (section.id === 'partners') {
        const pins = [...section.querySelectorAll('.pin')];
        ScrollTrigger.create({
          trigger: section, start: 'top 25%', end: 'bottom bottom',
          onUpdate: self => pins.forEach((pin, i) =>
            pin.classList.toggle('lit', i === Math.floor(self.progress * pins.length)))
        });
        return;
      }
      const timeline = scene(section);
      const frames = section.id === 'about'
        ? [...section.querySelectorAll('.pair')].map(pair => [...pair.children])
        : [...section.querySelectorAll('.photos .zoom')];
      frames.forEach((frame, i) => {
        if (!i) return;
        const at = i / frames.length - .035;
        gsap.set(frame, { autoAlpha: 0 });
        timeline.to(frames[i - 1], { autoAlpha: 0, duration: .07 }, at)
          .to(frame, { autoAlpha: 1, duration: .07 }, at);
      });
      if (section.id === 'wholesale') {
        const list = section.querySelectorAll('li, .copy p');
        timeline.from(list, { y: 24, opacity: 0, stagger: .082, duration: .13, ease: 'power3.out' }, 0);
      }
    });
    return () => {
      chapters.forEach(el => el.classList.remove('pinned'));
      document.querySelectorAll('.pin.lit').forEach(el => el.classList.remove('lit'));
    };
  });

  media.add(animate, () => {
    const sky = document.querySelector('.evening');
    const links = document.querySelector('.horizon');
    const panel = document.querySelector('.sunset');
    // Let short screens scroll far enough to reach every link before sticking.
    const measure = () => {
      panel.style.top = Math.min(0, innerHeight - panel.offsetHeight) + 'px';
    };
    measure();
    ScrollTrigger.addEventListener('refreshInit', measure);
    gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        trigger: '#contact', start: 'top top', end: 'bottom bottom',
        scrub: .6, invalidateOnRefresh: true
      }
    }).to('.setting-sun', { yPercent: 60, duration: .5 })
      .fromTo(sky, { clipPath: 'inset(0 0 0% 0)' }, { clipPath: 'inset(0 0 100% 0)', duration: .45 }, .55)
      .to(links, {
        y: () => Math.min(0, (innerHeight + 78 - links.offsetHeight) / 2 - sky.offsetHeight - parseFloat(panel.style.top)),
        duration: .5
      }, .5);
    return () => {
      ScrollTrigger.removeEventListener('refreshInit', measure);
      panel.style.top = '';
    };
  });
  ScrollTrigger.refresh();
})();
