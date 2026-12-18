/**
 * Formatting & Sanitization Utilities
 *
 * Pure helper functions for safely escaping HTML text and formatting
 * numeric dates consistently across Portfolio and Timeline views.
 */

import { SITE_CONFIG } from "../config.js";

const HTML_ESCAPE_MAP = Object.freeze({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;"
});

/**
 * Escapes HTML special characters to prevent malformed markup or XSS when
 * interpolating external JSON/CSV text into template strings.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) {
    return "";
  }
  return String(value).replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char]);
}

/**
 * Formats a numeric month (1-12) and year into "MMM YYYY" (e.g., "Jul 2026").
 *
 * @param {number|string} month
 * @param {number|string} year
 * @returns {string}
 */
export function formatMonthYear(month, year) {
  const numericYear = Number(year);
  const numericMonth = Number(month);

  if (!Number.isFinite(numericYear)) {
    return "";
  }
  if (!Number.isFinite(numericMonth) || numericMonth < 1 || numericMonth > 12) {
    return String(numericYear);
  }

  const monthLabel = SITE_CONFIG.MONTH_NAMES[Math.trunc(numericMonth) - 1];
  return `${monthLabel} ${Math.trunc(numericYear)}`;
}

/**
 * Formats a numeric month and year into an ISO 8601 year-month string ("YYYY-MM")
 * suitable for `<time datetime="...">` attributes.
 *
 * @param {number|string} month
 * @param {number|string} year
 * @returns {string}
 */
export function formatIsoYearMonth(month, year) {
  const numericYear = Math.trunc(Number(year)) || 2000;
  const numericMonth = Math.max(1, Math.min(12, Math.trunc(Number(month)) || 1));
  return `${numericYear}-${String(numericMonth).padStart(2, "0")}`;
}
