/**
 * Timeline Page Controller
 *
 * Fetches achievement records from CSV, renders a continuous vertical timeline
 * grouped by year with collapsed-by-default milestone rows, and supports
 * category filtering, keyword search, single/all expand-collapse, and
 * Newest/Oldest sorting. Filter state is mirrored in the URL for sharing.
 */

import { SITE_CONFIG } from "../config.js";
import {
  escapeHtml,
  formatIsoYearMonth,
  formatMonthYear
} from "../utils/formatters.js";
import { parseAchievementsCsv } from "../utils/csv-parser.js";
import {
  matchesSearchQuery,
  parseUrlFilterState,
  syncUrlFilterState
} from "../utils/url-state.js";
import { CategoryFilter } from "../components/category-filter.js";
import { ExpandableSearch } from "../components/expandable-search.js";
import { initSiteShell } from "../components/site-shell.js";

/**
 * Sorts events by year/month and groups them into sequential year sections.
 *
 * @param {Array} events
 * @param {"desc"|"asc"} sortOrder
 * @returns {Array<{ year: number, events: Array }>}
 */
function groupEventsByYear(events, sortOrder) {
  const sorted = [...events].sort((a, b) => {
    const yearDiff = a.year - b.year;
    if (yearDiff !== 0) {
      return sortOrder === "desc" ? -yearDiff : yearDiff;
    }
    const monthDiff = a.month - b.month;
    if (monthDiff !== 0) {
      return sortOrder === "desc" ? -monthDiff : monthDiff;
    }
    return sortOrder === "desc" ? b.id - a.id : a.id - b.id;
  });

  const yearGroups = [];
  for (const event of sorted) {
    let yearGroup = yearGroups[yearGroups.length - 1];
    if (!yearGroup || yearGroup.year !== event.year) {
      yearGroup = { year: event.year, events: [] };
      yearGroups.push(yearGroup);
    }
    yearGroup.events.push(event);
  }

  return yearGroups;
}

document.addEventListener("DOMContentLoaded", async () => {
  initSiteShell();

  const timelineContainer = document.getElementById("timeline-container");
  const filterContainer = document.getElementById("filter-container");
  const searchContainer = document.getElementById("search-container");
  const expandToggleBtn = document.getElementById("expand-toggle-btn");
  const sortToggleBtn = document.getElementById("sort-toggle-btn");

  let allEvents = [];
  let visibleEvents = [];
  let selectedCategories = [];
  let searchQuery = "";
  let sortOrder = "desc"; // Default to most recent milestones first
  const expandedIds = new Set();

  /**
   * Synchronizes the sort toggle button text and `aria-pressed` state.
   */
  function syncSortButton() {
    if (!sortToggleBtn) {
      return;
    }
    const isNewestFirst = sortOrder === "desc";
    sortToggleBtn.textContent = isNewestFirst ? "Newest ↓" : "Oldest ↑";
    sortToggleBtn.setAttribute("aria-pressed", String(!isNewestFirst));
  }

  /**
   * Synchronizes the Expand/Collapse All button state against visible events.
   */
  function syncExpandAllButton() {
    if (!expandToggleBtn) {
      return;
    }
    if (visibleEvents.length === 0) {
      expandToggleBtn.disabled = true;
      expandToggleBtn.textContent = "Expand All";
      expandToggleBtn.setAttribute("aria-pressed", "false");
      return;
    }

    expandToggleBtn.disabled = false;
    const allOpen = visibleEvents.every((event) => expandedIds.has(event.id));
    expandToggleBtn.textContent = allOpen ? "Collapse All" : "Expand All";
    expandToggleBtn.setAttribute("aria-pressed", String(allOpen));
  }

  /**
   * Applies open/closed state directly to a rendered `.timeline-row` element.
   *
   * @param {HTMLElement} row
   * @param {boolean} isOpen
   */
  function setRowExpanded(row, isOpen) {
    const toggleBtn = row.querySelector(".timeline-toggle");
    const panel = row.querySelector(".timeline-details");
    row.classList.toggle("is-open", isOpen);
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-expanded", String(isOpen));
    }
    if (panel) {
      panel.hidden = !isOpen;
    }
  }

  /**
   * Mirrors the active filters, query, and sort order into the URL.
   */
  function syncUrl() {
    syncUrlFilterState({
      categories: selectedCategories,
      query: searchQuery,
      sort: sortOrder
    });
  }

  /**
   * Returns true when an event passes the active category filters and query.
   *
   * @param {Object} event
   * @returns {boolean}
   */
  function isEventVisible(event) {
    const matchesCategory =
      selectedCategories.length === 0 ||
      event.category.some((cat) => selectedCategories.includes(cat));
    return (
      matchesCategory &&
      matchesSearchQuery(searchQuery, [
        event.event,
        event.description,
        event.category.join(" "),
        formatMonthYear(event.month, event.year)
      ])
    );
  }

  /**
   * Renders the vertical timeline stream for the active filters and sort order.
   */
  function renderTimeline() {
    visibleEvents = allEvents.filter(isEventVisible);

    if (visibleEvents.length === 0) {
      syncExpandAllButton();
      timelineContainer.innerHTML = `
        <p class="status-message error">No achievements match your filters or search.</p>
      `;
      return;
    }

    const yearGroups = groupEventsByYear(visibleEvents, sortOrder);

    timelineContainer.innerHTML = yearGroups
      .map((yearGroup) => {
        const rowsMarkup = yearGroup.events
          .map((event) => {
            const isPrimary = event.category.some(
              (cat) => cat.toLowerCase() === "academic"
            );
            const boxClass = isPrimary ? "box--blue" : "box--green";
            const isOpen = expandedIds.has(event.id);
            const formattedDate = formatMonthYear(event.month, event.year);
            const isoDate = formatIsoYearMonth(event.month, event.year);

            const tagsMarkup = event.category
              .map((cat) => `<span class="tag">${escapeHtml(cat)}</span>`)
              .join("");

            const linkMarkup = event.link
              ? `<a href="${escapeHtml(event.link)}" target="_blank" rel="noopener noreferrer" class="timeline-ext-link">View link ↗</a>`
              : "";

            return `
              <article class="timeline-row ${boxClass} ${isOpen ? "is-open" : ""}" data-event-id="${event.id}" role="listitem">
                <span class="timeline-row-dot" aria-hidden="true"></span>
                <div class="timeline-entry">
                  <button
                    type="button"
                    class="timeline-toggle"
                    aria-expanded="${isOpen}"
                    aria-controls="timeline-panel-${event.id}"
                  >
                    <span class="timeline-entry-heading">
                      <time class="timeline-inline-date" datetime="${isoDate}">${escapeHtml(formattedDate)}</time>
                      <span class="timeline-entry-title">${escapeHtml(event.event)}</span>
                    </span>
                    <span class="timeline-entry-meta">
                      <span class="tags-group">${tagsMarkup}</span>
                      <svg class="timeline-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                    </span>
                  </button>
                  <div class="timeline-details" id="timeline-panel-${event.id}" ${isOpen ? "" : "hidden"}>
                    <p class="prose">${escapeHtml(event.description)}</p>
                    ${linkMarkup}
                  </div>
                </div>
              </article>
            `;
          })
          .join("");

        return `
          <section class="timeline-year-section" aria-labelledby="year-heading-${yearGroup.year}">
            <div class="timeline-year-row">
              <span class="timeline-year-dot" aria-hidden="true"></span>
              <h2 class="timeline-year-label" id="year-heading-${yearGroup.year}">${yearGroup.year}</h2>
            </div>
            <div class="timeline-list" role="list">
              ${rowsMarkup}
            </div>
          </section>
        `;
      })
      .join("");

    syncExpandAllButton();
  }

  // Event delegation for individual milestone expand/collapse toggles
  timelineContainer.addEventListener("click", (event) => {
    const toggleBtn = event.target.closest("button.timeline-toggle");
    if (!toggleBtn) {
      return;
    }

    const row = toggleBtn.closest(".timeline-row");
    if (!row) {
      return;
    }

    const eventId = Number.parseInt(row.dataset.eventId, 10);
    const willOpen = !expandedIds.has(eventId);

    if (willOpen) {
      expandedIds.add(eventId);
    } else {
      expandedIds.delete(eventId);
    }

    setRowExpanded(row, willOpen);
    syncExpandAllButton();
  });

  if (expandToggleBtn) {
    expandToggleBtn.addEventListener("click", () => {
      if (visibleEvents.length === 0) {
        return;
      }
      const allOpen = visibleEvents.every((event) => expandedIds.has(event.id));

      for (const event of visibleEvents) {
        if (allOpen) {
          expandedIds.delete(event.id);
        } else {
          expandedIds.add(event.id);
        }
      }

      timelineContainer.querySelectorAll(".timeline-row").forEach((row) => {
        const id = Number.parseInt(row.dataset.eventId, 10);
        setRowExpanded(row, expandedIds.has(id));
      });

      syncExpandAllButton();
    });
  }

  if (sortToggleBtn) {
    syncSortButton();
    sortToggleBtn.addEventListener("click", () => {
      sortOrder = sortOrder === "desc" ? "asc" : "desc";
      syncSortButton();
      syncUrl();
      renderTimeline();
    });
  }

  try {
    const response = await fetch(SITE_CONFIG.DATA_PATHS.achievements);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const csvText = await response.text();
    allEvents = parseAchievementsCsv(csvText).map((record, index) => ({
      ...record,
      id: index
    }));

    const uniqueCategories = [
      ...new Set(allEvents.flatMap((event) => event.category))
    ].sort();

    const initialState = parseUrlFilterState(uniqueCategories);
    selectedCategories = initialState.categories;
    searchQuery = initialState.query;
    sortOrder = initialState.sort ?? sortOrder;
    syncSortButton();

    new CategoryFilter({
      container: filterContainer,
      categories: uniqueCategories,
      initialSelected: selectedCategories,
      onFilterChange: (selected) => {
        selectedCategories = selected;
        syncUrl();
        renderTimeline();
      }
    });

    new ExpandableSearch({
      container: searchContainer,
      label: "Search timeline",
      initialQuery: searchQuery,
      onSearchChange: (query) => {
        searchQuery = query;
        syncUrl();
        renderTimeline();
      }
    });

    renderTimeline();
  } catch {
    if (expandToggleBtn) {
      expandToggleBtn.disabled = true;
    }
    timelineContainer.innerHTML = `
      <p class="status-message error">Unable to load timeline achievements.</p>
    `;
  }
});
