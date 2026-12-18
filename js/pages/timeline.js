/**
 * Timeline Page Controller
 *
 * Fetches achievement records from CSV, groups events by year and month along
 * a vertical chronological spine, and supports category filtering, Newest/Oldest
 * sort toggling, and quick year jump navigation.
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
 * Renders the quick year-jump anchor pills above the timeline stream.
 *
 * @param {HTMLElement|null} container
 * @param {number[]} years
 */
function renderYearJumpBar(container, years) {
  if (!container) {
    return;
  }

  if (years.length === 0) {
    container.innerHTML = "";
    return;
  }

  const pills = years
    .map((year) => `<a href="#year-${year}" class="year-jump-link">${year}</a>`)
    .join("");

  container.innerHTML = `
    <span class="year-jump-label">Jump to year:</span>
    ${pills}
  `;
}

document.addEventListener("DOMContentLoaded", async () => {
  initSiteShell();

  const timelineContainer = document.getElementById("timeline-container");
  const filterContainer = document.getElementById("filter-container");
  const yearJumpBar = document.getElementById("year-jump-bar");
  const sortToggleBtn = document.getElementById("sort-toggle-btn");
  const resultsCount = document.getElementById("results-count");

  let allEvents = [];
  let selectedCategories = [];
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
   * Renders the grouped vertical timeline for the active filters & sort order.
   */
  function renderTimeline() {
    const filteredEvents =
      selectedCategories.length === 0
        ? allEvents
        : allEvents.filter((event) =>
            event.category.some((cat) => selectedCategories.includes(cat))
          );

    if (resultsCount) {
      resultsCount.textContent =
        selectedCategories.length === 0
          ? `Showing ${filteredEvents.length} milestones`
          : `Showing ${filteredEvents.length} of ${allEvents.length} milestones`;
    }

    if (filteredEvents.length === 0) {
      renderYearJumpBar(yearJumpBar, []);
      timelineContainer.innerHTML = `
        <p class="status-message error">No achievements match the selected filters.</p>
      `;
      return;
    }

    const yearGroups = groupEventsByYearAndMonth(filteredEvents, sortOrder);
    renderYearJumpBar(
      yearJumpBar,
      yearGroups.map((group) => group.year)
    );

    timelineContainer.innerHTML = yearGroups
      .map((yearGroup) => {
        const monthNodesMarkup = yearGroup.months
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
              <article class="timeline-node" role="listitem">
                <time class="timeline-date-pill" datetime="${isoDate}">
                  ${escapeHtml(formattedDate)}
                </time>
                <div class="timeline-dot" aria-hidden="true"></div>
                <div class="timeline-card card">
                  ${entriesMarkup}
                </div>
              </article>
            `;
          })
          .join("");

        return `
          <section class="timeline-year-group" id="year-${yearGroup.year}" aria-labelledby="year-heading-${yearGroup.year}">
            <h2 class="timeline-year-heading" id="year-heading-${yearGroup.year}">${yearGroup.year}</h2>
            <div class="timeline-year-nodes" role="list">
              ${monthNodesMarkup}
            </div>
          </section>
        `;
      })
      .join("");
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
