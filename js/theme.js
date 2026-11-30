(function () {
  var THEME_KEY = 'gamadiem_theme';

  function getStoredTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0D0F14' : '#151E27');
    }
    updateToggleButtons(theme);
  }

  function updateToggleButtons(theme) {
    var isDark = theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', String(isDark));
      var iconEl = btn.querySelector('.theme-toggle-icon');
      var labelEl = btn.querySelector('.theme-toggle-label');
      if (iconEl) iconEl.textContent = isDark ? '☀️' : '🌙';
      if (labelEl) labelEl.textContent = isDark ? 'Light Mode' : 'Dark Mode';
    });
  }

  function toggleTheme() {
    var current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    var next = current === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch (e) {
      // Ignore storage errors
    }
    applyTheme(next);
  }

  function createSidebarToggleButton() {
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'nav-item theme-toggle-btn';
    btn.setAttribute('data-theme-toggle', 'true');
    btn.setAttribute('aria-label', 'Toggle Dark or Light Mode');
    btn.innerHTML =
      '<span class="theme-toggle-icon" aria-hidden="true">🌙</span>' +
      '<span class="theme-toggle-label">Dark Mode</span>';
    btn.addEventListener('click', toggleTheme);
    return btn;
  }

  function mountToggleButtons() {
    // 1. Multi-page app sidebar (.sidebar .navigation)
    var nav = document.querySelector('.sidebar .navigation');
    if (nav && !nav.querySelector('[data-theme-toggle]')) {
      var logoutLink = document.getElementById('logoutLink');
      var btn = createSidebarToggleButton();
      if (logoutLink && logoutLink.parentNode === nav) {
        nav.insertBefore(btn, logoutLink);
      } else {
        nav.appendChild(btn);
      }
    }

    // 2. index.html SPA sidebar (.sidebar-footer)
    var spaFooter = document.querySelector('#appLayout .sidebar-footer');
    if (spaFooter && !spaFooter.querySelector('[data-theme-toggle]')) {
      var spaBtn = createSidebarToggleButton();
      spaBtn.className = 'nav-btn theme-toggle-btn';
      spaFooter.insertBefore(spaBtn, spaFooter.firstChild);
    }

    // 3. Auth topbar (.auth-nav)
    var authNav = document.querySelector('.auth-view .auth-nav');
    if (authNav && !authNav.querySelector('[data-theme-toggle]')) {
      var authBtn = document.createElement('button');
      authBtn.type = 'button';
      authBtn.className = 'auth-nav-button theme-toggle-pill';
      authBtn.setAttribute('data-theme-toggle', 'true');
      authBtn.setAttribute('aria-label', 'Toggle Dark or Light Mode');
      authBtn.innerHTML =
        '<span class="theme-toggle-icon" aria-hidden="true">🌙</span> ' +
        '<span class="theme-toggle-label">Dark Mode</span>';
      authBtn.addEventListener('click', toggleTheme);
      authNav.appendChild(authBtn);
    }

    updateToggleButtons(getStoredTheme());
  }

  // Apply immediately before first paint to prevent flash
  applyTheme(getStoredTheme());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggleButtons);
  } else {
    mountToggleButtons();
  }
})();
