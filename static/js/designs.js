/* Six presentations, one semantic site and one existing form endpoint. */
(() => {
  'use strict';
  const ids = ['corporate', 'modern', 'third', 'studio', 'index-design', 'orbit-design'];
  const site = document.querySelector('.site');
  if (!site || !document.querySelector('[name="design"]')) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const loaded = new Map();
  let generation = 0;
  let destroy = () => {};
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
  const params = new URL(location.href).searchParams;
  const chosen = params.get('design') || read('persona-design');
  const mode = params.get('mode') || read('persona-mode');
  if (ids.includes(chosen)) document.getElementById(chosen).checked = true;
  if (['light', 'dark'].includes(mode)) document.getElementById(mode).checked = true;

  function script(src) {
    if (!loaded.has(src)) loaded.set(src, new Promise((resolve, reject) => {
      const el = document.createElement('script');
      el.src = src;
      el.onload = resolve;
      el.onerror = () => reject(new Error('Animation library unavailable'));
      document.head.append(el);
    }));
    return loaded.get(src);
  }
  async function animationLibraries() {
    await script('/static/vendor/gsap/gsap.min.js');
    await script('/static/vendor/gsap/ScrollTrigger.min.js');
    window.gsap.registerPlugin(window.ScrollTrigger);
    return { gsap: window.gsap, ScrollTrigger: window.ScrollTrigger };
  }
  function selection() {
    return { design: document.querySelector('[name="design"]:checked').id,
      mode: document.querySelector('[name="brightness"]:checked').id };
  }
  function save() {
    const state = selection();
    write('persona-design', state.design);
    write('persona-mode', state.mode);
    const url = new URL(location.href);
    url.searchParams.set('design', state.design);
    url.searchParams.set('mode', state.mode);
    history.replaceState(null, '', url.pathname + url.search + url.hash);
  }
  async function activate() {
    const token = ++generation;
    destroy();
    destroy = () => {};
    const state = selection();
    site.dataset.design = state.design;
    site.dataset.mode = state.mode;
    if (!['studio', 'index-design', 'orbit-design'].includes(state.design) || reduce.matches) return;
    try {
      const { gsap, ScrollTrigger } = await animationLibraries();
      if (token !== generation) return;
      let lenis = null, tick = null, scene = null, observer = null;
      const rail = state.design === 'index-design' ? document.createElement('nav') : null;
      const cleanups = [];
      const context = gsap.context(() => {}, site);
      destroy = () => {
        context.revert();
        if (tick) gsap.ticker.remove(tick);
        if (lenis) lenis.destroy();
        if (observer) observer.disconnect();
        if (rail) rail.remove();
        if (scene) scene.destroy();
        cleanups.forEach(fn => fn());
      };
      const hero = document.querySelector('.hero-copy') || document.querySelector('.product-hero');
      if (state.design === 'studio') {
        // Lenis chosen over Locomotive: single engine, only for this presentation.
        try {
          await script('/static/vendor/lenis/lenis.min.js');
          if (token !== generation) return;
          if (fine.matches && window.Lenis) {
            lenis = new window.Lenis({ duration: 0.8, smoothWheel: true, syncTouch: false, anchors: true,
              prevent: node => !!node.closest('form, [data-lenis-prevent]') });
            lenis.on('scroll', ScrollTrigger.update);
            tick = time => lenis.raf(time * 1000);
            gsap.ticker.add(tick);
          }
        } catch { /* Native scrolling remains available. */ }
        if (token !== generation) return;
        context.add(() => {
          if (hero) gsap.timeline({ defaults: { ease: 'power3.out' } })
            .from(hero.querySelector('h1'), { y: 24, duration: 0.8 })
            .from(document.querySelectorAll('.studio-screen'), { y: 32, rotation: -1, duration: 0.9, stagger: 0.12 }, 0.12);
          document.querySelectorAll('.service-card,.product-card,.feature,.screenshot-grid figure').forEach(el => {
            ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true,
              onEnter: () => context.add(() => { gsap.from(el, { y: 24, duration: 0.7, ease: 'power3.out', clearProps: 'transform' }); }) });
          });
          document.querySelectorAll('.studio-screen').forEach(el => {
            if (!fine.matches) return;
            const move = event => {
              const box = el.getBoundingClientRect();
              gsap.to(el, { rotationY: ((event.clientX - box.left) / box.width - .5) * 3,
                rotationX: -((event.clientY - box.top) / box.height - .5) * 3,
                transformPerspective: 1000, duration: .3, overwrite: 'auto' });
            };
            const leave = () => gsap.to(el, { rotationX: 0, rotationY: 0, duration: .3, overwrite: 'auto' });
            el.addEventListener('pointermove', move); el.addEventListener('pointerleave', leave);
            cleanups.push(() => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave); gsap.killTweensOf(el); gsap.set(el, { clearProps: 'transform' }); });
          });
        });
      } else if (state.design === 'index-design') {
        const sections = [...document.querySelectorAll('main>section[id]')];
        if (sections.length) {
          rail.className = 'index-rail'; rail.setAttribute('aria-label', 'Разделы страницы');
          const links = sections.map((section, index) => {
            const a = document.createElement('a');
            a.href = '#' + section.id;
            a.setAttribute('aria-label', section.querySelector('h2')?.textContent || 'Раздел ' + (index + 1));
            rail.append(a); return a;
          });
          site.append(rail);
          observer = new IntersectionObserver(entries => {
            entries.forEach(entry => { if (!entry.isIntersecting) return;
              links.forEach((link, index) => { if (sections[index] === entry.target) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current'); }); });
          }, { rootMargin: '-15% 0px -55% 0px' });
          sections.forEach(section => observer.observe(section));
        }
        context.add(() => {
          if (hero) gsap.from(hero.querySelector('h1'), { y: 8, duration: .8, ease: 'expo.out' });
          document.querySelectorAll('.section-heading h2,.index-stage>a,.feature').forEach(el => {
            ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true,
              onEnter: () => context.add(() => { gsap.from(el, { y: 8, duration: .4, ease: 'expo.out', clearProps: 'transform' }); }) });
          });
          document.querySelectorAll('.product-image img').forEach(img => {
            gsap.fromTo(img, { yPercent: 0 }, { yPercent: -3, ease: 'none',
              scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
          });
        });
      } else {
        // Lazy import only after the visitor selects the 3D design.
        const module = await import('/static/js/orbit-scene.js');
        if (token !== generation) return;
        const container = document.querySelector('.hero-art .orbit-stage') || document.querySelector('.product-stage .orbit-stage');
        if (container) scene = module.mountOrbit(container, { dark: state.mode === 'dark', reduced: reduce.matches });
        if (scene) context.add(() => {
          gsap.to(scene.state, { spread: 1.35, ease: 'none', onUpdate: scene.render,
            scrollTrigger: { trigger: container, start: 'top 25%', end: 'bottom top', scrub: true } });
        });
        context.add(() => {
          if (hero) gsap.from(hero.querySelector('h1'), { y: 12, duration: .65, ease: 'power3.out' });
          document.querySelectorAll('.service-card,.feature').forEach(el => {
            ScrollTrigger.create({ trigger: el, start: 'top 88%', once: true,
              onEnter: () => context.add(() => { gsap.from(el, { y: 12, scale: .99, duration: .6, ease: 'power3.out', clearProps: 'transform' }); }) });
          });
        });
      }
      if (token !== generation) return;
      const refresh = () => { if (token === generation) ScrollTrigger.refresh(); };
      document.fonts.ready.then(refresh);
      document.querySelectorAll('img').forEach(img => { if (!img.complete) { img.addEventListener('load', refresh); cleanups.push(() => img.removeEventListener('load', refresh)); } });
      requestAnimationFrame(refresh);
    } catch { /* Semantic HTML and CSS are already complete at rest. */ }
  }
  document.querySelectorAll('[name="design"],[name="brightness"]').forEach(input => input.addEventListener('change', () => { save(); activate(); }));
  reduce.addEventListener('change', activate);
  fine.addEventListener('change', activate);
  window.addEventListener('pagehide', () => { ++generation; destroy(); });
  window.addEventListener('pageshow', event => { if (event.persisted) activate(); });
  save();
  activate();
})();
