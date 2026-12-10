import { toBlob, toPng } from 'html-to-image';

export interface CapturePosterOptions {
  backgroundColor?: string;
  pixelRatio?: number;
}

/**
 * Sanitize a string for safe cross-platform / mobile filenames.
 */
export function sanitizeFileName(name: string): string {
  return name
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'poster';
}

/**
 * Wait for all <img> elements inside a container to finish loading & decoding.
 */
export async function waitForImages(element: HTMLElement): Promise<void> {
  const imgs = Array.from(element.querySelectorAll('img'));
  await Promise.all(
    imgs.map(async (img) => {
      if (!img.complete) {
        await new Promise<void>((resolve) => {
          const done = () => {
            img.removeEventListener('load', done);
            img.removeEventListener('error', done);
            resolve();
          };
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
          // Safety timeout so we never hang indefinitely
          setTimeout(done, 3000);
        });
      }
      if (typeof img.decode === 'function') {
        try {
          await img.decode();
        } catch {
          // Ignore decode errors for broken/SVG images
        }
      }
    })
  );
}

/**
 * Convert a base64 data URL into a Blob without using fetch (works in strict CSP / PWA).
 */
function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  const mimeMatch = parts[0]?.match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/png';
  const binary = atob(parts[1] || '');
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mime });
}

/**
 * Resiliently capture a DOM element to a PNG Blob, with automatic fallbacks
 * for mobile browsers and PWAs (iOS Safari, Android Chrome PWA) where
 * external font inlining or high pixelRatio can cause html-to-image to fail.
 */
export async function capturePosterBlob(
  element: HTMLElement,
  options: CapturePosterOptions = {}
): Promise<Blob> {
  await waitForImages(element);

  const backgroundColor = options.backgroundColor ?? '#05070B';
  const basePixelRatio = options.pixelRatio ?? 2;

  const attempts = [
    {
      includeQueryParams: true,
      cacheBust: false,
      pixelRatio: basePixelRatio,
      backgroundColor,
      skipFonts: false,
    },
    {
      includeQueryParams: true,
      cacheBust: false,
      pixelRatio: basePixelRatio,
      backgroundColor,
      skipFonts: true,
    },
    {
      includeQueryParams: true,
      cacheBust: false,
      pixelRatio: 1.5,
      backgroundColor,
      skipFonts: true,
    },
  ];

  let lastError: unknown = null;

  for (const opts of attempts) {
    try {
      const blob = await toBlob(element, opts);
      if (blob && blob.size > 0) {
        return blob;
      }
    } catch (err) {
      lastError = err;
      console.warn('capturePosterBlob toBlob attempt failed, retrying...', opts, err);
    }
  }

  // Final fallback via toPng -> Blob
  try {
    const dataUrl = await toPng(element, {
      includeQueryParams: true,
      cacheBust: false,
      pixelRatio: 1.5,
      backgroundColor,
      skipFonts: true,
    });
    if (dataUrl) {
      return dataUrlToBlob(dataUrl);
    }
  } catch (err) {
    lastError = err;
    console.warn('capturePosterBlob toPng fallback failed:', err);
  }

  const msg =
    lastError instanceof Error && lastError.message
      ? lastError.message
      : 'Browser gagal merender gambar poster.';
  throw new Error(msg);
}

/**
 * Download a PNG Blob reliably on Desktop, Mobile browsers, and PWAs
 * by using an Object URL and attaching the anchor to document.body.
 */
export function downloadPosterBlob(blob: Blob, fileName: string): void {
  const safeName = fileName.endsWith('.png') ? fileName : `${fileName}.png`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = safeName;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * Copy a PNG Blob to the clipboard.
 * Accepts a Promise<Blob> so ClipboardItem can be created synchronously inside
 * the user gesture (required by iOS Safari & Android Chrome PWA).
 */
export async function copyPosterBlobToClipboard(blobPromise: Promise<Blob>): Promise<boolean> {
  if (
    typeof navigator === 'undefined' ||
    !navigator.clipboard ||
    typeof navigator.clipboard.write !== 'function' ||
    typeof window === 'undefined' ||
    typeof window.ClipboardItem === 'undefined'
  ) {
    return false;
  }

  // Try passing Promise<Blob> directly first (preserves user gesture on Safari/Chrome PWA)
  try {
    const item = new window.ClipboardItem({
      'image/png': blobPromise,
    });
    await navigator.clipboard.write([item]);
    return true;
  } catch {
    // Fallback for browsers that only accept a resolved Blob in ClipboardItem
    try {
      const blob = await blobPromise;
      const item = new window.ClipboardItem({ 'image/png': blob });
      await navigator.clipboard.write([item]);
      return true;
    } catch (err) {
      console.warn('copyPosterBlobToClipboard failed:', err);
      return false;
    }
  }
}
