/**
 * Paramètre de redirection `next` (FR-AUTH-003, H-03, NFR-SEC-011) : seuls les chemins internes
 * absolus sont acceptés ; tout le reste renvoie vers le Dashboard.
 */
export function safeNextPath(next: string | null | undefined, fallback = '/'): string {
  if (!next) return fallback;
  if (!next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return fallback;
  if (/[\u0000-\u001f\u007f]/.test(next)) return fallback;
  try {
    const url = new URL(next, 'http://acadex.local');
    if (url.origin !== 'http://acadex.local') return fallback;
    if (url.pathname.startsWith('/login') || url.pathname.startsWith('/auth/')) return fallback;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}
