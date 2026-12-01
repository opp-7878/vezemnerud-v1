document.documentElement.classList.add('js');
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Sticky header scroll shadow */
  const header = $('.site-header');
  if (header) {
    const onScroll = () => header.classList.toggle('is-scrolled', scrollY > 8);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* 2. Accessible mobile drawer */
  const menu = $('#mobile-nav');
  const toggle = header ? $('.menu-toggle', header) : null;
  if (menu && toggle) {
    const toggleIcon = toggle.querySelector('use');
    const desktop = matchMedia('(min-width: 980px)');
    const setMenu = open => {
      menu.classList.toggle('is-open', open);
      menu.hidden = !open;
      document.body.classList.toggle('is-menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      if (toggleIcon) toggleIcon.setAttribute('href', open ? '#i-x' : '#i-list');
    };

    setMenu(false);
    toggle.addEventListener('click', () => setMenu(menu.hidden));
    menu.addEventListener('click', event => {
      if (event.target.closest('a')) setMenu(false);
    });
    const closeOutside = event => {
      if (!menu.hidden && !menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
    };
    document.addEventListener('pointerdown', closeOutside);
    document.addEventListener('focusin', closeOutside);
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || menu.hidden) return;
      event.preventDefault();
      setMenu(false);
      toggle.focus();
    });
    desktop.addEventListener('change', ({ matches }) => {
      if (!matches) return;
      const moveFocus = menu.contains(document.activeElement) || document.activeElement === toggle;
      setMenu(false);
      if (moveFocus) header.querySelector('.brand')?.focus();
    });
  }

  /* 3. GPU-only Scroll-Driven Delivery Route Visualizer (#delivery & delivery.html) */
  const routes = $$('[data-route-track]');
  if (routes.length) {
    routes.forEach(track => {
      const progress = $('[data-route-progress]', track);
      const truck = $('[data-route-truck]', track);
      const lane = $('.route-truck-lane', track);
      const stops = $$('[data-route-stop]', track);
      const labelEl = $('[data-route-label]', track);
      if (!progress || !truck || !lane) return;

      const stageLabels = [
        '01 · Отгрузка со склада 24/7',
        '02 · Погрузка и контроль ГОСТ',
        '03 · Доставка на объект в день заказа',
      ];

      function renderProgress(p) {
        const clamped = Math.max(0, Math.min(1, p));
        const maxShift = Math.max(0, lane.clientWidth - truck.offsetWidth);
        const x = Math.round(clamped * maxShift * 10) / 10;
        progress.style.transform = `scaleX(${clamped})`;
        truck.style.transform = `translate3d(${x}px, 0, 0)`;

        let activeStage = 0;
        stops.forEach((stop, idx) => {
          const threshold = Number(stop.dataset.routeStop || 0);
          const reached = clamped >= threshold;
          stop.classList.toggle('is-reached', reached);
          if (reached) activeStage = idx;
        });
        if (labelEl) labelEl.textContent = stageLabels[activeStage] || stageLabels[0];
      }

      if (reduce) {
        renderProgress(1);
        return;
      }

      let rafId = 0;
      let active = false;

      function measure() {
        rafId = 0;
        const rect = track.getBoundingClientRect();
        const vh = window.innerHeight || 800;
        const startY = vh * 0.92;
        const endY = vh * 0.24;
        const raw = (startY - rect.top) / Math.max(160, startY - endY);
        renderProgress(Math.max(0.06, Math.min(1, raw)));
      }

      function schedule() {
        if (!rafId) rafId = requestAnimationFrame(measure);
      }

      const onResize = () => schedule();
      if ('IntersectionObserver' in window) {
        const io = new IntersectionObserver(entries => {
          const isVisible = entries[0].isIntersecting;
          if (isVisible && !active) {
            active = true;
            addEventListener('scroll', schedule, { passive: true });
            addEventListener('resize', onResize, { passive: true });
            schedule();
          } else if (!isVisible && active) {
            active = false;
            removeEventListener('scroll', schedule);
            removeEventListener('resize', onResize);
          }
        }, { rootMargin: '160px 0px' });
        io.observe(track);
      } else {
        addEventListener('scroll', schedule, { passive: true });
        addEventListener('resize', onResize, { passive: true });
      }
      measure();
    });
  }

  /* 4. Universal below-the-fold scroll reveals across all 96 pages */
  const reveals = $$('[data-reveal]');
  if (reveals.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      reveals.forEach(el => el.classList.add('is-revealed'));
    } else {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-revealed');
          io.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px 80px 0px', threshold: 0 });
      reveals.forEach(el => io.observe(el));
    }
  }

  /* 5. Legacy entrance & FAQ fallback */
  const rises = $$('.rise');
  if (rises.length) {
    if (reduce || !('IntersectionObserver' in window)) {
      rises.forEach(el => el.classList.add('is-in'));
    } else {
      const io = new IntersectionObserver(es => es.forEach(e => {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        e.target.classList.add('is-in');
      }), { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
      rises.forEach(el => io.observe(el));
    }
  }
})();
