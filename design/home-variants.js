(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const STORAGE_KEY = 'titan_home_variants_v3';

  function loadSaved() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}'); }
    catch { return {}; }
  }
  function saveState(state) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
    catch { /* ignore */ }
  }

  const saved = loadSaved();

  /* 1. Per-Section Live Variant Switchers */
  function applyVariant(group, val) {
    if (group === 'header') {
      document.body.setAttribute('data-v-header', val);
    }
    if (group === 'hero') {
      document.body.setAttribute('data-v-hero', val);
    }
    if (group === 'faq') {
      const faqSec = document.querySelector('#faq-section');
      if (faqSec) faqSec.setAttribute('data-v-faq', val);
    }
    const safeGroup = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(group) : String(group).replace(/[^a-zA-Z0-9_-]/g, '');
    for (const btn of document.querySelectorAll(`[data-v-group="${safeGroup}"] [data-v-pick]`)) {
      const on = btn.dataset.vPick === val;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    for (const panel of document.querySelectorAll(`[data-v-panel-group="${safeGroup}"]`)) {
      const on = panel.dataset.vPanel === val;
      panel.classList.toggle('is-active', on);
    }
  }

  for (const bar of document.querySelectorAll('[data-v-group]')) {
    const group = bar.dataset.vGroup;
    const buttons = Array.from(bar.querySelectorAll('[data-v-pick]'));
    const defaultVal = buttons.find(b => b.classList.contains('is-active'))?.dataset.vPick || buttons[0]?.dataset.vPick;
    const initial = saved[group] && buttons.some(b => b.dataset.vPick === saved[group]) ? saved[group] : defaultVal;
    if (initial) applyVariant(group, initial);

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.vPick;
        saved[group] = next;
        saveState(saved);
        applyVariant(group, next);
      });
    });
  }

  /* Compare Mode Toggle (hide/show variant switchers for clean preview) */
  const toggleBarsBtn = document.querySelector('[data-toggle-bars]');
  if (toggleBarsBtn) {
    toggleBarsBtn.addEventListener('click', () => {
      const hidden = document.body.classList.toggle('hide-variant-bars');
      toggleBarsBtn.textContent = hidden ? 'Показать переключатели' : 'Скрыть переключатели';
    });
  }
  const resetBarsBtn = document.querySelector('[data-reset-variants]');
  if (resetBarsBtn) {
    resetBarsBtn.addEventListener('click', () => {
      try { localStorage.removeItem(STORAGE_KEY); } catch { /* ignore */ }
      location.reload();
    });
  }

  /* 2. 21st.dev pricing-12 Per-Digit Blur+Slide Animation & Breakdown Sync */
  const calcForm = document.querySelector('#calc-form');
  const totalEl = document.querySelector('#total');
  const p12Qty = document.querySelector('#p12-qty');
  const p12Summary = document.querySelector('#p12-summary');
  if (calcForm && totalEl) {
    let lastRendered = '';

    function renderPricing12Digits(text) {
      if (text === lastRendered) return;
      const prev = lastRendered;
      lastRendered = text;

      if (p12Summary) p12Summary.textContent = text;
      const qtyVal = calcForm.elements.quantity?.value || '10';
      const unitLbl = calcForm.elements.unit?.value === 'ton' ? 'т' : 'м³';
      if (p12Qty) p12Qty.textContent = qtyVal + ' ' + unitLbl;

      if (reduce) {
        totalEl.textContent = text;
        return;
      }

      const frag = document.createDocumentFragment();
      let digitIdx = 0;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const span = document.createElement('span');
        span.className = 'p12-char';
        span.textContent = ch === ' ' ? '\u00A0' : ch;
        if (/\d/.test(ch) && prev && prev[i] !== ch) {
          span.classList.add('is-anim');
          span.style.animationDelay = (digitIdx * 22) + 'ms';
          digitIdx++;
        }
        frag.appendChild(span);
      }
      totalEl.textContent = '';
      totalEl.appendChild(frag);
    }

    function syncP12() {
      const mat = calcForm.elements.material?.selectedOptions?.[0];
      const unit = calcForm.elements.unit?.value || 'm3';
      const rate = mat ? Number(mat.dataset[unit]) : NaN;
      const q = calcForm.elements.quantity?.valueAsNumber;
      const valid = Number.isFinite(rate) && Number.isFinite(q) && q > 0;
      const text = valid
        ? 'от ' + (rate * q).toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽'
        : '—';
      renderPricing12Digits(text);
    }

    calcForm.addEventListener('input', () => requestAnimationFrame(syncP12));
    setTimeout(syncP12, 40);
  }

  /* 3. Telli Delivery Step Tabs */
  const telliWrap = document.querySelector('[data-telli-tabs]');
  if (telliWrap) {
    const tabs = Array.from(telliWrap.querySelectorAll('[data-telli-tab]'));
    const panels = Array.from(telliWrap.querySelectorAll('[data-telli-panel]'));
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const idx = tab.dataset.telliTab;
        tabs.forEach(t => t.classList.toggle('is-active', t.dataset.telliTab === idx));
        panels.forEach(p => p.classList.toggle('is-active', p.dataset.telliPanel === idx));
      });
    });
  }

  /* 4. OriginKit Coverflow 3D Certificates Gallery */
  const cf = document.querySelector('[data-coverflow]');
  if (cf) {
    const cards = Array.from(cf.querySelectorAll('.cf-card'));
    const titleEl = cf.querySelector('[data-cf-title]');
    const countEl = cf.querySelector('[data-cf-count]');
    const openLink = cf.querySelector('[data-cf-open]');
    const total = cards.length;
    let active = 0;

    function layoutCoverflow() {
      cards.forEach((card, i) => {
        const diff = i - active;
        const abs = Math.abs(diff);
        if (abs > 2) {
          card.style.opacity = '0';
          card.style.pointerEvents = 'none';
          card.style.transform = `translate3d(${diff * 140}px, 0, -240px) scale(0.7)`;
          card.style.zIndex = '0';
          return;
        }
        const tx = diff * 185;
        const tz = abs === 0 ? 0 : -110 * abs;
        const rot = diff === 0 ? 0 : (diff < 0 ? 26 : -26);
        const sc = abs === 0 ? 1 : (abs === 1 ? 0.86 : 0.74);
        card.style.opacity = abs === 0 ? '1' : (abs === 1 ? '0.82' : '0.45');
        card.style.pointerEvents = 'auto';
        card.style.transform = `translate3d(${tx}px, 0, ${tz}px) rotateY(${rot}deg) scale(${sc})`;
        card.style.zIndex = String(10 - abs);
      });
      const cur = cards[active];
      if (titleEl && cur) titleEl.textContent = cur.dataset.cfTitle || '';
      if (countEl) countEl.textContent = String(active + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
      if (openLink && cur) openLink.href = cur.dataset.cfUrl || '#';
    }

    cards.forEach((c, idx) => c.addEventListener('click', () => {
      if (idx === active) {
        const targetUrl = (c.dataset.cfUrl || '').trim();
        if (targetUrl && !/^(?:javascript|data|vbscript):/i.test(targetUrl)) {
          window.open(targetUrl, '_blank', 'noopener,noreferrer');
        }
      } else {
        active = idx;
        layoutCoverflow();
      }
    }));
    cf.querySelectorAll('[data-cf-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        active = (active + Number(btn.dataset.cfStep) + total) % total;
        layoutCoverflow();
      });
    });
    layoutCoverflow();
  }

  /* 5. Cal.com Types Interactive Tabs */
  const calTypes = document.querySelector('[data-cal-types]');
  if (calTypes) {
    const tabs = Array.from(calTypes.querySelectorAll('[data-cal-type-tab]'));
    const panels = Array.from(calTypes.querySelectorAll('[data-cal-type-panel]'));
    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        const idx = tab.dataset.calTypeTab;
        tabs.forEach(t => t.classList.toggle('is-active', t.dataset.calTypeTab === idx));
        panels.forEach(p => p.classList.toggle('is-active', p.dataset.calTypePanel === idx));
      });
    });
  }

  /* 6. Gallery 4 Smooth Arrow Carousel Controls */
  const g4Wrap = document.querySelector('[data-g4-carousel]');
  if (g4Wrap) {
    const track = g4Wrap.querySelector('[data-g4-track]');
    g4Wrap.querySelectorAll('[data-g4-step]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!track) return;
        const step = Number(btn.dataset.g4Step) * 320;
        track.scrollBy({ left: step, behavior: reduce ? 'instant' : 'smooth' });
      });
    });
  }

  /* 7. OriginKit Contact 01 Multi-Select Material Cards (Fixed!) + Mailto Form */
  const c01Form = document.querySelector('#inquiry-c01');
  if (c01Form) {
    const optCards = Array.from(document.querySelectorAll('.c01-opt'));
    const textarea = c01Form.elements.details;
    const statusEl = document.querySelector('#c01-status');

    function syncSelectedMaterials() {
      const selected = optCards.filter(c => c.classList.contains('is-active')).map(c => c.dataset.mat);
      if (textarea) {
        const listText = selected.length ? selected.join(', ') : 'Нерудные материалы';
        textarea.value = listText + ', объём от 20 м³, адрес: ';
      }
    }

    optCards.forEach(card => {
      card.addEventListener('click', () => {
        const on = !card.classList.contains('is-active');
        card.classList.toggle('is-active', on);
        card.setAttribute('aria-pressed', on ? 'true' : 'false');
        syncSelectedMaterials();
      });
    });

    c01Form.addEventListener('submit', event => {
      event.preventDefault();
      const body = [
        (c01Form.elements.details?.value || '').trim().slice(0, 800),
        'Имя: ' + (c01Form.elements.customer?.value || '').trim().slice(0, 120),
        'Телефон: ' + (c01Form.elements.telephone?.value || '').trim().slice(0, 40),
      ].join('\n');
      if (statusEl) {
        statusEl.textContent = 'Черновик письма для info@titannerud.ru подготовлен.';
        statusEl.hidden = false;
      }
      location.href = 'mailto:info@titannerud.ru?subject=' + encodeURIComponent('Запрос на поставку материалов') + '&body=' + encodeURIComponent(body);
    });
  }

  /* 8. Footer Tetris initialized globally in design/site.js */

  /* 9. Creative Hero 1: Interactive Real-Time 3D Faceted Mineral/Granite Polyhedron */
  const stoneCanvas = document.querySelector('[data-stone-canvas]');
  if (stoneCanvas) {
    const ctx = stoneCanvas.getContext('2d');
    const gostEl = document.querySelector('[data-stone-gost]');
    const modeBtns = Array.from(document.querySelectorAll('[data-stone-mode]'));

    const modes = {
      granite: { gost: 'ГОСТ 8267-93 · М1400 · 5–20 мм', base: [56, 58, 66], light: [165, 170, 182], edge: 'rgba(217, 56, 20, 0.52)', rough: 0.28 },
      sand: { gost: 'ГОСТ 8736-93 · Модуль 2.4 · Речной', base: [138, 108, 72], light: [232, 198, 146], edge: 'rgba(245, 212, 156, 0.45)', rough: 0.12 },
      keramzit: { gost: 'ГОСТ 32496-2013 · 10–20 мм · М400', base: [122, 66, 46], light: [224, 134, 92], edge: 'rgba(255, 142, 102, 0.5)', rough: 0.2 },
      shps: { gost: 'ГОСТ 25607-2009 · Смесь С-4 · 0–80 мм', base: [74, 78, 82], light: [192, 184, 168], edge: 'rgba(217, 56, 20, 0.48)', rough: 0.34 },
    };
    let activeMode = modes.granite;

    // Build icosahedron vertices & faces, subdivide once for rich faceted mineral geometry
    const phi = (1 + Math.sqrt(5)) / 2;
    let baseVerts = [
      [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
      [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
      [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1],
    ].map(v => {
      const len = Math.hypot(...v);
      return v.map(c => c / len);
    });
    let faces = [
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1],
    ];
    // Deterministic vertex roughness seeds
    const seeds = [];
    const midCache = new Map();
    function midPoint(a, b) {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      if (midCache.has(key)) return midCache.get(key);
      const va = baseVerts[a], vb = baseVerts[b];
      const m = [(va[0] + vb[0]) / 2, (va[1] + vb[1]) / 2, (va[2] + vb[2]) / 2];
      const l = Math.hypot(...m);
      baseVerts.push([m[0] / l, m[1] / l, m[2] / l]);
      const idx = baseVerts.length - 1;
      midCache.set(key, idx);
      return idx;
    }
    const subFaces = [];
    for (const [a, b, c] of faces) {
      const ab = midPoint(a, b), bc = midPoint(b, c), ca = midPoint(c, a);
      subFaces.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    faces = subFaces;
    for (let i = 0; i < baseVerts.length; i++) {
      const v = baseVerts[i];
      seeds.push(Math.sin(v[0] * 12.9898 + v[1] * 78.233 + v[2] * 37.719) * 0.5 + 0.5);
    }

    // Orbiting mineral grain particles
    const grains = Array.from({ length: 34 }, (_, i) => ({
      a: (i / 34) * Math.PI * 2,
      r: 1.32 + (i % 5) * 0.14,
      y: ((i % 7) - 3) * 0.24,
      s: 1.5 + (i % 3),
    }));

    let rotX = 0.35, rotY = 0.5, velX = 0, velY = 0.0045;
    let dragging = false, lastX = 0, lastY = 0;
    let currentRough = activeMode.rough;
    let rafStone = 0;

    function resizeStone() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = stoneCanvas.clientWidth || 560;
      const h = stoneCanvas.clientHeight || 480;
      stoneCanvas.width = Math.round(w * dpr);
      stoneCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function renderStone() {
      const w = stoneCanvas.clientWidth || 560;
      const h = stoneCanvas.clientHeight || 480;
      if (w < 10 || h < 10) {
        rafStone = requestAnimationFrame(renderStone);
        return;
      }
      ctx.clearRect(0, 0, w, h);

      currentRough += (activeMode.rough - currentRough) * 0.08;
      if (!dragging && !reduce) {
        rotY += velY;
        rotX += velX;
        velX *= 0.94;
        velY = velY * 0.96 + 0.0045 * 0.04;
      }

      const cx = w * 0.5, cy = h * 0.47;
      const scale = Math.min(w, h) * 0.28;
      const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX), sinX = Math.sin(rotX);

      // Transform vertices
      const tv = baseVerts.map((v, i) => {
        const disp = 1 + (seeds[i] - 0.5) * currentRough;
        const vx = v[0] * disp, vy = v[1] * disp, vz = v[2] * disp;
        const x1 = vx * cosY - vz * sinY;
        const z1 = vx * sinY + vz * cosY;
        const y2 = vy * cosX - z1 * sinX;
        const z2 = vy * sinX + z1 * cosX;
        const persp = 3.2 / (3.2 - z2);
        return [cx + x1 * scale * persp, cy + y2 * scale * persp, z2, x1, y2];
      });

      // Draw orbiting mineral dust
      for (const g of grains) {
        const ang = g.a + rotY * 0.6;
        const gx = Math.cos(ang) * g.r;
        const gz = Math.sin(ang) * g.r;
        const gy = g.y;
        const persp = 3.2 / (3.2 - gz);
        const px = cx + gx * scale * persp;
        const py = cy + gy * scale * persp;
        ctx.fillStyle = gz > 0 ? 'rgba(255, 142, 102, 0.45)' : 'rgba(255, 255, 255, 0.16)';
        ctx.beginPath();
        ctx.arc(px, py, g.s * persp * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Painter's algorithm sort
      const lightDir = [-0.45, -0.6, 0.66];
      const sorted = faces.map(([a, b, c]) => {
        const va = tv[a], vb = tv[b], vc = tv[c];
        const ux = vb[3] - va[3], uy = vb[4] - va[4], uz = vb[2] - va[2];
        const vx = vc[3] - va[3], vy = vc[4] - va[4], vz = vc[2] - va[2];
        const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const nl = Math.hypot(nx, ny, nz) || 1;
        return { a, b, c, z: (va[2] + vb[2] + vc[2]) / 3, nx: nx / nl, ny: ny / nl, nz: nz / nl };
      }).filter(f => f.nz > -0.15).sort((p, q) => p.z - q.z);

      for (const f of sorted) {
        const va = tv[f.a], vb = tv[f.b], vc = tv[f.c];
        const ndl = Math.max(0.12, f.nx * lightDir[0] + f.ny * lightDir[1] + f.nz * lightDir[2]);
        const r = Math.round(activeMode.base[0] + (activeMode.light[0] - activeMode.base[0]) * ndl);
        const g = Math.round(activeMode.base[1] + (activeMode.light[1] - activeMode.base[1]) * ndl);
        const b = Math.round(activeMode.base[2] + (activeMode.light[2] - activeMode.base[2]) * ndl);
        ctx.beginPath();
        ctx.moveTo(va[0], va[1]);
        ctx.lineTo(vb[0], vb[1]);
        ctx.lineTo(vc[0], vc[1]);
        ctx.closePath();
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fill();
        ctx.strokeStyle = activeMode.edge;
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }

      rafStone = requestAnimationFrame(renderStone);
    }

    stoneCanvas.addEventListener('pointerdown', e => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      stoneCanvas.setPointerCapture(e.pointerId);
    });
    stoneCanvas.addEventListener('pointermove', e => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      rotY += dx * 0.009;
      rotX += dy * 0.009;
      velY = dx * 0.004;
      velX = dy * 0.004;
    });
    const endDrag = () => { dragging = false; };
    stoneCanvas.addEventListener('pointerup', endDrag);
    stoneCanvas.addEventListener('pointercancel', endDrag);

    modeBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.stoneMode;
        if (!modes[key]) return;
        activeMode = modes[key];
        modeBtns.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        if (gostEl) gostEl.textContent = activeMode.gost;
        velY = 0.045;
      });
    });

    resizeStone();
    window.addEventListener('resize', resizeStone, { passive: true });
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          resizeStone();
          if (!rafStone) rafStone = requestAnimationFrame(renderStone);
        } else if (rafStone) {
          cancelAnimationFrame(rafStone);
          rafStone = 0;
        }
      }, { threshold: 0.05 });
      io.observe(stoneCanvas);
    } else {
      rafStone = requestAnimationFrame(renderStone);
    }
  }

  /* 10. Creative Hero 2: 3D Perspective Tilt Podium */
  const podium = document.querySelector('[data-podium-3d]');
  const podiumPlane = document.querySelector('[data-podium-plane]');
  if (podium && podiumPlane && !reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    podium.addEventListener('pointermove', e => {
      const rect = podium.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      podiumPlane.style.transform = `rotateY(${(nx * 10).toFixed(2)}deg) rotateX(${(-ny * 8).toFixed(2)}deg)`;
    });
    podium.addEventListener('pointerleave', () => {
      podiumPlane.style.transform = 'rotateY(0deg) rotateX(0deg)';
    });
  }

  /* 11. Creative Hero 3: Draggable Before/After Split Curtain */
  const curtain = document.querySelector('[data-curtain-hero]');
  if (curtain) {
    const front = curtain.querySelector('[data-curtain-front]');
    const divider = curtain.querySelector('[data-curtain-divider]');
    let draggingCurtain = false;

    function setSplit(clientX) {
      const rect = curtain.getBoundingClientRect();
      const pct = Math.max(8, Math.min(92, ((clientX - rect.left) / Math.max(1, rect.width)) * 100));
      if (front) front.style.clipPath = `inset(0 ${(100 - pct).toFixed(2)}% 0 0)`;
      if (divider) divider.style.left = pct.toFixed(2) + '%';
    }

    curtain.addEventListener('pointerdown', e => {
      if (e.target.closest('a, button')) return;
      draggingCurtain = true;
      setSplit(e.clientX);
    });
    window.addEventListener('pointermove', e => {
      if (!draggingCurtain) return;
      setSplit(e.clientX);
    }, { passive: true });
    window.addEventListener('pointerup', () => { draggingCurtain = false; });
  }

  /* 12. Scroll-Driven Dump Truck Along Hero / Catalog Horizon */
  const panoHero = document.querySelector('[data-pano-hero]');
  const scrollTruck = document.querySelector('[data-scroll-truck]');
  if (panoHero && scrollTruck) {
    let curX = 0;
    let targetX = 0;
    let truckRaf = 0;
    let initialized = false;

    function computeTruckTarget() {
      const vw = panoHero.clientWidth || window.innerWidth;
      const truckW = scrollTruck.offsetWidth || Math.min(420, vw * 0.3);
      const startX = Math.max(18, vw * 0.055);
      const endX = Math.max(startX + 40, vw - truckW * 0.72);
      if (reduce) return startX;
      const heroH = panoHero.offsetHeight || 700;
      const progress = Math.max(0, Math.min(1, window.scrollY / Math.max(300, heroH * 0.9)));
      return startX + (endX - startX) * progress;
    }

    function stepTruck() {
      const diff = targetX - curX;
      if (Math.abs(diff) < 0.25) {
        curX = targetX;
        scrollTruck.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
        truckRaf = 0;
        return;
      }
      curX += diff * 0.14;
      const bounce = Math.sin(curX * 0.085) * Math.min(1.1, Math.abs(diff) * 0.025);
      scrollTruck.style.transform = `translate3d(${curX.toFixed(1)}px, ${bounce.toFixed(2)}px, 0)`;
      truckRaf = requestAnimationFrame(stepTruck);
    }

    function syncTruck(immediate) {
      targetX = computeTruckTarget();
      if (immediate || !initialized || reduce) {
        initialized = true;
        curX = targetX;
        scrollTruck.style.transform = `translate3d(${curX.toFixed(1)}px, 0, 0)`;
        return;
      }
      if (!truckRaf) truckRaf = requestAnimationFrame(stepTruck);
    }

    syncTruck(true);
    window.addEventListener('scroll', () => syncTruck(false), { passive: true });
    window.addEventListener('resize', () => syncTruck(true), { passive: true });
  }
})();
