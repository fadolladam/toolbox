document.addEventListener('DOMContentLoaded', () => {
    const sidebar = document.getElementById('app-sidebar');
    const menuToggle = document.getElementById('menuToggle');
    const backdrop = document.getElementById('navBackdrop');
    const main = document.getElementById('main-content');
    const header = document.getElementById('app-header');
    const mobile = matchMedia('(max-width: 900px)');
    let menuReturnFocus;
    let modalReturnFocus;
    let openModal;

    function toggleMenu(open) {
        const visible = open && mobile.matches;
        sidebar.classList.toggle('is-open', visible);
        sidebar.inert = mobile.matches && !visible;
        menuToggle.setAttribute('aria-expanded', String(visible));
        menuToggle.setAttribute('aria-label', visible ? 'Close navigation' : 'Open navigation');
        backdrop.hidden = !visible;
        document.body.style.overflow = visible || openModal ? 'hidden' : '';
        if (visible) {
            menuReturnFocus = document.activeElement;
            sidebar.querySelector('a[aria-current="page"], button').focus();
        } else if (menuReturnFocus) {
            menuReturnFocus.focus();
            menuReturnFocus = null;
        }
    }
    menuToggle.addEventListener('click', () => toggleMenu(!sidebar.classList.contains('is-open')));
    document.getElementById('menuClose').addEventListener('click', () => toggleMenu(false));
    backdrop.addEventListener('click', () => toggleMenu(false));
    mobile.addEventListener('change', () => toggleMenu(false));
    toggleMenu(false);
    document.addEventListener('media-tab-change', () => toggleMenu(false));
    if (matchMedia('(max-width: 600px)').matches) document.getElementById('movieFilters').open = false;

    document.querySelectorAll('form[role="search"]').forEach(form => form.addEventListener('submit', event => event.preventDefault()));
    document.querySelectorAll('[data-retry]').forEach(button => button.addEventListener('click', () => document.getElementById(button.dataset.retry)?.click()));
    document.getElementById('resetFilters').addEventListener('click', () => {
        for (const id of ['qualityFilter', 'genreFilter', 'sortBy', 'limitFilter']) document.getElementById(id).selectedIndex = 0;
        document.getElementById('searchInput').value = '';
        document.getElementById('searchButton').click();
    });
    document.querySelectorAll('.discovery-tabs').forEach(tabs => tabs.addEventListener('click', event => {
        const clicked = event.target.closest('button');
        if (!clicked) return;
        tabs.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button === clicked)));
    }));

    function enhanceGrid(grid) {
        for (const card of grid.children) {
            if (!card.hasAttribute('onclick')) continue;
            card.setAttribute('role', 'button');
            card.tabIndex = 0;
            const title = card.querySelector('h3')?.textContent || card.querySelector('img')?.alt || 'media';
            const action = card.querySelector('button')?.textContent.trim() || 'View details';
            card.setAttribute('aria-label', `${action}: ${title}`);
            card.querySelectorAll('button').forEach(button => { button.tabIndex = -1; button.setAttribute('aria-hidden', 'true'); });
            card.querySelectorAll('img').forEach(img => {
                img.loading = 'lazy';
                img.decoding = 'async';
            });
        }
        const count = grid.querySelectorAll(':scope > [role="button"]').length;
        const label = grid.id === 'movieGrid' ? document.getElementById('movieResultCount') : grid.id === 'eztvGrid' ? document.getElementById('tvResultCount') : null;
        if (label) label.textContent = count ? `${count} ${grid.id === 'movieGrid' ? 'movies' : 'series'} on this page` : 'Browse the library';
        if (grid.id === 'tmdb-content') updateWelcome(grid);
        if (grid.id.startsWith('tmdb')) paginateDiscovery(grid);
    }
    function paginateDiscovery(grid) {
        const cards = [...grid.children].filter(card => card.getAttribute('role') === 'button');
        let visible = 20;
        let button = grid.nextElementSibling;
        if (!button?.classList.contains('load-more')) {
            button = document.createElement('button');
            button.type = 'button';
            button.className = 'secondary-button load-more';
            grid.after(button);
        }
        function reveal() {
            cards.forEach((card, index) => card.hidden = index >= visible);
            button.hidden = visible >= cards.length;
            button.textContent = `Show more · ${Math.min(visible, cards.length)} of ${cards.length}`;
        }
        button.onclick = () => { visible += 20; reveal(); };
        reveal();
    }
    let postersReady = false;
    function updateWelcome(grid) {
        if (postersReady) return;
        const images = [...grid.querySelectorAll('img')].filter(img => img.src.startsWith('https://image.tmdb.org/') && !img.src.endsWith('null')).slice(0, 3);
        if (images.length < 3) return;
        const target = document.getElementById('welcomePosters');
        target.replaceChildren(...images.map(image => {
            const img = image.cloneNode(false);
            img.alt = '';
            img.removeAttribute('onerror');
            img.loading = 'eager';
            img.decoding = 'async';
            return img;
        }));
        postersReady = true;
    }
    document.querySelectorAll('.poster-grid').forEach(grid => {
        enhanceGrid(grid);
        new MutationObserver(() => enhanceGrid(grid)).observe(grid, { childList: true });
        grid.addEventListener('keydown', event => {
            if (event.target.getAttribute('role') === 'button' && ['Enter', ' '].includes(event.key)) {
                event.preventDefault();
                event.target.click();
            }
        });
    });
    document.querySelectorAll('[data-close-modal]').forEach(button => button.addEventListener('click', () => {
        if (button.dataset.closeModal === 'movie') window.movieApp?.closeModal();
        else window.seriesApp?.closeTVModal();
    }));
    document.querySelectorAll('.media-modal').forEach(modal => {
        new MutationObserver(() => {
            const visible = !modal.classList.contains('hidden');
            if (visible && openModal !== modal) {
                modalReturnFocus = document.activeElement;
                openModal = modal;
                header.inert = true;
                main.inert = true;
                sidebar.inert = true;
                document.body.style.overflow = 'hidden';
                modal.querySelector('.dialog-dismiss').focus();
            } else if (!visible && openModal === modal) {
                modal.querySelectorAll('iframe').forEach(frame => frame.src = 'about:blank');
                openModal = null;
                header.inert = false;
                main.inert = false;
                sidebar.inert = mobile.matches;
                document.body.style.overflow = '';
                if (modalReturnFocus?.isConnected) modalReturnFocus.focus();
                modalReturnFocus = null;
            }
        }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && sidebar.classList.contains('is-open')) toggleMenu(false);
        const region = openModal || (sidebar.classList.contains('is-open') ? sidebar : null);
        if (event.key !== 'Tab' || !region) return;
        const items = [...region.querySelectorAll('a[href],button:not(:disabled),input,select,[tabindex="0"]')].filter(el => el.getClientRects().length);
        const first = items[0], last = items.at(-1);
        if (!first) return;
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    });
});
