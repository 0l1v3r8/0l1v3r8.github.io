/**
 * Site-wide Configuration Constants
 *
 * Centralizes data endpoints, contact details, formatting constants, and UI
 * timing values used across page modules.
 */

export const SITE_CONFIG = Object.freeze({
  SITE_URL: "https://oliverbrady.uk",
  SITE_TITLE: "Oliver Brady",
  SITE_TAGLINE: "Oliver Brady — Learning More • Going Further",
  CONTACT_EMAIL: "contact@oliverbrady.uk",
  THEME_STORAGE_KEY: "ob-theme",
  DEFAULT_THEME: "dark",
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
