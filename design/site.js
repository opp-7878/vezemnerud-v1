(() => {
  /* 1. Legacy certificate track fallback (if non-inspector markup exists) */
  const certificateTrack = document.querySelector('#certificate-track');
  if (certificateTrack && !certificateTrack.closest('[data-cert-stage]')) {
    const controls = certificateTrack.parentElement.querySelector('.dnav');
    const [previous, next] = controls.querySelectorAll('button');
    function updateCertificateControls() {
      const end = certificateTrack.scrollWidth - certificateTrack.clientWidth;
      controls.hidden = end <= 2;
      previous.disabled = certificateTrack.scrollLeft <= 2;
      next.disabled = certificateTrack.scrollLeft >= end - 2;
    }
    function moveCertificate(direction) {
      const firstCard = certificateTrack.children[0];
      const secondCard = certificateTrack.children[1];
      if (!secondCard) return;
      const step = secondCard.offsetLeft - firstCard.offsetLeft;
      const current = Math.round(certificateTrack.scrollLeft / step);
      const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
      certificateTrack.scrollTo({ left: (current + direction) * step, behavior });
    }
    previous.addEventListener('click', () => moveCertificate(-1));
    next.addEventListener('click', () => moveCertificate(1));
    certificateTrack.addEventListener('keydown', event => {
      if (event.target !== certificateTrack || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      moveCertificate(event.key === 'ArrowLeft' ? -1 : 1);
    });
    certificateTrack.addEventListener('scroll', updateCertificateControls, { passive: true });
    window.addEventListener('resize', updateCertificateControls);
    for (const scan of certificateTrack.querySelectorAll('.certificate-scan')) {
      scan.addEventListener('error', () => { scan.hidden = true; });
      if (scan.complete && !scan.naturalWidth) scan.hidden = true;
    }
    updateCertificateControls();
  }

  /* 2. Catalog live filtering + synced category pills + reset */
  const grid = document.querySelector('#products');
  if (grid) {
    const input = document.querySelector('#search');
    const category = document.querySelector('#category');
    const pills = [...document.querySelectorAll('[data-cat-pill]')];
    const resetBtn = document.querySelector('#catalog-reset');
    const emptyResetBtn = document.querySelector('#catalog-empty-reset');
    const emptyBox = document.querySelector('#catalog-empty');
    const resultsEl = document.querySelector('#results');
    const params = new URLSearchParams(location.search);
    if ([...category.options].some(option => option.value === params.get('category'))) {
      category.value = params.get('category');
    }
    input.value = params.get('q') || '';

    function syncPills() {
      for (const pill of pills) {
        const active = pill.dataset.catPill === category.value;
        pill.classList.toggle('is-active', active);
        pill.setAttribute('aria-pressed', active ? 'true' : 'false');
      }
    }

    function filter() {
      const query = input.value.toLocaleLowerCase('ru').trim().replaceAll('ё', 'е');
      let count = 0;
      for (const card of grid.children) {
        const name = (card.dataset.name || '').toLocaleLowerCase('ru').replaceAll('ё', 'е');
        const cat = (card.dataset.category || '').toLocaleLowerCase('ru').replaceAll('ё', 'е');
        const matches = (!category.value || category.value === card.dataset.category) &&
          (!query || name.includes(query) || cat.includes(query));
        card.hidden = !matches;
        if (matches) count++;
      }
      if (resultsEl) {
        resultsEl.textContent = count
          ? 'Найдено товаров: ' + count
          : 'Товаров не найдено. Попробуйте другое название или категорию.';
      }
      const hasFilter = Boolean(category.value || query);
      if (resetBtn) resetBtn.hidden = !hasFilter;
      if (emptyBox) emptyBox.hidden = count > 0;
      syncPills();
    }

    function update() {
      filter();
      const url = new URL(location.href);
      for (const [key, value] of [['category', category.value], ['q', input.value.trim()]]) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      try { history.replaceState(null, '', url); } catch { /* Local preview */ }
    }

    function resetAll() {
      input.value = '';
      category.value = '';
      update();
      input.focus();
    }

    input.addEventListener('input', update);
    category.addEventListener('change', update);
    for (const pill of pills) {
      pill.addEventListener('click', () => {
        category.value = pill.dataset.catPill;
        update();
      });
    }
    if (resetBtn) resetBtn.addEventListener('click', resetAll);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', resetAll);
    filter();
  }

  /* 3. Prices live search across all groups */
  const priceSearch = document.querySelector('#price-search');
  if (priceSearch) {
    const sheets = [...document.querySelectorAll('[data-price-sheet]')];
    const resultsEl = document.querySelector('#price-results');
    const resetBtn = document.querySelector('#price-reset');
    const emptyBox = document.querySelector('#price-empty');

    function filterPrices() {
      const q = priceSearch.value.toLocaleLowerCase('ru').trim().replaceAll('ё', 'е');
      let totalVisible = 0;
      for (const sheet of sheets) {
        let sheetVisible = 0;
        for (const row of sheet.querySelectorAll('[data-price-row]')) {
          const text = (row.dataset.priceRow || '').replaceAll('ё', 'е');
          const match = !q || text.includes(q);
          row.hidden = !match;
          if (match) sheetVisible++;
        }
        sheet.hidden = sheetVisible === 0;
        totalVisible += sheetVisible;
      }
      if (resultsEl) resultsEl.textContent = 'Позиций: ' + totalVisible;
      if (resetBtn) resetBtn.hidden = !q;
      if (emptyBox) emptyBox.hidden = totalVisible > 0;
    }

    priceSearch.addEventListener('input', filterPrices);
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        priceSearch.value = '';
        filterPrices();
        priceSearch.focus();
      });
    }
    filterPrices();
  }

  /* 4. Product page multi-image gallery thumbnail switcher */
  const prodGallery = document.querySelector('[data-product-gallery]');
  if (prodGallery) {
    const mainImg = prodGallery.querySelector('.product-image img');
    const thumbs = [...prodGallery.querySelectorAll('[data-product-thumb]')];
    if (mainImg && thumbs.length > 1) {
      thumbs.forEach(btn => {
        btn.addEventListener('click', () => {
          const thumbImg = btn.querySelector('img');
          if (!thumbImg) return;
          const thumbSrc = thumbImg.getAttribute('src') || '';
          if (!thumbSrc || /^(?:javascript|data):/i.test(thumbSrc.trim())) return;
          mainImg.src = thumbSrc;
          thumbs.forEach(other => {
            const on = other === btn;
            other.classList.toggle('is-active', on);
            other.setAttribute('aria-pressed', on ? 'true' : 'false');
          });
        });
      });
    }
  }

  /* 5. Inquiry mailto form (homepage & contacts page) */
  const inquiry = document.querySelector('#inquiry');
  if (inquiry) {
    inquiry.addEventListener('submit', event => {
      event.preventDefault();
      const fields = inquiry.elements;
      const status = document.querySelector('#inquiry-status');
      const detailsVal = (fields.details?.value || '').trim().slice(0, 800);
      const customerVal = (fields.customer?.value || '').trim().slice(0, 120);
      const phoneVal = (fields.telephone?.value || '').trim().slice(0, 40);
      const body = [
        detailsVal,
        'Имя: ' + customerVal,
        'Телефон: ' + phoneVal,
      ].join('\n');
      if (status) {
        status.textContent = 'Черновик письма для info@titannerud.ru подготовлен. Если почтовая программа не открылась, позвоните +7 (499) 500-14-93.';
        status.hidden = false;
      }
      location.href = 'mailto:info@titannerud.ru?subject=' + encodeURIComponent('Запрос на поставку материалов') + '&body=' + encodeURIComponent(body);
    });
  }

  /* 5b. Global Footer 02 Animated Pixel-Tetris Dot-Matrix Canvas (all 96 pages) */
  const tetrisCanvas = document.querySelector('[data-footer-tetris]');
  if (tetrisCanvas && !tetrisCanvas.dataset.tetrisInit) {
    tetrisCanvas.dataset.tetrisInit = '1';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ctx = tetrisCanvas.getContext('2d');
    const step = 14;
    const radius = 3.2;
    let cols = 0;
    let rows = 6;
    let heights = [];
    let piece = null;
    let timer = null;
    const shapes = [
      [[0, 0], [1, 0], [1, 1]],
      [[0, 0], [1, 0], [2, 0]],
      [[0, 0], [0, 1], [1, 1]],
      [[0, 0], [1, 0], [0, 1], [1, 1]],
      [[0, 0], [1, 0], [2, 0], [1, 1]],
    ];

    function spawnPiece() {
      const shape = shapes[Math.floor(Math.random() * shapes.length)];
      const col = 2 + Math.floor(Math.random() * Math.max(1, cols - 6));
      piece = { shape, x: col, y: -1, accent: Math.random() < 0.35 };
    }

    function draw() {
      const w = tetrisCanvas.clientWidth || window.innerWidth;
      const h = tetrisCanvas.clientHeight || 92;
      ctx.clearRect(0, 0, w, h);
      const offsetX = (w - cols * step) / 2 + step / 2;
      const baseY = h - 7;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          ctx.beginPath();
          ctx.arc(offsetX + c * step, baseY - r * step, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#f5f5f0';
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < heights[c]; r++) {
          ctx.beginPath();
          ctx.arc(offsetX + c * step, baseY - r * step, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (piece) {
        ctx.fillStyle = piece.accent ? '#d93814' : '#f5f5f0';
        for (const [dx, dy] of piece.shape) {
          const cx = offsetX + (piece.x + dx) * step;
          const cy = baseY - (rows - 1 - (piece.y + dy)) * step;
          if (cy >= 4 && cy <= h - 4) {
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    function initGrid() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = tetrisCanvas.clientWidth || window.innerWidth;
      const h = tetrisCanvas.clientHeight || 92;
      tetrisCanvas.width = Math.round(w * dpr);
      tetrisCanvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.max(12, Math.floor(w / step));
      rows = Math.max(5, Math.floor(h / step));
      heights = Array.from({ length: cols }, (_, i) => {
        const wave = Math.sin(i * 0.42) + Math.cos(i * 0.85);
        return Math.max(1, Math.min(3, Math.round(1.7 + wave * 0.85)));
      });
      spawnPiece();
      draw();
    }

    function tick() {
      if (!piece) spawnPiece();
      const nextY = piece.y + 1;
      const hits = piece.shape.some(([dx, dy]) => {
        const c = Math.max(0, Math.min(cols - 1, piece.x + dx));
        const rowFromBottom = rows - 1 - (nextY + dy);
        return rowFromBottom < heights[c];
      });
      if (hits) {
        for (const [dx] of piece.shape) {
          const c = Math.max(0, Math.min(cols - 1, piece.x + dx));
          heights[c] = heights[c] >= 4 ? 1 : heights[c] + 1;
        }
        spawnPiece();
      } else {
        piece.y = nextY;
      }
      draw();
    }

    initGrid();
    window.addEventListener('resize', initGrid, { passive: true });
    if (!reduce && 'IntersectionObserver' in window) {
      const io = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting && !timer) timer = setInterval(tick, 220);
        if (!entry.isIntersecting && timer) { clearInterval(timer); timer = null; }
      }, { threshold: 0.05 });
      io.observe(tetrisCanvas);
    }
  }

  /* 6. Homepage interactive material cost calculator */
  const calc = document.querySelector('#calc-form');
  if (!calc) return;
  const material = calc.elements.material;
  const unit = calc.elements.unit;
  const qty = calc.elements.quantity;
  const params = new URLSearchParams(location.search);
  if ([...material.options].some(o => o.value === params.get('material'))) {
    material.value = params.get('material');
  }
  const money = n => n.toLocaleString('ru-RU', { maximumFractionDigits: 2 }) + ' ₽';
  function compute() {
    const product = material.selectedOptions[0];
    for (const option of unit.options) option.disabled = !product.dataset[option.value];
    if (unit.selectedOptions[0].disabled) unit.value = [...unit.options].find(o => !o.disabled).value;
    const rateVal = Number(product.dataset[unit.value]);
    const label = unit.value === 'ton' ? 'т' : 'м³';
    const quantity = qty.valueAsNumber;
    const valid = Number.isFinite(quantity) && quantity > 0;
    const value = valid ? 'от ' + money(rateVal * quantity) : '—';
    const output = document.querySelector('#total');
    if (output.textContent !== value) {
      output.textContent = value;
      output.classList.remove('is-flip');
      void output.offsetWidth;
      output.classList.add('is-flip');
    }
    document.querySelector('#per').textContent = money(rateVal) + ' / ' + label;
    document.querySelector('#calc-name').textContent = product.textContent;
    const emailLink = document.querySelector('#estimate-email');
    emailLink.href = 'mailto:info@titannerud.ru?subject=' + encodeURIComponent('Расчёт поставки — ' + product.textContent) +
      '&body=' + encodeURIComponent('Материал: ' + product.textContent + (valid ? '\nКоличество: ' + quantity + ' ' + label : '') + '\nАдрес доставки: ');
  }
  calc.addEventListener('input', compute);
  calc.addEventListener('submit', e => e.preventDefault());
  compute();
})();
