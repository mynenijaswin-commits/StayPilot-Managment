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
