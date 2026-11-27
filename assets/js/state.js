/* ===== Global UI state (theme + sidebar + cookies + árvore expandida) =====
   Porta o useUiStore do React. Chave de persistência: "wk-ui". */
(function (global) {
  const STORAGE_KEY = 'wk-ui';

  const DEFAULTS = {
    darkMode: false,
    sidebarCollapsed: false,
    sidebarMobileOpen: false,
    cookiesAccepted: false,
    showCookieBanner: false,
    // Ids das páginas com os filhos abertos na árvore — persistido.
    expandedPages: [1, 4],
  };

  let state = { ...DEFAULTS, expandedPages: [...DEFAULTS.expandedPages] };
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          ...DEFAULTS,
          darkMode: !!p.darkMode,
          sidebarCollapsed: !!p.sidebarCollapsed,
          cookiesAccepted: !!p.cookiesAccepted,
          expandedPages: Array.isArray(p.expandedPages) ? p.expandedPages.slice() : [...DEFAULTS.expandedPages],
        };
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          darkMode: state.darkMode,
          sidebarCollapsed: state.sidebarCollapsed,
          cookiesAccepted: state.cookiesAccepted,
          expandedPages: state.expandedPages,
        })
      );
    } catch (_) {}
  }

  function set(patch) {
    state = { ...state, ...patch };
    persist();
    listeners.forEach((cb) => cb(state));
  }

  function get() {
    return state;
  }

  function subscribe(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  }

  function applyTheme() {
    const root = document.documentElement;
    if (state.darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
  }

  function toggleDarkMode() {
    set({ darkMode: !state.darkMode });
    applyTheme();
  }
  function setDarkMode(val) {
    set({ darkMode: val });
    applyTheme();
  }
  function toggleSidebar() {
    set({ sidebarCollapsed: !state.sidebarCollapsed });
  }
  function toggleSidebarMobile(val) {
    set({ sidebarMobileOpen: val !== undefined ? val : !state.sidebarMobileOpen });
  }
  function acceptCookies() {
    set({ cookiesAccepted: true, showCookieBanner: false });
  }
  function declineCookies() {
    set({ cookiesAccepted: false, showCookieBanner: false });
  }
  function openCookieBanner() {
    set({ showCookieBanner: true });
  }
  function closeCookieBanner() {
    set({ showCookieBanner: false });
  }

  // ---- Árvore de páginas: nós expandidos -----------------------------------

  function isExpanded(pageId) {
    return state.expandedPages.indexOf(pageId) !== -1;
  }
  function toggleExpanded(pageId) {
    const open = state.expandedPages;
    set({ expandedPages: isExpanded(pageId) ? open.filter((id) => id !== pageId) : open.concat([pageId]) });
  }
  function expandPage(pageId) {
    if (!isExpanded(pageId)) set({ expandedPages: state.expandedPages.concat([pageId]) });
  }
  function setExpanded(ids) {
    const seen = [];
    ids.forEach((id) => {
      if (seen.indexOf(id) === -1) seen.push(id);
    });
    set({ expandedPages: seen });
  }

  function notify(message, type, duration) {
    if (global.UIToast) global.UIToast(message, type, duration);
    else console.log('[notify]', message);
  }

  load();
  applyTheme();

  global.UIState = {
    get,
    set,
    subscribe,
    applyTheme,
    toggleDarkMode,
    setDarkMode,
    toggleSidebar,
    toggleSidebarMobile,
    acceptCookies,
    declineCookies,
    openCookieBanner,
    closeCookieBanner,
    isExpanded,
    toggleExpanded,
    expandPage,
    setExpanded,
    notify,
    notifySuccess: (m) => notify(m, 'success'),
    notifyError: (m) => notify(m, 'error'),
    notifyWarning: (m) => notify(m, 'warning'),
  };
})(window);
