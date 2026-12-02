/**
 * Shares a rendered PNG Blob via the Web Share API (`navigator.share({ files })`)
 * when supported by the browser/PWA, falling back to a direct PNG download.
 */
export async function sharePosterFile({
  blob,
  getFallbackDataUrl,
  fileName,
  title,
  text,
}: {
  blob: Blob;
  getFallbackDataUrl: () => Promise<string>;
  fileName: string;
  title: string;
  text: string;
}): Promise<{ status: 'shared' | 'downloaded' | 'cancelled' }> {
  const file = new File([blob], fileName, { type: 'image/png' });

  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function'
  ) {
    try {
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({
          title,
          text,
          files: [file],
        });
        return { status: 'shared' };
      }
    } catch (err: any) {
      if (err?.name === 'AbortError') {
        return { status: 'cancelled' };
      }
      // Fall through to download fallback if native share fails for other reasons
    }
  }

  const dataUrl = await getFallbackDataUrl();
  const link = document.createElement('a');
  link.download = fileName;
  link.href = dataUrl;
  link.click();
  return { status: 'downloaded' };
}
