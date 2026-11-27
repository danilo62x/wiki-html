/* ===== Store do wiki — porta o useWikiStore e o useEditorStore do React =====
   WK        -> espaços, páginas, revisões, comentários e membros. Chave "wk-data".
                CRUD completo, mover/reordenar página na árvore, marcar comentário
                como resolvido e restaurar uma revisão.
   WKEditor  -> rascunho do editor de páginas. Chave "wk-editor".
   Os dois expõem subscribe(cb) para as páginas re-renderizarem a cada mutação. */
(function (global) {
  const STORAGE_KEY = 'wk-data';
  const EDITOR_KEY = 'wk-editor';

  const nextId = (rows) => (rows.length ? Math.max(...rows.map((r) => r.id)) + 1 : 1);
  const byOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title);

  /** Recalcula o total de páginas de cada espaço. */
  function withCounts(spaces, pages) {
    return spaces.map((s) => ({ ...s, pageCount: pages.filter((p) => p.spaceId === s.id).length }));
  }

  function seed() {
    return {
      spaces: Data.SPACES.map((s) => ({ ...s })),
      pages: Data.PAGES.map((p) => ({ ...p, blocks: p.blocks.map((b) => ({ ...b })), tags: [...p.tags] })),
      revisions: Data.REVISIONS.map((r) => ({ ...r, blocksBefore: r.blocksBefore.map((b) => ({ ...b })) })),
      comments: Data.COMMENTS.map((c) => ({ ...c })),
      members: Data.MEMBERS.map((m) => ({ ...m })),
    };
  }

  let state = seed();
  const listeners = new Set();

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        state = {
          spaces: p.spaces || state.spaces,
          pages: p.pages || state.pages,
          revisions: p.revisions || state.revisions,
          comments: p.comments || state.comments,
          members: p.members || state.members,
        };
      }
    } catch (_) {}
  }

  function persist() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) {}
  }

  function emit() {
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

  // ---- Espaços ------------------------------------------------------------

  function addSpace(data) {
    const space = { ...data, id: nextId(state.spaces), pageCount: 0 };
    state.spaces = [...state.spaces, space];
    emit();
    return space;
  }

  function updateSpace(id, patch) {
    state.spaces = state.spaces.map((s) => (s.id === id ? { ...s, ...patch } : s));
    emit();
  }

  function removeSpace(id) {
    const removedIds = state.pages.filter((p) => p.spaceId === id).map((p) => p.id);
    const pages = state.pages.filter((p) => p.spaceId !== id);
    state.pages = pages;
    state.spaces = withCounts(state.spaces.filter((s) => s.id !== id), pages);
    state.revisions = state.revisions.filter((r) => removedIds.indexOf(r.pageId) === -1);
    state.comments = state.comments.filter((c) => removedIds.indexOf(c.pageId) === -1);
    emit();
  }

  // ---- Páginas ------------------------------------------------------------

  function addPage(data) {
    const siblings = state.pages.filter((p) => p.spaceId === data.spaceId && p.parentId === data.parentId);
    const now = new Date().toISOString();
    const page = {
      ...data,
      id: nextId(state.pages),
      order: siblings.length,
      updatedAt: now,
      publishedAt: now,
      views: 0,
      helpful: 0,
      notHelpful: 0,
    };
    const pages = [...state.pages, page];
    state.pages = pages;
    state.spaces = withCounts(state.spaces, pages);
    emit();
    return page;
  }

  function updatePage(id, patch, summary) {
    const current = state.pages.find((p) => p.id === id);
    if (!current) return;

    // Toda alteração de corpo guarda a versão anterior no histórico.
    const bodyChanged =
      patch.blocks !== undefined && JSON.stringify(patch.blocks) !== JSON.stringify(current.blocks);
    if (bodyChanged) {
      state.revisions = [
        ...state.revisions,
        {
          id: nextId(state.revisions),
          pageId: id,
          authorId: current.authorId,
          at: new Date().toISOString(),
          summary: summary || 'Edição do corpo da página',
          blocksBefore: current.blocks.map((b) => ({ ...b })),
        },
      ];
    }

    // Trocar de espaço devolve a página ao primeiro nível.
    const movedSpace = patch.spaceId !== undefined && patch.spaceId !== current.spaceId;
    const next = {
      ...current,
      ...patch,
      parentId: movedSpace ? (patch.parentId ?? null) : (patch.parentId ?? current.parentId),
      updatedAt: new Date().toISOString(),
    };
    const pages = state.pages.map((p) => (p.id === id ? next : p));
    state.pages = pages;
    state.spaces = withCounts(state.spaces, pages);
    emit();
  }

  function removePage(id) {
    // Os filhos sobem um nível em vez de sumirem junto.
    const pages = state.pages
      .filter((p) => p.id !== id)
      .map((p) => (p.parentId === id ? { ...p, parentId: null } : p));
    state.pages = pages;
    state.spaces = withCounts(state.spaces, pages);
    state.revisions = state.revisions.filter((r) => r.pageId !== id);
    state.comments = state.comments.filter((c) => c.pageId !== id);
    emit();
  }

  /** Move na árvore: novo pai (null = primeiro nível) e nova posição entre irmãos. */
  function movePage(id, parentId, index) {
    const pages = state.pages;
    const page = pages.find((p) => p.id === id);
    if (!page) return;
    // Limite de dois níveis: página com filhos continua no primeiro nível.
    if (parentId !== null && pages.some((p) => p.parentId === id)) return;
    if (parentId === id) return;
    const parent = parentId !== null ? pages.find((p) => p.id === parentId) : undefined;
    if (parentId !== null && (!parent || parent.parentId !== null)) return;

    const siblings = pages
      .filter((p) => p.id !== id && p.spaceId === page.spaceId && p.parentId === parentId)
      .sort(byOrder);
    const at = Math.max(0, Math.min(index, siblings.length));
    const ordered = [...siblings.slice(0, at), { ...page, parentId }, ...siblings.slice(at)];
    const orders = new Map(ordered.map((p, i) => [p.id, i]));

    state.pages = pages.map((p) => {
      if (p.id === id) return { ...p, parentId, order: orders.get(id) ?? 0 };
      return orders.has(p.id) ? { ...p, order: orders.get(p.id) } : p;
    });
    emit();
  }

  function setStatus(id, status) {
    state.pages = state.pages.map((p) =>
      p.id === id ? { ...p, status, updatedAt: new Date().toISOString() } : p
    );
    emit();
  }

  function markReviewed(id) {
    const now = new Date().toISOString();
    state.pages = state.pages.map((p) =>
      p.id === id
        ? { ...p, lastReviewedAt: now, status: p.status === 'revisar' ? 'publicada' : p.status }
        : p
    );
    emit();
  }

  function vote(id, helpful) {
    state.pages = state.pages.map((p) =>
      p.id === id ? (helpful ? { ...p, helpful: p.helpful + 1 } : { ...p, notHelpful: p.notHelpful + 1 }) : p
    );
    emit();
  }

  // ---- Revisões -----------------------------------------------------------

  function restoreRevision(revisionId) {
    const revision = state.revisions.find((r) => r.id === revisionId);
    if (!revision) return;
    const page = state.pages.find((p) => p.id === revision.pageId);
    if (!page) return;

    // O corpo atual entra no histórico antes de ser substituído.
    const backup = {
      id: nextId(state.revisions),
      pageId: page.id,
      authorId: page.authorId,
      at: new Date().toISOString(),
      summary: 'Versão substituída por uma restauração',
      blocksBefore: page.blocks.map((b) => ({ ...b })),
    };
    state.revisions = [...state.revisions, backup];
    state.pages = state.pages.map((p) =>
      p.id === page.id
        ? { ...p, blocks: revision.blocksBefore.map((b) => ({ ...b })), updatedAt: new Date().toISOString() }
        : p
    );
    emit();
  }

  // ---- Comentários --------------------------------------------------------

  function addComment(data) {
    const comment = { ...data, id: nextId(state.comments), at: new Date().toISOString(), resolved: false };
    state.comments = [...state.comments, comment];
    emit();
    return comment;
  }

  function toggleResolved(id) {
    state.comments = state.comments.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c));
    emit();
  }

  function removeComment(id) {
    state.comments = state.comments.filter((c) => c.id !== id && c.parentId !== id);
    emit();
  }

  function reset() {
    state = seed();
    emit();
  }

  /**
   * Conteúdo visível na central de ajuda — porta o hook usePublicContent.
   * Espaços internos só aparecem para quem está autenticado e rascunhos nunca
   * aparecem no site público.
   */
  function publicContent() {
    const seesInternal = global.Auth ? global.Auth.isAuthenticated() : false;
    const spaces = seesInternal ? state.spaces : state.spaces.filter((s) => s.visibility === 'publico');
    const ids = spaces.map((s) => s.id);
    return {
      spaces,
      pages: state.pages.filter((p) => ids.indexOf(p.spaceId) !== -1 && p.status !== 'rascunho'),
      seesInternal,
    };
  }

  load();

  global.WK = {
    get,
    publicContent,
    subscribe,
    addSpace,
    updateSpace,
    removeSpace,
    addPage,
    updatePage,
    removePage,
    movePage,
    setStatus,
    markReviewed,
    vote,
    restoreRevision,
    addComment,
    toggleResolved,
    removeComment,
    reset,
  };

  // ==========================================================================
  // Editor — rascunho da página aberta. Porta o useEditorStore. Chave "wk-editor".
  // ==========================================================================

  const today = () => new Date().toISOString();

  const EMPTY = {
    id: null,
    title: '',
    slug: '',
    excerpt: '',
    blocks: [{ type: 'paragraph', text: '' }],
    spaceId: 1,
    parentId: null,
    tags: [],
    status: 'rascunho',
    authorId: 1,
    reviewEveryDays: 180,
    lastReviewedAt: today(),
    summary: '',
  };

  /** Bloco vazio do tipo pedido, já com os campos que aquele tipo usa. */
  function emptyBlock(type) {
    if (type === 'list') return { type, items: [''] };
    if (type === 'table') return { type, rows: [['Coluna', 'Coluna'], ['', '']] };
    if (type === 'callout') return { type, text: '', tone: 'info' };
    if (type === 'code') return { type, text: '', lang: 'bash' };
    return { type, text: '' };
  }

  let editorState = { draft: { ...EMPTY, blocks: [{ type: 'paragraph', text: '' }], tags: [] }, dirty: false };
  const editorListeners = new Set();

  function editorLoad() {
    try {
      const raw = localStorage.getItem(EDITOR_KEY);
      if (raw) {
        const p = JSON.parse(raw);
        if (p && p.draft) editorState = { draft: { ...EMPTY, ...p.draft }, dirty: !!p.dirty };
      }
    } catch (_) {}
  }

  function editorEmit() {
    try {
      localStorage.setItem(EDITOR_KEY, JSON.stringify(editorState));
    } catch (_) {}
    editorListeners.forEach((cb) => cb(editorState));
  }

  function editorGet() {
    return editorState.draft;
  }
  function editorDirty() {
    return editorState.dirty;
  }
  function editorSubscribe(cb) {
    editorListeners.add(cb);
    return () => editorListeners.delete(cb);
  }

  function loadFrom(page) {
    editorState = {
      draft: {
        id: page.id,
        title: page.title,
        slug: page.slug,
        excerpt: page.excerpt,
        blocks: page.blocks.map((b) => ({ ...b })),
        spaceId: page.spaceId,
        parentId: page.parentId,
        tags: [...page.tags],
        status: page.status,
        authorId: page.authorId,
        reviewEveryDays: page.reviewEveryDays,
        lastReviewedAt: page.lastReviewedAt,
        summary: '',
      },
      dirty: false,
    };
    editorEmit();
  }

  function startNew(spaceId) {
    editorState = {
      draft: {
        ...EMPTY,
        tags: [],
        spaceId: spaceId ?? EMPTY.spaceId,
        lastReviewedAt: today(),
        blocks: [{ type: 'paragraph', text: '' }],
      },
      dirty: false,
    };
    editorEmit();
  }

  function patchDraft(patch) {
    editorState = { draft: { ...editorState.draft, ...patch }, dirty: true };
    editorEmit();
  }

  function setBlock(index, block) {
    const blocks = editorState.draft.blocks.map((b, i) => (i === index ? block : b));
    editorState = { draft: { ...editorState.draft, blocks }, dirty: true };
    editorEmit();
  }

  function addBlock(block, at) {
    const blocks = [...editorState.draft.blocks];
    blocks.splice(at ?? blocks.length, 0, block);
    editorState = { draft: { ...editorState.draft, blocks }, dirty: true };
    editorEmit();
  }

  function removeBlock(index) {
    const blocks = editorState.draft.blocks.filter((_, i) => i !== index);
    editorState = {
      draft: { ...editorState.draft, blocks: blocks.length ? blocks : [{ type: 'paragraph', text: '' }] },
      dirty: true,
    };
    editorEmit();
  }

  function moveBlock(index, direction) {
    const blocks = [...editorState.draft.blocks];
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const tmp = blocks[index];
    blocks[index] = blocks[target];
    blocks[target] = tmp;
    editorState = { draft: { ...editorState.draft, blocks }, dirty: true };
    editorEmit();
  }

  function markClean() {
    editorState = { ...editorState, dirty: false };
    editorEmit();
  }

  function editorReset() {
    editorState = { draft: { ...EMPTY, tags: [], blocks: [{ type: 'paragraph', text: '' }] }, dirty: false };
    editorEmit();
  }

  editorLoad();

  global.WKEditor = {
    emptyBlock,
    get: editorGet,
    isDirty: editorDirty,
    subscribe: editorSubscribe,
    loadFrom,
    startNew,
    patch: patchDraft,
    setBlock,
    addBlock,
    removeBlock,
    moveBlock,
    markClean,
    reset: editorReset,
  };
})(window);
