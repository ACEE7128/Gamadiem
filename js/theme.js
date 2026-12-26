(function () {
  var THEME_KEY = 'gamadiem_theme';

  var SUN_ICON =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4.2"></circle>' +
    '<path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6"></path>' +
    '</svg>';

  var MOON_ICON =
    '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M20.2 14.5A8.5 8.5 0 0 1 9.5 3.8a7 7 0 1 0 10.7 10.7z"></path>' +
    '</svg>';

  function getStoredTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch (e) {
      return 'light';
    }
  }

  function themeLabelText(isDark) {
    if (window.GamadiemI18n && typeof window.GamadiemI18n.t === 'function') {
      return window.GamadiemI18n.t(isDark ? 'topbar.lightMode' : 'topbar.darkMode');
    }
    return isDark ? 'Light mode' : 'Dark mode';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    var metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#090A0D' : '#F5F4F0');
    }
    updateToggleButtons(theme);
  }

  function updateToggleButtons(theme) {
    var isDark = theme === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      if (btn.getAttribute('role') !== 'menuitem') {
        btn.setAttribute('aria-pressed', String(isDark));
      }
      btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
      var iconEl = btn.querySelector('.theme-toggle-icon');
      var labelEl = btn.querySelector('.theme-toggle-label');
      if (iconEl) iconEl.innerHTML = isDark ? SUN_ICON : MOON_ICON;
      if (labelEl) labelEl.textContent = themeLabelText(isDark);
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

  function mountToggleButtons() {
    // 1. index.html SPA fallback sidebar (.sidebar-footer)
    var spaFooter = document.querySelector('#appLayout .sidebar-footer');
    if (spaFooter && !spaFooter.querySelector('[data-theme-toggle]')) {
      var spaBtn = document.createElement('button');
      spaBtn.type = 'button';
      spaBtn.className = 'nav-btn theme-toggle-btn';
      spaBtn.setAttribute('data-theme-toggle', 'true');
      spaBtn.innerHTML =
        '<span class="theme-toggle-icon" aria-hidden="true">' + MOON_ICON + '</span>' +
        '<span class="theme-toggle-label">Dark mode</span>';
      spaFooter.insertBefore(spaBtn, spaFooter.firstChild);
    }

    // 2. Auth topbar (.auth-nav) — mount compact EN/ID pill + Theme toggle pill
    var authNav = document.querySelector('.auth-view .auth-nav');
    if (authNav) {
      if (!authNav.querySelector('[data-lang-toggle]')) {
        var authLangBtn = document.createElement('button');
        authLangBtn.type = 'button';
        authLangBtn.className = 'auth-nav-button lang-toggle-pill';
        authLangBtn.setAttribute('data-lang-toggle', 'true');
        authLangBtn.textContent = 'EN';
        authNav.insertBefore(authLangBtn, authNav.firstChild);
      }
      if (!authNav.querySelector('[data-theme-toggle]')) {
        var authBtn = document.createElement('button');
        authBtn.type = 'button';
        authBtn.className = 'auth-nav-button theme-toggle-pill';
        authBtn.setAttribute('data-theme-toggle', 'true');
        authBtn.innerHTML =
          '<span class="theme-toggle-icon" aria-hidden="true">' + MOON_ICON + '</span>' +
          '<span class="theme-toggle-label">Dark mode</span>';
        authNav.appendChild(authBtn);
      }
    }

    // 3. Authenticated pages topbar (.topbar-right) — compact EN/ID pill + 1-click icon theme toggle
    var topbarRight = document.querySelector('.topbar-right');
    if (topbarRight) {
      if (!topbarRight.querySelector('[data-lang-toggle]')) {
        var langPill = document.createElement('button');
        langPill.type = 'button';
        langPill.className = 'topbar-quick-pill lang-toggle-pill';
        langPill.setAttribute('data-lang-toggle', 'true');
        langPill.textContent = 'EN';
        topbarRight.insertBefore(langPill, topbarRight.firstChild);
      }
      if (!topbarRight.querySelector('.topbar-theme-icon-btn')) {
        var themeIconBtn = document.createElement('button');
        themeIconBtn.type = 'button';
        themeIconBtn.className = 'topbar-quick-pill topbar-theme-icon-btn';
        themeIconBtn.setAttribute('data-theme-toggle', 'true');
        themeIconBtn.innerHTML = '<span class="theme-toggle-icon" aria-hidden="true">' + MOON_ICON + '</span>';
        var profileMenu = topbarRight.querySelector('.profile-menu');
        if (profileMenu) {
          topbarRight.insertBefore(themeIconBtn, profileMenu);
        } else {
          topbarRight.appendChild(themeIconBtn);
        }
      }
    }

    // 4. Bind all declarative toggles (Profile Menu + Topbar + Settings + Auth)
    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      if (!btn.dataset.themeBound) {
        btn.dataset.themeBound = 'true';
        btn.addEventListener('click', toggleTheme);
      }
    });

    if (window.GamadiemI18n && typeof window.GamadiemI18n.bindLangButtons === 'function') {
      window.GamadiemI18n.bindLangButtons(document);
    }

    updateToggleButtons(getStoredTheme());
  }

  window.addEventListener('gamadiem-lang-change', function () {
    updateToggleButtons(getStoredTheme());
  });

  applyTheme(getStoredTheme());

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountToggleButtons);
  } else {
    mountToggleButtons();
  }
})();
