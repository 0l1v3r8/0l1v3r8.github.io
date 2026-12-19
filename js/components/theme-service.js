/**
 * Theme Service
 *
 * Manages toggling the page backdrop between Dark (default) and Light modes
 * while preserving crisp white content boxes across every page.
 */

import { SITE_CONFIG } from "../config.js";

export class ThemeService {
  constructor() {
    this.syncButtons();
  }

  /**
   * Returns the active theme ("dark" or "light").
   *
   * @returns {"dark"|"light"}
   */
  getTheme() {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  }

  /**
   * Applies and persists `theme`, updates `<meta name="theme-color">`, and
   * synchronizes every `[data-theme-toggle]` button on the page.
   *
   * @param {"dark"|"light"} theme
   */
  setTheme(theme) {
    const resolved = theme === "light" ? "light" : "dark";
    document.documentElement.dataset.theme = resolved;

    try {
      window.localStorage.setItem(SITE_CONFIG.THEME_STORAGE_KEY, resolved);
    } catch {
      // Ignore storage access errors in restricted browsing contexts
    }

    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        "content",
        resolved === "light" ? "#f8faf9" : "#14171a"
      );
    }

    this.syncButtons();
  }

  /**
   * Toggles between dark and light backdrops.
   */
  toggleTheme() {
    this.setTheme(this.getTheme() === "dark" ? "light" : "dark");
  }

  /**
   * Synchronizes accessible labels, titles, and pressed state on theme buttons.
   */
  syncButtons() {
    const isLight = this.getTheme() === "light";
    const nextLabel = isLight ? "Switch to dark mode" : "Switch to light mode";

    document.querySelectorAll("[data-theme-toggle]").forEach((button) => {
      button.setAttribute("aria-label", nextLabel);
      button.setAttribute("title", nextLabel);
      button.setAttribute("aria-pressed", String(isLight));
    });
  }
}
