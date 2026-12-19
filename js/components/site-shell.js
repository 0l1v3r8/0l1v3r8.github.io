/**
 * Shared Site Shell Initializer
 *
 * Wires common interactive behaviors (email copy-to-clipboard buttons,
 * homepage share triggers, and dark/light backdrop toggle buttons) across
 * all pages without inline scripts.
 */

import { SITE_CONFIG } from "../config.js";
import { ClipboardService } from "./clipboard-toast.js";
import { ThemeService } from "./theme-service.js";

/**
 * Initializes shared shell components once the DOM is ready.
 *
 * @returns {{ clipboard: ClipboardService, theme: ThemeService }}
 */
export function initSiteShell() {
  const clipboard = new ClipboardService("copy-toast");
  const theme = new ThemeService();

  document.querySelectorAll("[data-copy-email]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      const email = trigger.dataset.copyEmail || SITE_CONFIG.CONTACT_EMAIL;
      clipboard.copyEmail(event, email);
    });
  });

  document.querySelectorAll("[data-share-site]").forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      clipboard.shareWebsite(event);
    });
  });

  document.querySelectorAll("[data-theme-toggle]").forEach((trigger) => {
    trigger.addEventListener("click", () => {
      theme.toggleTheme();
    });
  });

  return { clipboard, theme };
}
