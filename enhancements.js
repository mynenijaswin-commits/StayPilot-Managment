/* =========================================================================
   StayPilot Enhancement Layer — Non-destructive Motion & Paid Tier Value UI
   Safely augments the existing compiled React bundle without rebuilding it.
   ========================================================================= */
(function () {
  'use strict';

  // ---------- Handle Supabase Email Confirmation / Recovery Callback ----------
  let pendingToast = null;
  (function handleAuthCallback() {
    try {
      const rawHash = window.location.hash || '';
      if (rawHash.includes('access_token=') || rawHash.includes('error_description=')) {
        const queryPart = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
        const params = new URLSearchParams(queryPart);
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const type = params.get('type') || '';
        const errDesc = params.get('error_description');

        if (accessToken) {
          localStorage.setItem('staypilot_token', accessToken);
          if (refreshToken) {
            localStorage.setItem('staypilot_refresh_token', refreshToken);
          }
          const nextHash = type === 'recovery' ? '#/reset-password' : '#/dashboard';
          window.history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search + nextHash
          );
          pendingToast =
            type === 'recovery'
              ? 'Verification complete. You can now set a new password.'
              : 'Email confirmed! Welcome to StayPilot.';
        } else if (errDesc) {
          window.history.replaceState(
            null,
            '',
            window.location.pathname + window.location.search + '#/login'
          );
          pendingToast = decodeURIComponent(errDesc.replace(/\+/g, ' '));
        }
      }
    } catch {}
  })();

  function showPendingToast() {
    if (!pendingToast) return;
    const msg = pendingToast;
    pendingToast = null;
    const toast = document.createElement('div');
    toast.setAttribute('role', 'status');
    toast.textContent = msg;
    toast.style.cssText =
      'position:fixed;bottom:24px;right:24px;z-index:10001;padding:12px 18px;border-radius:10px;background:#0b192c;color:#ffffff;border:1px solid rgba(45,212,191,0.55);font-size:13px;font-weight:600;box-shadow:0 16px 36px -12px rgba(0,0,0,0.45);transition:opacity 300ms ease,transform 300ms ease;';
    document.body.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      setTimeout(() => toast.remove(), 320);
    }, 5000);
  }

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- Global Progress Bars ----------
  let scrollBar = null;
  let routeBar = null;

  function ensureBars() {
    if (!scrollBar) {
      scrollBar = document.createElement('div');
      scrollBar.id = 'sp-scroll-bar';
      document.body.appendChild(scrollBar);
    }
    if (!routeBar) {
      routeBar = document.createElement('div');
      routeBar.id = 'sp-route-progress';
      document.body.appendChild(routeBar);
    }
  }

  function updateScrollBar() {
    if (!scrollBar) return;
    const doc = document.documentElement;
    const max = Math.max(1, doc.scrollHeight - window.innerHeight);
    const ratio = Math.min(1, Math.max(0, window.scrollY / max));
    scrollBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  function pulseRouteBar() {
    if (!routeBar || prefersReducedMotion) return;
    routeBar.classList.remove('is-active');
    void routeBar.offsetWidth;
    routeBar.classList.add('is-active');
  }

  // ---------- Scroll Reveal Observer ----------
  const revealed = new WeakSet();
  let revealObserver = null;

  function getRevealObserver() {
    if (revealObserver) return revealObserver;
    if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion) {
      return null;
    }
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -32px 0px' }
    );
    return revealObserver;
  }

  function markReveal(el, delayMs) {
    if (!el || revealed.has(el)) return;
    revealed.add(el);
    el.classList.add('sp-reveal');
    if (delayMs > 0) {
      el.style.setProperty('--sp-delay', `${Math.min(delayMs, 420)}ms`);
    }
    const obs = getRevealObserver();
    if (!obs) {
      el.classList.add('is-visible');
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.96) {
      requestAnimationFrame(() => el.classList.add('is-visible'));
    } else {
      obs.observe(el);
    }
    // Safety fallback so nothing can ever remain hidden
    setTimeout(() => el.classList.add('is-visible'), 900);
  }

  // ---------- Spotlight Mouse Tracking ----------
  const spotlightBound = new WeakSet();
  function bindSpotlight(el) {
    if (!el || spotlightBound.has(el)) return;
    spotlightBound.add(el);
    el.classList.add('sp-spotlight');
    el.addEventListener(
      'pointermove',
      (ev) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--sp-mx', `${ev.clientX - r.left}px`);
        el.style.setProperty('--sp-my', `${ev.clientY - r.top}px`);
      },
      { passive: true }
    );
  }

  // ---------- Button Shine Sweep ----------
  function enhanceButtons(root) {
    const btns = root.querySelectorAll('a, button');
    for (const btn of btns) {
      if (btn.dataset.spShine) continue;
      const cls = btn.className || '';
      if (
        typeof cls === 'string' &&
        (cls.includes('bg-teal-600') ||
          cls.includes('bg-teal-500') ||
          cls.includes('bg-[#0b192c]'))
      ) {
        btn.classList.add('sp-btn-shine');
        btn.dataset.spShine = '1';
      }
    }
  }

  // ---------- Hero Ambient Overlay ----------
  let lastHeroNode = null;
  function enhanceHero() {
    const hero = document.querySelector('#root section.relative.overflow-hidden');
    if (!hero || hero.dataset.spHero) return;
    hero.dataset.spHero = '1';
    hero.classList.add('sp-hero-enhanced');
    lastHeroNode = hero;

    const grid = document.createElement('div');
    grid.className = 'sp-hero-grid-overlay';
    grid.dataset.spInjected = '1';

    const orb1 = document.createElement('div');
    orb1.className = 'sp-hero-orb sp-hero-orb--one';
    orb1.dataset.spInjected = '1';

    const orb2 = document.createElement('div');
    orb2.className = 'sp-hero-orb sp-hero-orb--two';
    orb2.dataset.spInjected = '1';

    hero.insertBefore(orb2, hero.firstChild);
    hero.insertBefore(orb1, hero.firstChild);
    hero.insertBefore(grid, hero.firstChild);
  }

  function updateHeroParallax() {
    if (!lastHeroNode || !document.contains(lastHeroNode) || prefersReducedMotion) {
      return;
    }
    const y = window.scrollY;
    if (y > 900) return;
    const orb1 = lastHeroNode.querySelector('.sp-hero-orb--one');
    const orb2 = lastHeroNode.querySelector('.sp-hero-orb--two');
    if (orb1) orb1.style.transform = `translate3d(0, ${(y * 0.16).toFixed(1)}px, 0)`;
    if (orb2) orb2.style.transform = `translate3d(0, ${(-y * 0.1).toFixed(1)}px, 0)`;
  }

  // ---------- Paid Tier Highlight Copy ----------
  const HIGHLIGHT_RE =
    /(\b500 monthly AI|\b5,000 monthly AI|0%-?commission|2[×x] capacity|unlimited rooms|two-way ota|99\.95%|15-min|4-hr|4-hour|sso|white-label|rate-parity|night audit|smart-lock)/i;

  function addRibbon(card, type, text) {
    if (card.querySelector('.sp-tier-ribbon')) return;
    const ribbon = document.createElement('div');
    ribbon.className = `sp-tier-ribbon sp-tier-ribbon--${type}`;
    ribbon.dataset.spInjected = '1';
    ribbon.textContent = text;
    card.appendChild(ribbon);
  }

  function classifyPricingCard(card) {
    const text = (card.textContent || '').trim();
    if (!text) return null;
    if (/\bEnterprise\b/.test(text) && /\$101|₹8,499|₹6,799|\$81/.test(text)) {
      return 'enterprise';
    }
    if (/\bProfessional\b/.test(text) && /\$19|₹999|₹799|\$15/.test(text)) {
      return 'professional';
    }
    if (/\bStarter\b/.test(text) && /\bFree\b/.test(text)) {
      return 'starter';
    }
    return null;
  }

  // ---------- Interactive ROI & Comparison Drawer ----------
  const COMPARE_ROWS = [
    ['Properties & Staff', '1 prop / 4 staff', '10 props / 100 staff (2×)', 'Unlimited'],
    ['Rooms & Beds', 'Up to 10 rooms', 'Unlimited (0 fees)', 'Unlimited'],
    ['Monthly AI Credits', '—', '500 credits / mo', '5,000 credits / mo'],
    ['OTA Channel Sync', 'Manual only', 'Two-way (5 major OTAs)', 'Two-way + rate parity'],
    ['Dynamic Smart Pricing', '—', 'Occupancy & auto-rules', 'AI forecasting models'],
    ['Direct Booking Engine', 'Basic page', '0% commission + upsells', 'White-label & custom domain'],
    ['Guest Experience', 'Basic portal', 'QR room service & auto SMS', 'Smart locks & deposits'],
    ['Analytics & Reports', 'Basic summary', 'ADR, RevPAR, GOPPAR & PDF', 'Night audit & investor packs'],
    ['Team & Permissions', 'Task list', 'Shifts, turnovers & SLAs', 'Custom RBAC & approvals'],
    ['API & Integrations', '—', 'Webhooks ready', 'Full REST API & PMS sync'],
    ['Security & Compliance', 'Standard', 'Role controls', 'SSO/SAML 2.0 & SOC-2 logs'],
    ['Support SLA', 'Community', '4-hr email & live chat', '24/7 phone/Slack (15-min)'],
  ];

  function buildRoiDrawer(isBilling) {
    const shell = document.createElement('div');
    shell.className = `sp-roi-shell${isBilling ? ' sp-roi-shell--billing' : ''}`;
    shell.dataset.spInjected = '1';
    shell.dataset.spRoi = isBilling ? 'billing' : 'landing';

    const rowsHtml = COMPARE_ROWS.map(
      ([label, free, pro, ent]) =>
        `<tr>
          <td><strong>${label}</strong></td>
          <td>${free}</td>
          <td class="is-pro-col">${pro}</td>
          <td class="is-ent-col">${ent}</td>
        </tr>`
    ).join('');

    shell.innerHTML = `
      <div class="sp-roi-bar">
        <div class="sp-roi-meta">
          <span class="sp-roi-dot" aria-hidden="true"></span>
          <div>
            <div class="sp-roi-title">Paid plans include 2×–unlimited capacity, AI credits &amp; 0%-commission direct bookings</div>
            <div class="sp-roi-sub">Replaces $140+/mo in separate PMS, channel manager, smart pricing &amp; CRM tools.</div>
          </div>
        </div>
        <button type="button" class="sp-roi-toggle" aria-expanded="false">
          <span>ROI Estimator &amp; Full Comparison</span>
          <span class="sp-roi-toggle-arrow" aria-hidden="true">▾</span>
        </button>
      </div>
      <div class="sp-roi-panel" aria-hidden="true">
        <div class="sp-roi-panel-inner">
          <div class="sp-roi-content">
            <div class="sp-roi-calc">
              <div>
                <div class="sp-roi-label">
                  <span>Your room / unit count</span>
                  <strong data-sp-rooms-val>16 rooms</strong>
                </div>
                <input class="sp-roi-slider" data-sp-rooms type="range" min="5" max="100" step="1" value="16" />
              </div>
              <div>
                <div class="sp-roi-label">
                  <span>Avg. nightly rate (USD)</span>
                  <strong data-sp-rate-val>$85 / night</strong>
                </div>
                <input class="sp-roi-slider" data-sp-rate type="range" min="35" max="350" step="5" value="85" />
              </div>
              <div class="sp-roi-result">
                <div class="sp-roi-result-kicker">Est. Monthly Uplift</div>
                <div class="sp-roi-result-num" data-sp-uplift>+$2,140/mo</div>
                <div class="sp-roi-result-note" data-sp-roi-note>~112× Professional plan ($19/mo)</div>
              </div>
            </div>
            <div class="sp-compare-wrap">
              <table class="sp-compare-table">
                <thead>
                  <tr>
                    <th>Capability</th>
                    <th>Starter (Free)</th>
                    <th class="is-pro-col">Professional ($19/mo)</th>
                    <th class="is-ent-col">Enterprise ($101/mo)</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>
            </div>
            <div class="sp-roi-disclaimer">
              Illustrative estimate assuming ~60% occupancy, +5% smart-pricing lift, and 15% of bookings shifted from 15%-commission OTAs to your 0%-commission direct booking engine. Actual results vary by property and market.
            </div>
          </div>
        </div>
      </div>
    `;

    const toggleBtn = shell.querySelector('.sp-roi-toggle');
    const panel = shell.querySelector('.sp-roi-panel');
    const roomsInput = shell.querySelector('[data-sp-rooms]');
    const rateInput = shell.querySelector('[data-sp-rate]');
    const roomsVal = shell.querySelector('[data-sp-rooms-val]');
    const rateVal = shell.querySelector('[data-sp-rate-val]');
    const upliftEl = shell.querySelector('[data-sp-uplift]');
    const noteEl = shell.querySelector('[data-sp-roi-note]');

    function recalc() {
      const rooms = Number(roomsInput.value);
      const rate = Number(rateInput.value);
      roomsVal.textContent = `${rooms} rooms`;
      rateVal.textContent = `$${rate} / night`;

      const monthlyGross = rooms * rate * 30 * 0.6;
      const pricingLift = monthlyGross * 0.05;
      const otaSavings = monthlyGross * 0.15 * 0.15;
      const total = Math.round(pricingLift + otaSavings);
      const fmt = total.toLocaleString('en-US');

      upliftEl.textContent = `+$${fmt}/mo`;
      if (rooms >= 35) {
        const mult = Math.max(1, Math.round(total / 101));
        noteEl.textContent = `~${mult}× Enterprise plan ($101/mo) · ideal for portfolios`;
      } else {
        const mult = Math.max(1, Math.round(total / 19));
        noteEl.textContent = `~${mult}× Professional plan ($19/mo)`;
      }
    }

    recalc();
    roomsInput.addEventListener('input', recalc);
    rateInput.addEventListener('input', recalc);

    toggleBtn.addEventListener('click', () => {
      const open = shell.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.setAttribute('aria-hidden', open ? 'false' : 'true');
    });

    return shell;
  }

  function enhancePricingGrids() {
    const grids = document.querySelectorAll('#root .grid.md\\:grid-cols-3');
    grids.forEach((grid) => {
      const cards = Array.from(grid.children).filter((c) => c.nodeType === 1);
      if (cards.length < 3) return;

      let matched = 0;
      cards.forEach((card, idx) => {
        const tier = classifyPricingCard(card);
        if (!tier) return;
        matched++;
        card.classList.add('sp-tier-card');
        bindSpotlight(card);
        markReveal(card, idx * 90);

        if (tier === 'professional') {
          card.classList.add('sp-tier-pro');
          addRibbon(card, 'pro', '★ Most Popular · Best Value');
        } else if (tier === 'enterprise') {
          card.classList.add('sp-tier-ent');
          addRibbon(card, 'ent', '◆ All-Inclusive · Unlimited');
        } else {
          card.classList.add('sp-tier-free');
          addRibbon(card, 'free', 'Free Forever');
        }

        const items = card.querySelectorAll('li span');
        items.forEach((span) => {
          if (HIGHLIGHT_RE.test(span.textContent || '')) {
            span.classList.add('sp-feat-highlight');
          }
        });
      });

      if (matched >= 2) {
        const isBilling = (window.location.hash || '').includes('/billing');
        const key = isBilling ? 'billing' : 'landing';
        const existing = grid.parentElement
          ? grid.parentElement.querySelector(`[data-sp-roi="${key}"]`)
          : null;
        if (!existing && grid.parentElement) {
          const drawer = buildRoiDrawer(isBilling);
          grid.insertAdjacentElement('afterend', drawer);
          markReveal(drawer, 160);
        }
      }
    });
  }

  // ---------- Reveal Sections & Cards Across the App ----------
  function enhanceGeneralCards() {
    const sections = document.querySelectorAll('#root section');
    sections.forEach((sec, idx) => {
      if (idx === 0) return;
      const headings = sec.querySelectorAll('h2, h3');
      headings.forEach((h, hi) => markReveal(h, hi * 50));
    });

    const cardGrids = document.querySelectorAll('#root .grid');
    cardGrids.forEach((grid) => {
      const children = Array.from(grid.children).filter((c) => c.nodeType === 1);
      if (children.length < 2 || children.length > 12) return;
      children.forEach((card, i) => {
        const cls = typeof card.className === 'string' ? card.className : '';
        if (cls.includes('rounded-') && (cls.includes('border') || cls.includes('shadow'))) {
          bindSpotlight(card);
          markReveal(card, i * 65);
        }
      });
    });
  }

  // ---------- Cleanup Injected Nodes on Route Change ----------
  function cleanupInjected() {
    document.querySelectorAll('[data-sp-injected="1"]').forEach((node) => {
      node.remove();
    });
    document.querySelectorAll('[data-sp-hero]').forEach((node) => {
      delete node.dataset.spHero;
    });
  }

  function applyRouteEntrance() {
    pulseRouteBar();
    const target =
      document.querySelector('#root main') ||
      document.querySelector('#root > div');
    if (target && !prefersReducedMotion) {
      target.classList.remove('sp-route-enter');
      void target.offsetWidth;
      target.classList.add('sp-route-enter');
    }
  }

  // ---------- Guest ID Document Store (Upload + Live Camera Capture) ----------
  const DOCS_KEY = 'staypilot_guest_docs_v1';
  const MAX_PDF_BYTES = 1.5 * 1024 * 1024;
  let pendingGuestDoc = null;

  function loadAllGuestDocs() {
    try {
      const raw = localStorage.getItem(DOCS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  function saveAllGuestDocs(map) {
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(map));
      return true;
    } catch {
      return false;
    }
  }

  window.__spGuestDocs = {
    getPending() {
      return pendingGuestDoc;
    },
    clearPending() {
      pendingGuestDoc = null;
    },
    commitPending(guestId) {
      if (!guestId || !pendingGuestDoc) return false;
      const hasContent =
        pendingGuestDoc.dataUrl || pendingGuestDoc.idType || pendingGuestDoc.idNumber;
      if (!hasContent) {
        pendingGuestDoc = null;
        return false;
      }
      const all = loadAllGuestDocs();
      all[guestId] = { ...pendingGuestDoc, updatedAt: new Date().toISOString() };
      const ok = saveAllGuestDocs(all);
      pendingGuestDoc = null;
      return ok;
    },
    get(guestId) {
      if (!guestId) return null;
      const all = loadAllGuestDocs();
      return all[guestId] || null;
    },
    set(guestId, doc) {
      if (!guestId) return false;
      const all = loadAllGuestDocs();
      if (!doc || (!doc.dataUrl && !doc.idType && !doc.idNumber)) {
        delete all[guestId];
      } else {
        all[guestId] = { ...doc, updatedAt: new Date().toISOString() };
      }
      return saveAllGuestDocs(all);
    },
  };

  function compressImageToDataUrl(fileOrCanvas, fileName) {
    return new Promise((resolve, reject) => {
      const finishFromCanvas = (canvas) => {
        try {
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          resolve({
            dataUrl,
            mimeType: 'image/jpeg',
            fileName: fileName || 'id-photo.jpg',
          });
        } catch (err) {
          reject(err);
        }
      };

      if (fileOrCanvas instanceof HTMLCanvasElement) {
        finishFromCanvas(fileOrCanvas);
        return;
      }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Could not decode image file.'));
        img.onload = () => {
          const maxDim = 1280;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          finishFromCanvas(canvas);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(fileOrCanvas);
    });
  }

  function processUploadedFile(file) {
    return new Promise((resolve, reject) => {
      if (!file) {
        reject(new Error('No file selected.'));
        return;
      }
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        if (file.size > MAX_PDF_BYTES) {
          reject(new Error('PDF must be 1.5 MB or smaller.'));
          return;
        }
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read PDF file.'));
        reader.onload = () =>
          resolve({
            dataUrl: String(reader.result),
            mimeType: 'application/pdf',
            fileName: file.name || 'id-document.pdf',
          });
        reader.readAsDataURL(file);
        return;
      }
      if (file.type.startsWith('image/')) {
        compressImageToDataUrl(file, file.name || 'id-document.jpg')
          .then(resolve)
          .catch(reject);
        return;
      }
      reject(new Error('Please choose an image (JPG, PNG, WebP) or a PDF file.'));
    });
  }

  function openLightbox(doc) {
    if (!doc || !doc.dataUrl) return;
    const backdrop = document.createElement('div');
    backdrop.className = 'sp-lightbox-backdrop';
    backdrop.innerHTML = `
      <div class="sp-lightbox-inner" role="dialog" aria-modal="true" aria-label="Identification document preview">
        <img src="${doc.dataUrl}" alt="${doc.fileName || 'ID document'}" />
        <div class="sp-lightbox-bar">
          <span>${doc.fileName || 'Identification document'}</span>
          <div style="display:flex;gap:0.5rem;">
            <a class="sp-id-btn sp-id-btn--primary" href="${doc.dataUrl}" download="${doc.fileName || 'id-document.jpg'}">Download</a>
            <button type="button" class="sp-id-btn" data-sp-lb-close>Close</button>
          </div>
        </div>
      </div>
    `;
    const close = () => backdrop.remove();
    backdrop.querySelector('[data-sp-lb-close]').addEventListener('click', close);
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) close();
    });
    document.body.appendChild(backdrop);
  }

  function openCameraCapture(onCapture, onFallbackFile) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onFallbackFile();
      return;
    }

    let stream = null;
    let facingMode = 'environment';
    let capturedData = null;

    const backdrop = document.createElement('div');
    backdrop.className = 'sp-cam-backdrop';
    backdrop.innerHTML = `
      <div class="sp-cam-card" role="dialog" aria-modal="true" aria-label="Take ID photo">
        <div class="sp-cam-head">
          <span>Capture Identification Photo</span>
          <button type="button" class="sp-id-btn" data-sp-cam-close>Close</button>
        </div>
        <div class="sp-cam-stage">
          <video autoplay playsinline muted></video>
          <img hidden alt="Captured ID preview" />
          <div class="sp-cam-frame" data-sp-cam-frame></div>
        </div>
        <div class="sp-cam-controls">
          <button type="button" class="sp-id-btn" data-sp-cam-flip>Flip Camera</button>
          <button type="button" class="sp-id-btn sp-id-btn--primary" data-sp-cam-snap>Capture Photo</button>
          <button type="button" class="sp-id-btn" data-sp-cam-retake hidden>Retake</button>
          <button type="button" class="sp-id-btn sp-id-btn--primary" data-sp-cam-use hidden>Use Photo</button>
        </div>
        <div class="sp-cam-hint">Align the ID card or passport inside the dashed frame.</div>
      </div>
    `;

    const video = backdrop.querySelector('video');
    const previewImg = backdrop.querySelector('img');
    const frame = backdrop.querySelector('[data-sp-cam-frame]');
    const flipBtn = backdrop.querySelector('[data-sp-cam-flip]');
    const snapBtn = backdrop.querySelector('[data-sp-cam-snap]');
    const retakeBtn = backdrop.querySelector('[data-sp-cam-retake]');
    const useBtn = backdrop.querySelector('[data-sp-cam-use]');
    const closeBtn = backdrop.querySelector('[data-sp-cam-close]');
    const hint = backdrop.querySelector('.sp-cam-hint');

    function stopStream() {
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
        stream = null;
      }
    }

    function closeAll() {
      stopStream();
      backdrop.remove();
    }

    async function startStream() {
      stopStream();
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: facingMode }, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        video.srcObject = stream;
        hint.textContent = 'Align the ID card or passport inside the dashed frame.';
      } catch {
        closeAll();
        onFallbackFile('Camera access unavailable or denied — please choose a photo from your device.');
      }
    }

    flipBtn.addEventListener('click', () => {
      facingMode = facingMode === 'environment' ? 'user' : 'environment';
      startStream();
    });

    snapBtn.addEventListener('click', () => {
      if (!video.videoWidth || !video.videoHeight) return;
      const maxDim = 1280;
      let w = video.videoWidth;
      let h = video.videoHeight;
      if (w > maxDim || h > maxDim) {
        if (w >= h) {
          h = Math.round((h * maxDim) / w);
          w = maxDim;
        } else {
          w = Math.round((w * maxDim) / h);
          h = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      canvas.getContext('2d').drawImage(video, 0, 0, w, h);
      capturedData = {
        dataUrl: canvas.toDataURL('image/jpeg', 0.84),
        mimeType: 'image/jpeg',
        fileName: `id-photo-${new Date().toISOString().slice(0, 10)}.jpg`,
      };
      previewImg.src = capturedData.dataUrl;
      previewImg.hidden = false;
      video.hidden = true;
      frame.hidden = true;
      snapBtn.hidden = true;
      flipBtn.hidden = true;
      retakeBtn.hidden = false;
      useBtn.hidden = false;
      hint.textContent = 'Looks clear and readable? Click Use Photo to attach.';
    });

    retakeBtn.addEventListener('click', () => {
      capturedData = null;
      previewImg.hidden = true;
      video.hidden = false;
      frame.hidden = false;
      snapBtn.hidden = false;
      flipBtn.hidden = false;
      retakeBtn.hidden = true;
      useBtn.hidden = true;
      hint.textContent = 'Align the ID card or passport inside the dashed frame.';
    });

    useBtn.addEventListener('click', () => {
      if (capturedData) onCapture(capturedData);
      closeAll();
    });

    closeBtn.addEventListener('click', closeAll);
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) closeAll();
    });

    document.body.appendChild(backdrop);
    startStream();
  }

  function createIdDocWidget({ initialDoc, onChange, mode }) {
    let current = initialDoc ? { ...initialDoc } : { idType: '', idNumber: '', dataUrl: '', mimeType: '', fileName: '' };

    const box = document.createElement('div');
    box.className = 'sp-id-box';
    box.dataset.spIdWidget = mode;

    box.innerHTML = `
      <div class="sp-id-head">
        <span class="sp-id-title">Identification Document</span>
        <span class="sp-id-opt">Optional</span>
      </div>
      <div class="sp-id-fields">
        <select class="sp-id-input" data-sp-id-type aria-label="ID document type">
          <option value="">ID Type (optional)</option>
          <option value="Passport">Passport</option>
          <option value="Driver's License">Driver's License</option>
          <option value="National ID">National ID</option>
          <option value="Visa">Visa</option>
          <option value="Other">Other</option>
        </select>
        <input type="text" class="sp-id-input" data-sp-id-num placeholder="Document # (optional)" aria-label="Document number" />
      </div>
      <div class="sp-id-actions">
        <input type="file" accept="image/*,.pdf" hidden data-sp-file-upload />
        <input type="file" accept="image/*" capture="environment" hidden data-sp-file-cam />
        <button type="button" class="sp-id-btn" data-sp-btn-upload>Upload Document</button>
        <button type="button" class="sp-id-btn sp-id-btn--primary" data-sp-btn-cam>Take Photo</button>
      </div>
      <div data-sp-preview-slot></div>
      <div class="sp-id-err" hidden data-sp-id-err></div>
      <div class="sp-id-note">Stored securely on this browser/device for quick desk check-in. Supports JPG, PNG, WebP, or PDF (max 1.5 MB).</div>
    `;

    const typeEl = box.querySelector('[data-sp-id-type]');
    const numEl = box.querySelector('[data-sp-id-num]');
    const fileInput = box.querySelector('[data-sp-file-upload]');
    const camInput = box.querySelector('[data-sp-file-cam]');
    const uploadBtn = box.querySelector('[data-sp-btn-upload]');
    const camBtn = box.querySelector('[data-sp-btn-cam]');
    const previewSlot = box.querySelector('[data-sp-preview-slot]');
    const errEl = box.querySelector('[data-sp-id-err]');

    typeEl.value = current.idType || '';
    numEl.value = current.idNumber || '';

    function showErr(text) {
      if (!text) {
        errEl.hidden = true;
        errEl.textContent = '';
      } else {
        errEl.hidden = false;
        errEl.textContent = text;
      }
    }

    function emit() {
      current.idType = typeEl.value;
      current.idNumber = numEl.value.trim();
      const ok = onChange(
        current.dataUrl || current.idType || current.idNumber ? { ...current } : null
      );
      if (ok === false) {
        showErr('Browser storage is full. Try removing an old document or using a smaller photo.');
      }
    }

    function renderPreview() {
      previewSlot.innerHTML = '';
      if (!current.dataUrl) return;
      const wrap = document.createElement('div');
      wrap.className = 'sp-id-preview';
      const isPdf =
        current.mimeType === 'application/pdf' || /\.pdf$/i.test(current.fileName || '');

      if (isPdf) {
        const badge = document.createElement('div');
        badge.className = 'sp-id-pdf-badge';
        badge.textContent = 'PDF';
        wrap.appendChild(badge);
      } else {
        const thumb = document.createElement('img');
        thumb.className = 'sp-id-thumb';
        thumb.src = current.dataUrl;
        thumb.alt = current.fileName || 'ID preview';
        thumb.title = 'Click to enlarge';
        thumb.addEventListener('click', () => openLightbox(current));
        wrap.appendChild(thumb);
      }

      const meta = document.createElement('div');
      meta.className = 'sp-id-preview-meta';
      const nameDiv = document.createElement('div');
      nameDiv.className = 'sp-id-preview-name';
      nameDiv.textContent = current.fileName || (isPdf ? 'id-document.pdf' : 'id-photo.jpg');
      meta.appendChild(nameDiv);
      const subDiv = document.createElement('div');
      subDiv.textContent = isPdf ? 'PDF document attached' : 'Photo attached (click to zoom)';
      meta.appendChild(subDiv);
      wrap.appendChild(meta);

      const actionWrap = document.createElement('div');
      actionWrap.style.cssText = 'display:flex;gap:0.35rem;flex-shrink:0;';

      const dl = document.createElement('a');
      dl.className = 'sp-id-btn';
      dl.href = current.dataUrl;
      dl.download = current.fileName || (isPdf ? 'id-document.pdf' : 'id-photo.jpg');
      dl.textContent = isPdf ? 'Save' : 'View';
      if (!isPdf) {
        dl.addEventListener('click', (ev) => {
          ev.preventDefault();
          openLightbox(current);
        });
      }
      actionWrap.appendChild(dl);

      const rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'sp-id-btn sp-id-btn--danger';
      rm.textContent = 'Remove';
      rm.addEventListener('click', () => {
        current.dataUrl = '';
        current.mimeType = '';
        current.fileName = '';
        showErr('');
        renderPreview();
        emit();
      });
      actionWrap.appendChild(rm);

      wrap.appendChild(actionWrap);
      previewSlot.appendChild(wrap);
    }

    async function handleFileSelection(file) {
      if (!file) return;
      showErr('');
      try {
        const processed = await processUploadedFile(file);
        current.dataUrl = processed.dataUrl;
        current.mimeType = processed.mimeType;
        current.fileName = processed.fileName;
        renderPreview();
        emit();
      } catch (err) {
        showErr(err instanceof Error ? err.message : 'Could not attach document.');
      }
    }

    typeEl.addEventListener('change', emit);
    numEl.addEventListener('input', emit);
    uploadBtn.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', () => {
      const f = fileInput.files && fileInput.files[0];
      fileInput.value = '';
      handleFileSelection(f);
    });
    camInput.addEventListener('change', () => {
      const f = camInput.files && camInput.files[0];
      camInput.value = '';
      handleFileSelection(f);
    });
    camBtn.addEventListener('click', () => {
      showErr('');
      openCameraCapture(
        (captured) => {
          current.dataUrl = captured.dataUrl;
          current.mimeType = captured.mimeType;
          current.fileName = captured.fileName;
          renderPreview();
          emit();
        },
        (fallbackMsg) => {
          if (fallbackMsg) showErr(fallbackMsg);
          camInput.click();
        }
      );
    });

    renderPreview();
    return box;
  }

  function enhanceGuestModals() {
    if (!(window.location.hash || '').includes('/guests')) return;

    // 1. Add Guest Profile modal -> insert optional ID Upload / Camera box
    const headings = document.querySelectorAll('h2, h3');
    for (const h of headings) {
      const titleText = (h.textContent || '').trim();
      if (titleText === 'Add Guest Profile') {
        const modal =
          h.closest('.rounded-2xl') ||
          h.closest('[role="dialog"]') ||
          h.parentElement?.parentElement?.parentElement;
        if (!modal) continue;
        const form = modal.querySelector('form');
        if (!form || form.querySelector('[data-sp-id-widget="add"]')) continue;
        pendingGuestDoc = null;
        const widget = createIdDocWidget({
          mode: 'add',
          initialDoc: null,
          onChange(doc) {
            pendingGuestDoc = doc;
            return true;
          },
        });
        const submitRow = form.querySelector('.flex.justify-end');
        if (submitRow) {
          form.insertBefore(widget, submitRow);
        } else {
          form.appendChild(widget);
        }
      }
    }

    // 2. Existing Guest Profile modal -> show & edit attached ID document
    const paras = document.querySelectorAll('p');
    for (const p of paras) {
      if ((p.textContent || '').trim() !== 'Reservation & payment history') continue;
      const modal =
        p.closest('.rounded-2xl') ||
        p.closest('[role="dialog"]') ||
        p.parentElement?.parentElement?.parentElement;
      if (!modal) continue;
      const guestId = window.__spLastViewedGuestId;
      if (!guestId) continue;
      const existing = modal.querySelector('[data-sp-id-widget="view"]');
      if (existing && existing.dataset.spGuestId === guestId) continue;
      if (existing) existing.remove();

      const body = modal.querySelector('.space-y-4');
      if (!body) continue;
      const savedDoc = window.__spGuestDocs.get(guestId);
      const sbMeta =
        window.__spLastViewedGuest && window.__spLastViewedGuest.id === guestId
          ? window.__spLastViewedGuest
          : null;
      const mergedDoc = savedDoc
        ? {
            ...savedDoc,
            idType: savedDoc.idType || (sbMeta ? sbMeta.idType : ''),
            idNumber: savedDoc.idNumber || (sbMeta ? sbMeta.idNumber : ''),
          }
        : sbMeta && (sbMeta.idType || sbMeta.idNumber)
          ? { idType: sbMeta.idType, idNumber: sbMeta.idNumber, dataUrl: '', mimeType: '', fileName: '' }
          : null;
      const widget = createIdDocWidget({
        mode: 'view',
        initialDoc: mergedDoc,
        onChange(doc) {
          return window.__spGuestDocs.set(guestId, doc);
        },
      });
      widget.dataset.spGuestId = guestId;
      const firstBlock = body.firstElementChild;
      if (firstBlock) {
        firstBlock.insertAdjacentElement('afterend', widget);
      } else {
        body.appendChild(widget);
      }
    }
  }

  // ---------- Orchestrator ----------
  let scanTimer = null;
  function runScan() {
    const root = document.getElementById('root');
    if (!root) return;
    ensureBars();
    updateScrollBar();
    enhanceHero();
    enhancePricingGrids();
    enhanceGeneralCards();
    enhanceGuestModals();
    enhanceButtons(root);
  }

  function scheduleScan() {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(runScan, 60);
  }

  function init() {
    ensureBars();
    runScan();
    showPendingToast();
    window.addEventListener(
      'scroll',
      () => {
        updateScrollBar();
        updateHeroParallax();
      },
      { passive: true }
    );
    window.addEventListener('hashchange', () => {
      cleanupInjected();
      setTimeout(() => {
        applyRouteEntrance();
        runScan();
      }, 90);
    });

    const root = document.getElementById('root');
    if (root && typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver((mutations) => {
        for (const m of mutations) {
          if (m.addedNodes && m.addedNodes.length > 0) {
            scheduleScan();
            return;
          }
        }
      });
      mo.observe(root, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
