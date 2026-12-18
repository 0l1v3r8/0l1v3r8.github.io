/**
 * Accessible Category Filter Toolbar
 *
 * Renders an "All" reset button alongside toggleable category pill buttons
 * using semantic `<button type="button" aria-pressed="...">` controls.
 */

import { escapeHtml } from "../utils/formatters.js";

export class CategoryFilter {
  /**
   * @param {Object} options
   * @param {HTMLElement} options.container
   * @param {string[]} options.categories
   * @param {string} [options.variantClass=""]
   * @param {string[]} [options.initialSelected=[]]
   * @param {(selected: string[]) => void} options.onFilterChange
   */
  constructor({
    container,
    categories,
    variantClass = "",
    initialSelected = [],
    onFilterChange
  }) {
    this.container = container;
    this.categories = categories;
    this.variantClass = variantClass;
    this.onFilterChange = onFilterChange;
    this.selected = new Set(
      initialSelected.filter((cat) => categories.includes(cat))
    );
    this.render();
  }

  /**
   * Builds and attaches event listeners to the filter pills.
   */
  render() {
    if (!this.container) {
      return;
    }

    const variant = this.variantClass ? ` ${escapeHtml(this.variantClass)}` : "";
    const allPressed = this.selected.size === 0;

    const allButtonMarkup = `
      <button
        type="button"
        class="filter-pill${variant}"
        data-filter-all="true"
        aria-pressed="${allPressed}"
      >
        All
      </button>
    `;

    const categoryButtonsMarkup = this.categories
      .map((category) => {
        const isPressed = this.selected.has(category);
        return `
          <button
            type="button"
            class="filter-pill${variant}"
            data-category="${escapeHtml(category)}"
            aria-pressed="${isPressed}"
          >
            ${escapeHtml(category)}
          </button>
        `;
      })
      .join("");

    this.container.innerHTML = allButtonMarkup + categoryButtonsMarkup;

    this.container.addEventListener("click", (event) => {
      const button = event.target.closest("button.filter-pill");
      if (!button) {
        return;
      }

      if (button.dataset.filterAll === "true") {
        this.selected.clear();
      } else if (button.dataset.category) {
        const category = button.dataset.category;
        if (this.selected.has(category)) {
          this.selected.delete(category);
        } else {
          this.selected.add(category);
        }
      }

      this.syncButtonStates();
      this.onFilterChange(this.getSelectedCategories());
    });
  }

  /**
   * Synchronizes `aria-pressed` attributes across "All" and category pills.
   */
  syncButtonStates() {
    if (!this.container) {
      return;
    }
    const allBtn = this.container.querySelector('[data-filter-all="true"]');
    if (allBtn) {
      allBtn.setAttribute("aria-pressed", String(this.selected.size === 0));
    }

    this.container.querySelectorAll("[data-category]").forEach((btn) => {
      btn.setAttribute("aria-pressed", String(this.selected.has(btn.dataset.category)));
    });
  }

  /**
   * Returns the currently active category filter names (empty = "All").
   *
   * @returns {string[]}
   */
  getSelectedCategories() {
    return [...this.selected];
  }
}
