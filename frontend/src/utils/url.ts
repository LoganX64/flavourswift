/**
 * Returns true when `value` parses as an absolute http(s) URL.
 * Shared by the restaurant cover image field and menu item image field so the
 * frontend mirrors the backend `optionalHttpUrlSchema` rule.
 */
export function isValidHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}
