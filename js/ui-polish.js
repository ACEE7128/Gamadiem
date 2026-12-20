// Prefetch sibling pages & their CSS/JS assets so clicking a nav link never waits on the network.
// Prefetch only warms the HTTP cache; page scripts still execute fresh on arrival so localStorage/RTDB state is never stale.
(function prefetchPages() {
  if (!/^https?:$/i.test(location.protocol)) return;

  const LINKS = 'a[href$=".html"], a[href*=".html#"]';
  const PAGE_ASSETS = [
    'css/history.css',
    'css/recommendation.css',
    'css/settings.css',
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

  // 3. Quick-Amount Chips on Dashboard Buy Form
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
});
