/**
 * Expandable Dock Search
 *
 * A zero-clutter keyword search for the filter dock (`.controls-bar`).
 * By default only a compact magnifying-glass button is shown. Clicking it (or
 * pressing "/") reveals a small inline input with a clear (×) button. The
 * field collapses again on Escape, on clear, or when focus leaves it while it
 * is empty, so an unused search box never lingers as visual clutter.
 *
 * While a non-empty query is active the container gets `.has-query`, which the
 * stylesheet uses to show the red "active filter" accent.
 */

const SEARCH_ICON_SVG = `
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="11" cy="11" r="7"></circle>
    <line x1="20" y1="20" x2="16.2" y2="16.2"></line>
  </svg>
`;

let instanceCount = 0;

export class ExpandableSearch {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.container Element with class `.dock-search`.
   * @param {string} [options.placeholder="Search…"]
   * @param {string} [options.label="Search"] Accessible name for the input.
   * @param {string} [options.initialQuery=""] Pre-filled query (opens the field).
   * @param {(query: string) => void} options.onSearchChange
   */
  constructor({
    container,
    placeholder = "Search…",
    label = "Search",
    initialQuery = "",
    onSearchChange
  }) {
    this.container = container;
    this.onSearchChange = onSearchChange;
    if (!this.container) {
      return;
    }

    instanceCount += 1;
    const fieldId = `dock-search-field-${instanceCount}`;

    this.container.innerHTML = `
      <button type="button" class="search-toggle-btn" aria-expanded="false" aria-controls="${fieldId}" aria-label="${label}" title="${label}">
        ${SEARCH_ICON_SVG}
      </button>
      <div class="dock-search-field" id="${fieldId}" hidden>
        <input type="search" class="dock-search-input" placeholder="${placeholder}" aria-label="${label}" autocomplete="off" spellcheck="false" enterkeyhint="search" />
        <button type="button" class="dock-search-clear" aria-label="Clear search" title="Clear search">×</button>
      </div>
    `;

    this.toggleBtn = this.container.querySelector(".search-toggle-btn");
    this.field = this.container.querySelector(".dock-search-field");
    this.input = this.container.querySelector(".dock-search-input");
    this.clearBtn = this.container.querySelector(".dock-search-clear");

    this.input.value = initialQuery;
    this.syncQueryState();
    if (initialQuery.trim()) {
      this.setOpen(true);
    }

    this.bindEvents();
  }

  /** @returns {string} The current trimmed query. */
  getQuery() {
    return this.input ? this.input.value.trim() : "";
  }

  /** @returns {boolean} */
  isOpen() {
    return Boolean(this.field) && !this.field.hidden;
  }

  /**
   * Shows or hides the inline input.
   *
   * @param {boolean} open
   */
  setOpen(open) {
    this.field.hidden = !open;
    this.container.classList.toggle("is-open", open);
    this.toggleBtn.setAttribute("aria-expanded", String(open));
  }

  /** Opens the field and focuses the input. */
  open() {
    this.setOpen(true);
    this.input.focus();
  }

  /** Clears the query (notifying listeners), collapses, and refocuses the toggle. */
  clearAndClose() {
    const hadQuery = this.getQuery() !== "";
    this.input.value = "";
    this.syncQueryState();
    if (hadQuery) {
      this.onSearchChange("");
    }
    this.setOpen(false);
    this.toggleBtn.focus();
  }

  /** Toggles `.has-query` for the red active-filter accent. */
  syncQueryState() {
    this.container.classList.toggle("has-query", this.getQuery() !== "");
  }

  bindEvents() {
    // Keep focus in the input so pressing the icon never triggers focusout first
    this.toggleBtn.addEventListener("mousedown", (event) => {
      if (this.isOpen()) {
        event.preventDefault();
      }
    });

    this.toggleBtn.addEventListener("click", () => {
      if (!this.isOpen()) {
        this.open();
      } else if (this.getQuery() === "") {
        this.setOpen(false);
      } else {
        this.input.focus();
        this.input.select();
      }
    });

    this.input.addEventListener("input", () => {
      this.syncQueryState();
      this.onSearchChange(this.getQuery());
    });

    this.input.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        this.clearAndClose();
      } else if (event.key === "Enter") {
        // Dismiss the on-screen keyboard on mobile without clearing the query
        this.input.blur();
      }
    });

    this.clearBtn.addEventListener("click", () => this.clearAndClose());

    // Auto-collapse an empty field once focus leaves the search widget
    this.container.addEventListener("focusout", (event) => {
      const next = event.relatedTarget;
      if (next && this.container.contains(next)) {
        return;
      }
      if (this.getQuery() === "") {
        this.setOpen(false);
      }
    });

    // "/" keyboard shortcut opens search when not already typing elsewhere
    document.addEventListener("keydown", (event) => {
      if (event.key !== "/" || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }
      const target = event.target;
      const isEditable =
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (isEditable) {
        return;
      }
      event.preventDefault();
      this.open();
    });
  }
}
