// Initialize only the visible browser; the TV library loads when first opened.
document.addEventListener('DOMContentLoaded', () => {
    const initialized = new Set();
    const links = document.querySelectorAll('.sidebar-link');
    const sections = document.querySelectorAll('.content-section');
    const validTabs = new Set(['movie-search', 'tv-series']);

    function activateTab(targetId, { updateUrl = true } = {}) {
        if (!validTabs.has(targetId)) return;
        sections.forEach(section => {
            const active = section.id === targetId;
            section.classList.toggle('active', active);
            section.hidden = !active;
        });
        links.forEach(link => {
            const active = link.dataset.target === targetId;
            link.classList.toggle('active', active);
            if (active) link.setAttribute('aria-current', 'page');
            else link.removeAttribute('aria-current');
        });
        if (!initialized.has(targetId)) {
            initialized.add(targetId);
            if (targetId === 'movie-search') window.initMovies?.();
            else window.initSeries?.();
        }
        if (updateUrl && location.hash !== `#${targetId}`) history.replaceState(null, '', `#${targetId}`);
        try { localStorage.setItem('activeTab', targetId); } catch { /* Browsing works without storage. */ }
        document.dispatchEvent(new CustomEvent('media-tab-change', { detail: targetId }));
    }
    window.activateTab = activateTab;
    links.forEach(link => link.addEventListener('click', event => {
        event.preventDefault();
        activateTab(link.dataset.target);
    }));
    let saved;
    try { saved = localStorage.getItem('activeTab'); } catch { /* Use the default tab. */ }
    const hash = location.hash.slice(1);
    activateTab(validTabs.has(hash) ? hash : validTabs.has(saved) ? saved : 'movie-search', { updateUrl: Boolean(hash) });
    window.addEventListener('hashchange', () => activateTab(location.hash.slice(1)));
});
