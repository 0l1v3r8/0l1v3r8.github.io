/**
 * Site-wide Configuration Constants
 *
 * Centralizes data endpoints, contact details, formatting constants, and UI
 * timing values used across page modules.
 */

export const SITE_CONFIG = Object.freeze({
  CONTACT_EMAIL: "contact@oliverbrady.uk",
  DATA_PATHS: Object.freeze({
    portfolio: "data/portfolio.json",
    achievements: "data/achievements.csv"
  }),
  MONTH_NAMES: Object.freeze([
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
  ]),
  TOAST_DURATION_MS: 2600
});
