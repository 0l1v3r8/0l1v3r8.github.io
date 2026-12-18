/**
 * Clipboard & Toast Notification Service
 *
 * Copies contact details using the modern Clipboard API with an offscreen
 * textarea fallback, and displays an accessible live-region toast message.
 */

import { SITE_CONFIG } from "../config.js";

export class ClipboardService {
  /**
   * @param {string} [toastElementId="copy-toast"]
   */
  constructor(toastElementId = "copy-toast") {
    this.toastElement = this.resolveOrCreateToast(toastElementId);
    this.hideTimeoutId = null;
  }

  /**
   * Finds an existing toast node or injects one into `document.body`.
   *
   * @param {string} toastElementId
   * @returns {HTMLElement|null}
   */
  resolveOrCreateToast(toastElementId) {
    const existing = document.getElementById(toastElementId);
    if (existing) {
      return existing;
    }
    if (!document.body) {
      return null;
    }
    const toast = document.createElement("div");
    toast.id = toastElementId;
    toast.className = "copy-toast";
    toast.setAttribute("role", "status");
    toast.setAttribute("aria-live", "polite");
    document.body.appendChild(toast);
    return toast;
  }

  /**
   * Attempts to copy `text` via `navigator.clipboard`, falling back to
   * `document.execCommand("copy")` when Clipboard API is unavailable.
   *
   * @param {string} text
   * @returns {Promise<boolean>}
   */
  async writeToClipboard(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Fall through to legacy textarea selection fallback
      }
    }

    try {
      const textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.setAttribute("readonly", "");
      textarea.style.position = "fixed";
      textarea.style.left = "-9999px";
      document.body.appendChild(textarea);
      textarea.select();
      const copied = document.execCommand("copy");
      document.body.removeChild(textarea);
      return Boolean(copied);
    } catch {
      return false;
    }
  }

  /**
   * Handles click events on email copy links, copies the address, and announces
   * the result in the toast notification.
   *
   * @param {Event} event
   * @param {string} email
   */
  async copyEmail(event, email) {
    event.preventDefault();
    const targetEmail = (email || SITE_CONFIG.CONTACT_EMAIL).trim();
    const copied = await this.writeToClipboard(targetEmail);

    if (copied) {
      this.showToast("Email copied to clipboard!");
    } else {
      this.showToast(`Email: ${targetEmail}`);
      window.location.href = `mailto:${targetEmail}`;
    }
  }

  /**
   * Resolves the cleanest public URL for sharing the current page.
   *
   * @returns {string}
   */
  resolveShareUrl() {
    const cleanPath = window.location.pathname.replace(/\/index\.html$/, "/") + window.location.search;
    const host = window.location.hostname;

    if (host === "oliverbrady.uk" || host.endsWith(".github.io")) {
      return `${window.location.origin}${cleanPath}`;
    }

    return new URL(cleanPath, SITE_CONFIG.SITE_URL).href;
  }

  /**
   * Shares the website via the Web Share API when supported, or copies the
   * canonical link to the clipboard and announces the result in the toast.
   *
   * @param {Event} event
   */
  async shareWebsite(event) {
    event.preventDefault();
    const url = this.resolveShareUrl();
    const shareData = {
      title: document.title || SITE_CONFIG.SITE_TITLE,
      text: SITE_CONFIG.SITE_TAGLINE,
      url
    };

    if (typeof navigator.share === "function") {
      const canShare =
        typeof navigator.canShare !== "function" || navigator.canShare(shareData);

      if (canShare) {
        try {
          await navigator.share(shareData);
          return;
        } catch (error) {
          if (error && error.name === "AbortError") {
            return;
          }
          // Fall through to clipboard copy when native share fails
        }
      }
    }

    const copied = await this.writeToClipboard(url);
    if (copied) {
      this.showToast("Website link copied to clipboard!");
    } else {
      this.showToast(`Link: ${url}`);
    }
  }

  /**
   * Displays the toast with `message` for `SITE_CONFIG.TOAST_DURATION_MS`.
   *
   * @param {string} message
   */
  showToast(message = "Email copied to clipboard!") {
    if (!this.toastElement) {
      return;
    }

    window.clearTimeout(this.hideTimeoutId);
    this.toastElement.textContent = message;
    this.toastElement.classList.add("visible");

    this.hideTimeoutId = window.setTimeout(() => {
      this.toastElement.classList.remove("visible");
    }, SITE_CONFIG.TOAST_DURATION_MS);
  }
}
