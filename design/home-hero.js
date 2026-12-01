(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* 1. Sticky Header + Linear/Vercel Sliding Nav Hover Glide */
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const nav = siteHeader.querySelector('.nav');
    if (nav && matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
      const glide = document.createElement('span');
      glide.className = 'nav-glide';
      glide.setAttribute('aria-hidden', 'true');
      nav.prepend(glide);

      for (const link of nav.querySelectorAll('a')) {
        link.addEventListener('pointerenter', () => {
          const x = link.offsetLeft;
          const w = link.offsetWidth;
          glide.style.width = w + 'px';
          glide.style.transform = `translate3d(${x}px, 0, 0)`;
          glide.style.opacity = '1';
        });
      }
      nav.addEventListener('pointerleave', () => {
        glide.style.opacity = '0';
      });
    }
  }

  /* 2. Hide mobile bottom action bar while hero CTAs are in view */
  const actions = document.querySelector('.home-intro-actions');
  if (actions && 'IntersectionObserver' in window) {
    document.body.classList.add('hero-actions-visible');
    const observer = new IntersectionObserver(([entry]) => {
      const accessibleTop = entry.rootBounds?.top ?? 64;
      document.body.classList.toggle('hero-actions-visible', entry.boundingClientRect.bottom > accessibleTop);
    }, { rootMargin: '-64px 0px 0px' });
    observer.observe(actions);
  }

  /* 3. Calm Staggered Reveal (45ms step, max 6 items) + One-Shot KPI Count-Up */
  const staggerGroups = Array.from(document.querySelectorAll('[data-stagger]'));
  if (staggerGroups.length && 'IntersectionObserver' in window) {
    staggerGroups.forEach(group => {
      Array.from(group.children).forEach((child, idx) => {
        child.style.setProperty('--stagger-d', Math.min(idx * 45, 225) + 'ms');
      });
    });

    function animateCount(el) {
      if (reduce || el.dataset.counted) return;
      el.dataset.counted = '1';
      const target = Number(el.dataset.countTarget);
      if (!Number.isFinite(target)) return;
      const prefix = el.dataset.countPrefix || '';
      const suffix = el.dataset.countSuffix || '';
      const start = performance.now();
      const duration = 560;
      function step(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        el.textContent = prefix + Math.round(target * eased) + suffix;
        if (t < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    }

    const staggerObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-revealed');
        entry.target.querySelectorAll('[data-count-target]').forEach(animateCount);
        staggerObserver.unobserve(entry.target);
      }
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.08 });

    staggerGroups.forEach(g => staggerObserver.observe(g));
  }

  /* 4. Architectural Poster + Modular Spec Deck Switcher */
  const gallery = document.querySelector('[data-material-gallery]');
  if (gallery) {
    const photos = gallery.querySelector('.material-photos');
    const slides = Array.from(photos.querySelectorAll('.material-slide'));
    const tabs = Array.from(gallery.querySelectorAll('[data-gallery-index]'));
    const nameEl = gallery.querySelector('[data-gallery-name]');
    const metaEl = gallery.querySelector('[data-gallery-meta]');
    const counterEl = gallery.querySelector('[data-gallery-count]');
    const stageCalcLink = gallery.querySelector('[data-stage-calc-link]');
    const total = slides.length;
    const format = value => String(value).padStart(2, '0');
    let current = 0;
    let start;

    function syncStage() {
      slides.forEach((slide, i) => {
        const active = i === current;
        slide.dataset.state = active ? 'active' : 'idle';
        slide.setAttribute('aria-hidden', active ? 'false' : 'true');
      });
      tabs.forEach((tab, i) => {
        tab.setAttribute('aria-pressed', i === current ? 'true' : 'false');
      });
      const activeSlide = slides[current];
      if (nameEl) nameEl.textContent = activeSlide.dataset.name || '';
      if (metaEl) metaEl.textContent = activeSlide.dataset.meta || '';
      if (counterEl) counterEl.textContent = format(current + 1) + ' / ' + format(total);
      if (stageCalcLink && activeSlide.dataset.calcSlug) {
        stageCalcLink.href = '?material=' + activeSlide.dataset.calcSlug + '#calc';
        stageCalcLink.dataset.calcPick = activeSlide.dataset.calcSlug;
        const labelSpan = stageCalcLink.querySelector('span');
        if (labelSpan) labelSpan.textContent = activeSlide.dataset.calcLabel || 'Рассчитать';
      }
    }

    function goTo(index) {
      const next = (index + total) % total;
      if (next === current) return;
      current = next;
      syncStage();
    }

    for (const button of gallery.querySelectorAll('[data-gallery-step]')) {
      button.addEventListener('click', () => goTo(current + Number(button.dataset.galleryStep)));
    }
    for (const tab of tabs) {
      tab.addEventListener('click', () => goTo(Number(tab.dataset.galleryIndex)));
    }
    gallery.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      if (!event.target.closest('.deck-tabs, .deck-arrows')) return;
      event.preventDefault();
      goTo(current + (event.key === 'ArrowLeft' ? -1 : 1));
    });
    photos.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.pointerType === 'mouse') return;
      start = { id: event.pointerId, x: event.clientX, y: event.clientY };
      photos.setPointerCapture(event.pointerId);
    });
    photos.addEventListener('pointerup', event => {
      if (start?.id !== event.pointerId) return;
      const x = event.clientX - start.x;
      const y = event.clientY - start.y;
      start = undefined;
      if (Math.abs(x) >= 44 && Math.abs(x) > Math.abs(y) * 1.3) goTo(current + (x < 0 ? 1 : -1));
    });
    photos.addEventListener('lostpointercapture', event => {
      if (start?.id === event.pointerId) start = undefined;
    });

    syncStage();
  }

  /* 5. Interactive Calculator (Quick Chips + Sliding Segmented Control + Slider + Number Tween) */
  const calcForm = document.querySelector('#calc-form');
  if (calcForm) {
    const materialSelect = calcForm.elements.material;
    const unitSelect = calcForm.elements.unit;
    const qtyInput = calcForm.elements.quantity;
    const rangeInput = calcForm.querySelector('#calc-qty-range');
    const qtyBadge = calcForm.querySelector('[data-qty-badge]');
    const unitGroup = calcForm.querySelector('.calc-unit-pills');
    const unitPills = Array.from(calcForm.querySelectorAll('[data-unit-pill]'));
    const presetBtns = Array.from(calcForm.querySelectorAll('[data-qty-preset]'));
    const quickChips = Array.from(calcForm.querySelectorAll('[data-calc-quick]'));
    const totalEl = document.querySelector('#total');

    let displayedTotal = 9000;
    let rollFrame = 0;

    function formatRub(n) {
      return 'от ' + n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽';
    }

    function rollTotalTo(targetVal) {
      if (document.querySelector('.p12-plaque')) return;
      if (!totalEl || reduce || !Number.isFinite(targetVal)) return;
      if (rollFrame) cancelAnimationFrame(rollFrame);
      const from = Number.isFinite(displayedTotal) ? displayedTotal : targetVal;
      if (Math.abs(targetVal - from) < 1) {
        displayedTotal = targetVal;
        return;
      }
      const start = performance.now();
      const duration = 220;
      function frame(now) {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        const cur = from + (targetVal - from) * eased;
        displayedTotal = cur;
        totalEl.textContent = formatRub(Math.round(cur));
        if (t < 1) {
          rollFrame = requestAnimationFrame(frame);
        } else {
          displayedTotal = targetVal;
          totalEl.textContent = formatRub(targetVal);
          rollFrame = 0;
        }
      }
      rollFrame = requestAnimationFrame(frame);
    }

    function syncCalcUI(animateRoll = false) {
      let activeIdx = 0;
      unitPills.forEach((btn, idx) => {
        const val = btn.dataset.unitPill;
        const opt = Array.from(unitSelect.options).find(o => o.value === val);
        const disabled = opt ? opt.disabled : false;
        const active = unitSelect.value === val && !disabled;
        if (active) activeIdx = idx;
        btn.disabled = disabled;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      });
      if (unitGroup) unitGroup.dataset.activeIndex = String(activeIdx);

      quickChips.forEach(chip => {
        const active = materialSelect.value === chip.dataset.calcQuick;
        chip.classList.toggle('is-active', active);
        chip.setAttribute('aria-pressed', active ? 'true' : 'false');
      });

      const qtyVal = qtyInput.valueAsNumber;
      const unitLabel = unitSelect.value === 'ton' ? 'т' : 'м³';
      if (qtyBadge) {
        qtyBadge.textContent = (Number.isFinite(qtyVal) && qtyVal > 0 ? qtyVal : 0) + ' ' + unitLabel;
      }

      presetBtns.forEach(btn => {
        const active = String(qtyInput.value).trim() === btn.dataset.qtyPreset;
        btn.classList.toggle('is-active', active);
      });

      if (rangeInput && Number.isFinite(qtyVal)) {
        const min = Number(rangeInput.min) || 10;
        const max = Number(rangeInput.max) || 300;
        const clamped = Math.max(min, Math.min(max, qtyVal));
        rangeInput.value = String(clamped);
        const pct = ((clamped - min) / Math.max(1, max - min)) * 100;
        rangeInput.style.setProperty('--range-pct', pct.toFixed(2) + '%');
      }

      if (animateRoll) {
        const product = materialSelect.selectedOptions[0];
        const rate = product ? Number(product.dataset[unitSelect.value]) : NaN;
        if (Number.isFinite(rate) && Number.isFinite(qtyVal) && qtyVal > 0) {
          rollTotalTo(rate * qtyVal);
        }
      }
    }

    quickChips.forEach(chip => {
      chip.addEventListener('click', () => {
        const slug = chip.dataset.calcQuick;
        if (!Array.from(materialSelect.options).some(o => o.value === slug)) return;
        materialSelect.value = slug;
        calcForm.dispatchEvent(new Event('input', { bubbles: true }));
        requestAnimationFrame(() => syncCalcUI(true));
      });
    });

    unitPills.forEach(btn => {
      btn.addEventListener('click', () => {
        if (btn.disabled) return;
        unitSelect.value = btn.dataset.unitPill;
        calcForm.dispatchEvent(new Event('input', { bubbles: true }));
        requestAnimationFrame(() => syncCalcUI(true));
      });
    });

    presetBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        qtyInput.value = btn.dataset.qtyPreset;
        calcForm.dispatchEvent(new Event('input', { bubbles: true }));
        requestAnimationFrame(() => syncCalcUI(true));
      });
    });

    if (rangeInput) {
      rangeInput.addEventListener('input', () => {
        qtyInput.value = rangeInput.value;
        calcForm.dispatchEvent(new Event('input', { bubbles: true }));
        syncCalcUI(false);
      });
    }

    calcForm.addEventListener('input', () => requestAnimationFrame(() => syncCalcUI(false)));
    requestAnimationFrame(() => {
      const product = materialSelect.selectedOptions[0];
      const rate = product ? Number(product.dataset[unitSelect.value]) : 900;
      const q = qtyInput.valueAsNumber || 10;
      displayedTotal = rate * q;
      syncCalcUI(false);
    });
  }

  document.addEventListener('click', event => {
    const pick = event.target.closest('[data-calc-pick]');
    if (!pick) return;
    const select = calcForm?.elements?.material;
    if (!calcForm || !select) return;

    const slug = pick.dataset.calcPick;
    const hasOption = Array.from(select.options).some(opt => opt.value === slug);
    if (!hasOption) return;

    event.preventDefault();
    select.value = slug;
    calcForm.dispatchEvent(new Event('input', { bubbles: true }));

    const sheet = document.querySelector('#calc .sheet');
    if (sheet) {
      sheet.classList.remove('is-highlighted');
      void sheet.offsetWidth;
      sheet.classList.add('is-highlighted');
    }

    const calcSection = document.querySelector('#calc');
    if (calcSection) {
      calcSection.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth', block: 'start' });
    }
  });

  /* 6. Certificates Master-Detail Document Inspector */
  const inspector = document.querySelector('[data-cert-inspector]');
  if (inspector) {
    const items = Array.from(inspector.querySelectorAll('[data-cert-select]'));
    const stageImg = inspector.querySelector('[data-cert-stage-img]');
    const canvasLink = inspector.querySelector('[data-cert-open-canvas]');
    const openLink = inspector.querySelector('[data-cert-open-link]');
    const activeTitle = inspector.querySelector('[data-cert-active-title]');
    const counter = inspector.querySelector('[data-cert-count]');
    const total = items.length;
    const format = value => String(value).padStart(2, '0');
    let current = 0;

    function selectCert(index) {
      const next = (index + total) % total;
      current = next;
      const btn = items[current];
      const title = btn.dataset.certTitle || '';
      const url = btn.dataset.certUrl || '#';
      const img = btn.dataset.certImg || url;

      items.forEach((item, i) => {
        const on = i === current;
        item.classList.toggle('is-active', on);
        item.setAttribute('aria-pressed', on ? 'true' : 'false');
      });

      if (stageImg) {
        stageImg.classList.add('is-swapping');
        stageImg.src = img;
        stageImg.alt = title;
        requestAnimationFrame(() => stageImg.classList.remove('is-swapping'));
      }
      if (canvasLink) {
        canvasLink.href = url;
        canvasLink.setAttribute('aria-label', 'Открыть сертификат в полном размере: ' + title);
      }
      if (openLink) openLink.href = url;
      if (activeTitle) activeTitle.textContent = title;
      if (counter) counter.textContent = format(current + 1) + ' / ' + format(total);
    }

    items.forEach((btn, i) => {
      btn.addEventListener('click', () => selectCert(i));
    });

    for (const stepBtn of inspector.querySelectorAll('[data-cert-step]')) {
      stepBtn.addEventListener('click', () => selectCert(current + Number(stepBtn.dataset.certStep)));
    }

    inspector.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      if (!event.target.closest('.cert-sidebar, [data-cert-nav]')) return;
      event.preventDefault();
      selectCert(current + (event.key === 'ArrowLeft' ? -1 : 1));
    });
  }

  /* 7. Interactive Editorial Split-Stage Photo Switcher (#types) */
  const photoStage = document.querySelector('[data-photo-stage]');
  if (photoStage) {
    const triggers = Array.from(photoStage.querySelectorAll('[data-stage-trigger]'));
    const slides = Array.from(photoStage.querySelectorAll('[data-stage-slide]'));
    const ticks = Array.from(photoStage.querySelectorAll('[data-stage-tick]'));
    const countEl = photoStage.querySelector('[data-stage-count]');
    let activeIdx = 0;

    function setStage(idx) {
      const clamped = Math.max(0, Math.min(slides.length - 1, idx));
      activeIdx = clamped;
      slides.forEach((s, i) => {
        const on = i === clamped;
        s.classList.toggle('is-active', on);
        s.setAttribute('aria-hidden', on ? 'false' : 'true');
      });
      ticks.forEach((t, i) => t.classList.toggle('is-active', i === clamped));
      if (countEl) countEl.textContent = '0' + (clamped + 1) + ' / 0' + slides.length;
    }

    triggers.forEach(trigger => {
      const activate = () => {
        const idx = Number(trigger.dataset.stageTrigger);
        const group = trigger.closest('.ed-type-grid, .ed-notes');
        if (group) {
          for (const sib of group.querySelectorAll('[data-stage-trigger]')) {
            sib.classList.toggle('is-active', sib === trigger);
          }
        }
        if (idx !== activeIdx) setStage(idx);
      };
      trigger.addEventListener('mouseenter', activate);
      trigger.addEventListener('focus', activate);
      trigger.addEventListener('click', activate);
      trigger.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          activate();
        }
      });
    });
  }
})();
