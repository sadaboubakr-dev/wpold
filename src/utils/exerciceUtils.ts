/**
 * Fiscal year constants and utilities (2010 to 2080)
 */

export const FISCAL_YEARS_MIN = 2010;
export const FISCAL_YEARS_MAX = 2080;

export const EXERCICE_YEARS: string[] = Array.from(
  { length: FISCAL_YEARS_MAX - FISCAL_YEARS_MIN + 1 },
  (_, i) => String(FISCAL_YEARS_MIN + i)
);
