/* ===== Layout do wiki (três shells) + biblioteca de componentes =====
   Shell PUBLIC (navbar + rodapé) para a central de ajuda, shell APP (sidebar +
   topbar) para as páginas app-*.html e shell BLANK (autenticação / 404).
   A escolha vem de <body data-shell>. Expõe os helpers UI.* e liga os handlers
   de tema, idioma e menus. Espelha os layouts e os componentes wk do React. */
(function (global) {
  const SHELL = (document.body.getAttribute('data-shell') || 'public').toLowerCase();

  function t(key, opts) {
    return global.I18n ? global.I18n.t(key, opts) : key;
  }
  function tArr(key) {
    return global.I18n ? global.I18n.tArr(key) : [];
  }
  function lang() {
    return global.I18n ? global.I18n.getLang() : 'pt-BR';
  }
  const F = global.Format;
  const fmt = (v) => F.formatCurrency(v, lang());
  const fmtCompact = (v) => F.formatCompact(v, lang());
  const fmtNumber = (v) => F.formatNumber(v, lang());
  const fmtDate = (v) => F.formatDate(v, lang());
  const fmtDateTime = (v) => F.formatDateTime(v, lang());
  const fmtTime = (v) => F.formatTime(v, lang());

  const LANGS = global.I18n ? global.I18n.LANGUAGES : [{ code: 'pt-BR', flag: '🇧🇷', label: 'Português' }];

  /** Escapa um valor usado dentro de um atributo ou de um nó de texto. */
  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Carrega os scripts compartilhados uma única vez (pwa).
  (function loadScriptsOnce() {
    ['assets/js/pwa.js'].forEach((src) => {
      if (!document.querySelector(`script[src="${src}"]`)) {
        const sc = document.createElement('script');
        sc.src = src;
        document.head.appendChild(sc);
      }
    });
  })();

  // ============================================================
  // Helpers de renderização compartilhados
  // ============================================================
  function langMenu() {
    return LANGS.map(
      (l) =>
        `<button type="button" class="flex w-full items-center gap-2 px-4 py-2 text-sm hover:bg-gray-50 dark:hover:bg-gray-800 ${
          l.code === lang() ? 'font-medium text-brand-600' : 'text-body'
        }" data-action="set-lang" data-lang="${l.code}"><span>${l.flag}</span> ${l.label}${
          l.code === lang() ? icon('check', { size: 14, className: 'ml-auto' }) : ''
        }</button>`
    ).join('');
  }

  function langDropdown(id) {
    return (
      `<div class="relative" id="${id}"><button type="button" data-action="toggle-lang" data-menu="#${id}-menu" aria-label="Language" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-base hover:bg-gray-50 dark:hover:bg-gray-800">${
        (LANGS.find((l) => l.code === lang()) || LANGS[0]).flag
      }</button><div id="${id}-menu" class="surface-card absolute right-0 mt-3 w-44 rounded-xl border py-1 shadow-theme-lg hidden z-50">${langMenu()}</div></div>`
    );
  }

  // ---- Avatar — porta o React Avatar ----
  const AVATAR_SIZE = {
    xs: 'h-7 w-7 text-[10px]',
    sm: 'h-9 w-9 text-xs',
    md: 'h-11 w-11 text-sm',
    lg: 'h-14 w-14 text-base',
    xl: 'h-16 w-16 text-lg',
  };
  function initials(name) {
    if (!name) return '?';
    return name.trim().split(/\s+/).slice(0, 2).map((p) => (p[0] || '').toUpperCase()).join('');
  }
  // avatar(nameOrOpts, size) — opts: { src, name, size }
  function avatar(a, size) {
    let src, name;
    if (a && typeof a === 'object') {
      src = a.src;
      name = a.name;
      size = a.size || size;
    } else {
      name = a;
    }
    const dims = AVATAR_SIZE[size] || AVATAR_SIZE.md;
    if (src)
      return `<img src="${esc(src)}" alt="${esc(name || '')}" loading="lazy" class="shrink-0 rounded-full object-cover ${dims}"/>`;
    return `<span class="flex shrink-0 items-center justify-center rounded-full bg-brand-500 font-semibold text-white ${dims}">${esc(
      initials(name)
    )}</span>`;
  }

  // ---- Badge — porta o React Badge ----
  const BADGE_SOFT = {
    brand: 'bg-brand-50 text-brand-600 dark:bg-brand-500/15 dark:text-brand-400',
    success: 'bg-success-50 text-success-700 dark:bg-success-500/15 dark:text-success-500',
    warning: 'bg-warning-50 text-warning-700 dark:bg-warning-500/15 dark:text-warning-500',
    error: 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500',
    gray: 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
  };
  const BADGE_SOLID = {
    brand: 'bg-brand-500 text-white',
    success: 'bg-success-500 text-white',
    warning: 'bg-warning-500 text-white',
    error: 'bg-error-500 text-white',
    gray: 'bg-gray-500 text-white',
  };
  const BADGE_DOT = {
    brand: 'bg-brand-500',
    success: 'bg-success-500',
    warning: 'bg-warning-500',
    error: 'bg-error-500',
    gray: 'bg-gray-400',
  };
  // badge(label, color, opts) — opts: { variant:'soft'|'solid', dot:bool, icon:name }
  function badge(label, color, opts) {
    color = color || 'brand';
    opts = opts || {};
    const solid = opts.variant === 'solid';
    const styles = solid ? BADGE_SOLID[color] || BADGE_SOLID.brand : BADGE_SOFT[color] || BADGE_SOFT.brand;
    const dot = opts.dot
      ? `<span class="h-1.5 w-1.5 rounded-full ${solid ? 'bg-white' : BADGE_DOT[color] || BADGE_DOT.gray}"></span>`
      : '';
    const ic = opts.icon ? icon(opts.icon, { size: 12, strokeWidth: 2.2 }) : '';
    return `<span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${styles}">${dot}${ic}${label}</span>`;
  }

  // ---- StatusPill — porta o React StatusPill ----
  const STATUS_COLOR = { rascunho: 'gray', publicada: 'success', revisar: 'warning' };

  function pagePill(status) {
    return badge(t('pageStatuses.' + status), STATUS_COLOR[status] || 'gray', { dot: true });
  }

  function visibilityPill(visibility) {
    return badge(t('visibility.' + visibility), visibility === 'publico' ? 'brand' : 'gray', {
      icon: visibility === 'publico' ? 'globe' : 'lock',
    });
  }

  /**
   * Badge de página desatualizada — derivado de `lastReviewedAt + reviewEveryDays`.
   * É o mesmo cálculo usado pela fila de revisões.
   */
  function staleBadge(page, showFresh) {
    if (!Query.isStale(page)) {
      if (!showFresh) return '';
      return badge(t('review.upToDate'), 'success', { icon: 'check-circle' });
    }
    return badge(t('review.staleBy', { count: Query.daysOverdue(page) }), 'error', { icon: 'alert-triangle' });
  }

  // ---- KpiCard — porta o React KpiCard ----
  const KPI_BG = {
    brand: 'bg-brand-50 dark:bg-brand-500/15',
    success: 'bg-success-50 dark:bg-success-500/15',
    warning: 'bg-warning-50 dark:bg-warning-500/15',
    error: 'bg-error-50 dark:bg-error-500/15',
    info: 'bg-blue-light-50 dark:bg-blue-light-500/15',
  };
  const KPI_COLOR = {
    brand: 'text-brand-500',
    success: 'text-success-600',
    warning: 'text-warning-600',
    error: 'text-error-500',
    info: 'text-blue-light-500',
  };
  // kpiCard(o) — o: { title, value, icon, accent, hint, trend, trendValue }
  function kpiCard(o) {
    const accent = o.accent || 'brand';
    const up = o.trend === 'up';
    const trend = o.trend
      ? `<span class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ${
          up
            ? 'bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-500'
            : 'bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-500'
        }">${icon(up ? 'arrow-up' : 'arrow-down', { size: 12, strokeWidth: 2.5 })}${o.trendValue || ''}</span>`
      : '';
    return (
      `<div class="surface-card rounded-2xl border p-5 shadow-theme-sm md:p-6">` +
      `<div class="flex items-start justify-between">` +
      `<div class="flex h-12 w-12 items-center justify-center rounded-xl ${KPI_BG[accent]}">${icon(o.icon, {
        size: 22,
        className: KPI_COLOR[accent],
      })}</div>` +
      trend +
      `</div>` +
      `<div class="mt-5"><span class="text-sm text-muted">${o.title}</span>` +
      `<h4 class="mt-2 text-title-sm font-bold text-heading">${o.value}</h4>` +
      (o.hint ? `<p class="mt-1 text-xs text-muted">${o.hint}</p>` : '') +
      `</div></div>`
    );
  }

  function emptyState(o) {
    o = o || {};
    return (
      `<div class="flex flex-col items-center justify-center py-16 text-center">` +
      `<span class="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(
        o.icon || 'file-text',
        { size: 28 }
      )}</span>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading">${o.title || ''}</h3>` +
      (o.description ? `<p class="mt-2 max-w-sm text-sm text-muted">${o.description}</p>` : '') +
      (o.action ? `<div class="mt-6">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function breadcrumb(items) {
    const lis = items
      .map((item, i) => {
        const last = i === items.length - 1;
        const ic = item.icon ? icon(item.icon, { size: 15 }) : '';
        const content =
          item.href && !last
            ? `<a href="${item.href}" class="inline-flex items-center gap-1.5 text-muted transition hover:text-brand-600 dark:hover:text-brand-400">${ic}${esc(
                item.label
              )}</a>`
            : `<span ${last ? 'aria-current="page"' : ''} class="inline-flex items-center gap-1.5 ${
                last ? 'font-medium text-heading' : 'text-muted'
              }">${ic}${esc(item.label)}</span>`;
        const sep = !last ? icon('chevron-right', { size: 14, className: 'text-gray-400' }) : '';
        return `<li class="flex items-center gap-1.5">${content}${sep}</li>`;
      })
      .join('');
    return `<nav aria-label="Breadcrumb"><ol class="flex flex-wrap items-center gap-1.5 text-sm">${lis}</ol></nav>`;
  }

  function pageHeader(o) {
    return (
      `<div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">` +
      `<div>` +
      (o.crumbs && o.crumbs.length ? `<div class="mb-2">${breadcrumb(o.crumbs)}</div>` : '') +
      `<h1 class="text-2xl font-bold text-heading">${esc(o.title)}</h1>` +
      (o.subtitle ? `<p class="mt-1 text-sm text-muted">${esc(o.subtitle)}</p>` : '') +
      `</div>` +
      (o.action ? `<div class="shrink-0">${o.action}</div>` : '') +
      `</div>`
    );
  }

  function switchToggle(checked, attrs) {
    return (
      `<button type="button" role="switch" aria-checked="${!!checked}" ${attrs || ''} class="relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
        checked ? 'bg-brand-500' : 'bg-gray-200 dark:bg-gray-700'
      }"><span class="inline-block h-5 w-5 transform rounded-full bg-white shadow-theme-xs transition ${
        checked ? 'translate-x-5' : 'translate-x-1'
      }"></span></button>`
    );
  }

  // ---- FilterBar — porta o React FilterBar / FilterSelect ----
  // filterSelect(o) — o: { name, label, value, options:[{value,label}] }
  function filterSelect(o) {
    const opts = o.options
      .map(
        (op) =>
          `<option value="${esc(op.value)}" ${String(op.value) === String(o.value) ? 'selected' : ''}>${esc(op.label)}</option>`
      )
      .join('');
    return (
      `<label class="flex items-center gap-2 text-sm text-muted">` +
      (o.label ? `<span class="whitespace-nowrap">${o.label}</span>` : '') +
      `<select data-filter="${o.name}" class="focus-ring rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body">${opts}</select></label>`
    );
  }
  // filterBar(o) — o: { search:bool, searchValue, searchPlaceholder, children, action }
  function filterBar(o) {
    o = o || {};
    const search = o.search
      ? `<div class="relative w-full lg:max-w-xs"><span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">${icon('search', {
          size: 16,
        })}</span><input data-filter-search value="${esc(o.searchValue || '')}" placeholder="${esc(
          o.searchPlaceholder || ''
        )}" class="focus-ring w-full rounded-lg border border-themed bg-transparent py-2 pr-3 pl-9 text-sm text-body"/></div>`
      : '';
    return (
      `<div class="surface-card mb-5 flex flex-col gap-3 rounded-xl border p-4 lg:flex-row lg:items-center">` +
      search +
      (o.children ? `<div class="flex flex-wrap items-center gap-3">${o.children}</div>` : '') +
      (o.action ? `<div class="lg:ml-auto">${o.action}</div>` : '') +
      `</div>`
    );
  }

  // ---- Tabs — porta o React Tabs. O clique chama window.onTabChange ----
  function tabs(items, active) {
    active = active || 0;
    const heads = items
      .map(
        (it, i) =>
          `<button type="button" role="tab" aria-selected="${i === active}" data-tab="${i}" class="-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            i === active
              ? 'border-brand-500 text-brand-600 dark:text-brand-400'
              : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
          }">${it.icon ? icon(it.icon, { size: 16 }) : ''}${it.label}</button>`
      )
      .join('');
    return (
      `<div data-tabs><div class="flex gap-1 overflow-x-auto border-b border-themed no-scrollbar" role="tablist">${heads}</div>` +
      `<div data-tab-panel class="pt-5 text-sm text-body" role="tabpanel">${items[active] ? items[active].content : ''}</div></div>`
    );
  }

  // ---- Modal — porta o React ModalBase. Começa escondido ----
  const MODAL_SIZE = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-2xl', xl: 'max-w-4xl' };
  function modal(id, opts) {
    opts = opts || {};
    return (
      `<div id="${id}" class="fixed inset-0 z-[80] hidden" data-modal>` +
      `<div class="absolute inset-0 bg-gray-900/60 backdrop-blur-sm" data-modal-close></div>` +
      `<div class="relative flex min-h-full items-center justify-center p-4"><div class="surface-card w-full ${
        MODAL_SIZE[opts.size] || MODAL_SIZE.md
      } overflow-hidden rounded-2xl border shadow-theme-xl">` +
      `<header class="flex items-center justify-between border-b border-themed px-5 py-4"><div><h3 class="text-base font-semibold text-heading" data-modal-title>${
        opts.title || ''
      }</h3>${opts.subtitle ? `<p class="mt-0.5 text-xs text-muted">${opts.subtitle}</p>` : ''}</div>` +
      `<button type="button" data-modal-close class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200" aria-label="${t(
        'common.close'
      )}">${icon('x', { size: 20 })}</button></header>` +
      `<div class="max-h-[70vh] overflow-y-auto px-5 py-5" data-modal-body>${opts.body || ''}</div>` +
      (opts.footer
        ? `<footer class="flex items-center justify-end gap-2 border-t border-themed px-5 py-3" data-modal-footer>${opts.footer}</footer>`
        : '') +
      `</div></div></div>`
    );
  }
  function openModal(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('hidden');
  }
  function closeModal(id) {
    const el = typeof id === 'string' ? document.getElementById(id) : id;
    if (el) el.classList.add('hidden');
  }

  // ---- AuthShell — layout em branco de login / registro / esqueci a senha ----
  function authShell(title, subtitle, inner, footer) {
    return (
      `<div class="relative flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 via-white to-brand-100 px-4 py-10 dark:from-gray-900 dark:via-gray-dark dark:to-gray-900">` +
      `<div class="absolute inset-0 -z-10 overflow-hidden"><div class="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-200/40 blur-3xl dark:bg-brand-500/10"></div><div class="absolute -bottom-32 -left-32 h-96 w-96 rounded-full bg-warning-100/60 blur-3xl dark:bg-brand-700/10"></div></div>` +
      `<div class="w-full max-w-md"><div class="mb-6 flex flex-col items-center">` +
      `<a href="index.html" class="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500 text-white shadow-theme-md">${icon('layers', {
        size: 26,
      })}</a>` +
      `<h1 class="mt-5 text-title-sm font-bold text-heading">${title}</h1>` +
      `<p class="mt-2 text-center text-sm text-muted">${subtitle}</p></div>` +
      `<div class="surface-card rounded-2xl border p-6 shadow-theme-md md:p-8">${inner}</div>` +
      (footer ? `<p class="mt-6 text-center text-sm text-muted">${footer}</p>` : '') +
      `<p class="mt-6 text-center text-xs text-muted"><a href="index.html" class="hover:text-brand-500">← ${t('brand')}</a></p></div></div>`
    );
  }

  // ============================================================
  // Componentes de domínio (wk)
  // ============================================================

  // ---- PageBody — os sete tipos de bloco ----
  const CALLOUT = {
    info: {
      wrap: 'border-blue-light-200 bg-blue-light-50 dark:border-blue-light-500/30 dark:bg-blue-light-500/10',
      icon: 'info',
      color: 'text-blue-light-500',
    },
    sucesso: {
      wrap: 'border-success-200 bg-success-50 dark:border-success-500/30 dark:bg-success-500/10',
      icon: 'check-circle',
      color: 'text-success-600',
    },
    aviso: {
      wrap: 'border-warning-200 bg-warning-50 dark:border-warning-500/30 dark:bg-warning-500/10',
      icon: 'alert-triangle',
      color: 'text-warning-600',
    },
    perigo: {
      wrap: 'border-error-200 bg-error-50 dark:border-error-500/30 dark:bg-error-500/10',
      icon: 'shield',
      color: 'text-error-500',
    },
  };

  /** Renderiza o corpo de uma página a partir dos blocos. `anchors` liga o id do sumário. */
  function pageBody(blocks, anchors) {
    if (anchors === undefined) anchors = true;
    const anchorById = {};
    Query.tocFromBlocks(blocks || []).forEach((item) => {
      anchorById[item.blockIndex] = item.id;
    });

    const body = (blocks || [])
      .map((block, i) => {
        switch (block.type) {
          case 'heading':
            return `<h2 ${
              anchors && anchorById[i] ? `id="${esc(anchorById[i])}"` : ''
            } class="scroll-mt-24 pt-2 text-xl font-bold text-heading sm:text-2xl">${esc(block.text)}</h2>`;

          case 'quote':
            return `<blockquote class="border-l-4 border-brand-500 py-1 pl-5 text-lg leading-relaxed text-heading italic">${esc(
              block.text
            )}</blockquote>`;

          case 'list':
            return (
              `<ul class="space-y-2 pl-5">` +
              (block.items || [])
                .map(
                  (item) =>
                    `<li class="list-disc text-base leading-relaxed text-body marker:text-brand-500">${esc(item)}</li>`
                )
                .join('') +
              `</ul>`
            );

          case 'code':
            return (
              `<div class="overflow-hidden rounded-xl border border-themed">` +
              (block.lang
                ? `<div class="border-b border-themed bg-gray-50 px-4 py-1.5 text-[11px] uppercase tracking-wider text-muted dark:bg-gray-900">${esc(
                    block.lang
                  )}</div>`
                : '') +
              `<pre class="overflow-x-auto bg-gray-50 p-4 text-sm leading-relaxed text-body dark:bg-gray-900"><code>${esc(
                block.text
              )}</code></pre></div>`
            );

          case 'callout': {
            const tone = CALLOUT[block.tone || 'info'] || CALLOUT.info;
            return (
              `<div class="flex gap-3 rounded-xl border p-4 ${tone.wrap}">` +
              icon(tone.icon, { size: 20, className: 'mt-0.5 ' + tone.color }) +
              `<div class="min-w-0"><p class="text-xs font-semibold uppercase tracking-wider ${tone.color}">${t(
                'callout.' + (block.tone || 'info')
              )}</p>` +
              `<p class="mt-1 text-sm leading-relaxed text-body">${esc(block.text)}</p></div></div>`
            );
          }

          case 'table': {
            const rows = block.rows || [];
            const head = rows[0];
            const bodyRows = rows.slice(1);
            return (
              `<div class="overflow-x-auto rounded-xl border border-themed">` +
              `<table class="w-full min-w-[420px] text-left text-sm">` +
              (head
                ? `<thead><tr class="border-b border-themed bg-gray-50 dark:bg-gray-900">` +
                  head.map((cell) => `<th class="px-4 py-2.5 font-semibold text-heading">${esc(cell)}</th>`).join('') +
                  `</tr></thead>`
                : '') +
              `<tbody class="divide-y divide-[color:var(--tx-border)]">` +
              bodyRows
                .map(
                  (row) =>
                    `<tr>` +
                    row.map((cell) => `<td class="px-4 py-2.5 align-top text-body">${esc(cell)}</td>`).join('') +
                    `</tr>`
                )
                .join('') +
              `</tbody></table></div>`
            );
          }

          default:
            return `<p class="text-base leading-relaxed text-body">${esc(block.text)}</p>`;
        }
      })
      .join('');

    return `<div class="space-y-6">${body}</div>`;
  }

  // ---- SpaceCard / PageCard / SearchHitRow ----
  function spaceCard(space, pages) {
    const count = pages === undefined ? space.pageCount : pages;
    return (
      `<a href="espaco.html?slug=${encodeURIComponent(space.slug)}" class="surface-card group flex h-full flex-col rounded-2xl border p-5 shadow-theme-sm transition hover:-translate-y-0.5 hover:shadow-theme-md md:p-6">` +
      `<div class="flex items-start justify-between gap-3">` +
      `<span class="flex h-12 w-12 items-center justify-center rounded-xl text-white" style="background-color:${esc(
        space.color
      )}">${icon(space.icon, { size: 22 })}</span>` +
      visibilityPill(space.visibility) +
      `</div>` +
      `<h3 class="mt-5 text-lg font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400">${esc(
        space.name
      )}</h3>` +
      `<p class="mt-2 line-clamp-3 flex-1 text-sm text-muted">${esc(space.description)}</p>` +
      `<p class="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-600 dark:text-brand-400">${t(
        'spaces.pageCount',
        { count }
      )}${icon('arrow-right', { size: 14 })}</p>` +
      `</a>`
    );
  }

  // pageCard(page, space, showViews)
  function pageCard(page, space, showViews) {
    if (showViews === undefined) showViews = true;
    return (
      `<a href="pagina.html?slug=${encodeURIComponent(page.slug)}" class="surface-card group flex h-full flex-col rounded-2xl border p-5 transition hover:-translate-y-0.5 hover:shadow-theme-md">` +
      (space
        ? `<span class="inline-flex items-center gap-1.5 text-xs font-medium" style="color:${esc(space.color)}">${icon(
            space.icon,
            { size: 13 }
          )}${esc(space.name)}</span>`
        : '') +
      `<h3 class="mt-2 font-semibold text-heading group-hover:text-brand-600 dark:group-hover:text-brand-400">${esc(
        page.title
      )}</h3>` +
      `<p class="mt-2 line-clamp-3 flex-1 text-sm text-muted">${esc(page.excerpt)}</p>` +
      `<div class="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">` +
      `<span class="inline-flex items-center gap-1">${icon('clock', { size: 13 })}${t('common.readingMinutes', {
        count: Query.readingMinutes(page),
      })}</span>` +
      (showViews
        ? `<span class="inline-flex items-center gap-1">${icon('eye', { size: 13 })}${fmtNumber(page.views)}</span>`
        : '') +
      `</div></a>`
    );
  }

  /** Uma linha de resultado da busca, com o trecho e o termo destacado. */
  function searchHitRow(hit, space, parent) {
    const page = hit.page;
    const snippet = hit.snippet;
    const excerpt = snippet.match
      ? esc(snippet.before) +
        `<mark class="rounded bg-brand-100 px-0.5 text-brand-700 dark:bg-brand-500/25 dark:text-brand-300">${esc(
          snippet.match
        )}</mark>` +
        esc(snippet.after)
      : esc(page.excerpt);

    return (
      `<li class="surface-card rounded-2xl border p-5 transition hover:shadow-theme-sm">` +
      `<div class="flex flex-wrap items-center gap-2 text-xs text-muted">` +
      (space
        ? `<span class="inline-flex items-center gap-1.5 font-medium" style="color:${esc(space.color)}">${icon(space.icon, {
            size: 13,
          })}${esc(space.name)}</span>`
        : '') +
      (parent ? icon('chevron-right', { size: 12 }) + `<span>${esc(parent.title)}</span>` : '') +
      `</div>` +
      `<h3 class="mt-1.5 text-lg font-semibold text-heading"><a href="pagina.html?slug=${encodeURIComponent(
        page.slug
      )}" class="hover:text-brand-600 dark:hover:text-brand-400">${esc(page.title)}</a></h3>` +
      `<p class="mt-2 text-sm leading-relaxed text-muted">${excerpt}</p>` +
      `<div class="mt-3 flex flex-wrap items-center gap-2">` +
      page.tags.map((tag) => badge(esc(tag), 'gray')).join('') +
      `<span class="inline-flex items-center gap-1 text-xs text-muted">${icon('clock', { size: 13 })}${t(
        'common.readingMinutes',
        { count: Query.readingMinutes(page) }
      )}</span></div></li>`
    );
  }

  /** Bloco "isso foi útil?" do rodapé das páginas públicas. `choice`: null | 'yes' | 'no'. */
  function helpfulVote(page, choice) {
    const btn =
      'inline-flex h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800';
    const message = choice
      ? choice === 'yes'
        ? t('pageDetail.helpfulThanks')
        : t('pageDetail.helpfulSorry')
      : t('pageDetail.helpfulRate', { rate: Query.helpfulRate(page), count: page.helpful + page.notHelpful });

    return (
      `<div class="surface-card rounded-2xl border p-5 md:p-6">` +
      `<div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">` +
      `<div><p class="font-semibold text-heading">${t('pageDetail.helpfulTitle')}</p>` +
      `<p class="mt-1 text-sm text-muted">${message}</p></div>` +
      (choice
        ? ''
        : `<div class="flex shrink-0 gap-2">` +
          `<button type="button" data-vote="yes" class="${btn}">${icon('check-circle', { size: 16 })}${t(
            'pageDetail.helpfulYes'
          )}</button>` +
          `<button type="button" data-vote="no" class="${btn}">${icon('x', { size: 16 })}${t(
            'pageDetail.helpfulNo'
          )}</button></div>`) +
      `</div></div>`
    );
  }

  // ---- CommentThread — porta o React CommentThread ----
  // commentThread(o) — o: { comment, replies, members, pageTitle, pageHref, replying }
  function commentThread(o) {
    const comment = o.comment;
    const author = Query.memberById(o.members, comment.authorId);

    const replies = o.replies.length
      ? `<ul class="mt-4 space-y-3 border-l-2 border-themed pl-4">` +
        o.replies
          .map((reply) => {
            const ra = Query.memberById(o.members, reply.authorId);
            return (
              `<li><div class="flex items-center gap-2">` +
              avatar({ src: ra && ra.avatar, name: ra && ra.name, size: 'xs' }) +
              `<span class="text-sm font-medium text-heading">${esc(ra ? ra.name : '—')}</span>` +
              `<span class="text-xs text-muted">${fmtDateTime(reply.at)}</span></div>` +
              `<p class="mt-1.5 text-sm text-body">${esc(reply.body)}</p></li>`
            );
          })
          .join('') +
        `</ul>`
      : '';

    const replyForm = o.replying
      ? `<div class="mt-4 space-y-2">` +
        `<textarea data-reply-body rows="3" placeholder="${t(
          'comments.replyPlaceholder'
        )}" class="focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body"></textarea>` +
        `<div class="flex gap-2">` +
        `<button type="button" data-reply-send class="inline-flex h-9 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600">${icon(
          'check',
          { size: 15 }
        )}${t('comments.send')}</button>` +
        `<button type="button" data-reply-cancel class="inline-flex h-9 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body">${t(
          'common.cancel'
        )}</button></div></div>`
      : '';

    return (
      `<div class="surface-card rounded-2xl border p-5" data-comment="${comment.id}">` +
      `<div class="flex flex-wrap items-center gap-2">` +
      avatar({ src: author && author.avatar, name: author && author.name, size: 'sm' }) +
      `<div class="min-w-0"><p class="text-sm font-semibold text-heading">${esc(author ? author.name : '—')}</p>` +
      `<p class="text-xs text-muted">${fmtDateTime(comment.at)}</p></div>` +
      `<div class="ml-auto flex flex-wrap items-center gap-2">` +
      (comment.anchorBlock !== null
        ? badge(t('comments.anchor', { index: comment.anchorBlock + 1 }), 'gray', { icon: 'link' })
        : '') +
      badge(t(comment.resolved ? 'comments.resolved' : 'comments.open'), comment.resolved ? 'success' : 'warning', {
        dot: true,
      }) +
      `</div></div>` +
      (o.pageTitle
        ? `<p class="mt-3 text-xs text-muted">${t('comments.onPage')} ` +
          (o.pageHref
            ? `<a href="${o.pageHref}" class="font-medium text-brand-600 dark:text-brand-400">${esc(o.pageTitle)}</a>`
            : `<span class="font-medium text-body">${esc(o.pageTitle)}</span>`) +
          `</p>`
        : '') +
      `<p class="mt-3 text-sm leading-relaxed text-body">${esc(comment.body)}</p>` +
      replies +
      replyForm +
      `<div class="mt-4 flex flex-wrap items-center gap-2 border-t border-themed pt-4">` +
      `<button type="button" data-comment-reply class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        'message-circle',
        { size: 13 }
      )}${t('comments.reply')}</button>` +
      `<button type="button" data-comment-resolve class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        comment.resolved ? 'refresh-cw' : 'check-circle',
        { size: 13 }
      )}${t(comment.resolved ? 'comments.reopen' : 'comments.resolve')}</button>` +
      `<button type="button" data-comment-remove class="ml-auto inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted transition hover:text-error-500">${icon(
        'trash',
        { size: 13 }
      )}${t('common.remove')}</button>` +
      `</div></div>`
    );
  }

  // ============================================================
  // PageTree — árvore de dois níveis com arrastar (antes / aninhar / depois)
  // ============================================================
  /**
   * mountPageTree(container, opts) — opts:
   *   { pages, spaceId, selectedId, linkTo(page)->href, onSelect(page),
   *     draggable, onMove(id, parentId, index), showStatus, emptyLabel }
   * Arrastar sobre a borda de uma linha reordena; sobre o meio de uma página de
   * primeiro nível transforma a arrastada em filha dela. O estado expandido é
   * persistido no store de UI (chave "wk-ui").
   */
  function mountPageTree(container, opts) {
    let dragId = null;
    let over = null;

    const pagesOf = () => opts.pages;

    function modeFor(row, clientY, target) {
      const box = row.getBoundingClientRect();
      const ratio = (clientY - box.top) / box.height;
      const nestable = target.parentId === null && dragId !== null && Query.childrenOf(pagesOf(), dragId).length === 0;
      if (!nestable) return ratio < 0.5 ? 'before' : 'after';
      if (ratio < 0.3) return 'before';
      if (ratio > 0.7) return 'after';
      return 'inside';
    }

    function canDrop(target, mode) {
      if (dragId === null || dragId === target.id) return false;
      const dragged = pagesOf().find((p) => p.id === dragId);
      if (!dragged || dragged.spaceId !== target.spaceId) return false;
      // Não dá para soltar dentro do próprio ramo.
      if (target.parentId === dragId) return false;
      if (mode === 'inside') {
        if (target.parentId !== null) return false;
        if (Query.childrenOf(pagesOf(), dragId).length > 0) return false;
      }
      return true;
    }

    function handleDrop(target, mode) {
      if (dragId === null || !opts.onMove || !canDrop(target, mode)) {
        clearDrag();
        return;
      }
      const id = dragId;
      if (mode === 'inside') {
        clearDrag();
        opts.onMove(id, target.id, Query.childrenOf(pagesOf(), target.id).length);
        return;
      }
      const siblings = pagesOf()
        .filter((p) => p.parentId === target.parentId && p.spaceId === target.spaceId && p.id !== id)
        .sort((a, b) => a.order - b.order);
      const idx = siblings.findIndex((p) => p.id === target.id);
      clearDrag();
      opts.onMove(id, target.parentId, mode === 'before' ? idx : idx + 1);
    }

    function nudge(page, direction) {
      if (!opts.onMove) return;
      const siblings = pagesOf()
        .filter((p) => p.parentId === page.parentId && p.spaceId === page.spaceId)
        .sort((a, b) => a.order - b.order);
      const idx = siblings.findIndex((p) => p.id === page.id);
      const target = idx + direction;
      if (target < 0 || target >= siblings.length) return;
      opts.onMove(page.id, page.parentId, target);
    }

    const INDICATOR = {
      before: 'border-t-2 border-t-brand-500',
      after: 'border-b-2 border-b-brand-500',
      inside: 'ring-2 ring-brand-500',
    };

    function clearIndicators() {
      container.querySelectorAll('[data-tree-row]').forEach((el) => {
        el.classList.remove('border-t-2', 'border-t-brand-500', 'border-b-2', 'border-b-brand-500', 'ring-2', 'ring-brand-500');
      });
    }

    function clearDrag() {
      dragId = null;
      over = null;
      clearIndicators();
      container.querySelectorAll('[data-tree-row]').forEach((el) => el.classList.remove('opacity-40'));
    }

    function renderRow(page, depth) {
      const kids = Query.childrenOf(pagesOf(), page.id);
      const isOpen = UIState.isExpanded(page.id);
      const selected = opts.selectedId === page.id;

      const label =
        `<span class="flex min-w-0 flex-1 items-center gap-2">` +
        icon(kids.length > 0 ? 'folder' : 'file-text', { size: 16, className: 'shrink-0 text-muted' }) +
        `<span class="truncate ${selected ? 'font-semibold text-brand-600 dark:text-brand-400' : ''}">${esc(
          page.title
        )}</span></span>`;

      const chevron =
        kids.length > 0
          ? `<button type="button" data-tree-toggle="${page.id}" aria-label="${
              isOpen ? t('tree.collapse') : t('tree.expand')
            }" class="flex h-5 w-5 shrink-0 items-center justify-center rounded text-muted hover:text-heading">${icon(
              'chevron-right',
              { size: 14, className: isOpen ? 'rotate-90 transition' : 'transition' }
            )}</button>`
          : `<span class="h-5 w-5 shrink-0"></span>`;

      const grip = opts.draggable
        ? `<span class="cursor-grab text-gray-300 opacity-0 transition group-hover:opacity-100 dark:text-gray-600" title="${t(
            'tree.dragHint'
          )}">${icon('dots-vertical', { size: 14 })}</span>`
        : '';

      const link = opts.linkTo
        ? `<a href="${opts.linkTo(page)}" data-tree-select="${page.id}" class="min-w-0 flex-1 text-body">${label}</a>`
        : `<button type="button" data-tree-select="${page.id}" class="min-w-0 flex-1 text-left text-body">${label}</button>`;

      const status = opts.showStatus
        ? `<span class="hidden shrink-0 items-center gap-1.5 sm:flex">${staleBadge(page)}${pagePill(page.status)}</span>`
        : '';

      const nudges = opts.draggable
        ? `<span class="flex shrink-0 items-center opacity-0 transition group-hover:opacity-100">` +
          `<button type="button" data-tree-nudge="${page.id}" data-dir="-1" aria-label="${t(
            'tree.moveUp'
          )}" class="flex h-6 w-6 items-center justify-center rounded text-muted hover:text-heading">${icon('arrow-up', {
            size: 13,
          })}</button>` +
          `<button type="button" data-tree-nudge="${page.id}" data-dir="1" aria-label="${t(
            'tree.moveDown'
          )}" class="flex h-6 w-6 items-center justify-center rounded text-muted hover:text-heading">${icon(
            'arrow-down',
            { size: 13 }
          )}</button></span>`
        : '';

      const row =
        `<div data-tree-row="${page.id}" ${opts.draggable ? 'draggable="true"' : ''} style="margin-left:${
          depth * 18
        }px" class="group flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition ${
          selected ? 'bg-brand-50 dark:bg-brand-500/10' : 'hover:bg-gray-50 dark:hover:bg-white/5'
        }">${chevron}${grip}${link}${status}${nudges}</div>`;

      const children =
        kids.length > 0 && isOpen
          ? `<ul class="mt-0.5 space-y-0.5">${kids.map((kid) => renderRow(kid, depth + 1)).join('')}</ul>`
          : '';

      return `<li>${row}${children}</li>`;
    }

    function render() {
      const tree = Query.buildTree(pagesOf(), opts.spaceId);
      if (tree.length === 0) {
        container.innerHTML = `<p class="px-2 py-6 text-sm text-muted">${
          opts.emptyLabel || t('common.noResults')
        }</p>`;
        return;
      }
      container.innerHTML =
        `<div><ul class="space-y-0.5">${tree.map((node) => renderRow(node.page, 0)).join('')}</ul>` +
        (opts.draggable ? `<p class="mt-4 px-2 text-xs text-muted">${t('tree.dragHint')}</p>` : '') +
        `</div>`;
    }

    const pageOfRow = (el) => pagesOf().find((p) => p.id === Number(el.getAttribute('data-tree-row')));

    container.addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-tree-toggle]');
      if (toggle && container.contains(toggle)) {
        e.preventDefault();
        UIState.toggleExpanded(Number(toggle.getAttribute('data-tree-toggle')));
        render();
        return;
      }
      const nudgeBtn = e.target.closest('[data-tree-nudge]');
      if (nudgeBtn && container.contains(nudgeBtn)) {
        e.preventDefault();
        const page = pagesOf().find((p) => p.id === Number(nudgeBtn.getAttribute('data-tree-nudge')));
        if (page) nudge(page, Number(nudgeBtn.getAttribute('data-dir')));
        return;
      }
      const select = e.target.closest('[data-tree-select]');
      if (select && container.contains(select) && opts.onSelect) {
        const page = pagesOf().find((p) => p.id === Number(select.getAttribute('data-tree-select')));
        if (page) opts.onSelect(page, e);
      }
    });

    if (opts.draggable) {
      container.addEventListener('dragstart', (e) => {
        const row = e.target.closest('[data-tree-row]');
        if (!row) return;
        dragId = Number(row.getAttribute('data-tree-row'));
        row.classList.add('opacity-40');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', String(dragId));
      });

      container.addEventListener('dragend', clearDrag);

      container.addEventListener('dragover', (e) => {
        const row = e.target.closest('[data-tree-row]');
        if (!row || dragId === null) return;
        const target = pageOfRow(row);
        if (!target) return;
        const mode = modeFor(row, e.clientY, target);
        if (!canDrop(target, mode)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        if (!over || over.id !== target.id || over.mode !== mode) {
          over = { id: target.id, mode };
          clearIndicators();
          row.classList.add(...INDICATOR[mode].split(' '));
        }
      });

      container.addEventListener('dragleave', (e) => {
        const row = e.target.closest('[data-tree-row]');
        if (!row) return;
        const target = pageOfRow(row);
        if (target && over && over.id === target.id) {
          over = null;
          clearIndicators();
        }
      });

      container.addEventListener('drop', (e) => {
        const row = e.target.closest('[data-tree-row]');
        if (!row || dragId === null) return;
        e.preventDefault();
        const target = pageOfRow(row);
        if (!target) return clearDrag();
        handleDrop(target, modeFor(row, e.clientY, target));
      });
    }

    render();

    return {
      render,
      setPages(pages) {
        opts.pages = pages;
        render();
      },
    };
  }

  // ============================================================
  // TableOfContents — sumário lateral com âncora e destaque ao rolar
  // ============================================================
  function mountToc(container, items, offset) {
    offset = offset || 120;
    if (!items || items.length === 0) {
      container.innerHTML = '';
      return { render() {} };
    }
    let active = items[0].id;

    function render() {
      container.innerHTML =
        `<nav aria-label="${t('pageDetail.toc')}" class="text-sm">` +
        `<p class="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">${icon('list', {
          size: 14,
        })}${t('pageDetail.toc')}</p>` +
        `<ul class="space-y-1 border-l border-themed">` +
        items
          .map(
            (item) =>
              `<li><button type="button" data-toc="${esc(
                item.id
              )}" class="-ml-px block w-full border-l-2 py-1.5 pl-3 text-left transition ${
                item.id === active
                  ? 'border-brand-500 font-medium text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-muted hover:border-gray-300 hover:text-body dark:hover:border-gray-700'
              }">${esc(item.text)}</button></li>`
          )
          .join('') +
        `</ul></nav>`;
    }

    function onScroll() {
      if (!container.isConnected) {
        window.removeEventListener('scroll', onScroll);
        window.removeEventListener('resize', onScroll);
        return;
      }
      let current = items[0].id;
      items.forEach((item) => {
        const el = document.getElementById(item.id);
        if (el && el.getBoundingClientRect().top <= offset) current = item.id;
      });
      if (current !== active) {
        active = current;
        render();
      }
    }

    container.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-toc]');
      if (!btn) return;
      const id = btn.getAttribute('data-toc');
      const el = document.getElementById(id);
      if (!el) return;
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.history.replaceState(null, '', '#' + id);
      active = id;
      render();
    });

    render();
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);

    return { render };
  }

  // ============================================================
  // BlockEditor — editor do corpo em blocos
  // ============================================================
  const BLOCK_TYPES = [
    { type: 'paragraph', icon: 'file-text' },
    { type: 'heading', icon: 'list' },
    { type: 'list', icon: 'list' },
    { type: 'quote', icon: 'message-circle' },
    { type: 'code', icon: 'copy' },
    { type: 'callout', icon: 'info' },
    { type: 'table', icon: 'grid' },
  ];
  const TONES = ['info', 'sucesso', 'aviso', 'perigo'];
  const TONE_CLASS = {
    info: 'border-blue-light-300 text-blue-light-500',
    sucesso: 'border-success-300 text-success-600',
    aviso: 'border-warning-300 text-warning-600',
    perigo: 'border-error-300 text-error-500',
  };

  /**
   * mountBlockEditor(container, opts) — opts:
   *   { getBlocks(), onChange(index, block), onAdd(block), onRemove(index),
   *     onMove(index, direction), afterChange() }
   * Digitar atualiza o modelo sem re-renderizar (o foco fica onde está);
   * trocar o tipo, mover, remover e mexer em lista/tabela re-renderizam.
   */
  function mountBlockEditor(container, opts) {
    const control =
      'focus-ring w-full rounded-lg border border-themed bg-transparent px-3 py-2 text-sm text-body placeholder:text-muted';

    const blocks = () => opts.getBlocks();

    function fieldFor(block, index) {
      if (block.type === 'list') {
        return (
          `<div class="space-y-2">` +
          (block.items || [])
            .map(
              (item, j) =>
                `<div class="flex gap-2"><input value="${esc(
                  item
                )}" data-block-item="${index}" data-item-index="${j}" class="${control}" placeholder="${t(
                  'editor.listItem'
                )}"/>` +
                `<button type="button" data-item-remove="${index}" data-item-index="${j}" class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500" aria-label="${t(
                  'common.remove'
                )}">${icon('x', { size: 15 })}</button></div>`
            )
            .join('') +
          `<button type="button" data-item-add="${index}" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body">${icon(
            'plus',
            { size: 13 }
          )}${t('editor.addListItem')}</button></div>`
        );
      }

      if (block.type === 'table') {
        const rows = block.rows || [];
        return (
          `<div class="space-y-3"><div class="overflow-x-auto"><table class="w-full text-sm"><tbody>` +
          rows
            .map(
              (row, j) =>
                `<tr>` +
                row
                  .map(
                    (cell, k) =>
                      `<td class="p-1"><input value="${esc(
                        cell
                      )}" data-block-cell="${index}" data-row="${j}" data-col="${k}" class="${control} ${
                        j === 0 ? 'font-semibold' : ''
                      }" placeholder="${j === 0 ? t('editor.tableHeader') : t('editor.tableCell')}"/></td>`
                  )
                  .join('') +
                `<td class="p-1"><button type="button" data-row-remove="${index}" data-row="${j}" class="flex h-9 w-9 items-center justify-center rounded-lg border border-themed text-muted transition hover:text-error-500" aria-label="${t(
                  'editor.removeRow'
                )}">${icon('minus', { size: 15 })}</button></td></tr>`
            )
            .join('') +
          `</tbody></table></div>` +
          `<div class="flex flex-wrap gap-2">` +
          `<button type="button" data-row-add="${index}" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body">${icon(
            'plus',
            { size: 13 }
          )}${t('editor.addRow')}</button>` +
          `<button type="button" data-col-add="${index}" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body">${icon(
            'plus',
            { size: 13 }
          )}${t('editor.addColumn')}</button>` +
          `<button type="button" data-col-remove="${index}" class="inline-flex h-8 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body">${icon(
            'minus',
            { size: 13 }
          )}${t('editor.removeColumn')}</button></div></div>`
        );
      }

      if (block.type === 'callout') {
        return (
          `<div class="space-y-3"><div class="flex flex-wrap gap-2">` +
          TONES.map(
            (tone) =>
              `<button type="button" data-tone="${tone}" data-block-index="${index}" class="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition ${
                (block.tone || 'info') === tone ? TONE_CLASS[tone] : 'border-themed text-muted hover:text-body'
              }">${t('callout.' + tone)}</button>`
          ).join('') +
          `</div>` +
          `<textarea data-block-field="${index}" data-field="text" rows="3" class="${control}" placeholder="${t(
            'editor.placeholders.callout'
          )}">${esc(block.text || '')}</textarea></div>`
        );
      }

      if (block.type === 'heading') {
        return `<input value="${esc(
          block.text || ''
        )}" data-block-field="${index}" data-field="text" class="${control} font-semibold" placeholder="${t(
          'editor.placeholders.heading'
        )}"/>`;
      }

      return (
        `<div class="space-y-2">` +
        (block.type === 'code'
          ? `<input value="${esc(
              block.lang || ''
            )}" data-block-field="${index}" data-field="lang" class="${control}" placeholder="${t(
              'editor.codeLang'
            )}"/>`
          : '') +
        `<textarea data-block-field="${index}" data-field="text" rows="${
          block.type === 'code' ? 6 : 4
        }" class="${control} ${block.type === 'code' ? 'font-mono' : ''}" placeholder="${t(
          'editor.placeholders.' + block.type
        )}">${esc(block.text || '')}</textarea></div>`
      );
    }

    function render() {
      const list = blocks();
      const rows = list
        .map((block, index) => {
          const typeSelect =
            `<select data-block-type="${index}" class="focus-ring h-8 rounded-lg border border-themed bg-transparent px-2 text-xs font-medium text-body">` +
            BLOCK_TYPES.map(
              (tp) =>
                `<option value="${tp.type}" ${tp.type === block.type ? 'selected' : ''}>${t(
                  'editor.blocks.' + tp.type
                )}</option>`
            ).join('') +
            `</select>`;

          const tools =
            `<div class="flex items-center gap-1">` +
            `<button type="button" data-block-move="${index}" data-dir="-1" ${
              index === 0 ? 'disabled' : ''
            } class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30" aria-label="${t(
              'editor.moveUp'
            )}">${icon('arrow-up', { size: 15 })}</button>` +
            `<button type="button" data-block-move="${index}" data-dir="1" ${
              index === list.length - 1 ? 'disabled' : ''
            } class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-heading disabled:opacity-30" aria-label="${t(
              'editor.moveDown'
            )}">${icon('arrow-down', { size: 15 })}</button>` +
            `<button type="button" data-block-remove="${index}" class="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition hover:text-error-500" aria-label="${t(
              'common.remove'
            )}">${icon('trash', { size: 15 })}</button></div>`;

          return (
            `<div class="rounded-xl border border-themed p-4">` +
            `<div class="mb-3 flex items-center justify-between gap-2">${typeSelect}${tools}</div>` +
            fieldFor(block, index) +
            `</div>`
          );
        })
        .join('');

      const adders = BLOCK_TYPES.map(
        (tp) =>
          `<button type="button" data-block-add="${tp.type}" class="inline-flex h-9 items-center gap-1.5 rounded-lg border border-themed px-3 text-xs font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
            tp.icon,
            { size: 14 }
          )}${t('editor.blocks.' + tp.type)}</button>`
      ).join('');

      container.innerHTML =
        `<div class="space-y-4">${rows}` +
        `<div class="flex flex-wrap gap-2 border-t border-themed pt-4"><span class="self-center text-xs uppercase tracking-wider text-muted">${t(
          'editor.addBlock'
        )}</span>${adders}</div></div>`;
    }

    function changed(rerender) {
      if (rerender) render();
      if (opts.afterChange) opts.afterChange();
    }

    // Digitação: atualiza o modelo sem re-renderizar (mantém o foco no campo).
    container.addEventListener('input', (e) => {
      const el = e.target;
      const list = blocks();

      const fieldIdx = el.getAttribute('data-block-field');
      if (fieldIdx !== null) {
        const i = Number(fieldIdx);
        const patch = {};
        patch[el.getAttribute('data-field')] = el.value;
        opts.onChange(i, { ...list[i], ...patch });
        changed(false);
        return;
      }

      const itemIdx = el.getAttribute('data-block-item');
      if (itemIdx !== null) {
        const i = Number(itemIdx);
        const j = Number(el.getAttribute('data-item-index'));
        const items = (list[i].items || []).slice();
        items[j] = el.value;
        opts.onChange(i, { ...list[i], items });
        changed(false);
        return;
      }

      const cellIdx = el.getAttribute('data-block-cell');
      if (cellIdx !== null) {
        const i = Number(cellIdx);
        const r = Number(el.getAttribute('data-row'));
        const c = Number(el.getAttribute('data-col'));
        const rows = (list[i].rows || []).map((row, ri) =>
          ri === r ? row.map((cell, ci) => (ci === c ? el.value : cell)) : row
        );
        opts.onChange(i, { ...list[i], rows });
        changed(false);
      }
    });

    // Trocar o tipo do bloco limpa o conteúdo dele.
    container.addEventListener('change', (e) => {
      const sel = e.target.closest('[data-block-type]');
      if (!sel) return;
      opts.onChange(Number(sel.getAttribute('data-block-type')), WKEditor.emptyBlock(sel.value));
      changed(true);
    });

    container.addEventListener('click', (e) => {
      const list = blocks();

      const move = e.target.closest('[data-block-move]');
      if (move) {
        opts.onMove(Number(move.getAttribute('data-block-move')), Number(move.getAttribute('data-dir')));
        return changed(true);
      }
      const remove = e.target.closest('[data-block-remove]');
      if (remove) {
        opts.onRemove(Number(remove.getAttribute('data-block-remove')));
        return changed(true);
      }
      const add = e.target.closest('[data-block-add]');
      if (add) {
        opts.onAdd(WKEditor.emptyBlock(add.getAttribute('data-block-add')));
        return changed(true);
      }
      const itemAdd = e.target.closest('[data-item-add]');
      if (itemAdd) {
        const i = Number(itemAdd.getAttribute('data-item-add'));
        opts.onChange(i, { ...list[i], items: (list[i].items || []).concat(['']) });
        return changed(true);
      }
      const itemRemove = e.target.closest('[data-item-remove]');
      if (itemRemove) {
        const i = Number(itemRemove.getAttribute('data-item-remove'));
        const j = Number(itemRemove.getAttribute('data-item-index'));
        opts.onChange(i, { ...list[i], items: (list[i].items || []).filter((_, k) => k !== j) });
        return changed(true);
      }
      const rowAdd = e.target.closest('[data-row-add]');
      if (rowAdd) {
        const i = Number(rowAdd.getAttribute('data-row-add'));
        const rows = list[i].rows || [[]];
        const cols = (rows[0] && rows[0].length) || 2;
        opts.onChange(i, { ...list[i], rows: rows.concat([new Array(cols).fill('')]) });
        return changed(true);
      }
      const rowRemove = e.target.closest('[data-row-remove]');
      if (rowRemove) {
        const i = Number(rowRemove.getAttribute('data-row-remove'));
        const r = Number(rowRemove.getAttribute('data-row'));
        const rows = (list[i].rows || []).filter((_, k) => k !== r);
        opts.onChange(i, { ...list[i], rows: rows.length ? rows : [['', '']] });
        return changed(true);
      }
      const colAdd = e.target.closest('[data-col-add]');
      if (colAdd) {
        const i = Number(colAdd.getAttribute('data-col-add'));
        opts.onChange(i, { ...list[i], rows: (list[i].rows || [[]]).map((r) => r.concat([''])) });
        return changed(true);
      }
      const colRemove = e.target.closest('[data-col-remove]');
      if (colRemove) {
        const i = Number(colRemove.getAttribute('data-col-remove'));
        const rows = list[i].rows || [[]];
        const col = ((rows[0] && rows[0].length) || 1) - 1;
        opts.onChange(i, { ...list[i], rows: rows.map((r) => (r.length > 1 ? r.filter((_, j) => j !== col) : r)) });
        return changed(true);
      }
      const tone = e.target.closest('[data-tone]');
      if (tone) {
        const i = Number(tone.getAttribute('data-block-index'));
        opts.onChange(i, { ...list[i], tone: tone.getAttribute('data-tone') });
        return changed(true);
      }
    });

    render();
    return { render };
  }

  // ============================================================
  // VersionHistory — comparação bloco a bloco e restauração
  // ============================================================
  const KIND_COLOR = { igual: 'gray', alterado: 'warning', removido: 'error', novo: 'success' };
  const KIND_BORDER = {
    igual: 'border-themed',
    alterado: 'border-warning-300 dark:border-warning-500/40',
    removido: 'border-error-300 dark:border-error-500/40',
    novo: 'border-success-300 dark:border-success-500/40',
  };

  /**
   * mountVersionHistory(container, opts) — opts:
   *   { revisions, current, members, onRestore(revisionId) }
   * O lado direito compara a versão escolhida com o corpo atual da página.
   */
  function mountVersionHistory(container, opts) {
    const ordered = opts.revisions.slice().sort((a, b) => b.at.localeCompare(a.at));
    let selectedId = ordered.length ? ordered[0].id : null;

    function render() {
      if (ordered.length === 0) {
        container.innerHTML = emptyState({
          icon: 'clock',
          title: t('history.emptyTitle'),
          description: t('history.emptyDesc'),
        });
        return;
      }

      const selected = ordered.find((r) => r.id === selectedId) || null;
      const rows = selected ? Query.diffBlocks(selected.blocksBefore, opts.current) : [];
      const summary = Query.diffSummary(rows);

      const list = ordered
        .map((revision) => {
          const author = Query.memberById(opts.members, revision.authorId);
          const active = revision.id === selectedId;
          return (
            `<li><button type="button" data-revision="${revision.id}" class="w-full rounded-xl border p-3 text-left transition ${
              active
                ? 'border-brand-500 bg-brand-50 dark:bg-brand-500/10'
                : 'border-themed hover:bg-gray-50 dark:hover:bg-white/5'
            }">` +
            `<div class="flex items-center gap-2">` +
            avatar({ src: author && author.avatar, name: author && author.name, size: 'xs' }) +
            `<span class="truncate text-sm font-medium text-heading">${esc(author ? author.name : '—')}</span>` +
            `<span class="ml-auto shrink-0 text-xs text-muted">${fmtDateTime(revision.at)}</span></div>` +
            `<p class="mt-1.5 text-sm text-body">${esc(revision.summary)}</p></button></li>`
          );
        })
        .join('');

      const diff = rows
        .map((row) => {
          const block = row.after || row.before;
          const body =
            row.kind === 'alterado'
              ? `<div class="space-y-2 text-sm">` +
                `<p class="line-clamp-3 text-muted line-through decoration-error-400/60">${esc(
                  Query.blockText(row.before)
                )}</p>` +
                `<p class="line-clamp-4 text-body">${esc(Query.blockText(row.after))}</p></div>`
              : `<p class="line-clamp-4 text-sm ${
                  row.kind === 'removido' ? 'text-muted line-through decoration-error-400/60' : 'text-body'
                }">${esc(Query.blockText(block))}</p>`;
          return (
            `<li class="rounded-xl border p-3 ${KIND_BORDER[row.kind]}">` +
            `<div class="mb-2 flex items-center gap-2">${badge(t('history.kind.' + row.kind), KIND_COLOR[row.kind], {
              dot: true,
            })}<span class="text-[11px] uppercase tracking-wider text-muted">${t(
              'editor.blocks.' + ((block && block.type) || 'paragraph')
            )}</span></div>${body}</li>`
          );
        })
        .join('');

      container.innerHTML =
        `<div class="grid gap-6 lg:grid-cols-5">` +
        `<div class="lg:col-span-2"><p class="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">${t(
          'history.versions'
        )}</p><ul class="space-y-2">${list}</ul></div>` +
        `<div class="lg:col-span-3">` +
        (selected
          ? `<div class="mb-4 flex flex-wrap items-center justify-between gap-3">` +
            `<div class="flex flex-wrap items-center gap-2"><span class="text-xs font-semibold uppercase tracking-wider text-muted">${t(
              'history.compare'
            )}</span>` +
            badge(t('history.kind.igual') + ': ' + summary.igual, 'gray') +
            badge(t('history.kind.alterado') + ': ' + summary.alterado, 'warning') +
            badge(t('history.kind.removido') + ': ' + summary.removido, 'error') +
            badge(t('history.kind.novo') + ': ' + summary.novo, 'success') +
            `</div>` +
            `<button type="button" data-restore="${selected.id}" class="inline-flex h-9 items-center gap-2 rounded-lg border border-themed px-3 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
              'refresh-cw',
              { size: 15 }
            )}${t('history.restore')}</button></div>` +
            `<p class="mb-3 text-xs text-muted">${t('history.compareHint')}</p>` +
            `<ul class="space-y-2">${diff}</ul>`
          : '') +
        `</div></div>`;
    }

    container.addEventListener('click', (e) => {
      const pick = e.target.closest('[data-revision]');
      if (pick) {
        selectedId = Number(pick.getAttribute('data-revision'));
        render();
        return;
      }
      const restore = e.target.closest('[data-restore]');
      if (restore && opts.onRestore) opts.onRestore(Number(restore.getAttribute('data-restore')));
    });

    render();
    return { render };
  }

  // ============================================================
  // Chrome: navbar / rodapé públicos
  // ============================================================
  function renderPublicNavbar() {
    const dark = UIState.get().darkMode;
    const isAuth = Auth.isAuthenticated();
    const here = window.location.pathname.split('/').pop() || 'index.html';

    const linkCls = (active) =>
      `rounded-lg px-3 py-2 text-sm font-medium transition ${
        active ? 'text-brand-600 dark:text-brand-400' : 'text-body hover:text-heading'
      }`;

    const LINKS = [
      { href: 'index.html', label: t('nav.home') },
      { href: 'busca.html', label: t('nav.search') },
      { href: 'contato.html', label: t('nav.contact') },
    ];

    const links = LINKS.map((l) => `<a href="${l.href}" class="${linkCls(here === l.href)}">${l.label}</a>`).join('');
    const mobileLinks = LINKS.map(
      (l) =>
        `<a href="${l.href}" class="rounded-lg px-3 py-2.5 text-sm font-medium text-body hover:bg-gray-50 dark:hover:bg-gray-800">${l.label}</a>`
    ).join('');

    const account = isAuth
      ? `<a href="app.html" class="hidden h-10 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${t(
          'nav.dashboard'
        )}</a>`
      : `<a href="login.html" class="hidden h-10 items-center rounded-lg border border-themed px-4 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 sm:flex">${t(
          'nav.login'
        )}</a>` +
        `<a href="contato.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${icon(
          'mail',
          { size: 16 }
        )}${t('nav.requestArticle')}</a>`;

    return (
      `<div class="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">` +
      `<a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white shadow-theme-md">${icon(
        'layers',
        { size: 18 }
      )}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<nav class="ml-6 hidden items-center gap-1 lg:flex">${links}</nav>` +
      `<div class="ml-auto flex items-center gap-1 sm:gap-2">` +
      `<a href="busca.html" aria-label="${t(
        'nav.search'
      )}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800 lg:hidden">${icon(
        'search',
        { size: 18 }
      )}</a>` +
      `<button type="button" data-action="toggle-dark" aria-label="${t(
        'common.theme'
      )}" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        dark ? 'sun' : 'moon',
        { size: 18 }
      )}</button>` +
      langDropdown('tx-lang') +
      account +
      `<button type="button" data-action="toggle-mobile-menu" class="flex h-10 w-10 items-center justify-center rounded-lg text-body lg:hidden" aria-label="Menu">${icon(
        'menu',
        { size: 22 }
      )}</button>` +
      `</div></div>` +
      `<div id="tx-mobile-menu" class="surface-card border-t border-themed lg:hidden hidden"><nav class="flex flex-col gap-1 px-4 py-4 sm:px-6">` +
      mobileLinks +
      `<div class="mt-2 flex flex-col gap-2 border-t border-themed pt-3">` +
      (isAuth
        ? `<a href="app.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t(
            'nav.dashboard'
          )}</a>`
        : `<a href="login.html" class="flex h-11 items-center justify-center rounded-lg border border-themed text-sm font-medium text-body">${t(
            'nav.login'
          )}</a>` +
          `<a href="contato.html" class="flex h-11 items-center justify-center rounded-lg bg-brand-500 text-sm font-medium text-white">${t(
            'nav.requestArticle'
          )}</a>`) +
      `</div></nav></div>`
    );
  }

  function renderPublicFooter() {
    const year = new Date().getFullYear();
    const publicSpaces = WK.get().spaces.filter((s) => s.visibility === 'publico');
    const links =
      `<a href="index.html" class="text-muted transition hover:text-brand-600">${t('nav.home')}</a>` +
      publicSpaces
        .map(
          (space) =>
            `<a href="espaco.html?slug=${encodeURIComponent(
              space.slug
            )}" class="text-muted transition hover:text-brand-600">${esc(space.name)}</a>`
        )
        .join('') +
      `<a href="busca.html" class="text-muted transition hover:text-brand-600">${t('nav.search')}</a>` +
      `<a href="contato.html" class="text-muted transition hover:text-brand-600">${t('nav.contact')}</a>`;

    const social = ['github', 'slack', 'globe']
      .map(
        (ic) =>
          `<a href="#" aria-label="${ic}" class="flex h-9 w-9 items-center justify-center rounded-full border border-themed text-muted transition hover:text-brand-500">${icon(
            ic,
            { size: 16 }
          )}</a>`
      )
      .join('');

    return (
      `<div class="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">` +
      `<div class="flex flex-col items-start justify-between gap-8 lg:flex-row">` +
      `<div class="max-w-sm"><a href="index.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500 text-white">${icon(
        'layers',
        { size: 18 }
      )}</span><span class="text-lg font-bold text-heading">${t('brand')}</span></a>` +
      `<p class="mt-4 text-sm text-muted">${t('landing.footer.tagline')}</p></div>` +
      `<div class="flex flex-wrap gap-x-10 gap-y-2 text-sm">${links}</div></div>` +
      `<div class="mt-10 flex flex-col items-center justify-between gap-4 border-t border-themed pt-6 sm:flex-row">` +
      `<p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p>` +
      `<div class="flex items-center gap-3">${social}</div></div></div>`
    );
  }

  // ============================================================
  // Chrome: sidebar / topbar / rodapé da área editorial
  // ============================================================
  const APP_SECTIONS = [
    {
      titleKey: 'appNav.contentSection',
      items: [
        { href: 'app.html', labelKey: 'appNav.dashboard', icon: 'dashboard' },
        { href: 'app-paginas.html', labelKey: 'appNav.pages', icon: 'file-text' },
        { href: 'app-espacos.html', labelKey: 'appNav.spaces', icon: 'folder' },
      ],
    },
    {
      titleKey: 'appNav.curationSection',
      items: [
        { href: 'app-comentarios.html', labelKey: 'appNav.comments', icon: 'message-circle' },
        { href: 'app-revisoes.html', labelKey: 'appNav.reviews', icon: 'clock' },
      ],
    },
    {
      titleKey: 'appNav.settingsSection',
      items: [{ href: 'app-configuracoes.html', labelKey: 'appNav.settings', icon: 'settings' }],
    },
  ];

  function renderSidebar() {
    const collapsed = UIState.get().sidebarCollapsed;
    let here = window.location.pathname.split('/').pop() || 'app.html';
    if (here === 'app-pagina.html') here = 'app-paginas.html';
    const pending = Query.reviewQueue(WK.get().pages).length;

    const navCls = (active) =>
      `group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        collapsed ? 'justify-center' : ''
      } ${active ? 'is-sidebar-active' : 'is-sidebar-inactive'}`;

    const sections = APP_SECTIONS.map(
      (section) =>
        `<nav>${
          collapsed
            ? ''
            : `<h3 class="mb-2 px-2 text-[11px] font-semibold uppercase tracking-wider">${t(section.titleKey)}</h3>`
        }<ul class="flex flex-col gap-1">${section.items
          .map((item) => {
            const active = item.href === here;
            const count =
              !collapsed && item.href === 'app-revisoes.html' && pending > 0
                ? `<span class="rounded-full bg-error-500 px-2 py-0.5 text-[11px] font-semibold text-white">${pending}</span>`
                : '';
            return `<li><a href="${item.href}" class="${navCls(active)}" ${
              collapsed ? `title="${t(item.labelKey)}"` : ''
            }>${icon(item.icon, { size: 20 })}${
              collapsed ? '' : `<span class="flex-1">${t(item.labelKey)}</span>${count}`
            }</a></li>`;
          })
          .join('')}</ul></nav>`
    ).join('');

    return (
      `<div class="flex items-center pt-7 pb-6 ${collapsed ? 'justify-center' : 'justify-between'}">` +
      `<a href="app.html" class="flex items-center gap-2.5"><span class="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-white shadow-theme-sm">${icon(
        'layers',
        { size: 18 }
      )}</span>${collapsed ? '' : `<span data-brand-text class="text-lg font-semibold">${t('brand')}</span>`}</a>` +
      (collapsed
        ? ''
        : `<button type="button" data-action="toggle-sidebar" class="is-sidebar-inactive hidden h-8 w-8 items-center justify-center rounded-lg border border-themed lg:flex" title="${t(
            'appNav.collapse'
          )}">${icon('chevron-right', { size: 14, className: 'rotate-180' })}</button>`) +
      `</div>` +
      `<div class="flex flex-col gap-5 overflow-y-auto no-scrollbar pb-4">${sections}</div>` +
      `<div class="mt-auto space-y-3 border-t border-themed py-4">` +
      (collapsed
        ? ''
        : `<div class="rounded-xl bg-brand-50 p-4 dark:bg-brand-500/10"><p class="text-xs font-medium text-muted">${t(
            'appNav.proTitle'
          )}</p><p class="mt-0.5 text-sm font-semibold text-heading">${t('appNav.proDesc', {
            count: pending,
          })}</p>` +
          `<a href="app-revisoes.html" class="mt-3 flex h-9 w-full items-center justify-center rounded-lg bg-brand-500 text-xs font-medium text-white transition hover:bg-brand-600">${t(
            'appNav.openReviews'
          )}</a></div>`) +
      `<button type="button" data-action="logout" class="${navCls(false)} w-full" ${
        collapsed ? `title="${t('appNav.logout')}"` : ''
      }>${icon('logout', { size: 20 })}${collapsed ? '' : `<span>${t('appNav.logout')}</span>`}</button>` +
      `</div>`
    );
  }

  const NOTIFICATIONS = [
    { id: 1, key: 'newComment', name: 'Ambiente de desenvolvimento', time: 'Há 12 min', read: false },
    { id: 2, key: 'stalePage', name: 'Férias e folgas', time: 'Há 2 horas', read: false },
    { id: 3, key: 'pagePublished', name: 'Blocos disponíveis', time: 'Ontem', read: true },
  ];

  function renderTopbar() {
    const dark = UIState.get().darkMode;
    const user = Auth.getUser();
    const notifs = NOTIFICATIONS.map(
      (n) =>
        `<li class="flex gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-800"><span class="mt-1 flex h-2 w-2 shrink-0 rounded-full ${
          n.read ? 'bg-gray-300' : 'bg-brand-500'
        }"></span><div class="flex-1"><p class="text-sm font-medium text-heading">${t('notifications.' + n.key, {
          name: n.name,
        })}</p><p class="text-xs text-muted">${n.time}</p></div></li>`
    ).join('');

    return (
      `<div class="flex flex-grow items-center justify-between gap-4 px-4 py-3 md:px-6 2xl:px-10">` +
      `<div class="flex items-center gap-3">` +
      `<button type="button" data-action="toggle-sidebar-responsive" class="flex h-10 w-10 items-center justify-center rounded-lg border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="Toggle sidebar">${icon(
        'menu',
        { size: 20 }
      )}</button>` +
      `<a href="app-pagina.html" class="hidden h-10 items-center gap-2 rounded-lg bg-brand-500 px-4 text-sm font-medium text-white transition hover:bg-brand-600 sm:flex">${icon(
        'plus',
        { size: 18 }
      )}${t('pagesAdmin.new')}</a>` +
      `</div>` +
      `<div class="flex items-center gap-2">` +
      `<a href="busca.html" class="hidden h-10 items-center gap-2 rounded-lg border border-themed px-4 text-sm text-muted transition hover:bg-gray-50 md:flex dark:hover:bg-gray-800">${icon(
        'search',
        { size: 16 }
      )}${t('common.search')}</a>` +
      langDropdown('tx-app-lang') +
      `<button type="button" data-action="toggle-dark" class="flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t(
        'common.theme'
      )}">${icon(dark ? 'sun' : 'moon', { size: 18 })}</button>` +
      `<div class="relative" id="tx-notif"><button type="button" data-action="toggle-menu" data-menu="#tx-notif-menu" class="relative flex h-10 w-10 items-center justify-center rounded-full border border-themed text-muted hover:bg-gray-50 dark:hover:bg-gray-800" aria-label="${t(
        'appNav.notifications'
      )}">${icon('bell', {
        size: 18,
      })}<span class="absolute top-1.5 right-1.5 flex h-2 w-2"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-error-400 opacity-75"></span><span class="relative inline-flex h-2 w-2 rounded-full bg-error-500"></span></span></button>` +
      `<div id="tx-notif-menu" class="surface-card absolute right-0 mt-3 w-80 rounded-xl border shadow-theme-lg hidden z-50"><div class="flex items-center justify-between border-b border-themed px-4 py-3"><p class="text-sm font-semibold text-heading">${t(
        'appNav.notifications'
      )}</p></div><ul class="max-h-72 divide-y divide-[color:var(--tx-border)] overflow-y-auto">${notifs}</ul></div></div>` +
      `<div class="relative" id="tx-profile"><button type="button" data-action="toggle-menu" data-menu="#tx-profile-menu" class="ml-1 flex items-center gap-3"><span class="hidden text-right lg:block"><span class="block text-sm font-medium text-heading">${esc(
        (user && user.name) || 'Convidado'
      )}</span><span class="block text-xs text-muted">${esc((user && user.role) || '—')}</span></span>${avatar(
        (user && user.name) || '?',
        'md'
      )}${icon('chevron-down', { size: 16, className: 'text-muted' })}</button>` +
      `<div id="tx-profile-menu" class="surface-card absolute right-0 mt-3 w-56 rounded-xl border shadow-theme-lg hidden z-50"><div class="border-b border-themed px-4 py-3"><p class="text-sm font-medium text-heading">${esc(
        (user && user.name) || 'Convidado'
      )}</p><p class="text-xs text-muted">${esc((user && user.email) || '')}</p></div>` +
      `<ul class="py-1"><li><a href="app-configuracoes.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        'settings',
        { size: 16 }
      )} ${t('appNav.settings')}</a></li>` +
      `<li><a href="index.html" class="flex items-center gap-2 px-4 py-2 text-sm text-body hover:bg-gray-50 dark:hover:bg-gray-800">${icon(
        'globe',
        { size: 16 }
      )} ${t('appNav.viewSite')}</a></li></ul>` +
      `<div class="border-t border-themed py-1"><button type="button" data-action="logout" class="flex w-full items-center gap-2 px-4 py-2 text-sm text-error-600 hover:bg-error-50 dark:hover:bg-error-500/10">${icon(
        'logout',
        { size: 16 }
      )} ${t('appNav.logout')}</button></div></div></div>` +
      `</div></div>`
    );
  }

  function renderAppFooter() {
    const year = new Date().getFullYear();
    return (
      `<div class="flex flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">` +
      `<p class="text-xs text-muted">© ${year} ${t('brand')}. ${t('landing.footer.rights')}</p>` +
      `<div class="flex items-center gap-4 text-xs text-muted"><a href="#" class="hover:text-brand-500">${t(
        'landing.footer.docs'
      )}</a><a href="#" class="hover:text-brand-500">${t(
        'landing.footer.help'
      )}</a><a href="#" class="hover:text-brand-500">${t('landing.footer.privacy')}</a></div></div>`
    );
  }

  // ============================================================
  // Banner de cookies + toasts
  // ============================================================
  function renderCookieBanner() {
    const ui = UIState.get();
    if (!ui.showCookieBanner) return '';
    return (
      `<div class="fixed inset-x-0 bottom-0 z-[60] p-4"><div class="surface-card mx-auto flex max-w-3xl flex-col gap-4 rounded-2xl border p-5 shadow-theme-xl sm:flex-row sm:items-center">` +
      `<span class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/15">${icon(
        'cookie',
        { size: 22 }
      )}</span>` +
      `<div class="flex-1"><p class="text-sm font-semibold text-heading">${t('cookie.title')}</p>` +
      `<p class="mt-0.5 text-xs text-muted">${t(
        'cookie.desc'
      )} <a href="#" class="font-medium text-brand-500 hover:text-brand-600">${t('cookie.policy')}</a></p></div>` +
      `<div class="flex shrink-0 items-center gap-2">` +
      `<button type="button" data-action="decline-cookies" class="focus-ring rounded-lg border border-themed px-4 py-2 text-sm font-medium text-body transition hover:bg-gray-50 dark:hover:bg-gray-800">${t(
        'cookie.decline'
      )}</button>` +
      `<button type="button" data-action="accept-cookies" class="focus-ring rounded-lg bg-brand-500 px-4 py-2 text-sm font-medium text-white transition hover:bg-brand-600">${t(
        'cookie.accept'
      )}</button>` +
      `</div></div></div>`
    );
  }
  function updateCookieBanner() {
    const el = document.getElementById('tx-cookie');
    if (el) el.innerHTML = renderCookieBanner();
  }

  const TOAST_STYLES = {
    success: { border: 'border-success-200 dark:border-success-500/30', icon: 'check', color: 'text-success-500' },
    error: { border: 'border-error-200 dark:border-error-500/30', icon: 'x', color: 'text-error-500' },
    warning: { border: 'border-warning-200 dark:border-warning-500/30', icon: 'bell', color: 'text-warning-500' },
    info: { border: 'border-blue-light-200 dark:border-blue-light-500/30', icon: 'bell', color: 'text-blue-light-500' },
  };
  function notify(message, type, duration) {
    type = type || 'info';
    duration = duration || 4000;
    const s = TOAST_STYLES[type] || TOAST_STYLES.info;
    const stack = document.getElementById('tx-toast-stack');
    if (!stack) {
      console.log('[notify]', message);
      return;
    }
    const el = document.createElement('div');
    el.className =
      'pointer-events-auto flex w-80 items-start gap-3 rounded-lg border bg-white p-4 shadow-theme-md dark:bg-gray-dark ' +
      s.border;
    el.innerHTML =
      '<span class="' + s.color + '">' + icon(s.icon, { size: 20 }) + '</span>' +
      '<div class="flex-1"><p class="text-sm font-medium text-heading">' + esc(message) + '</p></div>' +
      '<button type="button" class="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">' +
      icon('x', { size: 16 }) +
      '</button>';
    el.querySelector('button').addEventListener('click', () => el.remove());
    stack.appendChild(el);
    setTimeout(() => el.remove(), duration);
  }

  // ============================================================
  // Atualização do DOM
  // ============================================================
  function updateNavbar() {
    const el = document.getElementById('tx-navbar');
    if (el) el.innerHTML = renderPublicNavbar();
  }
  function updateFooter() {
    const el = document.getElementById('tx-footer');
    if (el) el.innerHTML = renderPublicFooter();
  }
  function updateSidebar() {
    const el = document.getElementById('tx-sidebar');
    if (!el) return;
    el.style.width = UIState.get().sidebarCollapsed ? '90px' : '280px';
    el.innerHTML = renderSidebar();
  }
  function updateTopbar() {
    const el = document.getElementById('tx-topbar');
    if (el) el.innerHTML = renderTopbar();
  }
  function updateAppFooter() {
    const el = document.getElementById('tx-app-footer');
    if (el) el.innerHTML = renderAppFooter();
  }
  function updateSidebarMobile() {
    const el = document.getElementById('tx-sidebar');
    const overlay = document.getElementById('tx-sidebar-overlay');
    if (!el) return;
    const open = UIState.get().sidebarMobileOpen;
    el.classList.toggle('translate-x-0', open);
    el.classList.toggle('-translate-x-full', !open);
    if (overlay) overlay.classList.toggle('hidden', !open);
  }

  // Navbar pública: fundo sólido só depois de rolar (espelha o React).
  function bindNavbarScroll() {
    const header = document.getElementById('tx-navbar');
    if (!header) return;
    const onScroll = () => {
      const scrolled = window.scrollY > 8;
      header.classList.toggle('surface-header', scrolled);
      header.classList.toggle('border-themed', scrolled);
      header.classList.toggle('backdrop-blur', scrolled);
      header.classList.toggle('border-transparent', !scrolled);
      header.classList.toggle('bg-transparent', !scrolled);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // ============================================================
  // Delegação de eventos
  // ============================================================
  function closeAllMenus(except) {
    document.querySelectorAll('[id$="-menu"]').forEach((m) => {
      if (m !== except) m.classList.add('hidden');
    });
  }

  function handleClick(e) {
    const trigger = e.target.closest('[data-action], [data-tab], [data-page], [data-modal-close]');

    if (
      !trigger ||
      ((trigger.getAttribute('data-action') || '').indexOf('toggle-menu') === -1 &&
        trigger.getAttribute('data-action') !== 'toggle-lang')
    ) {
      closeAllMenus();
    }
    if (!trigger) return;

    if (trigger.hasAttribute('data-tab')) {
      const wrap = trigger.closest('[data-tabs]');
      if (typeof global.onTabChange === 'function') global.onTabChange(Number(trigger.getAttribute('data-tab')), wrap);
      return;
    }
    if (trigger.hasAttribute('data-page')) {
      const page = Number(trigger.getAttribute('data-page'));
      if (typeof global.onPageChange === 'function') global.onPageChange(page);
      return;
    }
    if (trigger.hasAttribute('data-modal-close')) {
      closeModal(trigger.closest('[data-modal]'));
      return;
    }

    const action = trigger.getAttribute('data-action');
    switch (action) {
      case 'toggle-dark':
        UIState.toggleDarkMode();
        if (SHELL === 'public') {
          updateNavbar();
          bindNavbarScroll();
        } else if (SHELL === 'app') updateTopbar();
        if (typeof global.onThemeChange === 'function') setTimeout(global.onThemeChange, 50);
        break;
      case 'toggle-lang':
      case 'toggle-menu': {
        e.stopPropagation();
        const sel = trigger.getAttribute('data-menu');
        const menu = sel && document.querySelector(sel);
        closeAllMenus(menu);
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'set-lang':
        e.stopPropagation();
        closeAllMenus();
        if (global.I18n) global.I18n.setLang(trigger.getAttribute('data-lang'));
        break;
      case 'toggle-mobile-menu': {
        const menu = document.getElementById('tx-mobile-menu');
        if (menu) menu.classList.toggle('hidden');
        break;
      }
      case 'toggle-sidebar':
        UIState.toggleSidebar();
        updateSidebar();
        break;
      case 'toggle-sidebar-responsive':
        if (window.innerWidth < 1024) UIState.toggleSidebarMobile();
        else {
          UIState.toggleSidebar();
          updateSidebar();
        }
        break;
      case 'close-sidebar-mobile':
        UIState.toggleSidebarMobile(false);
        break;
      case 'logout':
        Auth.logout();
        window.location.href = 'login.html';
        break;
      case 'accept-cookies':
        UIState.acceptCookies();
        updateCookieBanner();
        break;
      case 'decline-cookies':
        UIState.declineCookies();
        updateCookieBanner();
        break;
      case 'open-cookie-banner':
        UIState.openCookieBanner();
        updateCookieBanner();
        break;
    }
  }

  function handleSubmit(e) {
    const navSearch = e.target.closest('[data-nav-search]');
    if (navSearch) {
      e.preventDefault();
      const term = (navSearch.q.value || '').trim();
      window.location.href = `busca.html?q=${encodeURIComponent(term)}`;
    }
  }

  // ============================================================
  // Init
  // ============================================================
  function buildPublicShell(inner) {
    return (
      `<div class="flex min-h-screen flex-col" style="background-color:var(--tx-body-bg)">` +
      `<header id="tx-navbar" class="sticky top-0 z-40 border-b transition-colors"></header>` +
      `<main id="tx-main" class="flex-1">${inner}</main>` +
      `<footer id="tx-footer" class="border-t border-themed surface-card"></footer>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildAppShell(inner) {
    return (
      `<div class="flex h-screen overflow-hidden" style="background-color:var(--tx-body-bg)">` +
      `<aside id="tx-sidebar" class="surface-sidebar fixed left-0 top-0 z-50 flex h-screen flex-col overflow-y-hidden border-r px-4 transition-transform duration-300 -translate-x-full lg:static lg:translate-x-0" style="width:280px"></aside>` +
      `<div id="tx-sidebar-overlay" class="fixed inset-0 z-40 bg-gray-900/50 lg:hidden hidden" data-action="close-sidebar-mobile"></div>` +
      `<div class="relative flex flex-1 flex-col overflow-x-hidden overflow-y-auto">` +
      `<header id="tx-topbar" class="surface-header sticky top-0 z-30 flex w-full border-b"></header>` +
      `<main class="flex-1"><div class="mx-auto max-w-screen-2xl p-4 md:p-6 2xl:p-10">${inner}</div></main>` +
      `<footer id="tx-app-footer" class="surface-header border-t px-4 py-4 md:px-6 2xl:px-10"></footer>` +
      `</div>` +
      `<div id="tx-cookie"></div>` +
      `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>` +
      `</div>`
    );
  }

  function buildBlankShell(inner) {
    return (
      inner + `<div id="tx-toast-stack" class="pointer-events-none fixed top-4 right-4 z-[100] flex flex-col gap-2"></div>`
    );
  }

  function init() {
    const app = document.getElementById('app');
    if (!app) return;

    if (SHELL === 'app' || document.body.getAttribute('data-guard') === 'true') {
      if (!Auth.requireAuth()) return;
    }

    const inner = app.innerHTML;
    if (SHELL === 'app') app.outerHTML = buildAppShell(inner);
    else if (SHELL === 'blank') app.outerHTML = buildBlankShell(inner);
    else app.outerHTML = buildPublicShell(inner);

    global.UIToast = notify;
    global.notify = notify;

    const renderChrome = () => {
      if (SHELL === 'public') {
        updateNavbar();
        bindNavbarScroll();
        updateFooter();
        updateCookieBanner();
      } else if (SHELL === 'app') {
        updateSidebar();
        updateTopbar();
        updateAppFooter();
        updateSidebarMobile();
        updateCookieBanner();
      }
    };
    renderChrome();

    document.addEventListener('i18n:changed', () => {
      renderChrome();
      if (typeof global.renderPage === 'function') global.renderPage();
    });

    UIState.subscribe(() => {
      if (SHELL === 'app') updateSidebarMobile();
    });

    // O contador da fila de revisões na sidebar acompanha o store.
    if (SHELL === 'app' && global.WK) {
      global.WK.subscribe(() => updateSidebar());
    }

    document.addEventListener('click', handleClick);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllMenus();
        document.querySelectorAll('[data-modal]:not(.hidden)').forEach((m) => m.classList.add('hidden'));
        if (UIState.get().sidebarMobileOpen) UIState.toggleSidebarMobile(false);
      }
    });

    // O banner de cookies aparece na primeira visita (sem escolha registrada).
    if (SHELL !== 'blank' && !UIState.get().cookiesAccepted) {
      setTimeout(() => {
        UIState.openCookieBanner();
        updateCookieBanner();
      }, 800);
    }

    if (global.I18n) global.I18n.whenReady(() => typeof global.renderPage === 'function' && global.renderPage());
    else if (typeof global.renderPage === 'function') global.renderPage();
  }

  // Helpers expostos para as páginas.
  global.UI = {
    t,
    tArr,
    lang,
    esc,
    fmt,
    fmtCompact,
    fmtNumber,
    fmtDate,
    fmtDateTime,
    fmtTime,
    icon,
    notify,
    avatar,
    initials,
    badge,
    pagePill,
    visibilityPill,
    staleBadge,
    kpiCard,
    emptyState,
    breadcrumb,
    pageHeader,
    switchToggle,
    filterBar,
    filterSelect,
    tabs,
    modal,
    openModal,
    closeModal,
    authShell,
    pageBody,
    spaceCard,
    pageCard,
    searchHitRow,
    helpfulVote,
    commentThread,
    mountPageTree,
    mountToc,
    mountBlockEditor,
    mountVersionHistory,
  };
  global.Layout = { init, updateNavbar, updateFooter, updateSidebar, updateTopbar, updateCookieBanner };

  if (document.getElementById('app')) init();
  else document.addEventListener('DOMContentLoaded', init);
})(window);
