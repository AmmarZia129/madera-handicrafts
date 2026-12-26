// Pure helpers (tested): screenshot validation, review eligibility, wishlist.
export const SCREENSHOT_MAX_BYTES = 5 * 1024 * 1024;
export const SCREENSHOT_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export function validateScreenshot(type: string, size: number): string | null {
  if (!SCREENSHOT_TYPES.includes(type)) return 'Only PNG, JPG or WebP images are allowed.';
  if (!size || size > SCREENSHOT_MAX_BYTES) return 'Image must be 5 MB or smaller.';
  return null;
}
export function reviewEligible(orderStatus: string, itemProductIds: string[], productId: string): boolean {
  return orderStatus === 'Delivered' && itemProductIds.includes(productId);
}
export function toggleWishlist(list: string[], id: string): string[] {
  return list.includes(id) ? list.filter(x => x !== id) : [...list, id];
}
export function validRating(r: unknown): boolean { const n = Number(r); return Number.isInteger(n) && n >= 1 && n <= 5; }
