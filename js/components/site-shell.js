/**
 * Shared Site Shell Initializer
 *
 * Wires common interactive behaviors (email copy-to-clipboard buttons and
 * website share triggers) across all pages without inline scripts.
 */

import { SITE_CONFIG } from "../config.js";
import { ClipboardService } from "./clipboard-toast.js";

/**
 * Initializes shared shell components once the DOM is ready.
 *
 * @returns {{ clipboard: ClipboardService }}
 */
export function initSiteShell() {
  const clipboard = new ClipboardService("copy-toast");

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

  return { clipboard };
}
