/**
 * Timeline Page Controller
 *
 * Fetches achievement records from CSV, groups events by year and month into
 * a compact multi-column rail layout, and supports category filtering,
 * single-year filtering, and Newest/Oldest sort toggling.
 */

import { SITE_CONFIG } from "../config.js";
import {
  escapeHtml,
  formatIsoYearMonth,
  formatMonthYear
} from "../utils/formatters.js";
import { parseAchievementsCsv } from "../utils/csv-parser.js";
import { CategoryFilter } from "../components/category-filter.js";
import { initSiteShell } from "../components/site-shell.js";

/**
 * Groups chronologically sorted events into nested Year -> Month buckets.
 *
 * @param {Array} events
 * @param {"desc"|"asc"} sortOrder
 * @returns {Array<{ year: number, months: Array<{ month: number, year: number, items: Array }> }>}
 */
function groupEventsByYearAndMonth(events, sortOrder) {
  const sorted = [...events].sort((a, b) => {
    const diff = a.year !== b.year ? a.year - b.year : a.month - b.month;
    return sortOrder === "desc" ? -diff : diff;
  });

  const yearGroups = [];
  for (const event of sorted) {
    let yearGroup = yearGroups[yearGroups.length - 1];
    if (!yearGroup || yearGroup.year !== event.year) {
      yearGroup = { year: event.year, months: [] };
      yearGroups.push(yearGroup);
    }

    let monthGroup = yearGroup.months[yearGroup.months.length - 1];
    if (!monthGroup || monthGroup.month !== event.month) {
      monthGroup = { month: event.month, year: event.year, items: [] };
      yearGroup.months.push(monthGroup);
    }

    monthGroup.items.push(event);
  }

  return yearGroups;
}

/**
 * Renders interactive year filter buttons (`All Years` + active dataset years).
 *
 * @param {HTMLElement|null} container
 * @param {number[]} years
 * @param {number|null} activeYear
 */
function renderYearFilterBar(container, years, activeYear) {
  if (!container) {
    return;
  }

  if (years.length === 0) {
    container.innerHTML = "";
    return;
  }

  const allButton = `
    <button
      type="button"
      class="year-pill"
      data-year="all"
      aria-pressed="${activeYear === null}"
    >
      All Years
    </button>
  `;

  const yearButtons = years
    .map(
      (year) => `
        <button
          type="button"
          class="year-pill"
          data-year="${year}"
          aria-pressed="${activeYear === year}"
        >
          ${year}
        </button>
      `
    )
    .join("");

  container.innerHTML = allButton + yearButtons;
}

document.addEventListener("DOMContentLoaded", async () => {
  initSiteShell();

  const timelineContainer = document.getElementById("timeline-container");
  const filterContainer = document.getElementById("filter-container");
  const yearFilterBar = document.getElementById("year-filter-bar");
  const sortToggleBtn = document.getElementById("sort-toggle-btn");
  const resultsCount = document.getElementById("results-count");

  let allEvents = [];
  let selectedCategories = [];
  let selectedYear = null; // null represents "All Years"
  let sortOrder = "desc"; // Default to most recent achievements first

  /**
   * Updates the sort toggle label and `aria-pressed` state.
   */
  function syncSortButton() {
    if (!sortToggleBtn) {
      return;
    }
    const isNewestFirst = sortOrder === "desc";
    sortToggleBtn.textContent = isNewestFirst ? "Newest First ↓" : "Oldest First ↑";
    sortToggleBtn.setAttribute("aria-pressed", String(!isNewestFirst));
  }

  /**
   * Renders the grouped multi-column timeline for active category, year, and sort filters.
   */
  function renderTimeline() {
    const categoryFiltered =
      selectedCategories.length === 0
        ? allEvents
        : allEvents.filter((event) =>
            event.category.some((cat) => selectedCategories.includes(cat))
          );

    const availableYears = [
      ...new Set(categoryFiltered.map((event) => event.year))
    ].sort((a, b) => (sortOrder === "desc" ? b - a : a - b));

    // Reset stale year filter if switching categories removes that year
    if (selectedYear !== null && !availableYears.includes(selectedYear)) {
      selectedYear = null;
    }

    renderYearFilterBar(yearFilterBar, availableYears, selectedYear);

    const visibleEvents =
      selectedYear === null
        ? categoryFiltered
        : categoryFiltered.filter((event) => event.year === selectedYear);

    if (resultsCount) {
      const isFiltered = selectedCategories.length > 0 || selectedYear !== null;
      resultsCount.textContent = isFiltered
        ? `Showing ${visibleEvents.length} of ${allEvents.length} milestones`
        : `Showing ${visibleEvents.length} milestones`;
    }

    if (visibleEvents.length === 0) {
      timelineContainer.innerHTML = `
        <p class="status-message error">No achievements match the selected filters.</p>
      `;
      return;
    }

    const yearGroups = groupEventsByYearAndMonth(visibleEvents, sortOrder);

    timelineContainer.innerHTML = yearGroups
      .map((yearGroup) => {
        const monthCardsMarkup = yearGroup.months
          .map((monthGroup) => {
            const formattedDate = formatMonthYear(monthGroup.month, monthGroup.year);
            const isoDate = formatIsoYearMonth(monthGroup.month, monthGroup.year);

            const entriesMarkup = monthGroup.items
              .map((item) => {
                const titleText = escapeHtml(item.event);
                const titleMarkup = item.link
                  ? `<a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">${titleText} ↗</a>`
                  : titleText;

                const tagsMarkup = item.category
                  .map((cat) => `<span class="tag">${escapeHtml(cat)}</span>`)
                  .join("");

                return `
                  <div class="timeline-event-entry">
                    <h3>${titleMarkup}</h3>
                    <div class="tags-group">${tagsMarkup}</div>
                    <p class="prose">${escapeHtml(item.description)}</p>
                  </div>
                `;
              })
              .join("");

            return `
              <article class="timeline-card card" role="listitem">
                <div class="timeline-card-meta">
                  <time class="timeline-date-badge" datetime="${isoDate}">
                    ${escapeHtml(formattedDate)}
                  </time>
                </div>
                ${entriesMarkup}
              </article>
            `;
          })
          .join("");

        return `
          <section class="timeline-year-group" id="year-${yearGroup.year}" aria-labelledby="year-heading-${yearGroup.year}">
            <h2 class="timeline-year-heading" id="year-heading-${yearGroup.year}">${yearGroup.year}</h2>
            <div class="timeline-year-nodes" role="list">
              ${monthCardsMarkup}
            </div>
          </section>
        `;
      })
      .join("");
  }

  if (yearFilterBar) {
    yearFilterBar.addEventListener("click", (event) => {
      const button = event.target.closest("button.year-pill");
      if (!button) {
        return;
      }
      const value = button.dataset.year;
      if (value === "all") {
        selectedYear = null;
      } else {
        const parsedYear = Number.parseInt(value, 10);
        selectedYear = selectedYear === parsedYear ? null : parsedYear;
      }
      renderTimeline();
    });
  }

  if (sortToggleBtn) {
    syncSortButton();
    sortToggleBtn.addEventListener("click", () => {
      sortOrder = sortOrder === "desc" ? "asc" : "desc";
      syncSortButton();
      renderTimeline();
    });
  }

  try {
    const response = await fetch(SITE_CONFIG.DATA_PATHS.achievements);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const csvText = await response.text();
    allEvents = parseAchievementsCsv(csvText);

    const uniqueCategories = [
      ...new Set(allEvents.flatMap((event) => event.category))
    ].sort();

    new CategoryFilter({
      container: filterContainer,
      categories: uniqueCategories,
      variantClass: "blue-variant",
      onFilterChange: (selected) => {
        selectedCategories = selected;
        renderTimeline();
      }
    });

    renderTimeline();
  } catch {
    if (resultsCount) {
      resultsCount.textContent = "";
    }
    timelineContainer.innerHTML = `
      <p class="status-message error">Unable to load timeline achievements.</p>
    `;
  }
});
