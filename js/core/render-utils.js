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

const ASM_DIRS = new Set([
  'SEGMENT', 'ENDS', 'ASSUME', 'ORG', 'END', 'PROC', 'ENDP', 'NEAR', 'FAR',
  'DB', 'DW', 'DD', 'EQU', 'DUP', 'OFFSET', 'BYTE', 'WORD', 'PTR', 'CODE', 'DATA', 'STACK'
]);
const ASM_OPS = new Set([
  'MOV', 'XCHG', 'LEA', 'PUSH', 'POP', 'IN', 'OUT', 'ADD', 'ADC', 'SUB', 'SBB',
  'INC', 'DEC', 'NEG', 'CMP', 'MUL', 'IMUL', 'DIV', 'IDIV', 'CBW', 'CWD',
  'AND', 'OR', 'XOR', 'NOT', 'TEST', 'SHL', 'SAL', 'SHR', 'SAR', 'ROL', 'ROR', 'RCL', 'RCR',
  'JMP', 'JE', 'JZ', 'JNE', 'JNZ', 'JC', 'JB', 'JNAE', 'JNC', 'JAE', 'JNB',
  'JBE', 'JNA', 'JA', 'JNBE', 'JS', 'JNS', 'JO', 'JNO', 'JL', 'JNGE', 'JLE', 'JNG',
  'JG', 'JNLE', 'JGE', 'JNL', 'LOOP', 'CALL', 'RET', 'IRET', 'INT',
  'CLI', 'STI', 'CLC', 'STC', 'CLD', 'STD', 'NOP', 'HLT'
]);
const ASM_REGS = new Set([
  'AX', 'BX', 'CX', 'DX', 'AH', 'AL', 'BH', 'BL', 'CH', 'CL', 'DH', 'DL',
  'CS', 'DS', 'SS', 'ES', 'IP', 'SP', 'BP', 'SI', 'DI'
]);

/** Clean 8086 Assembly syntax highlighter (line-by-line, safe HTML escaping) */
export function highlightAsmHtml(source) {
  return String(source ?? '').split('\n').map(line => {
    // Split comment outside string quotes
    let codePart = line, commentPart = '', inQ = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if ((ch === "'" || ch === '"') && !inQ) inQ = ch;
      else if (ch === inQ) inQ = null;
      else if (ch === ';' && !inQ) {
        codePart = line.slice(0, i);
        commentPart = line.slice(i);
        break;
      }
    }

    // Tokenize codePart: strings | label: | hex/dec numbers | identifiers | punctuation
    const tokenRe = /('[^']*'|"[^"]*"|\.[A-Za-z_][A-Za-z0-9_]*|\b[A-Za-z_][A-Za-z0-9_]*:|\b0?[0-9A-Fa-f]+[HhBb]\b|\b\d+\b|\b[A-Za-z_][A-Za-z0-9_]*\b)/g;
    let out = '', last = 0, m;
    while ((m = tokenRe.exec(codePart)) !== null) {
      out += escapeHtml(codePart.slice(last, m.index));
      const tok = m[0];
      const up = tok.toUpperCase();
      if (tok.startsWith("'") || tok.startsWith('"')) {
        out += `<span class="asm-str">${escapeHtml(tok)}</span>`;
      } else if (tok.endsWith(':')) {
        out += `<span class="asm-lbl">${escapeHtml(tok)}</span>`;
      } else if (tok.startsWith('.') || ASM_DIRS.has(up)) {
        out += `<span class="asm-dir">${escapeHtml(tok)}</span>`;
      } else if (ASM_OPS.has(up)) {
        out += `<span class="asm-op">${escapeHtml(tok)}</span>`;
      } else if (ASM_REGS.has(up)) {
        out += `<span class="asm-reg">${escapeHtml(tok)}</span>`;
      } else if (/^(\d|0?[0-9A-Fa-f]+[HhBb]$)/.test(tok)) {
        out += `<span class="asm-num">${escapeHtml(tok)}</span>`;
      } else {
        out += escapeHtml(tok);
      }
      last = tokenRe.lastIndex;
    }
    out += escapeHtml(codePart.slice(last));
    if (commentPart) out += `<span class="asm-cmt">${escapeHtml(commentPart)}</span>`;
    return out;
  }).join('\n');
}

/** Render a styled Assembly code block with header & copy button */
export function renderAsmBlockHtml(code, label = 'Assembly 8086 (.COM)') {
  return `
    <div class="asm-code-box">
      <div class="asm-code-head">
        <span>${escapeHtml(label)}</span>
        <button type="button" class="btn-copy-code" data-copy-code="1">📋 Sao chép code</button>
      </div>
      <pre class="asm-pre"><code>${highlightAsmHtml(code)}</code></pre>
    </div>
  `;
}

/** Wire copy buttons inside a rendered container */
export function bindCopyCodeButtons(container) {
  container.querySelectorAll('[data-copy-code]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const box = btn.closest('.asm-code-box');
      const raw = box?.querySelector('code')?.textContent || '';
      try {
        await navigator.clipboard.writeText(raw);
        const orig = btn.textContent;
        btn.textContent = '✓ Đã sao chép';
        setTimeout(() => { btn.textContent = orig; }, 1600);
      } catch {
        btn.textContent = 'Không thể sao chép';
      }
    });
  });
}
