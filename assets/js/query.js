/* ===== Query helpers — porta o React src/data/query.ts =====
   Lookups, arvore de paginas, sumario, texto e busca com trecho, filtros,
   calculo de pagina desatualizada, diff por bloco, comentarios, numeros do
   painel e paginacao. */
(function (global) {
  // ---- Lookups ------------------------------------------------------------

  function spaceById(list, id) {
    return list.find((s) => s.id === id)
  }
  function spaceBySlug(list, slug) {
    return list.find((s) => s.slug === slug)
  }
  function pageById(list, id) {
    return list.find((p) => p.id === id)
  }
  function pageBySlug(list, slug) {
    return list.find((p) => p.slug === slug)
  }
  function memberById(list, id) {
    return list.find((m) => m.id === id)
  }

  /** Slug simples, usado no editor e nas âncoras do sumário. */
  function slugify(value) {
    return value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
  }

  // ---- Árvore de páginas --------------------------------------------------

  const byOrder = (a, b) => a.order - b.order || a.title.localeCompare(b.title)

  function pagesOfSpace(list, spaceId) {
    return list.filter((p) => p.spaceId === spaceId).sort(byOrder)
  }

  function rootPages(list, spaceId) {
    return list
      .filter((p) => p.parentId === null && (spaceId === undefined || p.spaceId === spaceId))
      .sort(byOrder)
  }

  function childrenOf(list, parentId) {
    return list.filter((p) => p.parentId === parentId).sort(byOrder)
  }

  /** Árvore de dois níveis de um espaço (ou de todos, sem `spaceId`). */
  function buildTree(list, spaceId) {
    return rootPages(list, spaceId).map((page) => ({ page, children: childrenOf(list, page.id) }))
  }

  /** Ancestrais da página, da raiz até ela (inclusive). */
  function pagePath(list, page) {
    const parent = page.parentId !== null ? pageById(list, page.parentId) : undefined
    return parent ? [parent, page] : [page]
  }

  /** Páginas que podem ser pai da página informada (nível 1, sem ciclo). */
  function possibleParents(list, page) {
    return rootPages(list, page.spaceId).filter((p) => p.id !== page.id)
  }

  /** Uma página com filhos não pode virar filha de ninguém (limite de 2 níveis). */
  function canNest(list, pageId) {
    return childrenOf(list, pageId).length === 0
  }

  // ---- Sumário lateral ----------------------------------------------------

  /** Sumário gerado dos blocos `heading`, com âncoras únicas. */
  function tocFromBlocks(blocks) {
    const used = new Map()
    const items = []
    blocks.forEach((block, blockIndex) => {
      if (block.type !== 'heading' || !block.text) return
      const base = slugify(block.text) || `secao-${blockIndex}`
      const seen = used.get(base) ?? 0
      used.set(base, seen + 1)
      items.push({ id: seen === 0 ? base : `${base}-${seen + 1}`, text: block.text, blockIndex })
    })
    return items
  }

  // ---- Texto e busca ------------------------------------------------------

  function blockText(block) {
    if (block.type === 'list') return (block.items ?? []).join(' ')
    if (block.type === 'table') return (block.rows ?? []).map((r) => r.join(' ')).join(' ')
    return block.text ?? ''
  }

  function pageText(page) {
    return [page.title, page.excerpt, ...page.blocks.map(blockText)].join(' ')
  }

  /** Minutos de leitura estimados a 200 palavras por minuto. */
  function readingMinutes(page) {
    const words = page.blocks.map(blockText).join(' ').trim().split(/\s+/).filter(Boolean).length
    return Math.max(1, Math.round(words / 200))
  }

  /** Trecho com o termo destacado, para os resultados de busca. */
  function makeSnippet(text, term, radius = 90) {
    const clean = text.replace(/\s+/g, ' ').trim()
    const needle = term.trim().toLowerCase()
    if (!needle) return { before: clean.slice(0, radius * 2), match: '', after: '' }
    const at = clean.toLowerCase().indexOf(needle)
    if (at === -1) return { before: clean.slice(0, radius * 2), match: '', after: '' }
    const start = Math.max(0, at - radius)
    const end = Math.min(clean.length, at + needle.length + radius)
    return {
      before: (start > 0 ? '… ' : '') + clean.slice(start, at),
      match: clean.slice(at, at + needle.length),
      after: clean.slice(at + needle.length, end) + (end < clean.length ? ' …' : ''),
    }
  }

  function filterPages(list, f = {}) {
    const term = (f.search ?? '').trim().toLowerCase()
    return list.filter((p) => {
      if (f.onlyPublished && p.status === 'rascunho') return false
      if (f.spaceId && f.spaceId !== 'all' && p.spaceId !== f.spaceId) return false
      if (f.status && f.status !== 'all' && p.status !== f.status) return false
      if (f.authorId && f.authorId !== 'all' && p.authorId !== f.authorId) return false
      if (f.tag && f.tag !== 'all' && !p.tags.includes(f.tag)) return false
      if (!term) return true
      return pageText(p).toLowerCase().includes(term)
    })
  }

  /** Busca da central de ajuda: título vale mais que corpo. */
  function searchPages(list, term, f = {}) {
    const needle = term.trim().toLowerCase()
    const scoped = filterPages(list, { ...f, onlyPublished: f.onlyPublished ?? true })
    if (!needle) {
      return scoped
        .sort((a, b) => b.views - a.views)
        .map((page) => ({ page, snippet: makeSnippet(page.excerpt, ''), score: 0 }))
    }
    return scoped
      .map((page) => {
        const title = page.title.toLowerCase()
        const excerpt = page.excerpt.toLowerCase()
        const body = page.blocks.map(blockText).join(' ')
        let score = 0
        if (title.includes(needle)) score += 10
        if (excerpt.includes(needle)) score += 4
        if (page.tags.some((tag) => tag.toLowerCase().includes(needle))) score += 3
        if (body.toLowerCase().includes(needle)) score += 2
        const source = excerpt.includes(needle) ? page.excerpt : body.toLowerCase().includes(needle) ? body : page.excerpt
        return { page, snippet: makeSnippet(source, needle), score }
      })
      .filter((hit) => hit.score > 0)
      .sort((a, b) => b.score - a.score || b.page.views - a.page.views)
  }

  function allTags(list) {
    const seen = []
    for (const page of list) for (const tag of page.tags) if (!seen.includes(tag)) seen.push(tag)
    return seen.sort((a, b) => a.localeCompare(b))
  }

  function popularPages(list, limit = 5) {
    return [...list]
      .filter((p) => p.status !== 'rascunho')
      .sort((a, b) => b.views - a.views)
      .slice(0, limit)
  }

  function recentlyUpdated(list, limit = 5) {
    return [...list].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, limit)
  }

  /** Páginas parecidas: mesmo espaço primeiro, depois tags em comum. */
  function relatedPages(list, current, limit = 4) {
    const others = list.filter((p) => p.id !== current.id && p.status !== 'rascunho')
    const score = (p) => {
      let s = 0
      if (p.spaceId === current.spaceId) s += 3
      if (p.parentId === current.parentId && current.parentId !== null) s += 2
      s += p.tags.filter((tag) => current.tags.includes(tag)).length * 2
      return s
    }
    return [...others]
      .map((p) => ({ p, s: score(p) }))
      .filter((row) => row.s > 0)
      .sort((a, b) => b.s - a.s || b.p.views - a.p.views)
      .slice(0, limit)
      .map((row) => row.p)
  }

  // ---- Revisão / página desatualizada -------------------------------------

  const DAY_MS = 24 * 60 * 60 * 1000

  /** Data em que a página precisa ser revisada de novo. */
  function reviewDueAt(page) {
    return new Date(new Date(page.lastReviewedAt).getTime() + page.reviewEveryDays * DAY_MS)
  }

  /** Dias de atraso da revisão (0 quando ainda está em dia). */
  function daysOverdue(page, now = new Date()) {
    const diff = now.getTime() - reviewDueAt(page).getTime()
    return diff <= 0 ? 0 : Math.floor(diff / DAY_MS)
  }

  /** Dias que faltam para a próxima revisão (0 quando já venceu). */
  function daysUntilReview(page, now = new Date()) {
    const diff = reviewDueAt(page).getTime() - now.getTime()
    return diff <= 0 ? 0 : Math.ceil(diff / DAY_MS)
  }

  /** Página desatualizada: lastReviewedAt + reviewEveryDays já passou. */
  function isStale(page, now = new Date()) {
    return daysOverdue(page, now) > 0
  }

  /** Fila de revisões, da mais atrasada para a menos atrasada. */
  function reviewQueue(list, now = new Date()) {
    return list
      .filter((page) => isStale(page, now) || page.status === 'revisar')
      .map((page) => ({
        page,
        dueAt: reviewDueAt(page).toISOString(),
        daysOverdue: daysOverdue(page, now),
      }))
      .sort((a, b) => b.daysOverdue - a.daysOverdue || a.page.title.localeCompare(b.page.title))
  }

  function staleCount(list, now = new Date()) {
    return list.filter((page) => isStale(page, now)).length
  }

  // ---- Comparação de versões ---------------------------------------------

  /** Assinatura usada para casar blocos iguais entre duas versões. */
  function blockSignature(block) {
    return [block.type, block.tone ?? '', block.lang ?? '', blockText(block)].join('')
  }

  /**
   * Diff simples por bloco entre a versão antiga e a atual. Casa os blocos
   * idênticos por maior subsequência comum e classifica o resto em
   * alterado / removido / novo.
   */
  function diffBlocks(before, after) {
    const a = before.map(blockSignature)
    const b = after.map(blockSignature)

    // Tabela da maior subsequência comum.
    const lcs = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
    for (let i = a.length - 1; i >= 0; i--) {
      for (let j = b.length - 1; j >= 0; j--) {
        lcs[i][j] = a[i] === b[j] ? lcs[i + 1][j + 1] + 1 : Math.max(lcs[i + 1][j], lcs[i][j + 1])
      }
    }

    const rows = []
    let i = 0
    let j = 0
    const pending = { removed: [], added: [] }

    const flush = () => {
      const pairs = Math.min(pending.removed.length, pending.added.length)
      for (let k = 0; k < pairs; k++) {
        rows.push({ kind: 'alterado', before: pending.removed[k], after: pending.added[k] })
      }
      for (let k = pairs; k < pending.removed.length; k++) {
        rows.push({ kind: 'removido', before: pending.removed[k] })
      }
      for (let k = pairs; k < pending.added.length; k++) {
        rows.push({ kind: 'novo', after: pending.added[k] })
      }
      pending.removed = []
      pending.added = []
    }

    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) {
        flush()
        rows.push({ kind: 'igual', before: before[i], after: after[j] })
        i++
        j++
      } else if (lcs[i + 1][j] >= lcs[i][j + 1]) {
        pending.removed.push(before[i])
        i++
      } else {
        pending.added.push(after[j])
        j++
      }
    }
    while (i < a.length) {
      pending.removed.push(before[i])
      i++
    }
    while (j < b.length) {
      pending.added.push(after[j])
      j++
    }
    flush()

    return rows
  }

  function diffSummary(rows) {
    return rows.reduce(
      (acc, row) => ({ ...acc, [row.kind]: acc[row.kind] + 1 }),
      { igual: 0, alterado: 0, removido: 0, novo: 0 }
    )
  }

  // ---- Revisões e comentários --------------------------------------------

  function revisionsOfPage(list, pageId) {
    return list.filter((r) => r.pageId === pageId).sort((a, b) => b.at.localeCompare(a.at))
  }

  function commentsOfPage(list, pageId) {
    return list.filter((c) => c.pageId === pageId).sort((a, b) => a.at.localeCompare(b.at))
  }

  function openComments(list) {
    return list.filter((c) => !c.resolved)
  }

  /** Comentários de primeiro nível com as respostas aninhadas. */
  function commentThreads(list, pageId) {
    const scoped = pageId === undefined ? list : list.filter((c) => c.pageId === pageId)
    return scoped
      .filter((c) => c.parentId === null)
      .sort((a, b) => b.at.localeCompare(a.at))
      .map((comment) => ({
        comment,
        replies: list.filter((r) => r.parentId === comment.id).sort((a, b) => a.at.localeCompare(b.at)),
      }))
  }

  // ---- Números do painel --------------------------------------------------

  function countByStatus(list, status) {
    return list.filter((p) => p.status === status).length
  }

  function totalViews(list) {
    return list.reduce((sum, p) => sum + p.views, 0)
  }

  function spaceStats(spaces, pages, now = new Date()) {
    return spaces.map((space) => {
      const rows = pages.filter((p) => p.spaceId === space.id)
      return {
        space,
        pages: rows.length,
        views: rows.reduce((sum, p) => sum + p.views, 0),
        stale: rows.filter((p) => isStale(p, now)).length,
      }
    })
  }

  /** Percentual de votos "foi útil" da página. */
  function helpfulRate(page) {
    const total = page.helpful + page.notHelpful
    if (total === 0) return 0
    return Math.round((page.helpful / total) * 100)
  }

  // ---- Paginação ----------------------------------------------------------

  function paginate(list, page, perPage) {
    const start = (page - 1) * perPage
    return list.slice(start, start + perPage)
  }

  function pageCount(total, perPage) {
    return Math.max(1, Math.ceil(total / perPage))
  }

  global.Query = {
    spaceById,
    spaceBySlug,
    pageById,
    pageBySlug,
    memberById,
    slugify,
    pagesOfSpace,
    rootPages,
    childrenOf,
    buildTree,
    pagePath,
    possibleParents,
    canNest,
    tocFromBlocks,
    blockText,
    pageText,
    readingMinutes,
    makeSnippet,
    filterPages,
    searchPages,
    allTags,
    popularPages,
    recentlyUpdated,
    relatedPages,
    reviewDueAt,
    daysOverdue,
    daysUntilReview,
    isStale,
    reviewQueue,
    staleCount,
    blockSignature,
    diffBlocks,
    diffSummary,
    revisionsOfPage,
    commentsOfPage,
    openComments,
    commentThreads,
    countByStatus,
    totalViews,
    spaceStats,
    helpfulRate,
    paginate,
    pageCount,
  };
})(window);
