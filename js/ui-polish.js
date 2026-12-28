// Prefetch sibling pages & their CSS/JS assets so clicking a nav link never waits on the network.
// Prefetch only warms the HTTP cache; page scripts still execute fresh on arrival so localStorage/RTDB state is never stale.
(function prefetchPages() {
  if (!/^https?:$/i.test(location.protocol)) return;

  const LINKS = 'a[href$=".html"], a[href*=".html#"]';
  const PAGE_ASSETS = [
    'css/history.css',
    'css/recommendation.css',
    'css/settings.css',
    'js/i18n.js',
    'js/dashboard.js',
    'js/history.js',
    'js/recommendation.js',
    'js/settings.js'
  ];

  const supportsSpeculation =
    window.HTMLScriptElement &&
    typeof HTMLScriptElement.supports === 'function' &&
    HTMLScriptElement.supports('speculationrules');

  if (supportsSpeculation) {
    const rules = document.createElement('script');
    rules.type = 'speculationrules';
    rules.textContent = JSON.stringify({
      prefetch: [{ source: 'document', where: { selector_matches: LINKS }, eagerness: 'eager' }]
    });
    document.head.appendChild(rules);
  }

  const warmAssets = () => {
    const seen = new Set([location.pathname]);

    if (!supportsSpeculation) {
      document.querySelectorAll(LINKS).forEach((a) => {
        const url = new URL(a.href, location.href);
        if (url.origin !== location.origin || seen.has(url.pathname)) return;
        seen.add(url.pathname);
        const link = document.createElement('link');
        link.rel = 'prefetch';
        link.href = url.pathname;
        document.head.appendChild(link);
      });
    }

    PAGE_ASSETS.forEach((asset) => {
      const url = new URL(asset, location.href);
      if (seen.has(url.pathname)) return;
      seen.add(url.pathname);
      const link = document.createElement('link');
      link.rel = 'prefetch';
      link.href = url.pathname;
      document.head.appendChild(link);
    });
  };

  const scheduleIdle = window.requestIdleCallback || ((fn) => window.setTimeout(fn, 120));
  if (document.readyState === 'complete') {
    scheduleIdle(warmAssets);
  } else {
    window.addEventListener('load', () => scheduleIdle(warmAssets), { once: true });
  }
})();

document.addEventListener('DOMContentLoaded', () => {
  // 1. Instant visual active-pill feedback on primary navigation clicks
  const nav = document.querySelector('.sidebar .navigation');
  if (nav) {
    const restoreCanonicalActive = () => {
      nav.querySelectorAll('.nav-item').forEach((item) => {
        item.classList.toggle('active', item.getAttribute('aria-current') === 'page');
      });
    };

    nav.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const link = event.target.closest('a.nav-item[href]');
      if (!link || link.classList.contains('active')) return;
      nav.querySelectorAll('.nav-item.active').forEach((el) => el.classList.remove('active'));
      link.classList.add('active');
    });

    window.addEventListener('pageshow', (event) => {
      if (event.persisted) restoreCanonicalActive();
    });
  }

  // 2. Accessible Profile Menu (contains Account, Theme toggle, and Logout)
  const profileMenu = document.querySelector('.profile-menu');
  const trigger = profileMenu && profileMenu.querySelector('.profile-trigger');
  const dropdown = profileMenu && profileMenu.querySelector('.profile-dropdown');

  if (profileMenu && trigger && dropdown) {
    const getItems = () => Array.from(dropdown.querySelectorAll('[role="menuitem"]'));

    const setMenuOpen = (open, focusMode) => {
      dropdown.classList.toggle('hidden', !open);
      trigger.setAttribute('aria-expanded', String(open));
      if (open && focusMode === 'first') {
        const items = getItems();
        if (items[0]) items[0].focus();
      } else if (open && focusMode === 'last') {
        const items = getItems();
        if (items.length) items[items.length - 1].focus();
      } else if (!open && focusMode === 'trigger') {
        trigger.focus();
      }
    };

    trigger.addEventListener('click', () => {
      const isOpen = trigger.getAttribute('aria-expanded') === 'true';
      setMenuOpen(!isOpen, null);
    });

    trigger.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setMenuOpen(true, 'first');
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setMenuOpen(true, 'last');
      }
    });

    dropdown.addEventListener('keydown', (event) => {
      const items = getItems();
      const idx = items.indexOf(document.activeElement);
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        setMenuOpen(false, 'trigger');
      } else if (event.key === 'ArrowDown' && items.length) {
        event.preventDefault();
        items[(idx + 1) % items.length].focus();
      } else if (event.key === 'ArrowUp' && items.length) {
        event.preventDefault();
        items[(idx - 1 + items.length) % items.length].focus();
      } else if (event.key === 'Home' && items.length) {
        event.preventDefault();
        items[0].focus();
      } else if (event.key === 'End' && items.length) {
        event.preventDefault();
        items[items.length - 1].focus();
      } else if (event.key === 'Tab') {
        setMenuOpen(false, null);
      }
    });

    document.addEventListener('pointerdown', (event) => {
      if (trigger.getAttribute('aria-expanded') === 'true' && !profileMenu.contains(event.target)) {
        setMenuOpen(false, null);
      }
    });

    // Close menu when selecting Logout; if modal cancels and calls logoutLink.focus(), keep focus visible on trigger
    const logoutLink = document.getElementById('logoutLink');
    if (logoutLink) {
      logoutLink.addEventListener('click', () => {
        setMenuOpen(false, null);
      });
      const origFocus = logoutLink.focus.bind(logoutLink);
      logoutLink.focus = (options) => {
        if (dropdown.classList.contains('hidden')) {
          trigger.focus(options);
        } else {
          origFocus(options);
        }
      };
    }
  }

  // 3. Mobile Expandable Search Pill State + Quick-Amount Chips on Dashboard Buy Form
  const globalSearchInput = document.getElementById('searchInput');
  if (globalSearchInput && globalSearchInput.closest('.search')) {
    const searchLabel = globalSearchInput.closest('.search');
    const syncSearchHasValue = () => {
      searchLabel.classList.toggle('has-value', Boolean(globalSearchInput.value.trim()));
    };
    globalSearchInput.addEventListener('input', syncSearchHasValue);
    globalSearchInput.addEventListener('search', syncSearchHasValue);
    syncSearchHasValue();
  }

  const priceInput = document.getElementById('price');
  if (priceInput && priceInput.parentElement && !priceInput.parentElement.querySelector('.quick-price-chips')) {
    const presets = [10000, 15000, 25000, 50000];
    const chipWrap = document.createElement('div');
    chipWrap.className = 'quick-price-chips';
    chipWrap.setAttribute('role', 'group');
    chipWrap.setAttribute('aria-label', 'Quick price presets');

    presets.forEach((amount) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quick-chip';
      btn.textContent = 'Rp ' + amount.toLocaleString('id-ID');
      btn.addEventListener('click', () => {
        priceInput.value = amount.toLocaleString('id-ID');
        priceInput.dispatchEvent(new Event('input', { bubbles: true }));
        priceInput.focus();
      });
      chipWrap.appendChild(btn);
    });

    priceInput.parentElement.appendChild(chipWrap);
  }

  // 4. Shared Undo Toast + Global Quick-Log Sheet + Mobile Center "+" FAB
  const uiT = (key, fallback) => {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.t === 'function') {
      return window.GamadiemI18n.t(key, fallback);
    }
    return fallback;
  };

  let undoTimerId = null;

  function ensureToastElement() {
    let el = document.getElementById('feedback');
    if (!el) {
      el = document.createElement('div');
      el.id = 'feedback';
      el.className = 'feedback';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    return el;
  }

  function showToast(message, isError) {
    const toast = ensureToastElement();
    window.clearTimeout(undoTimerId);
    toast.classList.remove('has-action');
    toast.classList.toggle('error', Boolean(isError));
    toast.textContent = message;
    toast.classList.add('visible');
    undoTimerId = window.setTimeout(() => {
      toast.classList.remove('visible');
    }, 3200);
  }

  function showUndoToast(message, onUndo) {
    const toast = ensureToastElement();
    window.clearTimeout(undoTimerId);
    toast.classList.remove('error');
    toast.classList.add('has-action');
    toast.innerHTML = '';

    const span = document.createElement('span');
    span.textContent = message;

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'feedback-undo-btn';
    undoBtn.textContent = uiT('undo.button', 'Undo');
    undoBtn.addEventListener('click', () => {
      window.clearTimeout(undoTimerId);
      toast.classList.remove('visible', 'has-action');
      if (typeof onUndo === 'function') onUndo();
    });

    toast.appendChild(span);
    toast.appendChild(undoBtn);
    toast.classList.add('visible');

    undoTimerId = window.setTimeout(() => {
      toast.classList.remove('visible', 'has-action');
    }, 5000);
  }

  let qlBackdrop = null;
  let qlLastTrigger = null;
  let qlSelectedCategory = 'Food';

  function mountQuickLogSheet() {
    if (qlBackdrop || !window.GamadiemFinance) return;

    qlBackdrop = document.createElement('div');
    qlBackdrop.id = 'globalQuickLogBackdrop';
    qlBackdrop.className = 'quick-log-backdrop hidden';
    qlBackdrop.setAttribute('role', 'dialog');
    qlBackdrop.setAttribute('aria-modal', 'true');
    qlBackdrop.setAttribute('aria-labelledby', 'globalQuickLogTitle');

    qlBackdrop.innerHTML = `
      <div class="quick-log-sheet">
        <div class="quick-log-handle" aria-hidden="true"></div>
        <div class="quick-log-head">
          <div>
            <span class="eyebrow" data-i18n="ql.eyebrow">QUICK LOG EXPENSE</span>
            <h2 id="globalQuickLogTitle" data-i18n="ql.title">What did you buy?</h2>
          </div>
          <button type="button" class="quick-log-close" id="qlCloseBtn" aria-label="Close quick log">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
              <path d="M18 6 6 18M6 6l12 12"></path>
            </svg>
          </button>
        </div>
        <form id="globalQuickLogForm" class="quick-log-form">
          <div class="field">
            <label for="qlItemName" data-i18n="dash.itemName">Item name</label>
            <input id="qlItemName" type="text" maxlength="80" data-i18n-placeholder="dash.itemPlaceholder" placeholder="e.g., Mie Ayam" required>
          </div>
          <div class="field">
            <label for="qlPrice" data-i18n="dash.priceLabel">Price (Rp)</label>
            <input id="qlPrice" type="text" inputmode="numeric" placeholder="e.g., 15.000" required>
            <div class="quick-price-chips" role="group" aria-label="Quick price presets">
              <button type="button" class="quick-chip" data-ql-preset="10000">Rp 10.000</button>
              <button type="button" class="quick-chip" data-ql-preset="15000">Rp 15.000</button>
              <button type="button" class="quick-chip" data-ql-preset="25000">Rp 25.000</button>
              <button type="button" class="quick-chip" data-ql-preset="50000">Rp 50.000</button>
            </div>
          </div>
          <fieldset class="category-field">
            <legend data-i18n="dash.categoryLegend">Category</legend>
            <div class="categories" id="qlCategories">
              <button type="button" class="cat active" data-category-value="Food" aria-pressed="true" data-i18n="cat.Food">Food</button>
              <button type="button" class="cat" data-category-value="Transport" aria-pressed="false" data-i18n="cat.Transport">Transport</button>
              <button type="button" class="cat" data-category-value="Groceries" aria-pressed="false" data-i18n="cat.Groceries">Groceries</button>
              <button type="button" class="cat" data-category-value="Social" aria-pressed="false" data-i18n="cat.Social">Social</button>
              <button type="button" class="cat" data-category-value="Bills & Data" aria-pressed="false" data-i18n="cat.Bills">Bills &amp; Data</button>
              <button type="button" class="cat" data-category-value="Academic" aria-pressed="false" data-i18n="cat.Academic">Academic</button>
            </div>
          </fieldset>
          <div class="field">
            <label for="qlNotes" data-i18n="dash.notesLabel">Notes (optional)</label>
            <input id="qlNotes" type="text" maxlength="120" data-i18n-placeholder="dash.notesPlaceholder" placeholder="e.g., Kantin FMIPA with friends">
          </div>
          <div class="safe-check-banner hidden" id="qlSafeBanner" role="status" aria-live="polite">
            <div class="safe-check-copy">
              <strong id="qlSafeTitle"></strong>
              <p id="qlSafeDetail"></p>
            </div>
          </div>
          <button type="submit" class="submit" data-i18n="ql.saveBtn">Save Expense</button>
        </form>
      </div>
    `;

    document.body.appendChild(qlBackdrop);
    if (window.GamadiemI18n && typeof window.GamadiemI18n.applyTranslations === 'function') {
      window.GamadiemI18n.applyTranslations(qlBackdrop);
    }

    const qlPriceInput = document.getElementById('qlPrice');
    const qlNameInput = document.getElementById('qlItemName');
    const qlNotesInput = document.getElementById('qlNotes');
    const qlSafeBanner = document.getElementById('qlSafeBanner');
    const qlSafeTitle = document.getElementById('qlSafeTitle');
    const qlSafeDetail = document.getElementById('qlSafeDetail');

    GamadiemFinance.attachThousandsFormatter(qlPriceInput);

    function updateQlSafeBanner() {
      const amount = GamadiemFinance.parseMoneyInput(qlPriceInput.value);
      if (!Number.isSafeInteger(amount) || amount <= 0) {
        qlSafeBanner.classList.add('hidden');
        return;
      }
      let settings = null;
      let history = [];
      try {
        settings = GamadiemFinance.loadSettings();
        history = GamadiemFinance.readHistory();
      } catch (e) {
        qlSafeBanner.classList.add('hidden');
        return;
      }
      if (!settings) {
        qlSafeBanner.classList.add('hidden');
        return;
      }
      const balances = GamadiemFinance.calculateBalances(settings, history, new Date());
      qlSafeBanner.classList.remove('hidden', 'status-warn', 'status-danger');
      if (amount <= balances.safeToSpendToday) {
        const left = balances.safeToSpendToday - amount;
        qlSafeTitle.textContent = 'Within today\'s safe limit';
        qlSafeDetail.textContent = GamadiemFinance.formatCurrency(left) + ' will remain for the rest of today.';
      } else {
        const over = amount - balances.safeToSpendToday;
        qlSafeBanner.classList.add(amount <= balances.spendableBalance ? 'status-warn' : 'status-danger');
        qlSafeTitle.textContent = 'Over today\'s limit by ' + GamadiemFinance.formatCurrency(over);
        qlSafeDetail.textContent = 'Future daily limits in this cycle will adjust automatically.';
      }
    }

    qlPriceInput.addEventListener('input', updateQlSafeBanner);

    qlBackdrop.querySelectorAll('[data-ql-preset]').forEach((chip) => {
      chip.addEventListener('click', () => {
        const val = Number(chip.getAttribute('data-ql-preset')) || 0;
        qlPriceInput.value = val.toLocaleString('id-ID');
        updateQlSafeBanner();
        qlPriceInput.focus();
      });
    });

    qlBackdrop.querySelectorAll('#qlCategories .cat').forEach((btn) => {
      btn.addEventListener('click', () => {
        qlSelectedCategory = btn.getAttribute('data-category-value') || 'Food';
        qlBackdrop.querySelectorAll('#qlCategories .cat').forEach((other) => {
          const active = other === btn;
          other.classList.toggle('active', active);
          other.setAttribute('aria-pressed', String(active));
        });
      });
    });

    document.getElementById('qlCloseBtn').addEventListener('click', closeQuickLogSheet);
    qlBackdrop.addEventListener('click', (event) => {
      if (event.target === qlBackdrop) closeQuickLogSheet();
    });

    document.getElementById('globalQuickLogForm').addEventListener('submit', (event) => {
      event.preventDefault();
      const name = qlNameInput.value.trim();
      const amount = GamadiemFinance.parseMoneyInput(qlPriceInput.value);
      const notes = qlNotesInput.value.trim();
      if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
        showToast('Please enter a valid item name and price.', true);
        return;
      }

      try {
        const now = new Date();
        const activeDateInput = document.getElementById('datePickerInput');
        const activeDateKey =
          activeDateInput && /^\d{4}-\d{2}-\d{2}$/.test(activeDateInput.value)
            ? activeDateInput.value
            : GamadiemFinance.localDateKey(now);
        const tx = {
          id: String(now.getTime()) + '-' + Math.random().toString(36).slice(2, 7),
          name,
          amount,
          category: qlSelectedCategory,
          notes,
          date: activeDateKey,
          createdAt: now.toISOString()
        };
        const currentHistory = GamadiemFinance.readHistory();
        const nextHistory = [tx].concat(currentHistory);
        GamadiemFinance.saveHistory(nextHistory);
        closeQuickLogSheet();
        showToast('Logged "' + name + '" (' + GamadiemFinance.formatCurrency(amount) + ').', false);
        window.dispatchEvent(new CustomEvent('gamadiem-tx-added', { detail: { transaction: tx } }));
      } catch (err) {
        console.error('Quick log save failed:', err);
        showToast('Could not save expense right now.', true);
      }
    });
  }

  function setQlCategory(categoryName) {
    if (!qlBackdrop) return;
    qlSelectedCategory = categoryName || 'Food';
    let matched = false;
    qlBackdrop.querySelectorAll('#qlCategories .cat').forEach((btn) => {
      const active = btn.getAttribute('data-category-value') === qlSelectedCategory;
      if (active) matched = true;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    if (!matched) {
      qlSelectedCategory = 'Food';
      const first = qlBackdrop.querySelector('#qlCategories .cat');
      if (first) {
        first.classList.add('active');
        first.setAttribute('aria-pressed', 'true');
      }
    }
  }

  function openQuickLogSheet(prefill) {
    mountQuickLogSheet();
    if (!qlBackdrop) return;
    qlLastTrigger = document.activeElement;
    const opts = prefill && typeof prefill === 'object' ? prefill : {};
    const nameInput = document.getElementById('qlItemName');
    const priceEl = document.getElementById('qlPrice');
    const notesEl = document.getElementById('qlNotes');
    const safeBanner = document.getElementById('qlSafeBanner');

    nameInput.value = opts.name ? String(opts.name) : '';
    priceEl.value = opts.amount && Number(opts.amount) > 0 ? Number(opts.amount).toLocaleString('id-ID') : '';
    notesEl.value = opts.notes ? String(opts.notes) : '';
    setQlCategory(opts.category || 'Food');

    if (priceEl.value) {
      priceEl.dispatchEvent(new Event('input', { bubbles: true }));
    } else if (safeBanner) {
      safeBanner.classList.add('hidden');
    }

    qlBackdrop.classList.remove('hidden');
    window.setTimeout(() => {
      if (nameInput.value && !priceEl.value) {
        priceEl.focus();
      } else {
        nameInput.focus();
      }
    }, 30);
  }

  function closeQuickLogSheet() {
    if (!qlBackdrop || qlBackdrop.classList.contains('hidden')) return;
    qlBackdrop.classList.add('hidden');
    if (qlLastTrigger && typeof qlLastTrigger.focus === 'function') {
      qlLastTrigger.focus();
    }
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && qlBackdrop && !qlBackdrop.classList.contains('hidden')) {
      event.preventDefault();
      closeQuickLogSheet();
    }
  });

  // Inject Mobile Center "+" Quick-Log trigger into .sidebar .navigation (between History and Food)
  if (nav && !nav.querySelector('.mobile-nav-fab')) {
    const navItems = nav.querySelectorAll('.nav-item');
    const fabBtn = document.createElement('button');
    fabBtn.type = 'button';
    fabBtn.className = 'mobile-nav-fab';
    fabBtn.setAttribute('data-i18n-aria', 'nav.quickLog');
    fabBtn.setAttribute('aria-label', uiT('nav.quickLog', 'Quick log expense'));
    fabBtn.innerHTML = `
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" aria-hidden="true">
        <path d="M12 5v14M5 12h14"></path>
      </svg>
    `;
    fabBtn.addEventListener('click', () => openQuickLogSheet());
    if (navItems.length >= 3) {
      nav.insertBefore(fabBtn, navItems[2]);
    } else {
      nav.appendChild(fabBtn);
    }
    nav.classList.add('has-fab');
  }

  window.GamadiemUI = {
    openQuickLogSheet,
    closeQuickLogSheet,
    showToast,
    showUndoToast
  };
});
