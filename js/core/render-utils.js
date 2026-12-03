/**
 * Shared HTML escaping, lightweight markdown-inline formatting, KaTeX rendering,
 * Vietnamese diacritic normalization for search, and source-link helpers.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** Format inline **bold**, *italic*, `code` safely after HTML escaping */
export function formatInline(text) {
  let s = escapeHtml(text);
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
  return s;
}

/** Normalize Vietnamese text for accent-insensitive search */
export function normalizeVi(str) {
  return String(str ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .trim();
}

/** Render a LaTeX formula string to HTML using KaTeX if available, else clean code fallback */
export function renderFormulaHtml(tex) {
  if (window.katex && typeof window.katex.renderToString === 'function') {
    try {
      return window.katex.renderToString(tex, { throwOnError: false, displayMode: true });
    } catch {
      // Fallback below
    }
  }
  return `<code>${escapeHtml(tex)}</code>`;
}

/** Re-render any .formula-box[data-tex] inside a container once KaTeX finishes defer-loading */
export function hydrateFormulas(root = document) {
  if (!window.katex) return;
  root.querySelectorAll('.formula-box[data-tex]').forEach(el => {
    const tex = el.getAttribute('data-tex');
    if (tex && !el.dataset.rendered) {
      el.innerHTML = renderFormulaHtml(tex);
      el.dataset.rendered = '1';
    }
  });
}

/** Build clickable source badges linking directly to the PDF viewer at the exact page */
export function renderSourcesHtml(sources = []) {
  if (!sources.length) return '';
  return sources.map(src => {
    const isPdf = src.file.toLowerCase().endsWith('.pdf');
    if (isPdf) {
      const href = `#/library?pdf=${encodeURIComponent(src.file)}&page=${src.pageNum || 1}`;
      return `<a class="badge badge-neutral" href="${href}" title="Mở PDF tại trang tương ứng">📄 ${escapeHtml(src.file)} (${escapeHtml(src.pages)})</a>`;
    }
    return `<span class="badge badge-neutral">📎 ${escapeHtml(src.file)} (${escapeHtml(src.pages)})</span>`;
  }).join(' ');
}

export function levelBadgeHtml(level, label) {
  return `<span class="badge badge-${escapeHtml(level)}">${escapeHtml(label)}</span>`;
}
