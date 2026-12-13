(function initNavbarTransition() {
    const STORAGE_KEY = 'gamadiem_nav_from';
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const nav = document.querySelector('.sidebar .navigation');
    if (!nav) return;

    const activeItem = nav.querySelector('.nav-item.active');
    if (activeItem && !activeItem.querySelector('.nav-active-bg')) {
        const bg = document.createElement('span');
        bg.className = 'nav-active-bg';
        bg.setAttribute('aria-hidden', 'true');
        activeItem.classList.add('has-nav-pill');
        activeItem.prepend(bg);
    }

    let usedNativeViewTransition = false;
    window.addEventListener('pagereveal', (event) => {
        if (event.viewTransition) {
            usedNativeViewTransition = true;
            try {
                sessionStorage.removeItem(STORAGE_KEY);
            } catch (e) {
                // Ignore storage errors
            }
        }
    });

    nav.addEventListener('pointerdown', (event) => {
        const item = event.target.closest('.nav-item, .theme-toggle-btn');
        if (!item) return;
        item.classList.add('is-nav-pressing');
        const clearPress = () => item.classList.remove('is-nav-pressing');
        window.addEventListener('pointerup', clearPress, { once: true });
        window.addEventListener('pointercancel', clearPress, { once: true });
    });

    nav.addEventListener('click', (event) => {
        const link = event.target.closest('a.nav-item[href]');
        if (!link || link.id === 'logoutLink') return;
        const href = link.getAttribute('href');
        if (!href || href === '#' || link.classList.contains('active')) return;

        const currentActive = nav.querySelector('.nav-item.active') || link;
        const rect = currentActive.getBoundingClientRect();
        try {
            sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
                left: rect.left,
                top: rect.top,
                width: rect.width,
                height: rect.height,
                to: href,
                ts: Date.now()
            }));
        } catch (e) {
            // Ignore storage errors
        }
    });

    const runFlipGlide = () => {
        if (reducedMotion || usedNativeViewTransition || !activeItem) return;
        let payload = null;
        try {
            const raw = sessionStorage.getItem(STORAGE_KEY);
            sessionStorage.removeItem(STORAGE_KEY);
            if (raw) payload = JSON.parse(raw);
        } catch (e) {
            return;
        }
        if (!payload || !payload.width || (Date.now() - payload.ts) > 2500) return;

        const navRect = nav.getBoundingClientRect();
        const targetRect = activeItem.getBoundingClientRect();
        const startX = payload.left - navRect.left;
        const startY = payload.top - navRect.top;
        const endX = targetRect.left - navRect.left;
        const endY = targetRect.top - navRect.top;

        if (Math.abs(startX - endX) < 1 && Math.abs(startY - endY) < 1) return;

        const glidePill = document.createElement('span');
        glidePill.className = 'nav-glide-pill';
        glidePill.setAttribute('aria-hidden', 'true');
        glidePill.style.left = `${startX}px`;
        glidePill.style.top = `${startY}px`;
        glidePill.style.width = `${payload.width}px`;
        glidePill.style.height = `${payload.height}px`;

        activeItem.classList.add('is-nav-gliding');
        nav.prepend(glidePill);

        const anim = glidePill.animate(
            [
                {
                    transform: 'translate3d(0, 0, 0)',
                    width: `${payload.width}px`,
                    height: `${payload.height}px`
                },
                {
                    transform: `translate3d(${endX - startX}px, ${endY - startY}px, 0)`,
                    width: `${targetRect.width}px`,
                    height: `${targetRect.height}px`
                }
            ],
            {
                duration: 280,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                fill: 'forwards'
            }
        );

        let cleaned = false;
        const cleanup = () => {
            if (cleaned) return;
            cleaned = true;
            activeItem.classList.remove('is-nav-gliding');
            activeItem.classList.add('is-nav-arrived');
            glidePill.remove();
            window.setTimeout(() => activeItem.classList.remove('is-nav-arrived'), 300);
        };

        anim.finished.then(cleanup).catch(cleanup);
        window.setTimeout(cleanup, 340);
    };

    requestAnimationFrame(() => {
        if (!usedNativeViewTransition) runFlipGlide();
    });
})();

document.addEventListener('DOMContentLoaded', () => {
    // 1. Mobile Sidebar Drawer & Backdrop
    const topbar = document.querySelector('.topbar');
    if (topbar && document.querySelector('.sidebar')) {
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'mobile-nav-toggle';
        toggleBtn.setAttribute('aria-label', 'Toggle navigation menu');
        toggleBtn.innerHTML = '☰';

        const backdrop = document.createElement('div');
        backdrop.className = 'sidebar-backdrop';

        topbar.prepend(toggleBtn);
        document.body.appendChild(backdrop);

        const closeDrawer = () => document.body.classList.remove('sidebar-open');
        toggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('sidebar-open');
        });
        backdrop.addEventListener('click', closeDrawer);
    }

    // 2. Quick-Amount Chips on Dashboard Buy Form
    const priceInput = document.getElementById('price');
    if (priceInput && priceInput.parentElement) {
        const presets = [10000, 15000, 25000, 50000];
        const chipWrap = document.createElement('div');
        chipWrap.className = 'quick-price-chips';

        presets.forEach((amount) => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'quick-chip';
            btn.textContent = `Rp ${amount.toLocaleString('id-ID')}`;
            btn.addEventListener('click', () => {
                priceInput.value = String(amount);
                priceInput.dispatchEvent(new Event('input', { bubbles: true }));
                priceInput.focus();
            });
            chipWrap.appendChild(btn);
        });

        priceInput.parentElement.appendChild(chipWrap);
    }

    // 3. Live Spend-Ratio Bar on Spendable Balance Card
    const spendableCard = document.querySelector('.card.spendable');
    const spendableEl = document.getElementById('spendableBalance');
    const safeEl = document.getElementById('safeToSpendToday');

    if (spendableCard && spendableEl && safeEl) {
        const bar = document.createElement('div');
        bar.className = 'budget-health-bar';
        const fill = document.createElement('div');
        fill.className = 'budget-health-fill';
        fill.style.width = '100%';
        bar.appendChild(fill);
        spendableCard.appendChild(bar);

        const parseRp = (text) => Number(String(text).replace(/[^0-9-]/g, '')) || 0;
        const syncBar = () => {
            const spendable = parseRp(spendableEl.textContent);
            const safeDaily = parseRp(safeEl.textContent);
            if (spendable <= 0) {
                fill.style.width = '6%';
                return;
            }
            const ratio = safeDaily > 0 ? Math.min(100, Math.max(12, Math.round((safeDaily * 30 / spendable) * 100))) : 75;
            fill.style.width = `${ratio}%`;
        };

        const observer = new MutationObserver(syncBar);
        observer.observe(spendableEl, { childList: true, characterData: true, subtree: true });
        observer.observe(safeEl, { childList: true, characterData: true, subtree: true });
        syncBar();
    }
});