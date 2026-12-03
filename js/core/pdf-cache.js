/**
 * Shared PDF.js document & persistent browser Cache API loader.
 * - Keeps parsed PDFDocumentProxy in RAM for instant topic/view switching (<20ms).
 * - Stores downloaded PDF bytes in browser Cache API ('ctmt-pdf-cache-v1') so
 *   reopening PDFs after page reload (F5) skips network downloads completely.
 * - Supports live download progress callbacks and low-priority idle prefetching.
 */

export const PDF_WORKER_SRC = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const PDF_CMAP_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/';
const CACHE_NAME = 'ctmt-pdf-cache-v1';

// In-memory caches (persist across hash route switches & topic switches)
const docCache = new Map();       // key -> Promise<{ doc, basePageSize }>
const prefetchSet = new Set();    // url -> already prefetched
let workerConfigured = false;

function ensureWorker() {
  if (!window.pdfjsLib) return false;
  if (!workerConfigured) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_SRC;
    workerConfigured = true;
  }
  return true;
}

async function fetchPdfBytes(url, onProgress) {
  // 1. Try persistent Cache API first (instant even after F5!)
  if ('caches' in window) {
    try {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(url);
      if (cached) {
        onProgress?.(100, 0, 0, true);
        return await cached.arrayBuffer();
      }
    } catch { /* ignore cache errors in private browsing */ }
  }

  // 2. Fetch over network with streaming progress
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);

  const total = Number(res.headers.get('content-length')) || 0;
  let bytes;

  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      if (total > 0) {
        onProgress?.(Math.min(99, Math.round((loaded / total) * 100)), loaded, total, false);
      } else {
        onProgress?.(50, loaded, 0, false);
      }
    }
    const merged = new Uint8Array(loaded);
    let pos = 0;
    for (const c of chunks) {
      merged.set(c, pos);
      pos += c.byteLength;
    }
    bytes = merged.buffer;
  } else {
    bytes = await res.arrayBuffer();
    onProgress?.(100, bytes.byteLength, bytes.byteLength, false);
  }

  // 3. Persist into Cache API for instant future visits
  if ('caches' in window && bytes.byteLength > 0) {
    try {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(url, new Response(bytes.slice(0), {
        headers: { 'Content-Type': 'application/pdf', 'Content-Length': String(bytes.byteLength) }
      }));
    } catch { /* quota exceeded or private mode */ }
  }

  return bytes;
}

/**
 * Load & cache a PDFDocumentProxy along with page 1's natural viewport size.
 */
export async function loadCachedPdf(pdfPath, { password = '', onProgress = null } = {}) {
  if (!ensureWorker()) {
    throw new Error('PDFJS_UNAVAILABLE');
  }

  const url = encodeURI(pdfPath);
  const cacheKey = password ? `${url}::${password}` : url;

  if (docCache.has(cacheKey)) {
    onProgress?.(100, 0, 0, true);
    return docCache.get(cacheKey);
  }

  const promise = (async () => {
    const bytes = await fetchPdfBytes(url, onProgress);
    const loadingTask = window.pdfjsLib.getDocument({
      data: new Uint8Array(bytes),
      password: password || undefined,
      cMapUrl: PDF_CMAP_URL,
      cMapPacked: true,
      useSystemFonts: true
    });
    const doc = await loadingTask.promise;
    const firstPage = await doc.getPage(1);
    const vp1 = firstPage.getViewport({ scale: 1 });
    const basePageSize = { width: vp1.width, height: vp1.height };
    return { doc, basePageSize };
  })();

  docCache.set(cacheKey, promise);
  try {
    return await promise;
  } catch (err) {
    // Do not cache failed or password-rejected attempts
    docCache.delete(cacheKey);
    throw err;
  }
}

/**
 * Silently warm the browser Cache API for secondary PDFs during idle time.
 */
export function prefetchPdfInBackground(pdfPath) {
  if (!pdfPath || !('caches' in window)) return;
  const url = encodeURI(pdfPath);
  if (prefetchSet.has(url) || docCache.has(url)) return;
  prefetchSet.add(url);

  const run = async () => {
    try {
      const cache = await caches.open(CACHE_NAME);
      if (await cache.match(url)) return;
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    } catch { /* ignore background prefetch failures */ }
  };

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(() => run(), { timeout: 3000 });
  } else {
    setTimeout(run, 1500);
  }
}
