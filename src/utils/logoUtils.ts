/**
 * Utility functions for logo normalization and scaling across the app.
 */

export function normalizeLogoScale(scale?: number | string | null, defaultValue = 100): number {
  if (scale === undefined || scale === null || scale === '') {
    return defaultValue;
  }
  const num = Number(scale);
  if (isNaN(num)) {
    return defaultValue;
  }
  // If stored as decimal factor (e.g., 1.0 or 1 for 100%, 1.25 for 125%)
  if (num > 0 && num <= 5) {
    return Math.round(num * 100);
  }
  // If abnormally small (< 20%), fallback to default value
  if (num < 20) {
    return defaultValue;
  }
  // Constrain between 20% and 300%
  return Math.min(Math.max(num, 20), 300);
}

export function getCleanLogoUrl(logo?: string | null): string {
  if (logo && typeof logo === 'string' && logo !== 'undefined' && logo !== 'null' && logo.trim() !== '') {
    return logo;
  }
  return '/logo.svg';
}
